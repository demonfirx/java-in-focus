// Absolute cue times keep the sound edit, chapter jumps and stills in step.
import cues from './cues.json';
import {U} from './studio.js';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export function impulse(times,t,tail){
  const dt=t-times.findLast(at=>at<=t);
  return dt<tail ? (1-dt/tail)**2 : 0
}
export function accents(t){
  const enabled=!reduced.matches;
  U.flash.value=0;
  U.echo.value.set(-1,-1,-1,-1);
  U.contact.value=0;
  if(!enabled)return;
  const storm=t-cues.storm.findLast(at=>at<=t);
  if(storm<.72)U.flash.value=.23*Math.exp(-storm*6.2);
  const ripple=at=>t<at||t-at>.51?-1:(t-at)/.51;
  const scan=(list,duration)=>{
    const age=t-list.findLast(at=>at<=t);
    return age<duration?age/duration:-1;
  };
  U.echo.value.set(ripple(cues.puddle[0]),ripple(cues.puddle[1]),
                   scan(cues.glass,.51),scan(cues.carriage,.35));
  U.contact.value=impulse(cues.power,t,.29);
}
export function locator(t){
  if(reduced.matches)return 0;
  return Math.max(impulse(cues.puddle,t,.32),impulse(cues.glass,t,.46),
    impulse(cues.carriage,t,.32),impulse(cues.tunnel,t,.48),impulse(cues.logo,t,.49))
}
