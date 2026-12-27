// V1.8 | Local Web Audio mix. All speech is made for this game and bundled;
// no microphone, speech recognition, network synthesizer or external audio.
import { radioSamples, radioSampleRate } from "./radio-voice.js";

const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
const point = (v,p) => {v.positionX.value=p.x;v.positionY.value=p.y;v.positionZ.value=p.z};
const ranges = ['grass','gravel','stone','wood','metal','water','snow'];
const lines = {
 join:['MERKEZ','Merkezden ekibe. Bağlantı kuruldu.'],
 lead:['EKİP','Birlikte ilerliyoruz. Tamam.'],
 claim:['MERKEZ','Bölge bizde.'],
 lost:['MERKEZ','Dikkat, bölgeyi kaybettik.'],
 medic:['DESTEK','Sağlık çantası burada.'],
 resupply:['DESTEK','İkmal hazır.'],
 warn:['EKİP','Dikkat, yakında bina çöktü!'],
 ack:['EKİP','Anlaşıldı. Tamam.'],
 victory:['MERKEZ','Görev tamamlandı. Elinize sağlık.'],
 defeat:['MERKEZ','Tur sona erdi. Bağlantı kesiliyor.']
};
export function init(au,cfg){
 const c=au.c, room=c.createGain();
 const field=au.field18={cfg, room, indoor:0, nextRoom:0, spatial:0, active3d:0,
   foot:'', chips:0, caption:'', voice:null, radioOpen:null, radioClose:null, blast:null, callAt:0, entered:false};
 // Send room reflections from effects only; the menu music and UI mix are unchanged.
 room.gain.value=0;
 const filter=c.createBiquadFilter();
 filter.type='lowpass';filter.frequency.value=5100;
 au.fx.connect(room);room.connect(filter);
 for (const [seconds,weight,side] of [[.024,.27,-.48],[.049,.20,.61],[.074,.12,-.17]]) {
   const tap=c.createDelay(.1), gain=c.createGain();
   tap.delayTime.value=seconds;gain.gain.value=weight;
   filter.connect(tap);tap.connect(gain);
   if(c.createStereoPanner){const pan=c.createStereoPanner();pan.pan.value=side;gain.connect(pan);pan.connect(au.lp)}
   else gain.connect(au.lp);
 }
 filter.connect(au.rv);
 // Decode the original 24 kHz signed PCM into Web Audio once, without a codec.
 for(const [name,base64] of Object.entries(radioSamples)){
   const bytes=atob(base64), b=c.createBuffer(1,bytes.length/2,radioSampleRate), a=b.getChannelData(0);
   for(let i=0;i<a.length;i++){
     const sample=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);
     a[i]=(sample<<16>>16)/32768;
   }
   au.b['sf18_'+name]=b;
 }
 au.b.sf18_static=au.buf(.15,(t,state)=>{
   const noise=Math.random()*2-1;
   state.v=(state.v||0)*.62+noise*.38;
   return (noise-state.v)*Math.exp(-t*22);
 });
 // Heel impact and toe release are offset rather than duplicating the old full step.
 const tick=(d,freq,decay,grit)=>au.buf(d,(t,state)=>{
   const n=Math.random()*2-1;state.v=(state.v||0)*.65+.35*n;
   return (Math.sin(t*6.283*freq)*Math.exp(-t*decay*1.4)+grit*state.v*Math.exp(-t*decay))*Math.min(1,t*500);
 });
 au.b.sf18_wood=tick(.19,183,23,.38);
 au.b.sf18_metal=tick(.23,780,14,.48);
 au.b.sf18_stone=tick(.13,235,33,1.2);
 au.b.sf18_sand=tick(.16,59,18,2.2);
 au.b.sf18_gravel=tick(.15,86,18,3.1);
 // A low reflection tail for distant explosions and collapsing scenery.
 au.b.sf18_rumble=au.buf(2.8,(t,o)=>{
   const n=Math.random()*2-1;
   o.x=(o.x||0)*.984+.016*n;o.y=(o.y||0)*.987+.013*o.x;
   return o.y*Math.min(1,t*10)*Math.exp(-t*1.7);
 });
 return field;
}

