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
