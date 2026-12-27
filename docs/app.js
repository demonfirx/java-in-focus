// Turn a wonder by dragging, with real sizes drawn on top. The pictures are rendered in advance; the lines are projected here.
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2], cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], unit = a => { const l = Math.hypot(...a); return a.map(x => x/l); };
document.querySelectorAll('.stage').forEach(stage => {
  const d = JSON.parse(stage.querySelector('script').textContent), o = d.orbit, n = o.n, canvas = stage.querySelector('canvas'), ctx = canvas.getContext('2d'), svg = stage.querySelector('svg'), sw = document.querySelector('.sw'), pics = Array(n); let at = 0, pos = 0, show = true, started = false;
  const url = i => `${d.path}orbit_${String(i).padStart(2, '0')}.webp`;
  // Decode off the drawing path, promote the requested angle and coalesce pointer events.
  const pending = new Map();
  let paint = 0, last = '';
  function redraw() {
    if (!paint) paint = requestAnimationFrame(() => { paint = 0; draw(); });
  }
  function load(i, prioritize = false) {
    if (pics[i]) return Promise.resolve();
    if (pending.has(i)) return pending.get(i);
    const im = new Image();
    im.decoding = 'async'; im.fetchPriority = prioritize ? 'high' : 'low'; im.src = url(i);
    const ready = im.decode().then(() => {
      pics[i] = im;
      if (nearest(at) === i) redraw();
    }).catch(() => {}).finally(() => pending.delete(i));
    pending.set(i, ready);
    return ready;
  }
  async function all() {
    if (started) return;
    started = true;
    await load(0, true);
    const order = new Set();
    for (const step of [8,4,2,1]) for (let i=0; i<n; i+=step) order.add(i);
    const remaining = order.values();
    await Promise.all(Array.from({length: 3}, async () => {
      for (const i of remaining) await load(i);
    }));
    stage.dataset.ready = '1';
  }
  function nearest(i) { for (let s = 0; s <= n/2; s++) for (const j of [(i+s)%n, (i-s+n)%n]) if (pics[j]) return j; return -1; }
  function draw() {
    const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1120/w));
    const current = [nearest(at),w,h,r,show].join('/');
    if (current === last) return;
    last = current;
    if (canvas.width !== Math.round(w*r) || canvas.height !== Math.round(h*r)) { canvas.width = Math.round(w*r); canvas.height = Math.round(h*r); }
    const j = nearest(at); if (j < 0) return; const im = pics[j], k = Math.max(canvas.width/im.width, canvas.height/im.height), W = im.width*k, H = im.height*k; ctx.drawImage(im, (canvas.width-W)/2, (canvas.height-H)/2, W, H); lines(j, w, h);
  }
  function lines(i, w, h) {
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); if (!show) { svg.innerHTML = ''; return; }
    const a = (o.start + i*360/n)*Math.PI/180, e = [o.to[0]+o.dist*Math.sin(a), o.to[1]+o.dist*Math.cos(a), o.height], f = unit(sub(o.to, e)), rt = unit(cross(f, [0, 0, 1])), up = cross(rt, f), t = Math.tan(o.fov*Math.PI/360), S = Math.max(w/16, h/9)*9/2;
    const P = p => { const v = sub(p, e), z = dot(v, f); return [w/2 + dot(v, rt)/z/t*S, h/2 - dot(v, up)/z/t*S]; }; const boxes = []; let out = '', tags = '';
    for (const l of w < 700 ? d.labels.slice(0, 4) : d.labels) {
      const p = P(l.a), q = l.b ? P(l.b) : [p[0], p[1]-34], c = l.b ? [(p[0]+q[0])/2, (p[1]+q[1])/2] : q, tw = l.text.length*(w < 700 ? 6.9 : 7.9) + 18, len = Math.hypot(q[0]-p[0], q[1]-p[1]) || 1, nx = -(q[1]-p[1])/len*7, ny = (q[0]-p[0])/len*7;
      let x = Math.min(Math.max(c[0]-tw/2, 6), w-tw-6), y = Math.min(Math.max(c[1]-14, 6), h-34), k = 0; while (boxes.some(b => x < b[0]+b[2]+6 && b[0] < x+tw+6 && Math.abs(y-b[1]) < 32) && k++ < 14) y += (k % 2 ? 1 : -1)*k*17; y = Math.min(Math.max(y, 6), h-34); boxes.push([x, y, tw]);
      out += `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>` + (l.b ? [p, q].map(m => `<line x1="${m[0]-nx}" y1="${m[1]-ny}" x2="${m[0]+nx}" y2="${m[1]+ny}"/>`).join('') : '') + (Math.abs(y+14-c[1]) > 20 ? `<line x1="${c[0]}" y1="${c[1]}" x2="${x+tw/2}" y2="${y+14}"/>` : '') ; tags += `<rect x="${x}" y="${y}" width="${tw}" height="28"/><text x="${x+tw/2}" y="${y+19.5}" text-anchor="middle">${l.text}</text>`;
    } svg.innerHTML = `<g class="under">${out}</g>${out}${tags}`;
  }
  const go = p => { pos = ((p % n)+n) % n; at = Math.round(pos) % n; stage.setAttribute('aria-valuenow', Math.round(at*360/n)); stage.setAttribute('aria-valuetext', Math.round(at*360/n)+' degrees'); all(); load(at, true); redraw(); };
  let x0 = null, p0; stage.addEventListener('pointerdown', e => { x0 = e.clientX; p0 = pos; stage.setPointerCapture(e.pointerId); }); stage.addEventListener('pointermove', e => { if (x0 !== null) go(p0 + (e.clientX-x0)/stage.clientWidth*n*.75); }); for (const k of ['pointerup', 'pointercancel']) stage.addEventListener(k, () => { x0 = null; });
  stage.addEventListener('keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1, PageDown: -6, PageUp: 6 }[e.key]; if (s) { e.preventDefault(); go(at+s); } else if (e.key === 'Home') { e.preventDefault(); go(0); } });
  sw.addEventListener('click', () => { show = !show; sw.setAttribute('aria-checked', show); draw(); });
  new IntersectionObserver((e, ob) => { if (e[0].isIntersecting) { ob.disconnect(); all(); } }, { rootMargin: '500px' }).observe(stage); new ResizeObserver(redraw).observe(stage); document.fonts?.ready.then(draw);
});
// large pictures
const box = document.querySelector('dialog'); if (box) {
  const list = [...document.querySelectorAll('.shots button')], im = box.querySelector('img'), cap = box.querySelector('.cap'); let i = 0;
  const open = k => { i = (k+list.length) % list.length; const b = list[i]; im.src = b.dataset.full; im.alt = b.querySelector('img').alt; cap.textContent = b.querySelector('span').textContent; };
  list.forEach((b, k) => b.addEventListener('click', () => { open(k); box.showModal(); })); box.querySelector('.prev').onclick = () => open(i-1); box.querySelector('.nxt').onclick = () => open(i+1); box.querySelector('.close').onclick = () => box.close();
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') open(i-1); if (e.key === 'ArrowRight') open(i+1); }); box.addEventListener('close', () => list[i].focus()); im.addEventListener('click', () => box.close());
}
// how many rays
const rays = document.querySelector('.rays input'); if (rays) { const P = [...document.querySelectorAll('.pics img')], out = document.querySelector('.rays output'), say = document.querySelector('.rays .say'); const set = () => { const k = +rays.value; P.forEach((p, j) => p.classList.toggle('on', j === k)); out.textContent = P[k].dataset.n; say.textContent = P[k].dataset.say; rays.setAttribute('aria-valuetext', P[k].dataset.n + ' rays per pixel'); }; rays.addEventListener('input', set); set(); }