// Web Audio's listener and camera use the same right-handed coordinate frame.
// A bounded HRTF budget avoids a full set of convolvers during busy scenes.
function panner(au,p,hrtf){
 const node=au.c.createPanner();
 node.panningModel=hrtf?'HRTF':'equalpower';
 node.rolloffFactor=0; // use the original mix's authored per-event falloff
 node.distanceModel='inverse';
 point(node,p);return node;
}
function supported(au){
 return !!(au.field18?.cfg.sfSpatial!==false&&au.c?.createPanner&&au.c?.listener?.forwardX);
}
export function positionLoop(au,source){
 if(source&&supported(au))return panner(au,source,false);
 return au.c.createStereoPanner?au.c.createStereoPanner():au.c.createGain();
}
export function moveLoop(au,pan,source){
 if(!pan.positionX)return;
 const p=source&&supported(au)?source:au.L;
 point(pan,p);
}
function stopSpeech(f){
 for(const key of ['voice','radioOpen','radioClose']){
   if(f[key]){try{f[key].stop()}catch{}f[key]=null}
 }
}
function clearCaption(f){
 clearTimeout(f.timer);clearTimeout(f.reply);f.line?.remove();f.line=null;f.caption='';
}
export function mixChanged(au){
 const f=au.field18;
 if(!f)return;
 if(f.cfg.sfRadio===false)clearCaption(f);
 if(f.cfg.sfRadio===false||f.cfg.sfVoice===false||!au.vol)stopSpeech(f);
}
export function camera(game){
 const au=game.au,f=au.field18;if(!f)return;
 const {cam}=game.R,p=cam.position,c=au.c,l=c.listener;
 if(supported(au)){
   const m=cam.matrixWorld.elements;point(l,p);
   l.forwardX.value=-m[8];l.forwardY.value=-m[9];l.forwardZ.value=-m[10];
   l.upX.value=m[4];l.upY.value=m[5];l.upZ.value=m[6];
 }
 if(game.t<f.nextRoom)return;
 f.nextRoom=game.t+.16;
 // Avoid audio-mode changes on a single grazing wall. An overhead collider
 // plus lateral enclosure determines direct early echoes and diffuse tail.
 const w=game.w,top=w.ceil(p.x,p.z,p.y+.02,.07);
 let amount=0;
 if(top-p.y<11&&game.view==='play'&&!game.under){
   let sides=0;
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const h=w.ray(p.x,p.y,p.z,dx,0,dz,10);
     if(h?.col?.id!=null)sides++;
   }
   amount=(.13+sides*.20)*clamp(1-(top-p.y)/22,.48,1);
 }
 f.indoor=amount;f.room.gain.setTargetAtTime(amount,c.currentTime,.095);
}

export function positional(au,key,volume,opts){
 const f=au.field18,p=opts.p,c=au.c,q=au.L;
 const d=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
 if(!Number.isFinite(d)||d>(opts.max||260))return;
 const blast=key==='boom'||key==='collapse';
 const distance=clamp((d-15)/160,0,1);
 const ref=opts.ref||6,at=(opts.at||0)+(opts.delay===0?0:Math.min(1.2,d/343));
 const roll=ref/(ref+Math.max(0,d-1.5)*(opts.roll||.8));
 const src=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter();
 const delay=c.currentTime+at;
 src.buffer=au.b[key];src.playbackRate.value=(opts.r||1)*(1+(Math.random()-.5)*(opts.j??.06))*(blast?1-.22*distance:1);
 gain.gain.value=volume*roll;
 filter.type='lowpass';
 filter.frequency.value=Math.max(340,19000*Math.exp(-d/(opts.air||85))*(blast?1-.85*distance:1));
 src.connect(gain);gain.connect(filter);
 const hrtf=supported(au)&&f.active3d<9&&d<48;
 let out=filter;
 if(supported(au)&&d>.25){
   out=panner(au,p,hrtf);filter.connect(out);f.spatial++;if(hrtf)f.active3d++;
 }else if(c.createStereoPanner){
   out=c.createStereoPanner();
   out.pan.value=d>.5?clamp(((p.x-q.x)*q.rx+(p.z-q.z)*q.rz)/d,-.85,.85)*Math.min(1,d/4):0;
   filter.connect(out);
 }
 out.connect(au.fx);
 let send;
 if(opts.rev!==0){
   send=c.createGain();send.gain.value=(opts.rev??.16)+(blast?.28*distance:0);
   out.connect(send);send.connect(au.rv);
 }
 au.n++;
 src.onended=()=>{
   au.n--;if(hrtf&&d>.25)f.active3d--;src.disconnect();gain.disconnect();filter.disconnect();out.disconnect();send?.disconnect()
 };
 src.start(delay);
 if(blast){
   f.blast={distance:d,delay:at,cutoff:filter.frequency.value,rate:src.playbackRate.value};
   if(au.n<51&&distance>.1)au.play('sf18_rumble',volume*(.08+.55*distance),{p,ref:ref*1.36,max:opts.max,at:(opts.at||0)+.14+.16*distance,r:.94-.14*distance,rev:.28,air:235});
 }
 return src;
}

