// Keep the presentation clock and sound in the same file, including on mobile.
const {execFileSync:run}=require('node:child_process');
const root='build/journey/';
const attribution='Java in Focus by ODIE. Terrain Tiles via AWS. Map data © OpenStreetMap contributors (ODbL). Modified Sentinel-2 cloudless 2016 by EOX IT Services GmbH (CC BY 4.0, https://s2maps.eu/), modified Copernicus Sentinel data. Simulated lighting and exaggerated relief.';
for(const [view,width,height,rate,out] of [
 ['wide',3840,2160,48,'build/Java-in-Focus-Jakarta-Borobudur.mp4'],
 ['wide',1920,1080,10,'docs/flight/java-wide.mp4'],
 ['tall',1080,1920,9,'docs/flight/java-tall.mp4'],
 ['wide',1280,720,3.1,'docs/flight/java-wide-eco.mp4'],
 ['tall',720,1280,3.1,'docs/flight/java-tall-eco.mp4']
]){
 const enc=['-c:v','h264_nvenc','-preset','p5','-b:v',rate+'M','-maxrate',rate*1.25+'M','-bufsize',rate*2+'M','-g','60','-profile:v','high','-pix_fmt','yuv420p'];
 run('ffmpeg',['-v','error','-y','-r','60','-i',root+view+'.hevc','-i',root+'flight.wav',
   '-vf','scale='+width+':'+height+':flags=lanczos,setsar=1',...enc,
   '-c:a','aac','-b:a',rate>20?'256k':'160k','-metadata','title=Java in Focus | Jakarta to Borobudur',
   '-metadata','comment='+attribution,'-movflags','+faststart',out],{stdio:'inherit'});
 const streams=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',out])).streams;
 const [v,a]=streams;
 if(v.width!==width||v.height!==height||+v.nb_frames!==900||v.avg_frame_rate!=='60/1'||a.channels!==2||Math.abs(+a.duration-15)>.04)throw Error('Unexpected duration or format: '+out);
 console.log(out,v.width,v.height,v.nb_frames,a.duration);
}
