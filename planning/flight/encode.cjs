// Package the original 60 Hz renders as aligned, byte-range HLS renditions.
// Each .mp4 is also a standalone fragmented MP4 with the complete stereo mix.
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const out=path.resolve('docs/flight/r06');
fs.mkdirSync(out,{recursive:true});
const ff=(...args)=>execFileSync('ffmpeg',['-loglevel','error','-y',...args.map(String)],{stdio:'inherit',cwd:out});
const tracks=[
 // Long edge, fps, target quality, rate ceiling in kbit/s.
 [1920,60,17,10100],[1280,60,19,3650],[1280,60,22,1580,true]
];
const only=process.argv.slice(2);
for(const orientation of ['wide','tall']){
 if(only.length&&!only.some(key=>key.startsWith(orientation)))continue;
 const tall=orientation==='tall',source=path.resolve('build/Jakarta-Night-Search-R06'+(tall?'-tall':'')+'.h264');
 const audio=path.resolve('docs/flight/radio.mp3');
 const playlist=['#EXTM3U','#EXT-X-VERSION:7','#EXT-X-INDEPENDENT-SEGMENTS'];
 for(const [long,fps,crf,rate,eco] of tracks){
   const short=long*9/16, w=tall?short:long,h=tall?long:short;
   const name=orientation+'-'+short+'p'+fps+(eco?'-eco':'');
   const match=!only.length||only.includes(name)||only.includes(orientation);
   if(match){
     console.log('Encoding',name);
     ff('-r',60,'-i',source,'-i',audio,'-map','0:v:0','-map','1:a:0',
        '-vf','fps='+fps+',scale='+w+':'+h+':flags=lanczos,setsar=1',
        '-c:v','libx264','-threads',6,'-preset',long===1920?'fast':'veryfast',
        // Allocate fewer bits to the opening cloud plate than the high-detail streets.
        '-x264-params',long===1920?'zones=0,59,q=34/60,119,q=32':'zones=0,59,q=36/60,119,q=33',
        '-crf',crf,'-maxrate',rate+'k','-bufsize',Math.round(rate*1.25)+'k',
        '-pix_fmt','yuv420p','-profile:v','high','-level:v','4.2',
        '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
        '-g',fps,'-keyint_min',fps,'-sc_threshold',0,'-flags','+cgop',
        '-c:a','aac','-b:a',eco?'128k':'192k','-ar',48000,
        '-f','hls','-hls_segment_type','fmp4','-hls_flags','single_file+independent_segments',
        '-hls_time',1,'-hls_list_size',0,'-hls_segment_filename',name+'.mp4',name+'.m3u8');
     if(long===1920)ff('-ss',.5,'-i',name+'.mp4','-frames:v',1,'-vf',"scale='min(960,iw)':-2",'-quality',88,orientation+'.webp');
   }
   const file=path.join(out,name+'.mp4');
   if(!fs.existsSync(file))continue;
   const size=fs.statSync(file).size;
   if(size>100000000)throw Error(name+' exceeds release budget');
   const list=fs.readFileSync(path.join(out,name+'.m3u8'),'utf8');
   const chunks=[...list.matchAll(/#EXTINF:([\d.]+),\s+#EXT-X-BYTERANGE:(\d+)@/g)];
   const secs=chunks.reduce((n,c)=>n+Number(c[1]),0);
   if(chunks.length!==63||Math.abs(secs-62.3)>.04)throw Error('Bad duration '+secs);
   const peak=Math.ceil(Math.max(...chunks.slice(0,-1).map(c=>8*Number(c[2])/Number(c[1])))),avg=Math.ceil(size*8/secs);
   playlist.push('#EXT-X-STREAM-INF:BANDWIDTH='+peak+',AVERAGE-BANDWIDTH='+avg+',RESOLUTION='+w+'x'+h+',FRAME-RATE='+fps+'.000,CODECS="avc1.64002a,mp4a.40.2"',name+'.m3u8');
   console.log(name,size,'bytes',secs.toFixed(2),'s',avg,peak)
 }
 if(playlist.length===9)fs.writeFileSync(path.join(out,orientation+'.m3u8'),playlist.join('\n')+'\n')
}