function surface(game,p,known){
 const w=game.w,h=w.height(p.x,p.z);
 if(known===5||h<-.05&&p.y<.06)return 'water';
 if(known===4)return 'metal';
 if(p.y>h+.07){
   const old=w.floorCol;
   const level=w.floor(p.x,p.z,p.y+.15,.14),col=w.floorCol;
   w.floorCol=old;
   if(col&&level>h+.05){
     const mat=w.pieces[col.id]?.parts[0]?.m;
     return mat===10||mat===15?'wood':mat===12||mat===13?'metal':'stone';
   }
 }
 if(known===3)return 'wood';
 const offset=(clamp(p.z+512|0,0,1023)*1024+clamp(p.x+512|0,0,1023))*8;
 let layer=0;
 for(let i=1;i<8;i++)if(w.splat[offset+i]>w.splat[offset+layer])layer=i;
 if(game.map.bio)return layer===2||layer===5||layer===7?'stone':'snow';
 return ['grass','grass','sand','gravel','gravel','stone','gravel','stone'][layer];
}
export function foot(game,known,volume,remote){
 const au=game.au,f=au.field18;if(!f||volume<=0)return;
 const p=remote||game.pl.p,name=surface(game,p,known);
 f.foot=name;const base=name==='sand'?0:ranges.indexOf(name);
 const opt={rev:.065,j:.19};if(remote){opt.p=p;opt.ref=4}
 au.play('st'+base,volume,opt);
 if(au.n>40)return;
 const layer='sf18_'+name;
 if(au.b[layer])au.play(layer,volume*.44,{...opt,at:.064,j:.14});
 if(!remote&&game.ui?.app?.weather?.current?.wet>.35&&['grass','gravel','stone','sand'].includes(name))
    au.play('st5',volume*.19,{...opt,at:.04,r:1.55});
}

