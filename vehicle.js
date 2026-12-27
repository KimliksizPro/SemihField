import {drawVehicleFace} from "./vehicle-face.js";
/* SemihField V1.7 · arcade vehicle simulation. Axes: +Z nose, +X driver's left. */
const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const lerp = (a,b,m) => a+(b-a)*m;
const ease = (k,dt) => 1-Math.exp(-k*dt);
const unit = n => clamp(n,0,1);
const wrap = a => Math.atan2(sin(a),cos(a));
const pristine = Object.freeze([1,1,1,1]);

// Order is part of the vehicle snapshot contract: hull, propulsion, left, right.
const profiles = {
  jeep: {label:"KEÇİ / 4×4", zones:["GÖVDE","MOTOR","SOL TEKER","SAĞ TEKER"], engine:1, contact:[.395,.112,.078], eye:[.447,1.53,-.085], panel:[.428,1.291,.485,.494,.205,-.40], red:6600},
  tank: {label:"BOĞA / PALETLİ", zones:["ZIRH","MOTOR","SOL PALET","SAĞ PALET"], engine:-1, contact:[.345,.074,.051], eye:[.09,2.76,.2], panel:[0,-.255,-.69,.63,.242,0], red:2700},
  heli: {label:"KIRLANGIÇ / UÇUŞ", zones:["KABİN","ROTOR","SOL KIZAK","SAĞ KIZAK"], engine:0, eye:[.34,1.625,1.53], panel:[.34,1.417,2.10,.605,.235,-.40], red:430},
  boat: {label:"MARTI / BOT", zones:["GÖVDE","PERVANE","SOL BORDA","SAĞ BORDA"], engine:-1, eye:[0,1.57,-.89], panel:[0,1.371,-.395,.435,.185,-.42], red:6800},
  motor: {label:"TİPİ / KAR", zones:["GÖVDE","MOTOR","SOL KIZAK","SAĞ KIZAK"], engine:1, contact:[.148,.13,.086], eye:[0,1.55,-.255], panel:[0,1.32,.298,.352,.165,-.42], red:8100},
};
export const eye = v => profiles[v.type].eye;
export const parts = v => v.parts || pristine;

export function zoneAt(v, def, x,y,z) {
  const p=profiles[v.type], dx=x-v.x, dz=z-v.z;
  const lx=dx*cos(v.yaw)-dz*sin(v.yaw), lz=dx*sin(v.yaw)+dz*cos(v.yaw), ly=y-v.y;
  if (v.type==="heli" && ly>1.84) return 1;
  if (v.type==="heli" && ly<.53 && Math.abs(lx)>def.hw*.46) return lx>0?2:3;
  if (v.type!=="heli" && Math.abs(lx)>def.hw*(v.type==="tank"?.61:.65) && (ly<def.h*.6||v.type==="boat")) return lx>0?2:3;
  return p.engine && lz*p.engine>def.hl*(v.type==="boat"?.42:.28)?1:0;
}

export function mark(v, maxHP, amount, zone) {
  const p=v.parts ||= pristine.slice();
  zone=Number.isInteger(zone)&&zone>=0&&zone<4?zone:0;
  p[zone]=unit(p[zone]-amount/(maxHP*[.88,.43,.35,.35][zone]));
}
export function repair(v,maxHP,amount) {
  if (!v.parts) return false;
  let repaired=false;
  for (let k=0;k<4;k++) {
    repaired ||= v.parts[k]<1;
    v.parts[k]=unit(v.parts[k]+amount/maxHP*1.55);
  }
  return repaired;
}
export const damaged = v => parts(v).some(n=>n<.999);
export function snapshot(v) { return damaged(v)?v.parts.map(n=>Math.round(n*100)):null; }
export function receive(packed) {
  return Array.isArray(packed)&&packed.length===4&&packed.every(Number.isFinite)?packed.map(n=>unit(n*.01)):null;
}
export function crashZone(v) {
  if (v.type==="heli") return v.vy< -Math.hypot(v.vx,v.vz)?(v.roll<0?2:3):0;
  const f=v.vx*sin(v.yaw)+v.vz*cos(v.yaw), s=v.vx*cos(v.yaw)-v.vz*sin(v.yaw);
  if (Math.abs(s)>Math.abs(f)*.78 && Math.abs(s)>1) return s>0?2:3;
  return f*profiles[v.type].engine>2?1:0;
}
export function mobility(v) {
  const p=parts(v), running=(p[2]+p[3])*.5;
  return (v.type==="heli"?lerp(.52,1,p[1]):lerp(.38,1,p[1]))*lerp(.69,1,running);
}
export function steering(v) {
  const p=parts(v);
  return v.type==="heli"?lerp(.60,1,p[1]):lerp(.46,1,(p[2]+p[3])*.5);
}
export function drift(v,speed) {
  const p=parts(v);
  return (p[3]-p[2])*unit(Math.abs(speed)*.13)*Math.sign(speed)*.24;
}

