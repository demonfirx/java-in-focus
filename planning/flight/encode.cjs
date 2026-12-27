// One-second keyframes. Explicit 8K HEVC is separate from the AVC adaptation set.
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const out=path.resolve('docs/flight/r07');
fs.mkdirSync(out,{recursive:true});
function ff(...args){execFileSync('ffmpeg',['-loglevel','error','-y',...args.map(String)],{stdio:'inherit',cwd:out})}
const jobs=[
 ['8k','wide',4320,35000,'hvc1.1.6.L180.B0'],
 ['4k','wide',2160,23600,'avc1.640034'],
 ...['wide','tall'].flatMap(layout=>[[layout,layout,1080,11400,'avc1.64002a'],[layout,layout,720,4200,'avc1.64002a'],[layout,layout,720,1950,'avc1.64002a',true]])
];
const only=process.argv.slice(2);
const manifest={};
const header='#EXTM3U\n#EXT-X-VERSION:7\n#EXT-X-INDEPENDENT-SEGMENTS\n';
for(const [job,layout,res,rate,codec,eco] of jobs){
 const tall=layout==='tall', ultra=job==='8k',split=res>1080,fps=ultra?30:60;
 const h=tall?res*16/9:res,w=tall?res:res*16/9;
 const name=layout+'-'+res+'p'+fps+(eco?'-eco':'');
 const filename=out+'/'+name+'.m3u8';
 if(!only.length||only.includes(job)){
   const input=path.resolve('build/Jakarta-R07-'+(ultra?'8k.hevc':tall?'tall.hevc':'4k.hevc'));
   const audio=path.resolve('docs/flight/radio.mp3');
   console.log('Encoding',name);
   const size=['-vf','scale='+w+':'+h+':flags=lanczos,setsar=1'];
   const codecOpt=ultra?['-c:v','hevc_nvenc','-preset','p4','-profile:v','main','-tag:v','hvc1','-rc','vbr','-spatial-aq','1','-b:v',rate+'k','-level:v','6.0']:
     ['-c:v','libx264','-threads',8,'-preset',split?'veryfast':'fast','-crf',eco?21:res===720?18:16,'-profile:v','high','-level:v',split?'5.2':'4.2',
       '-x264-params',res>=1080?'zones=0,59,q=34/60,119,q=32':'zones=0,59,q=36/60,119,q=33'];
   const segments=split?['-hls_fmp4_init_filename',name+'-init.mp4','-hls_segment_filename',name+'-%02d.m4s']:
     ['-hls_segment_filename',name+'.mp4'];
   ff('-r',fps,'-i',input,'-i',audio,'-map','0:v:0','-map','1:a:0',...(split?[]:size),
     ...codecOpt,'-maxrate',rate+'k','-bufsize',Math.round(rate*1.12)+'k',
     '-pix_fmt','yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
     '-g',fps,'-keyint_min',fps,'-sc_threshold',0,'-flags','+cgop','-c:a','aac','-b:a',eco?'128k':'192k','-ar',48000,
     '-f','hls','-hls_segment_type','fmp4','-hls_flags',(split?'':'single_file+')+'independent_segments',
     '-hls_time',1,'-hls_list_size',0,...segments,name+'.m3u8');
   if(res===1080)ff('-ss',.5,'-i',name+'.mp4','-frames:v',1,'-vf',"scale='min(960,iw)':-2",'-quality',88,layout+'.webp')
 }
 if(!fs.existsSync(filename))continue;
 const chunks=[...fs.readFileSync(filename,'utf8').matchAll(/#EXTINF:([\d.]+),\s+(?:#EXT-X-BYTERANGE:(\d+)@\d+\s+)?([^\s]+)/g)];
 const duration=chunks.reduce((n,c)=>n+Number(c[1]),0);
 if(Math.abs(duration-62.3)>.05||chunks.length!==63)throw Error(name+' duration: '+duration);
 const sizes=chunks.map(c=>c[2]?Number(c[2]):fs.statSync(out+'/'+c[3]).size);
 const sum=sizes.reduce((n,s)=>n+s,0);
 if(!split&&sum>=100000000)throw Error('single-file release budget');
 const peak=Math.max(...sizes.slice(0,-1))*8,avg=Math.ceil(8*sum/duration);
 const key=ultra?'cinema':layout;
 console.log(key,name,sum,peak,avg);
 manifest[key]=(manifest[key]||header)+'#EXT-X-STREAM-INF:BANDWIDTH='+peak+',AVERAGE-BANDWIDTH='+avg+',RESOLUTION='+w+'x'+h+',FRAME-RATE='+fps+'.000,CODECS="'+codec+',mp4a.40.2"\n'+name+'.m3u8\n'
}
for(const [key,m] of Object.entries(manifest)){
 fs.writeFileSync(out+'/'+key+'.m3u8',m)
}
