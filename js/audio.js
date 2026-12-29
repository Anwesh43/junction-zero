import { P } from './player.js';
import { rand, clamp } from './utils.js';

export let AC=null, master=null, noiseBuf=null; export const audio={muted:false};
export function initAudio(){ if(AC) return; AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=.55; master.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // ambient wind
  const src=AC.createBufferSource();src.buffer=noiseBuf;src.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;const gg=AC.createGain();gg.gain.value=.11;
  const lfo=AC.createOscillator();lfo.frequency.value=.07;const lg=AC.createGain();lg.gain.value=180;lfo.connect(lg);lg.connect(lp.frequency);lfo.start();
  src.connect(lp);lp.connect(gg);gg.connect(master);src.start(); }
export function env(g,t,a,peak,dec){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+dec);}
export function noise(t,dur,type,freq,q,peak,pan=0,dest=master){const s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=AC.createGain();env(g,t,.003,peak,dur);let n=g;if(pan){const p=AC.createStereoPanner();p.pan.value=pan;g.connect(p);n=p;}s.connect(f);f.connect(g);n.connect(dest);s.start(t,rand(0,.5));s.stop(t+dur+.05);return f;}
export function tone(t,type,f0,f1,dur,peak,pan=0){const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);const g=AC.createGain();env(g,t,.005,peak,dur);let n=g;if(pan){const p=AC.createStereoPanner();p.pan.value=pan;g.connect(p);n=p;}o.connect(g);n.connect(master);o.start(t);o.stop(t+dur+.05);}
export const sfx={
  shot(w){if(!AC||audio.muted)return;const t=AC.currentTime;const P={pistol:[1800,.12,.5,180],smg:[2400,.08,.35,220],shotgun:[900,.32,.9,90],rifle:[1500,.16,.6,140],lmg:[1300,.13,.5,120]}[w];
    const k=1.8; // gunshots louder over the music
    noise(t,P[1],'lowpass',P[0],.7,P[2]*k);tone(t,'sine',P[3],40,P[1]*1.2,P[2]*.9*k);noise(t+.02,P[1]*2.5,'bandpass',600,1,P[2]*.15*k);},
  click(){if(!AC||audio.muted)return;const t=AC.currentTime;tone(t,'square',1600,900,.03,.08);},
  reload(){if(!AC||audio.muted)return;const t=AC.currentTime;tone(t,'square',700,500,.04,.1);tone(t+.25,'square',900,1200,.05,.12);},
  hit(head){if(!AC||audio.muted)return;const t=AC.currentTime;noise(t,.08,'bandpass',head?2200:900,2,.35);if(head)tone(t,'triangle',1800,2400,.06,.12);},
  hurt(){if(!AC||audio.muted)return;const t=AC.currentTime;tone(t,'sine',140,50,.25,.6);noise(t,.2,'lowpass',500,1,.4);},
  groan(pan,vol,deep=1){if(!AC||audio.muted||vol<.02)return;const t=AC.currentTime;const o=AC.createOscillator();o.type='sawtooth';const f=rand(70,120)/deep;o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*rand(.6,.85),t+.9);
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=rand(400,700);lp.Q.value=6;const g=AC.createGain();env(g,t,.15,.22*vol,.9);const p=AC.createStereoPanner();p.pan.value=clamp(pan,-1,1);
    o.connect(lp);lp.connect(g);g.connect(p);p.connect(master);o.start(t);o.stop(t+1.2);},
  pickup(){if(!AC||audio.muted)return;const t=AC.currentTime;[660,880,1320].forEach((f,i)=>tone(t+i*.07,'triangle',f,f,.15,.18));},
  power(){if(!AC||audio.muted)return;const t=AC.currentTime;[330,440,660,880].forEach((f,i)=>tone(t+i*.06,'sawtooth',f,f*1.02,.2,.09));},
  level(){if(!AC||audio.muted)return;const t=AC.currentTime;[220,277,330,440].forEach((f,i)=>tone(t+i*.12,'sawtooth',f,f,.5,.08));noise(t,1.2,'lowpass',200,1,.4);},
  clear(){if(!AC||audio.muted)return;const t=AC.currentTime;[523,659,784,1046].forEach((f,i)=>tone(t+i*.1,'triangle',f,f,.35,.15));},
  dash(){if(!AC||audio.muted)return;const t=AC.currentTime;noise(t,.18,'highpass',1500,1,.18);},
  die(){if(!AC||audio.muted)return;const t=AC.currentTime;tone(t,'sawtooth',200,30,1.5,.3);noise(t,1.5,'lowpass',300,1,.4);},
};

export function toggleMute(){audio.muted=!audio.muted;if(master)master.gain.value=audio.muted?0:.55;music.muted=audio.muted;return audio.muted;}

// ---- background music (assets/music.mp3, generated with ElevenLabs Music) ----
const music = new Audio('assets/music.mp3');
music.loop = true; music.volume = 0.15; music.preload = 'auto';
export function playMusic() { music.muted = audio.muted; music.play().catch(() => {}); }
export function setMusicDucked(d) { music.volume = d ? 0.06 : 0.15; }