export function groundRide(v,w,model,dt,dist) {
  const dims=profiles[v.type].contact;
  if (!dims || model.far?.on || !model.g.visible || dist>66 || dt<=0) return;
  const [neutral,down,up]=dims;
  const glide=v.type==="motor", tank=v.type==="tank";
  const settling=ease(tank?16:glide?12:17,dt), p=parts(v);
  model.rideTime=(model.rideTime||0)-dt;
  const sample=model.rideTime<=0;
  if(sample)model.rideTime+=dist<14?.028:.054;
  const c=cos(v.yaw),s=sin(v.yaw),sy=sin(v.pitch),sr=sin(v.roll);
  for (let j=0;j<model.W.length;j++) {
    const r=model.W[j], x=r.h.position.x, z=r.h.position.z;
    if(sample||r.rideTarget===undefined){
      const u=v.x+c*x+s*z, k=v.z-s*x+c*z;
      const base=v.y+r.y-sy*z+sr*x, isEnd=tank&&(j%8>=6);
      const hi=Math.max(v.y+1.05,base+.24);
      const hit=w.floor(u,k,hi,.12);
      const compression=v.loc?.gr!==false?clamp(hit+neutral-base,-down,up):-down;
      const wear=v.dead?0:(1-p[x>0?2:3])*(tank?.018:glide?.032:.034);
      r.rideTarget=r.y+(compression-wear)*(isEnd?.38:1);
      if(glide){
        // Each ski banks and follows the contact surface; it does not spin.
        const toe=w.floor(u+s*.45,k+c*.45,hi,.12), heel=w.floor(u-s*.35,k-c*.35,hi,.12);
        r.skiTarget=clamp(-Math.atan2(toe-heel,.80)-v.pitch,-.23,.23);
      }
    }
    r.h.position.y=lerp(r.h.position.y,r.rideTarget,settling);
    if(glide)r.m.rotation.x=lerp(r.m.rotation.x,r.skiTarget,settling);
  }
}
export function wheelSpin(r,model,v,dt) {
  if (v.type==="motor") return;
  if (v.type==="tank") r.turn=wrap((r.turn||0)-r.h.position.x*(v.loc?.yr||v.v17YawRate||0)*dt/model.D.wr);
  r.m.rotation.x=model.sp+(r.turn||0);
}

export function airTarget(n,t,e,ground,s) {
  const h=n.y-ground, thrust=t.up||0, on=h<.12, cap=mobility(n), p=parts(n), turn=steering(n);
  // Control effort, not a new key binding: hold neutral to auto-level and damp drift.
  n.rot=lerp(n.rot||0,1,ease(on?1.43:1.07,e));
  const lift=unit((n.rot-.52)/.39), speed=Math.hypot(n.vx,n.vz), carry=unit(speed/s.max);
  const pitch=on?0:(t.thr||0)*lerp(.39,.27,carry)*turn;
  const desiredYaw=clamp(wrap((t.yaw??n.yaw)-n.yaw)*1.8,-s.turn,s.turn)*turn;
  n.yr=lerp(n.yr||0,on?0:desiredYaw,ease(3.4,e));
  const bank=on?0:clamp(-(t.steer||0)*.4-n.yr*carry*.24,-.56,.56)*turn;
  n.yaw=wrap(n.yaw+n.yr*e);
  n.pitch=lerp(n.pitch,pitch,ease(t.thr?2.4:2.9,e));
  n.roll=lerp(n.roll,bank,ease(t.steer?2.55:2.9,e));
  const sx=sin(n.yaw), cz=cos(n.yaw), force=26*lift*cap;
  n.vx+=(sx*sin(n.pitch)-cz*sin(n.roll))*force*e;
  n.vz+=(cz*sin(n.pitch)+sx*sin(n.roll))*force*e;
  const drag=Math.exp(-e*((!t.thr&&!t.steer?1.03:.29)+carry*.34+(on?2.6:0)));
  n.vx*=drag; n.vz*=drag;
  const max=s.max*cap, now=Math.hypot(n.vx,n.vz);
  if (now>max) { n.vx*=max/now; n.vz*=max/now; }
  const sink=(1-lift)*4.2+Math.max(0,.56-p[1])*3;
  let vy=thrust*(thrust>0?9.9*cap:8.2)*lift-sink;
  if (thrust<0&&lift>.85&&h<5&&speed<12) vy=Math.max(vy,-1.4-1.4*Math.max(0,h));
  // Blend the soft ceiling before reaching it and leave descent fully responsive.
  if(vy>0) vy*=unit((165-n.y)/13);
  n.vy=lerp(n.vy||0,vy,ease(thrust<0&&h<5?5.8:thrust?2.55:3.3,e));
  n.x+=n.vx*e; n.z+=n.vz*e; n.y+=n.vy*e; n.fs=n.vx*sx+n.vz*cz;
}

