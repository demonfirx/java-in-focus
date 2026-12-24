// Seven Wonders of Indonesia - a small path tracer written for this project.
// Runs on the CPU only. Intel Embree finds where rays hit; everything else
// (light, materials, water, leaves, sky, fog, denoising, tone mapping) is below.
#include <embree4/rtcore.h>
#include <windows.h>
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <sstream>
#include <string>
#include <thread>
#include <vector>
using std::vector; using std::string;
static const float PI = 3.14159265f, INF = 1e30f;

struct V3 { float x = 0, y = 0, z = 0; };
static inline V3 operator+(V3 a, V3 b) { return {a.x+b.x, a.y+b.y, a.z+b.z}; }
static inline V3 operator-(V3 a, V3 b) { return {a.x-b.x, a.y-b.y, a.z-b.z}; }
static inline V3 operator*(V3 a, V3 b) { return {a.x*b.x, a.y*b.y, a.z*b.z}; }
static inline V3 operator*(V3 a, float s) { return {a.x*s, a.y*s, a.z*s}; }
static inline V3 operator/(V3 a, float s) { return a * (1/s); }
static inline V3& operator+=(V3& a, V3 b) { a = a + b; return a; }
static inline float dot(V3 a, V3 b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
static inline V3 cross(V3 a, V3 b) { return {a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x}; }
static inline float len(V3 a) { return std::sqrt(dot(a, a)); }
static inline V3 norm(V3 a) { float l = len(a); return l > 0 ? a / l : V3{0,0,1}; }
static inline float maxc(V3 a) { return std::max(a.x, std::max(a.y, a.z)); }
static inline float lum(V3 a) { return .2126f*a.x + .7152f*a.y + .0722f*a.z; }
static inline float clampf(float x, float a = 0, float b = 1) { return x < a ? a : x > b ? b : x; }
static inline float mixf(float a, float b, float t) { return a + (b-a)*t; }
static inline V3 mix(V3 a, V3 b, float t) { return a + (b-a)*t; }
static inline float smooth(float a, float b, float x) { x = clampf((x-a)/(b-a)); return x*x*(3-2*x); }
static inline V3 vexp(V3 a) { return {std::exp(a.x), std::exp(a.y), std::exp(a.z)}; }
static inline float fract(float x) { return x - std::floor(x); }
static void basis(V3 n, V3& t, V3& b) {
  float s = std::copysign(1.f, n.z), a = -1/(s+n.z), c = n.x*n.y*a;
  t = {1+s*n.x*n.x*a, s*c, -s*n.x}; b = {c, s+n.y*n.y*a, -n.y};
}

struct Rng { uint64_t s;
  uint32_t next() { s = s*6364136223846793005ull + 1442695040888963407ull; uint32_t x = ((s>>18)^s)>>27, r = s>>59; return (x>>r)|(x<<((32-r)&31)); }
  float f() { return (next()>>8) * (1.f/16777216.f); } };
static inline uint32_t hash(uint32_t x) { x ^= x>>16; x *= 0x7feb352du; x ^= x>>15; x *= 0x846ca68bu; x ^= x>>16; return x; }
static inline uint32_t hash3(int x, int y, int z) { return hash(uint32_t(x)*73856093u ^ hash(uint32_t(y)*19349663u ^ hash(uint32_t(z)*83492791u))); }
static inline float h01(uint32_t h) { return (h>>8) * (1.f/16777216.f); }

// smooth value noise in 3D, range -1..1, and its layered version
static float noise(V3 p) {
  float fx = std::floor(p.x), fy = std::floor(p.y), fz = std::floor(p.z);
  int X = int(fx), Y = int(fy), Z = int(fz);
  float x = p.x-fx, y = p.y-fy, z = p.z-fz;
  float u = x*x*x*(x*(x*6-15)+10), v = y*y*y*(y*(y*6-15)+10), w = z*z*z*(z*(z*6-15)+10);
  auto c = [&](int i, int j, int k) { return h01(hash3(X+i, Y+j, Z+k)); };
  float a = mixf(mixf(c(0,0,0), c(1,0,0), u), mixf(c(0,1,0), c(1,1,0), u), v);
  float b = mixf(mixf(c(0,0,1), c(1,0,1), u), mixf(c(0,1,1), c(1,1,1), u), v);
  return mixf(a, b, w)*2 - 1;
}
static thread_local int coarse = 0;   // bounced light needs less texture detail
static float fbm(V3 p, int oct) {
  float s = 0, a = .5f; oct = std::max(1, oct - coarse);
  for (int i = 0; i < oct; i++) { s += a*noise(p); p = V3{p.y*2.03f+17.1f, p.z*2.01f-3.7f, p.x*2.02f+9.2f}; a *= .5f; }
  return s;
}

// ---------------------------------------------------------------- scene
enum Kind { PLAIN, MARBLE, STONE, GROUND, WATER, TERRAIN, THATCH, TEX, LEAF, PAVING, FACADE, METAL, ROOF };
struct Mat { int kind = 0; V3 c{.5f,.5f,.5f}, c2{.5f,.5f,.5f}; float rough = .7f, metal = 0, bump = 0, scale = 1, p0 = 0, p1 = 0; int tex = -1; };
struct Obj { const float* V; const float* N; const float* UV; const uint8_t* C; const uint32_t* F; const uint8_t* M; size_t nv, nf; RTCScene scene = nullptr; };
struct Inst { int obj; size_t n; const float* X; const float* tint; };  // X: 3x4 column major, tint: rgb
struct Tex { int w, h; const uint8_t* d; };
struct Cam { string name; V3 e, t; float fov, ap, fd, expo; };
static vector<Mat> mats; static vector<Obj> objs; static vector<Inst> insts; static vector<Tex> texs; static vector<Cam> cams;
static vector<char> blob;
static V3 sunDir{0,0,1}; static float exposure = 1, turbidity = 1, cloudCover = .4f, cloudScale = 1, fogDensity = 0, fogHeight = 1000, fogBase = 0, cloudSeed = 0;
static V3 sunE; static const float SUN_COS = std::cos(.0062f);
static RTCScene world;

// ---------------------------------------------------------------- sky: sunlight scattered once by air and haze, stored in a table
static const int SW = 1024, SH = 512; static vector<V3> skyMap, clearMap;
static const V3 bR{5.8e-6f, 13.5e-6f, 33.1e-6f}, ozone{.65e-6f, 1.88e-6f, .085e-6f};
static const float R0 = 6360e3f, R1 = 6420e3f;
static float bM() { return 21e-6f * turbidity * .35f; }
static bool shell(V3 o, V3 d, float R, float& t) { float b = dot(o,d), c = dot(o,o)-R*R, D = b*b-c; if (D < 0) return false; t = -b+std::sqrt(D); return t > 0; }
static V3 opticalDepth(V3 o, V3 d) {
  float t; if (!shell(o, d, R1, t)) return {};
  float r = 0, m = 0, oz = 0, ds = t/16;
  for (int i = 0; i < 16; i++) { float h = len(o + d*(ds*(i+.5f))) - R0; if (h < -2000) return {1e9f,1e9f,1e9f}; h = std::max(h, 0.f); r += std::exp(-h/8000)*ds; m += std::exp(-h/1200)*ds; oz += std::max(0.f, 1-std::fabs(h-25000)/15000)*ds; }
  float k = bM()*1.1f*m; return bR*r + ozone*oz + V3{k,k,k};
}
static V3 scatter(V3 d) {
  V3 o{0,0,R0+300}; d.z = std::max(d.z, .004f); d = norm(d); float t; shell(o, d, R1, t); float mu = dot(d, sunDir);
  float g = .76f, pR = 3/(16*PI)*(1+mu*mu), pM = 3/(8*PI)*((1-g*g)*(1+mu*mu))/((2+g*g)*std::pow(1+g*g-2*g*mu, 1.5f));
  V3 sR{}, sM{}, tau{}; const int N = 32; float prev = 0;
  for (int i = 0; i < N; i++) {
    float a = float(i+1)/N, e = t*a*a, ds = e-prev, m = (e+prev)*.5f; prev = e; V3 p = o+d*m; float h = std::max(len(p)-R0, 0.f);
    float hr = std::exp(-h/8000)*ds, hm = std::exp(-h/1200)*ds, oz = std::max(0.f, 1-std::fabs(h-25000)/15000)*ds, k = bM()*1.1f*hm; V3 half = (bR*hr + ozone*oz + V3{k,k,k});
    V3 T = vexp((tau + half*.5f + opticalDepth(p, sunDir))*-1); V3 Tv = vexp((tau+half*.5f)*-1);
    sR += T*hr + Tv*(hr*.035f*std::max(sunDir.z+.12f, 0.f)); sM += T*hm + Tv*(hm*.03f*std::max(sunDir.z+.12f, 0.f)); tau += half;
  }
  return (sR*bR*pR + sM*(bM()*pM))*22.f;
}
static V3 lookup(const vector<V3>& m, V3 d) {
  float u = std::atan2(d.y, d.x)/(2*PI); u = fract(u)*SW-.5f; float v = std::sqrt(clampf(d.z))*(SH-1);
  int x = int(std::floor(u)), y = std::min(int(v), SH-2); float a = u-x, b = v-y; int x0 = (x+SW)%SW, x1 = (x+1+SW)%SW;
  return mix(mix(m[y*SW+x0], m[y*SW+x1], a), mix(m[(y+1)*SW+x0], m[(y+1)*SW+x1], a), b);
}
static float cloudAt(float x, float y) {
  V3 q{x*cloudScale+cloudSeed, y*cloudScale-cloudSeed*.7f, cloudSeed*1.3f}; float w = noise(q*.5f);
  return smooth(.0f, .42f, fbm(q + V3{w*.6f, w*.4f, 0}, 7) + cloudCover - .5f + .22f*noise(q*.23f));
}
template<class F> static void parallel(int n, int threads, F f) {
  std::atomic<int> k{0}; vector<std::thread> T;
  for (int i = 0; i < threads; i++) T.emplace_back([&] { for (int j; (j = k++) < n;) f(j); });
  for (auto& t : T) t.join();
}
static void bakeSky(int threads) {
  sunE = vexp(opticalDepth({0,0,R0+300}, sunDir)*-1)*22.f; skyMap.resize(SW*SH); clearMap.resize(SW*SH);
  parallel(SH, threads, [&](int y) { for (int x = 0; x < SW; x++) {
    float z = float(y)/(SH-1); z *= z; float a = (x+.5f)/SW*2*PI, r = std::sqrt(1-z*z); clearMap[y*SW+x] = scatter({r*std::cos(a), r*std::sin(a), z}); } });
  V3 amb{}; for (int i = 0; i < 400; i++) { float z = (i+.5f)/400, a = i*2.39996f, r = std::sqrt(1-z*z); amb += lookup(clearMap, {r*std::cos(a), r*std::sin(a), z})/400.f; }
  parallel(SH, threads, [&](int y) { for (int x = 0; x < SW; x++) {
    float z = float(y)/(SH-1); z *= z; float a = (x+.5f)/SW*2*PI, r = std::sqrt(1-z*z); V3 d{r*std::cos(a), r*std::sin(a), z}; V3 c = clearMap[y*SW+x];
    if (cloudCover > 0 && z > .008f) {
      float k = 1/(z+.09f), px = d.x*k, py = d.y*k, den = cloudAt(px, py);
      if (den > 0) {
        float sh = 0; for (int i = 1; i <= 5; i++) sh += cloudAt(px + sunDir.x*.07f*i, py + sunDir.y*.07f*i)/5;
        float mu = dot(d, sunDir), ph = .5f + 1.6f*std::pow(std::max(mu, 0.f), 12.f)*(1-den*.6f);
        V3 col = sunE*(.125f*ph*std::exp(-1.5f*sh*den)) + amb*(.85f + .35f*(1-den)); float al = den*smooth(.008f, .11f, z);
        c = mix(c, mix(c, col, .93f), al);
      } }
    skyMap[y*SW+x] = c; } });
}
static V3 fogColor(V3 d) { return lookup(clearMap, norm({d.x, d.y, .05f*std::sqrt(d.x*d.x+d.y*d.y)})); }
static float fogDepth(V3 o, V3 d, float t) {  // haze that thins out with height
  if (fogDensity <= 0) return 0; float a = std::exp(-clampf((o.z-fogBase)/fogHeight, -3, 40)), k = d.z*t/fogHeight;
  return fogDensity*t*a*(std::fabs(k) < 1e-3f ? 1 : clampf((1-std::exp(-clampf(k, -30, 30)))/k, 0, 40));
}

// ---------------------------------------------------------------- materials: surface height (for bumps) and colour as formulas
static void dominant(V3 p, V3 n, float& u, float& v) {
  V3 a{std::fabs(n.x), std::fabs(n.y), std::fabs(n.z)};
  if (a.z > .72f) { u = p.x; v = p.y; } else if (a.x > a.y) { u = p.y; v = p.z; } else { u = p.x; v = p.z; }
}
struct Block { float joint; uint32_t id; };
static Block blocks(float u, float v, float w, float h, float gap, uint32_t salt) {  // running bond courses
  float row = std::floor(v/h); uint32_t hr = hash(uint32_t(int(row))*2654435761u + salt); u += h01(hr)*w*3 + noise({u*.7f, row*3.1f, 1.7f})*w*.18f;
  float col = std::floor(u/w), a = (u/w-col)*w, b = (v/h-row)*h; float d = std::min(std::min(a, w-a), std::min(b, h-b));
  return {smooth(0, gap, d), hash3(int(col), int(row), int(salt))};
}
static const uint8_t* texel(const Tex& t, int x, int y) { x = ((x%t.w)+t.w)%t.w; y = ((y%t.h)+t.h)%t.h; return t.d + (size_t(y)*t.w+x)*4; }
static void texture(const Tex& t, float u, float v, float o[4]) {
  float x = u*t.w-.5f, y = (1-v)*t.h-.5f, fx = std::floor(x), fy = std::floor(y); int X = int(fx), Y = int(fy); x -= fx; y -= fy;
  const uint8_t *a = texel(t,X,Y), *b = texel(t,X+1,Y), *c = texel(t,X,Y+1), *d = texel(t,X+1,Y+1);
  for (int i = 0; i < 4; i++) o[i] = ((a[i]*(1-x)+b[i]*x)*(1-y) + (c[i]*(1-x)+d[i]*x)*y)/255.f;
}
static float heightAt(const Mat& m, V3 p, V3 n, float u, float v) {
  float s = m.scale, a, b;
  switch (m.kind) {
    case MARBLE: { dominant(p, n, a, b); return blocks(a, b, s*m.p0, s, .012f, 7).joint*.006f + fbm(p*9.f, 2)*.0006f; }
    case STONE: { dominant(p, n, a, b); Block k = blocks(a, b, s*2.05f, s, s*.09f, 3); return k.joint*s*.075f + h01(k.id)*s*.05f + fbm(p*(1.6f/s), 4)*s*.10f; }
    case GROUND: return fbm(p*(1/s), 5)*s*.25f;
    case TERRAIN: return fbm(p*(1/s), 6)*s*.30f;
    case WATER: { V3 q{p.x/s, p.y/s, m.p0}; return (fbm(q, 4) + .35f*noise({p.x/s*3.1f+4, p.y/s*1.3f, 5.f}))*s*.05f; }
    case THATCH: { float r = fract(v*m.p0); return (r*.03f + .012f*std::fabs(std::sin(u*m.p1*PI)) + .012f*noise({u*m.p1*2, v*m.p0*3, 2.f}))*s; }
    case TEX: { float o[4]; texture(texs[m.tex], u, v, o); return o[3]*s; }
    case PAVING: { Block k = blocks(p.x, p.y, s*m.p0, s, .012f, 11); return k.joint*.006f + h01(k.id)*.002f; }
    case METAL: return fbm(p*(1/s), 3)*s*.06f;
    case ROOF: { float r = fract(p.z/s); dominant(p, n, a, b); return r*s*.12f + std::fabs(std::sin(a/s*PI*1.3f))*s*.09f; }
    default: return fbm(p*(1/s), 4)*s*.12f;
  }
}
struct Surf { V3 alb; float rough, metal, spec; float trans = 0; bool water = false; V3 emit{}; };
static Surf shade(const Mat& m, V3 p, V3 n, float u, float v, float fw, uint32_t seed) {
  Surf s{m.c, m.rough, m.metal, .04f}; float a, b, S = m.scale;
  switch (m.kind) {
    case PLAIN: s.alb = m.c*(1 + .10f*fbm(p*(1/S), 3)); break;
    case MARBLE: { dominant(p, n, a, b); Block k = blocks(a, b, S*m.p0, S, .012f, 7); float vein = std::fabs(fbm(p*.9f + V3{0,0,fbm(p*2.1f,3)*2}, 5)); float dirt = clampf(.5f+fbm({p.x*.9f, p.y*.9f, p.z*.12f}, 4));
      s.alb = mix(m.c, m.c2, .35f*smooth(.12f, 0, vein) + .30f*dirt*dirt)*(.955f+.09f*h01(k.id)); if (fw < .05f) s.alb = s.alb*mixf(.62f, 1, std::max(k.joint, clampf(fw*20))); break; }
    case STONE: { dominant(p, n, a, b); Block k = blocks(a, b, S*2.05f, S, S*.09f, 3); float f = clampf(fw/S);
      float big = fbm(p*.23f, 4), mid = fbm(p*1.7f, 4), streak = fbm({p.x*1.4f, p.y*1.4f, p.z*.16f}, 4);
      s.alb = mix(m.c, m.c2, clampf(.38f + big*.9f + (h01(k.id)-.5f)*.75f*(1-.5f*f)))*(1+.35f*mid);
      s.alb = s.alb*(1-.45f*smooth(.0f, .45f, streak)*(1-std::fabs(n.z)));
      float li = smooth(.05f, .42f, fbm(p*3.3f, 5) + .20f*n.z)*m.p0; s.alb = mix(s.alb, V3{.34f,.36f,.27f}*(.8f+.5f*mid), li*.7f);
      s.alb = s.alb*mixf(mixf(.38f, 1, k.joint), .86f, f); break; }
    case GROUND: { float t = clampf(.5f + fbm(p*(1/S), 5)*.9f + fbm(p*(.07f/S), 3)*.6f); s.alb = mix(m.c, m.c2, t); break; }
    case WATER: s.water = true; s.spec = .02f; s.rough = m.rough + clampf(fw/(S*4))*.12f; break;
    case TERRAIN: { float st = smooth(m.p0, m.p1, 1-n.z + .10f*fbm(p*(2/S), 4)); s.alb = mix(m.c*(1+.55f*fbm(p*(1.5f/S), 5)), m.c2*(1+.7f*fbm({p.x/S, p.y/S, p.z*2.5f/S}, 5)), st); break; }
    case THATCH: { float r = fract(v*m.p0), q = noise({u*m.p1*1.7f, std::floor(v*m.p0)*3.3f, 9}); s.alb = mix(m.c, m.c2, clampf(.45f + q*.45f + fbm(p*.8f, 4)*.8f))*mixf(.45f, 1.1f, smooth(0, .45f, r)); break; }
    case TEX: { float o[4]; texture(texs[m.tex], u, v, o); V3 t{o[0]*o[0], o[1]*o[1], o[2]*o[2]}; s.alb = t*m.c*(1 + m.p0*fbm(p*1.7f, 4)); break; }
    case LEAF: s.alb = m.c*(.75f + .5f*h01(hash(seed))); s.trans = m.p0; break;
    case PAVING: { Block k = blocks(p.x, p.y, S*m.p0, S, .02f, 11); s.alb = mix(m.c, m.c2, clampf(h01(k.id)*.6f + .3f + fbm(p*.11f, 4)*.7f)); if (fw < .06f) s.alb = s.alb*mixf(.55f, 1, std::max(k.joint, clampf(fw*16))); break; }
    case FACADE: { if (std::fabs(n.z) > .6f) { s.alb = m.c*.75f; break; } dominant(p, n, a, b); float U = a/m.p0, W = p.z/S, x = fract(U), y = fract(W); bool win = x > .14f && x < .86f && y > .28f && y < .84f;
      if (win) { float h = h01(hash3(int(std::floor(U)), int(std::floor(W)), int(seed&255))); s.alb = m.c2*(.5f+.9f*h); s.rough = .08f; s.spec = .07f; } else s.alb = m.c*(1+.16f*fbm(p*.4f, 4)); break; }
    case METAL: s.alb = m.c*(1+.08f*fbm(p*(2/S), 3)); s.rough = clampf(m.rough*(1+.6f*fbm(p*(1.3f/S), 3)), .05f, 1); break;
    case ROOF: { float r = fract(p.z/S); s.alb = mix(m.c, m.c2, clampf(.5f+fbm(p*.9f, 4)))*mixf(.6f, 1.05f, smooth(0, .3f, r)); break; }
  }
  s.alb = {clampf(s.alb.x, .002f, .96f), clampf(s.alb.y, .002f, .96f), clampf(s.alb.z, .002f, .96f)}; return s;
}

// ---------------------------------------------------------------- one light path
struct Hit { V3 p, ng, n; const Mat* m; V3 vc; float u, v; V3 op; V3 on; uint32_t seed; float t; };
static bool trace(V3 o, V3 d, float tmin, Hit& h) {
  RTCRayHit r; r.ray = {o.x,o.y,o.z,tmin,d.x,d.y,d.z,0,INF,0xffffffffu,0,0}; r.hit.geomID = RTC_INVALID_GEOMETRY_ID; r.hit.instID[0] = RTC_INVALID_GEOMETRY_ID; r.hit.instPrimID[0] = 0;
  rtcIntersect1(world, &r); if (r.hit.geomID == RTC_INVALID_GEOMETRY_ID) return false;
  const Inst& I = insts[r.hit.instID[0]]; uint32_t k = r.hit.instPrimID[0]; if (k == RTC_INVALID_GEOMETRY_ID) k = 0; const Obj& O = objs[I.obj]; const float* X = I.X + size_t(k)*12;
  V3 A{X[0],X[1],X[2]}, B{X[3],X[4],X[5]}, C{X[6],X[7],X[8]};
  const uint32_t* f = O.F + size_t(r.hit.primID)*3; float u = r.hit.u, v = r.hit.v, w = 1-u-v;
  auto P = [&](uint32_t i) { return V3{O.V[i*3], O.V[i*3+1], O.V[i*3+2]}; }; V3 a = P(f[0]), b = P(f[1]), c = P(f[2]);
  h.op = a*w + b*u + c*v; h.t = r.ray.tfar; h.p = o + d*h.t; V3 ca = cross(B,C), cb = cross(C,A), cc = cross(A,B); float det = dot(A, ca) < 0 ? -1.f : 1.f;
  auto xn = [&](V3 n) { return norm((ca*n.x + cb*n.y + cc*n.z)*det); };
  V3 g = norm(cross(b-a, c-a)); h.on = g; h.ng = xn(g); h.n = h.ng;
  if (O.N) { const float* N = O.N; V3 s{}; const float q[3] = {w,u,v}; for (int i = 0; i < 3; i++) s += V3{N[f[i]*3], N[f[i]*3+1], N[f[i]*3+2]}*q[i]; if (dot(s,s) > .05f) { h.on = norm(s); h.n = xn(h.on); } }
  h.vc = {1,1,1}; if (O.C) { V3 s{}; const float q[3] = {w,u,v}; for (int i = 0; i < 3; i++) { const uint8_t* e = O.C+size_t(f[i])*4; V3 t{e[0]/255.f, e[1]/255.f, e[2]/255.f}; s += t*t*q[i]; } h.vc = s; }
  h.u = h.v = 0; if (O.UV) { h.u = O.UV[f[0]*2]*w+O.UV[f[1]*2]*u+O.UV[f[2]*2]*v; h.v = O.UV[f[0]*2+1]*w+O.UV[f[1]*2+1]*u+O.UV[f[2]*2+1]*v; }
  h.m = &mats[O.M[r.hit.primID]]; h.seed = hash(k*7919u + r.hit.instID[0]*104729u); if (h.m->kind == LEAF) h.seed += r.hit.primID/2*31u;
  if (I.tint && (h.m->kind == LEAF || h.m->kind == FACADE || h.m->p1 == -7)) h.vc = h.vc*V3{I.tint[k*3], I.tint[k*3+1], I.tint[k*3+2]}; return true;
}
static bool blocked(V3 o, V3 d, float tmin) { RTCRay r{o.x,o.y,o.z,tmin,d.x,d.y,d.z,0,INF,0xffffffffu,0,0}; rtcOccluded1(world, &r); return r.tfar < 0; }
static float ggxD(float c, float a) { float k = c*c*(a*a-1)+1; return a*a/(PI*k*k); }
static float smithV(float l, float v, float a) { a *= a; return .5f/std::max(l*std::sqrt(v*v*(1-a)+a) + v*std::sqrt(l*l*(1-a)+a), 1e-5f); }
struct Aov { V3 alb, n; float z; };
static V3 radiance(V3 o, V3 d, float pix, Rng& R, Aov& av) {
  V3 L{}, T{1,1,1}; av = {{1,1,1},{},1e5f}; float width = 0; bool first = true; float spread = pix;
  for (int depth = 0; depth < 5; depth++) {
    Hit h; float eps = 1e-4f + 2e-6f*len(o); bool hit = trace(o, d, depth ? eps : 0, h);
    float seg = hit ? h.t : 60000.f/(1+12*std::max(d.z, 0.f)); float fd = fogDepth(o, d, seg);
    if (fd > 0) { float tr = std::exp(-fd); V3 fc = fogColor(d); float mu = std::max(dot(d, sunDir), 0.f); if (hit || depth == 0) { L += T*(fc*(1-tr))*(1+.25f*std::pow(mu, 8.f)); T = T*tr; } }
    if (!hit) { V3 s = d.z > 0 ? lookup(skyMap, d) : (depth ? lookup(clearMap, {d.x, d.y, 0})*.45f : fogColor(d)); if (depth == 0 && dot(d, sunDir) > SUN_COS) s += sunE*60.f; L += T*s; break; }
    width += spread*h.t; const Mat& m = *h.m; V3 n = h.n, ng = h.ng; bool leaf = m.kind == LEAF; if (dot(ng, d) > 0) { ng = ng*-1; n = n*-1; } if (dot(n, ng) < 0) n = n*-1;
    coarse = depth ? 3 : 0; Surf s = shade(m, h.op, h.on, h.u, h.v, width, h.seed); s.alb = s.alb*h.vc;
    float feat = m.kind == TEX || m.kind == THATCH ? .05f : m.kind == MARBLE || m.kind == PAVING ? .03f : m.scale*.5f;
    if (m.bump > 0 && width < feat*4 && (depth == 0 || m.kind == WATER)) {   // tilt the normal by the slope of the height formula
      V3 t, b; basis(n, t, b); float e = std::max(feat*.03f, width*.6f), k = m.bump/(1 + width/feat*1.5f), H;
      if (m.kind == TEX || m.kind == THATCH) { float eu = m.kind == TEX ? .7f/texs[m.tex].w : .02f/std::max(m.p1, 1.f), ev = m.kind == TEX ? .7f/texs[m.tex].h : .04f/std::max(m.p0, 1.f), z = heightAt(m, h.op, h.on, h.u, h.v);
        float du = heightAt(m, h.op, h.on, h.u+eu, h.v)-z, dv = heightAt(m, h.op, h.on, h.u, h.v+ev)-z; V3 side = std::fabs(n.z) < .95f ? norm(cross({0,0,1}, n)) : t, up = cross(n, side);
        n = norm(n - side*clampf(du*k*60, -1.2f, 1.2f) - up*clampf(dv*k*60, -1.2f, 1.2f)); }
      else { H = heightAt(m, h.op, h.on, h.u, h.v); V3 q = h.op; float du = heightAt(m, q+t*e, h.on, 0, 0)-H, dv = heightAt(m, q+b*e, h.on, 0, 0)-H; n = norm(n - t*clampf(du/e*k, -1.5f, 1.5f) - b*clampf(dv/e*k, -1.5f, 1.5f)); }
      if (dot(n, d) > -.01f) n = norm(n + ng*(.02f - std::min(0.f, -dot(n, d)) + std::max(0.f, dot(n, d))));
    }
    if (first) { av.alb = s.metal > .5f || s.water ? V3{1,1,1} : s.alb; av.n = n; av.z = h.t; first = false; }
    V3 V = d*-1; float nv = std::max(dot(n, V), 1e-3f); V3 F0 = mix(V3{s.spec,s.spec,s.spec}, s.alb, s.metal), base = s.alb*(1-s.metal); float al = std::max(s.rough*s.rough, .0012f);
    auto fres = [&](float c) { float k = std::pow(clampf(1-c), 5.f); return F0 + (V3{1,1,1}*(1-.6f*s.rough*(1-s.metal)) - F0)*std::max(k, 0.f); };
    V3 Fv = fres(nv); float ps = clampf(maxc(Fv)/(maxc(Fv) + maxc(base)*(1-maxc(Fv)) + 1e-4f), .06f, .98f); if (leaf) ps = .06f;
    V3 org = h.p + ng*eps;
    { // direct sunlight
      float z = 1-R.f()*(1-SUN_COS), a = 2*PI*R.f(), r = std::sqrt(1-z*z); V3 t, b; basis(sunDir, t, b); V3 l = t*(r*std::cos(a)) + b*(r*std::sin(a)) + sunDir*z; float nl = dot(n, l), gl = dot(ng, l);
      if (gl > 0 && nl > 0) { V3 H = norm(l+V); float c = std::max(dot(H, V), 0.f); V3 F = fres(c); V3 f = base*((1-s.trans)/PI)*(1-maxc(F)) + F*std::min(ggxD(std::max(dot(n, H), 0.f), std::max(al, .004f))*smithV(nl, nv, al), depth ? 8.f : 400.f);
        V3 c2 = T*f*sunE*nl; if (maxc(c2) > 1e-4f && !blocked(org, l, eps)) { float k = maxc(c2); if (depth && k > 12) c2 = c2*(12/k); L += c2; } }
      else if (s.trans > 0 && gl < 0) { V3 c2 = T*base*V3{1.15f,1.1f,.5f}*sunE*(-gl*s.trans/PI); if (maxc(c2) > 1e-4f && !blocked(h.p - ng*eps, l, eps)) L += c2; }
    }
    if (R.f() < ps) { // reflection
      float a = R.f(), c = std::sqrt((1-a)/(1+(al*al-1)*a)), q = std::sqrt(1-c*c), f = 2*PI*R.f(); V3 t, b; basis(n, t, b); V3 H = t*(q*std::cos(f)) + b*(q*std::sin(f)) + n*c; float vh = dot(V, H); V3 l = H*(2*vh)-V; float nl = dot(n, l);
      if (vh <= 0 || nl <= 0) break; if (dot(ng, l) <= 0) l = norm(l + ng*(-2*dot(ng, l) + 1e-3f)); T = T*fres(vh)*(smithV(nl, nv, al)*4*nl*vh/std::max(c, 1e-4f)/ps); o = org; d = l; spread = pix + s.rough*.3f;
    } else {
      float a = 2*PI*R.f(), r = std::sqrt(R.f()), z = std::sqrt(std::max(0.f, 1-r*r)); V3 t, b; basis(n, t, b); V3 l = t*(r*std::cos(a)) + b*(r*std::sin(a)) + n*z; T = T*base*((1-maxc(Fv))/(1-ps)); spread = .15f;
      if (s.trans > 0 && R.f() < s.trans) { l = l - n*(2*z); T = T*V3{1.15f,1.1f,.5f}; o = h.p - ng*eps; } else { if (dot(ng, l) <= 0) l = norm(l - ng*(2*dot(ng, l)) + ng*1e-3f); o = org; }
      d = norm(l);
    }
    if (depth > 1) { float q = clampf(maxc(T), .05f, .95f); if (R.f() > q) break; T = T/q; }
    if (!(maxc(T) > 1e-4f)) break;
  }
  if (!(L.x == L.x && L.y == L.y && L.z == L.z)) return {}; return L;
}

// ---------------------------------------------------------------- film
static V3 toneMap(V3 c) { // AgX curve with a little extra contrast and colour
  V3 v{.842479f*c.x+.0784336f*c.y+.0792237f*c.z, .0423282f*c.x+.878469f*c.y+.0791661f*c.z, .0423757f*c.x+.0784336f*c.y+.879143f*c.z};
  auto f = [](float x) { x = clampf((std::log2(std::max(x, 1e-10f))+12.47393f)/16.5f); float y = x*x, z = y*y; return 15.5f*z*y - 40.14f*z*x + 31.96f*z - 6.868f*y*x + .4298f*y + .1191f*x - .00232f; };
  v = {f(v.x), f(v.y), f(v.z)}; auto g = [](float x) { return std::pow(std::max(x, 0.f), 1.22f)*1.03f; }; v = {g(v.x), g(v.y), g(v.z)}; float l = lum(v); v = V3{l,l,l} + (v-V3{l,l,l})*1.30f;
  return {1.196879f*v.x-.0980209f*v.y-.0990297f*v.z, -.0528969f*v.x+1.151903f*v.y-.0989612f*v.z, -.0529716f*v.x-.0980435f*v.y+1.151074f*v.z};
}
static void denoise(vector<V3>& c, const vector<Aov>& a, const vector<float>& var, int W, int H, int threads, float strength) {
  vector<V3> tmp(c.size()); for (size_t i = 0; i < c.size(); i++) { V3 k = a[i].alb; c[i] = {c[i].x/(k.x+.02f), c[i].y/(k.y+.02f), c[i].z/(k.z+.02f)}; }
  for (int it = 0; it < 4; it++) { int st = 1<<it; parallel(H, threads, [&](int y) { for (int x = 0; x < W; x++) { size_t i = size_t(y)*W+x; const Aov& A = a[i]; float sl = strength*std::sqrt(var[i])/(lum(A.alb)+.02f)/(1+it) + 1e-3f; V3 s = c[i]; float w = 1;
      for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) { int X = x+dx*st, Y = y+dy*st; if ((!dx && !dy) || X < 0 || Y < 0 || X >= W || Y >= H) continue; size_t j = size_t(Y)*W+X; const Aov& B = a[j];
        float g = std::exp(-.5f*(dx*dx+dy*dy)); V3 da = A.alb-B.alb; g *= std::exp(-dot(da, da)*220) * std::pow(clampf(dot(A.n, B.n)+(A.z > 9e4f && B.z > 9e4f)), 48.f) * std::exp(-std::fabs(A.z-B.z)/(.02f*A.z*st+1e-3f)) * std::exp(-std::fabs(lum(c[i])-lum(c[j]))/sl);
        s += c[j]*g; w += g; } tmp[i] = s/w; } }); c.swap(tmp); }
  for (size_t i = 0; i < c.size(); i++) { V3 k = a[i].alb; c[i] = c[i]*V3{k.x+.02f, k.y+.02f, k.z+.02f}; }
}
static void render(const Cam& cam, int W, int H, int spp, int threads, const string& out, float strength) {
  auto t0 = std::chrono::steady_clock::now(); vector<V3> c(size_t(W)*H); vector<Aov> A(c.size()); vector<float> var(c.size());
  V3 w = norm(cam.t-cam.e), r = norm(cross(w, {0,0,1})), u = cross(r, w); float th = std::tan(cam.fov*PI/360), as = float(W)/H, pix = 2*th/H; // fov is vertical
  int q = std::max(1, int(std::sqrt(spp))), n = q*q; const int B = 24; int bx = (W+B-1)/B, by = (H+B-1)/B;
  parallel(bx*by, threads, [&](int t) { for (int y = t/bx*B; y < std::min(H, (t/bx+1)*B); y++) for (int x = t%bx*B; x < std::min(W, (t%bx+1)*B); x++) {
    Rng R{hash3(x, y, 77)*4294967311ull + 12345}; R.next(); V3 s{}, al{}, no{}; float z = 0, m2 = 0, m1 = 0;
    for (int i = 0; i < n; i++) { float fx = (i%q+R.f())/q, fy = (i/q+R.f())/q; auto tent = [](float a) { a = a*2-1; return a < 0 ? -1+std::sqrt(1+a) : 1-std::sqrt(1-a); }; fx = .5f+tent(fx)*.85f; fy = .5f+tent(fy)*.85f;
      V3 d = norm(w + r*((2*(x+fx)/W-1)*th*as) + u*((1-2*(y+fy)/H)*th)), o = cam.e;
      if (cam.ap > 0) { V3 f = o + d*(cam.fd/dot(d, w)); float a = 2*PI*R.f(), k = cam.ap*std::sqrt(R.f()); o += r*(k*std::cos(a)) + u*(k*std::sin(a)); d = norm(f-o); }
      Aov v; V3 L = radiance(o, d, pix, R, v); float k = maxc(L); if (k > 40) L = L*(40/k); s += L; al += v.alb; no += v.n; z += v.z; float l = std::min(lum(L), 8.f); m1 += l; m2 += l*l; }
    size_t i = size_t(y)*W+x; c[i] = s/float(n); A[i] = {al/float(n), norm(no), z/n}; if (dot(no,no) < 1e-6f) A[i].n = {}; m1 /= n; var[i] = std::max(0.f, m2/n-m1*m1)/n; } });
  if (strength > 0) { vector<float> v2(var); for (int y = 1; y < H-1; y++) for (int x = 1; x < W-1; x++) { float s = 0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) s += var[size_t(y+j)*W+x+i]; v2[size_t(y)*W+x] = s/9; } denoise(c, A, v2, W, H, threads, strength); }
  // soft glow around very bright pixels
  vector<V3> g(c.size()), g2(c.size()); int rad = std::max(2, H/90); for (size_t i = 0; i < c.size(); i++) { float k = maxc(c[i]*(exposure*cam.expo)); g[i] = k > 3 ? c[i]*((std::min(k, 30.f)-3)/k) : V3{}; }
  for (int pass = 0; pass < 2; pass++) { parallel(H, threads, [&](int y) { V3 s{}; for (int x = -rad; x < W; x++) { if (x+rad < W) s += g[size_t(y)*W+x+rad]; if (x-rad-1 >= 0) s = s - g[size_t(y)*W+x-rad-1]; if (x >= 0) g2[size_t(y)*W+x] = s/float(2*rad+1); } });
    parallel(W, threads, [&](int x) { V3 s{}; for (int y = -rad; y < H; y++) { if (y+rad < H) s += g2[size_t(y+rad)*W+x]; if (y-rad-1 >= 0) s = s - g2[size_t(y-rad-1)*W+x]; if (y >= 0) g[size_t(y)*W+x] = s/float(2*rad+1); } }); }
  vector<uint8_t> b(c.size()*3); Rng R{99}; for (size_t i = 0; i < c.size(); i++) { V3 v = toneMap((c[i]+g[i]*.10f)*(exposure*cam.expo)); float f[3] = {v.x, v.y, v.z}; for (int k = 0; k < 3; k++) b[i*3+k] = uint8_t(clampf(f[k]*255 + R.f(), 0, 255)); }
  FILE* f = fopen(out.c_str(), "wb"); fprintf(f, "P6\n%d %d\n255\n", W, H); fwrite(b.data(), 1, b.size(), f); fclose(f);
  printf("%s %dx%d %d rays/pixel %.1fs\n", cam.name.c_str(), W, H, n, std::chrono::duration<double>(std::chrono::steady_clock::now()-t0).count()); fflush(stdout);
}

