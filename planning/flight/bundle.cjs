// Run with esbuild and three installed, or point SURVEY_DEPS to their node_modules.
const path=require('node:path');
const modules=process.env.SURVEY_DEPS||path.resolve(__dirname,'../../node_modules');
for(const [src,dest] of [['view','survey'],['geo','overlay'],['interactive','explore']])require(require.resolve('esbuild',{paths:[modules]})).buildSync({
  entryPoints:[path.join(__dirname,src+'.js')],
  nodePaths:[modules],
  outfile:path.join(__dirname,dest+'.js'),
  minify:true,bundle:true,legalComments:'inline',target:'es2021',
  banner:{js:'/* Includes Three.js under MIT, see THREE-LICENSE.txt. */'}
});

// Keep adaptive playback local. Load this library only on a film visit.
const fs=require('node:fs');
const hls=path.join(modules,'hls.js');
const flight=path.resolve(__dirname,'../../docs/flight');
fs.copyFileSync(path.join(hls,'dist/hls.light.min.js'),path.join(flight,'hls-light-1.7.5.js'));
fs.copyFileSync(path.join(hls,'LICENSE'),path.join(flight,'HLS-LICENSE.txt'));