export function chase(game,v,origin,dt) {
  if (v.type!=="heli") return;
  const s=game._vehicleChase ??= {x:0,z:0,y:0,id:0};
  const reset=game.cj||s.id!==v.id;
  s.id=v.id;
  const k=reset?1:ease(3.8,dt), focus=1-game.ads*.72;
  s.x=lerp(s.x,clamp(v.vx*.069,-2.2,2.2),k);
  s.z=lerp(s.z,clamp(v.vz*.069,-2.2,2.2),k);
  s.y=lerp(s.y,clamp(v.vy*.125,-.65,1.05),k);
  origin.x+=s.x*focus; origin.z+=s.z*focus; origin.y+=s.y*focus;
}

// Keeps inputs and projectile direction on the original controls. Small visual roll/eye
// inertia shares the in-game camera shake setting and drops away when actually aiming.
export function viewMotion(game,v,dt,first) {
  const s=game._rideView ??= {id:0,x:0,y:0,roll:0,speed:0,vy:0};
  const loc=v.loc||v, speed=Math.hypot(v.vx,v.vz);
  if(game.cj||s.id!==v.id) Object.assign(s,{id:v.id,x:0,y:0,roll:0,speed,vy:v.vy||0});
  const bv=game.cfg.bob??1, isAir=v.type==="heli", track=v.type==="tank";
  const accel=clamp((loc.acl??((speed-s.speed)/Math.max(dt,.001))),-18,18);
  const heave=clamp(((v.vy||0)-s.vy)/Math.max(dt,.001),-30,30);
  const scale=bv*(1-.86*game.ads), wear=1-parts(v)[1];
  const rumble=sin(game.t*(isAir?33:22)+v.id)*wear*.004;
  s.x=lerp(s.x,-clamp((loc.yr||0)*speed*.0039,-.046,.046),ease(9,dt));
  s.y=lerp(s.y,-heave*(isAir?.0015:track?.0024:.0028),ease(11,dt));
  s.roll=lerp(s.roll,-v.roll*(first?isAir?.61:.54:isAir?.18:.13),ease(isAir?8:12,dt));
  s.speed=speed;s.vy=v.vy||0;
  return {x:first?s.x*scale:0,y:first?(s.y+rumble)*scale:0,z:first?clamp(accel*.002,-.032,.036)*scale:0,
     roll:s.roll*scale, pitch:first?clamp(accel*.0018,-.033,.033)*scale:0};
}
export function metrics(game,v,def) {
  const p=profiles[v.type], speed=Math.round(3.6*Math.hypot(v.vx,v.vz));
  const helicopter=v.type==="heli", local=v.loc||v;
  const engine=v.engine??.66;
  let rpm=p.red*clamp((engine-.45)/1.23,.12,1.04)*lerp(.66,1,parts(v)[1]);
  if(helicopter) rpm=p.red*unit(v.rot||0);
  const hp=parts(v);
  const urgent=hp.indexOf(Math.min(...hp));
  return {speed, rpm:Math.round(rpm/(helicopter?1:10))*(helicopter?1:10), red:p.red, label:p.label, zones:p.zones, hp,
    heli:helicopter, top:Math.round(def.max*3.6), alarm:hp[urgent]<.72?p.zones[urgent]:"",
    gear:helicopter?Math.round((v.rot||0)*100)+"%":speed<1?"N":v.fs<-.1?"R":v.driveGear?"D"+v.driveGear:"D",
    secondary:helicopter?Math.round(Math.max(0,v.y-game.w.floor(v.x,v.z,v.y+.2,.6)))+" m YER":local.braking?"FREN":local.slip>.58?"KAYMA":local.surface||"HAZIR"};
}