export function radio(game,key,reply=false){
 const au=game.au,f=au.field18;
 if(!f||f.cfg.sfRadio===false||!lines[key])return;
 const end=key==='victory'||key==='defeat';
 if(!end&&((!reply&&game.t<f.callAt)||game.view!=='play'))return;
 if(key==='join'&&f.entered)key='lead';
 f.entered=true;f.callAt=game.t+(end?3:key==='medic'||key==='resupply'?13:6);
 const [sender,msg]=lines[key];
 clearCaption(f);stopSpeech(f);
 const line=document.createElement('div');line.setAttribute('role','status');line.id='sf18-radio';
 line.style.cssText='position:fixed;pointer-events:none;left:50%;bottom:17%;transform:translateX(-50%);padding:7px 13px;max-width:82vw;background:rgba(9,19,24,.83);border-left:3px solid #92e5de;color:#edf6f7;font:600 clamp(12px,1vw,17px)/1.35 Barlow,system-ui;letter-spacing:.02em;z-index:7;text-align:center;';
 const badge=document.createElement('b');
 badge.style.cssText='color:#92e5de;letter-spacing:.09em;font-size:.86em';
 badge.textContent=sender+'  /  ';line.append(badge,msg);document.body.append(line);
 f.caption=msg;f.line=line;f.timer=setTimeout(()=>clearCaption(f),3600);
 // One brief opening call and response. Changing maps, leaving, or a new
 // call clears the reply timer along with its matching subtitle.
 if(key==='join')f.reply=setTimeout(()=>{
   if(f.line===line&&game.me.alive&&!game.ui.block&&game.view==='play')radio(game,'ack',true);
 },3250);
 if(au.vol>0){
   const voice='sf18_'+key, start=.13;
   f.radioOpen=au.play('sf18_static',.17,{rev:0,j:0});
   if(f.cfg.sfVoice!==false)f.voice=au.play(voice,1.22,{rev:0,j:0,at:start});
   // Keep the radio squelch off the spoken onset and final consonants.
   f.radioClose=au.play('sf18_static',.10,{at:f.voice?start+au.b[voice].duration+.02:.26,rev:0,r:.78,j:0});
 }
}
export function reset(game){
 const f=game.au.field18;
 if(f){stopSpeech(f);clearCaption(f);f.nextRoom=0;f.indoor=0;f.entered=false;f.callAt=0;
   f.room.gain.setTargetAtTime(0,game.au.c.currentTime,.045)}
 for(const [obj,offset,r,g,b] of game._stained18?.reverse()||[])paint(obj,offset,r,g,b)
 game._stained18=null;
}

// Gameplay uses two deterioration bands for breakable scenery. Preserve the
// original destruction handler for collision, synchronization and base rubble.
export function damage(sim,p,amount,source){
 if(!(amount>0))return;
 const prior=p.hp/p.hp0;
 const scenery=p.kind==='wall'||p.kind==='cover'||p.kind==='prop'||p.kind==='roof';
 p.hp-=amount*(!scenery?1:prior<.30?1.28:prior<.66?1.10:1);
 if(p.hp<=0){sim.breakPiece(p,source);return}
 if(!scenery)return;
 const now=p.hp/p.hp0;
 if(prior>=.30&&now<.30)sim.all(['chip18',p.id,2]);
 else if(prior>=.66&&now<.66)sim.all(['chip18',p.id,1]);
}
function paint(mesh,offset,r,g,b){
 const data=mesh.I||mesh.aI.array;
 data[offset]=r;data[offset+1]=g;data[offset+2]=b;
 if(mesh.I)mesh.dirty=true;
 else mesh.aI.needsUpdate=true;
}
export function chip(game,id,stage){
 const p=game.w.pieces[id];if(!p||p.dead||!(stage===1||stage===2))return;
 const seed=p.parts[0];if(!seed)return;
 const list=game._stained18??(game._stained18=[]);
 // Attribute-only tint. Keep the initial RGB for the next round; W is the
 // material index. Do not mutate matrices or alter static collision bounds.
 for(const [mesh,k] of game.w3.map.get(id)||[]){
   const a=mesh.I||mesh.aI?.array;if(!a)continue;
   const offset=(mesh.perm?mesh.perm[k]:k)*4;
   const r=a[offset],g=a[offset+1],b=a[offset+2];
   list.push([mesh,offset,r,g,b]);
   const tint=stage===1?.81:.58;paint(mesh,offset,r*tint,g*tint,b*tint);
 }
 const f=game.au.field18;if(f)f.chips++;
 const q=game.R.cam.position,d=Math.hypot(seed.x-q.x,seed.y-q.y,seed.z-q.z);
 if(d>100)return;
 const fx=game.fx,wood=seed.m===10||seed.m===15;
 for(let i=0;i<stage+1;i++){
   fx.chunk(seed.x,seed.y,seed.z,[(Math.random()-.5)*2,.9+i*.4,(Math.random()-.5)*2],.055+.03*i,seed.m,seed.c);
 }
 fx.smoke(seed.x,seed.y,seed.z,{s0:.35,s1:.85+stage*.28,life:.7,c:wood?[.55,.42,.30]:[.71,.68,.62],a:.26,vy:.5,drag:2,g:-.15,soft:.7});
 game.au.play(wood?'imp3':'break',.16*stage,{p:seed,ref:6,max:55,r:.90+.2*stage});
}
