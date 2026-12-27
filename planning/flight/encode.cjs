// Prepare the two orientations and their low-bandwidth variants from render-film.cjs.
// The voice, score and effects come from the existing site mix.
const {execFileSync}=require('node:child_process');
const encode=(...args)=>execFileSync('ffmpeg',['-loglevel','error','-y',...args.map(String)],{stdio:'inherit'});
for(const tall of [false,true]){
  const target='docs/flight/jakarta-r05-'+(tall?'tall':'wide');
  const stream='build/Jakarta-Night-Search-R05'+(tall?'-tall':'')+'.h264';
  for(const lite of [false,true]){
    encode('-r',30,'-i',stream,'-i','docs/flight/radio.mp3','-map','0:v:0','-map','1:a:0',
      ...(lite?['-vf','scale='+(tall?480:1024)+':-2']:[]),
      '-c:v','libx264','-threads',lite?5:7,'-preset',lite?'veryfast':'fast','-crf',lite?22:20,
      '-maxrate',lite?'1300k':'4200k','-bufsize',lite?'1200k':'4000k','-pix_fmt','yuv420p',
      '-g',30,...(lite?[]:['-sc_threshold',0]),'-movflags','+faststart','-c:a','aac',
      '-b:a',lite?'128k':'192k',target+(lite?'-lite':'')+'.mp4')
  }
  encode('-ss',.5,'-i',target+'.mp4','-frames:v',1,'-vf',"scale='min(960,iw)':-2",'-quality',79,target+'.webp')
}