const tune=new WeakMap();
function instrument(c,x,y,r,value,max,caption,unitText,warning) {
  c.fillStyle="#050d0f"; c.strokeStyle="#405051"; c.lineWidth=3;
  c.beginPath();c.arc(x,y,r+.5,0,PI*2);c.fill();c.stroke();
  const a0=.73*PI, spread=1.54*PI, a=a0+unit(value/max)*spread;
  c.lineCap="round";
  function stripe(p,q,w,color) { c.strokeStyle=color;c.lineWidth=w;c.beginPath(); c.arc(x,y,r-8,a0+p*spread,a0+q*spread);c.stroke(); }
  stripe(0,1,3,"#243538");stripe(0,unit(value/max),4,warning?"#fa9c53":"#8acfbe");
  if (caption!=="HIZ") stripe(.89,1,3,"#bc6345");
  for(let j=0;j<=12;j++) {
    const b=a0+spread*j/12,s=j%3?4:8;
    c.strokeStyle=j>10?"#cb7c5b":"#789693";c.lineWidth=j%3?1.5:2.5;
    c.beginPath();c.moveTo(x+cos(b)*(r-14),y+sin(b)*(r-14));c.lineTo(x+cos(b)*(r-14-s),y+sin(b)*(r-14-s));c.stroke();
  }
  c.strokeStyle="#ede3a8";c.lineWidth=3;
  c.beginPath();c.moveTo(x-cos(a)*8,y-sin(a)*8);c.lineTo(x+cos(a)*(r-19),y+sin(a)*(r-19));c.stroke();
  c.fillStyle="#91a49a";c.beginPath();c.arc(x,y,4,0,PI*2);c.fill();
  function text(t,h,sz,color,weight=700){c.fillStyle=color;c.font=weight+" "+sz+"px monospace";c.textAlign="center";c.fillText(t,x,y+h);}
  text(caption,-18,12,"#a6c7c0",600);text(value,38,23,"#f4f0d2");text(unitText,54,10,"#a6c7c0",600);
}
function face(c,d) {
  const g=c.createLinearGradient(0,0,0,224);
  g.addColorStop(0,"#252f32"); g.addColorStop(1,"#11171a");
  c.fillStyle=g;c.fillRect(0,0,512,224);
  c.strokeStyle="#627674";c.lineWidth=3;c.strokeRect(6,6,500,212);
  c.fillStyle="#101a1b";c.fillRect(14,15,484,24);c.fillRect(14,192,484,17);
  c.font="bold 14px monospace";c.fillStyle="#b4ccc3";c.textAlign="center";c.fillText(d.label,256,32);
  instrument(c,105,114,64,d.speed,d.top,"HIZ","km/sa",false);
  instrument(c,407,114,64,d.rpm,d.red,d.heli?"ROTOR":"DEVİR","dev/dk",d.rpm>d.red*.89);
  c.fillStyle="#090f11";c.fillRect(191,53,130,125);
  c.strokeStyle=d.alarm?"#bc6d46":"#405957";c.lineWidth=3;c.strokeRect(191,53,130,125);
  c.font="bold 36px monospace";c.fillStyle="#efe1a9";c.fillText(d.gear,256,95);
  c.font="bold 14px monospace";c.fillStyle="#8bd0bf";c.fillText(d.secondary,256,118);
  for(let j=0;j<4;j++){
    const x=204+j*28;
    c.fillStyle="#263737";c.fillRect(x,130,20,7);
    c.fillStyle=d.hp[j]<.4?"#e67b56":d.hp[j]<.73?"#dba760":"#85c4ae";
    c.fillRect(x,130,20*d.hp[j],7);
  }
  c.font="bold 11px monospace";c.fillStyle=d.alarm?"#f1ad78":"#8cbab0";
  c.fillText(d.alarm||"SİSTEM HAZIR",256,159);
  c.font="10px monospace";c.fillStyle="#89a19b";c.fillText(d.heli?"UÇUŞ KONTROLÜ  /  SF-17":"SÜRÜŞ KONTROLÜ  /  SF-17",256,204);
}
export function cockpit(game,v,dt,kit) {
  let state=tune.get(game);
  if (!v) { if(state?.mesh.visible){state.mesh.visible=false;document.body.classList.remove("cockpit17");}return; }
  if(!state?.mesh.visible)document.body.classList.add("cockpit17");
  if (!state) {
    const canvas=document.createElement("canvas"); canvas.width=512;canvas.height=224;
    const tex=new kit.Texture(canvas);tex.colorSpace=kit.srgb;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=kit.linear;
    const geo=new kit.Plane(1,1), mat=new kit.Basic({map:tex,toneMapped:false,alphaTest:.14});
    const mesh=new kit.Mesh(geo,mat);mesh.name="vehicle-instruments";
    state={mesh,tex,c:canvas.getContext("2d"),step:0,id:0,key:""};tune.set(game,state);
  }
  const mesh=state.mesh, tank=v.type==="tank";
  const cameraLocal=tank&&game.R.cam.parent, parent=tank?(cameraLocal?game.R.cam:game.R.scene):v.m.b;
  if(mesh.parent!==parent)parent.add(mesh);
  const air=v.type==="heli";
  const [x,y,z,width,height,tilt]=profiles[v.type].panel;
  // Park the tank's binnacle below the glass, with its plinth continuing to the lower edge.
  // The helicopter face is attached to the forward cabin and moves with the aircraft.
  const half=tank?Math.abs(z)*Math.tan(game.R.cam.fov*PI/360):0;
  mesh.position.set(x,tank?-half*.715:air?y-.057:y,air?z+.032:z);
  mesh.rotation.set(0,tank?0:PI,0);mesh.rotateX(tank?-.075:air?-.31:tilt);
  mesh.scale.set(tank?half*1.49:air?width*.93:width,tank?half*.51:air?height*.81:height,1);
  mesh.visible=true;
  if(tank && !cameraLocal) {
    // Game camera isn't attached to the scene graph. Use its world transform directly.
    mesh.position.applyQuaternion(game.R.cam.quaternion).add(game.R.cam.position);
    mesh.quaternion.premultiply(game.R.cam.quaternion);
  }
  state.step-=dt;
  if (state.id!==v.id) { state.id=v.id;state.step=0; }
  if(state.step>0)return;
  state.step=.055;
  const d=metrics(game,v,kit.def[v.type]);
  if(air){
    d.agl=Math.round(Math.max(0,v.y-game.w.floor(v.x,v.z,v.y+.2,.6)));
    d.rotor=Math.round(unit(v.rot||0)*100);
    d.climb=v.vy||0;
  }
  const key=v.type+JSON.stringify(d);
  if(key!==state.key){
    if(tank||air)drawVehicleFace(state.c,v.type,d);else face(state.c,d);
    state.tex.needsUpdate=true;state.key=key;
  }
}
export function removeCockpit(game) {
  const s=tune.get(game);if(!s)return;
  document.body.classList.remove("cockpit17");
  s.mesh.removeFromParent();s.mesh.geometry.dispose();s.mesh.material.dispose();s.tex.dispose();tune.delete(game);
}