int main(int argc, char** argv) {
  if (argc < 3) { puts("wonders <scene> <outdir> [--cam prefix] [--res 1280x720] [--spp 64] [--threads 14] [--denoise 2] [--every k,n]"); return 1; }
  string base = argv[1], out = argv[2]; vector<string> pick; int W = 1280, H = 720, spp = 64, threads = std::max(1, int(std::thread::hardware_concurrency())-2), ek = 0, en = 1; float dn = 2;
  for (int i = 3; i+1 < argc; i += 2) { string a = argv[i], v = argv[i+1]; if (a == "--cam") pick.push_back(v); if (a == "--res") sscanf(v.c_str(), "%dx%d", &W, &H); if (a == "--spp") spp = atoi(v.c_str()); if (a == "--threads") threads = atoi(v.c_str()); if (a == "--denoise") dn = atof(v.c_str()); if (a == "--every") sscanf(v.c_str(), "%d,%d", &ek, &en); }
  SetPriorityClass(GetCurrentProcess(), BELOW_NORMAL_PRIORITY_CLASS); auto t0 = std::chrono::steady_clock::now();
  { std::ifstream f(base+".bin", std::ios::binary|std::ios::ate); if (!f) { puts("no scene"); return 1; } blob.resize(size_t(f.tellg())+64); f.seekg(0); f.read(blob.data(), blob.size()-64); }
  std::ifstream f(base+".txt"); string line; auto at = [&](long long o) { return o < 0 ? nullptr : blob.data()+o; };
  while (std::getline(f, line)) { std::istringstream s(line); string k; s >> k;
    if (k == "mat") { Mat m; s >> m.kind >> m.c.x >> m.c.y >> m.c.z >> m.c2.x >> m.c2.y >> m.c2.z >> m.rough >> m.metal >> m.bump >> m.scale >> m.p0 >> m.p1 >> m.tex; mats.push_back(m); }
    else if (k == "tex") { Tex t; long long o; s >> t.w >> t.h >> o; t.d = (uint8_t*)at(o); texs.push_back(t); }
    else if (k == "obj") { Obj o; long long v,n,u,c,F,M; s >> o.nv >> o.nf >> v >> n >> u >> c >> F >> M; o.V = (float*)at(v); o.N = (float*)at(n); o.UV = (float*)at(u); o.C = (uint8_t*)at(c); o.F = (uint32_t*)at(F); o.M = (uint8_t*)at(M); objs.push_back(o); }
    else if (k == "inst") { Inst i; long long x,t; s >> i.obj >> i.n >> x >> t; i.X = (float*)at(x); i.tint = (float*)at(t); insts.push_back(i); }
    else if (k == "cam") { Cam c; s >> c.name >> c.e.x >> c.e.y >> c.e.z >> c.t.x >> c.t.y >> c.t.z >> c.fov >> c.ap >> c.fd >> c.expo; cams.push_back(c); }
    else if (k == "sun") { float az, el; s >> az >> el; az *= PI/180; el *= PI/180; sunDir = {std::sin(az)*std::cos(el), std::cos(az)*std::cos(el), std::sin(el)}; }
    else if (k == "sky") s >> exposure >> turbidity >> cloudCover >> cloudScale >> cloudSeed; else if (k == "fog") s >> fogDensity >> fogHeight >> fogBase; }
  RTCDevice dev = rtcNewDevice(("threads="+std::to_string(threads)).c_str()); world = rtcNewScene(dev); size_t tris = 0, total = 0;
  for (auto& o : objs) { RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, o.V, 0, 12, o.nv); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, o.F, 0, 12, o.nf);
    rtcCommitGeometry(g); o.scene = rtcNewScene(dev); rtcSetSceneFlags(o.scene, RTC_SCENE_FLAG_ROBUST); rtcAttachGeometry(o.scene, g); rtcReleaseGeometry(g); rtcCommitScene(o.scene); tris += o.nf; }
  for (auto& i : insts) { RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_INSTANCE_ARRAY); rtcSetGeometryInstancedScene(g, objs[i.obj].scene); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_TRANSFORM, 0, RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR, i.X, 0, 48, i.n); rtcCommitGeometry(g); rtcAttachGeometry(world, g); rtcReleaseGeometry(g); total += i.n*objs[i.obj].nf; }
  rtcSetSceneFlags(world, RTC_SCENE_FLAG_ROBUST); rtcCommitScene(world); if (rtcGetDeviceError(dev) != RTC_ERROR_NONE) { puts("embree error"); return 1; }
  bakeSky(threads); printf("%zu objects, %zu triangles stored, %zu triangles in view of the light, ready in %.1fs\n", objs.size(), tris, total, std::chrono::duration<double>(std::chrono::steady_clock::now()-t0).count()); fflush(stdout);
  int k = 0; for (auto& c : cams) { bool ok = pick.empty(); for (auto& p : pick) ok |= c.name.rfind(p, 0) == 0; if (!ok || k++ % en != ek) continue; render(c, W, H, spp, threads, out+"/"+c.name+".ppm", dn); }
}