export function damageAudio(v, rate, t) {
  const damage=1-parts(v)[1];
  const surge=sin(t*(v.type==="heli"?8:13)+v.id)*sin(t*4.7)*damage;
  return [clamp(rate*(1-damage*.28+surge*.14),.33,2.4),1-damage*.25+surge*.19];
}
export function damageFx(game,v,def,dist,rng,Vec) {
  const p=parts(v), slot=p.indexOf(Math.min(...p)), fail=1-p[slot];
  if(fail<.28||dist>130||v.dead)return;
  const pos=v.m.D.smoke;
  const x=slot<=1?pos[0]:Math.sign(2.5-slot)*def.hw*.83;
  const y=slot<=1?pos[1]:v.type==="boat"?.47:.31;
  const z=slot<=1?pos[2]:v.type==="motor"?1.04:0;
  const o=v.m.g.localToWorld(new Vec(x,y,z));
  if(slot===1 || (slot===0&&fail>.60)) game.fx.smoke(o.x,o.y,o.z,{
    s0:.22,s1:lerp(1.05,2.03,fail),life:lerp(.77,1.63,fail),a:fail*.32,c:[.20,.22,.22],vy:1.12,vx:v.vx*.24,vz:v.vz*.24,soft:.8});
  if(fail>.52&&rng()<(slot<=1?.21:.18)*(fail+.2)) game.fx.spark(o.x,o.y,o.z,slot<=1?3:2,6,[1,.72,.38],7);
}
