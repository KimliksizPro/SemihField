// SemihField V2.0.3. Game-camera preferences and a small driver's readout.
const MODES=Object.freeze(["Takip","Kokpit","Yüksek takip"]);
const state=new WeakMap();
const enrolled=g=>g.me?.seat===0;
const close=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const integer=n=>Math.round(Number.isFinite(n)?n:0);
const activeMode=g=>enrolled(g)&&g.tp&&(g.driveCamera===2)?2:g.tp?0:1;
const fmt=(n,places)=>Number.isFinite(n)?n.toFixed(places).replace(".",","):"0";
const ownMeters=(g,v)=>(v?.type==="tank"||v?.type==="heli")&&g.cfg.driveHud!==false;

export const cameraLabel=g=>MODES[activeMode(g)];
export const highView=g=>activeMode(g)===2;
export const pitchBias=g=>highView(g)?-.235*(1-.72*close(g.ads||0)):0;
export function resetCamera(g,seat) {
  g.driveCamera=0;
  g.tp=seat===0;
  g.cj=1;
  g.vehicleImpact=null;
}
export function cycleCamera(g) {
  if(enrolled(g)) {
    const next=(activeMode(g)+1)%MODES.length;
    g.driveCamera=next;
    g.tp=next!==1;
  } else { g.driveCamera=0; g.tp=!g.tp; }
  g.cj=1;
}
export function confirmedHit(g,damage,destroyed) {
  const v=g.myV;
  if(!enrolled(g)||!g.me.alive||(v?.type!=="tank"&&v?.type!=="heli")||!Number.isFinite(damage)||damage<=0)return;
  const last=g.vehicleImpact;
  const recent=last?.id===v.id&&g.t-last.at<.18;
  g.vehicleImpact={id:v.id,at:g.t,damage:damage+(recent?last.damage:0),destroyed:destroyed===2};
}
export function snapshot(g,v,def,weapons,meters){
  const air=v.type==="heli", now=g.t, kind=air?"Roket":"Top", mode=cameraLabel(g);
  const hp=Number.isFinite(v.hp)?close(v.hp/def.hp):1;
  const next=Math.max(0,(v.fT?.[0]||0)-now);
  const reload=air?Math.max(0,v.hrl||0):next;
  const ammo=air?Math.max(0,integer(v.hr??12)):null;
  const ready=reload>.025?`Dolum ${fmt(reload,1)} sn`:air&&ammo===0?"Boş":next>.025?"Bekle":"Hazır";
  const hit=g.vehicleImpact;
  const confirmation=hit?.id===v.id&&now-hit.at<=1.32&&now>=hit.at
    ? {text:`${hit.destroyed?"İmha":"İsabet"}  +${fmt(hit.damage,hit.damage<10?1:0)}`,opacity:close((1.32-(now-hit.at))/.35)} : null;
  const parts=meters.hp.map(p=>close(p??1)), min=parts.indexOf(Math.min(...parts));
  const worn=parts[min];
  // Name the weakest damaged part only. A healthy vehicle doesn't need four status rows.
  const part=worn<.86?`${meters.zones[min]} ${integer(worn*100)}%`:"";
  const status=part||(hp<.95?`${air?"GÖVDE":"ZIRH"} ${integer(hp*100)}%`:"");
  const floor=air?g.w.floor(v.x,v.z,v.y+.2,.6):0;
  const agl=air?integer(Math.max(0,v.y-floor)):0;
  const rotor=air?integer(close(v.rot||0)*100):0;
  const drive=meters.secondary==="FREN"?"Fren":meters.secondary==="KAYMA"?"Kayma":"";
  return {air,mode,kind,speed:meters.speed,gear:meters.gear,agl,rotor,drive,ammo,ready,confirmation,status,
    damaged:worn<.4||hp<.35};
}
// The cockpit itself displays startup state. Avoid a duplicate instruction in the center of the screen.
export function ownsRotorPrompt(g,v) {return enrolled(g)&&ownMeters(g,v)}
export function hideStockDial(g,v) {
  return enrolled(g)&&!g.ui.block&&(v.type==="heli"||v.type==="tank");
}
function make(hud){
  const root=document.createElement("div");
  root.className="vehicle203";root.hidden=true;
  root.innerHTML=`<div class="v203-stack" role="group" aria-label="Araç göstergeleri">
    <div class="v203-mode" hidden><kbd></kbd><span></span></div>
    <div class="v203-hit" role="status" hidden></div>
    <div class="v203-condition" hidden></div>
    <div class="v203-motion" hidden>
      <div class="v203-speed"><b></b><small>km/sa</small></div>
      <div class="v203-second"><b></b><small></small></div>
    </div>
    <div class="v203-startup" hidden><span></span><i aria-hidden="true"></i></div>
    <div class="v203-arm" hidden><span></span><b></b></div>
  </div>`;
  hud.append(root);
  const q=x=>root.querySelector(x), children=sel=>Array.from(q(sel).children);
  return {root,hud,mode:q(".v203-mode"),modetxt:children(".v203-mode"),hit:q(".v203-hit"),
    condition:q(".v203-condition"),motion:q(".v203-motion"),speed:children(".v203-speed"),second:children(".v203-second"),
    startup:q(".v203-startup"),spin:children(".v203-startup"),arm:q(".v203-arm"),armtxt:children(".v203-arm"),
    id:0,modeId:-1,modeUntil:-1,stamp:-Infinity,signature:""};
}
const txt=(el,value)=>{const next=String(value);if(el.textContent!==next)el.textContent=next;};
const show=(el,value)=>{if(el.hidden===!!value)el.hidden=!value;};
function hide(s){
  if(!s)return;
  s.root.hidden=true;s.hud.classList.remove("vehicle203-ui");s.stamp=-Infinity;
  s.id=0;s.modeId=-1;s.modeUntil=-1;
}
export function render(g,v,_dt,def,weapons,metrics,keyFor){
  let s=state.get(g);
  const hud=g.ui.h;
  if(!v||v.dead||!enrolled(g)||!g.me.alive||g.view!=="play"||g.ui.block||!hud||hud.hidden){hide(s);return}
  if(!s||s.hud!==hud||!s.root.isConnected){
    s?.root.remove();s=make(hud);state.set(g,s);
  }
  const full=ownMeters(g,v), type=full?v.type:"other", mode=activeMode(g), near=g.t;
  s.root.hidden=false;s.hud.classList.toggle("vehicle203-ui",full);
  if(s.id!==v.id||s.modeId!==mode){
    s.modeUntil=near+(s.id===v.id?1.3:2.25);s.id=v.id;s.modeId=mode;
  }
  show(s.mode,near<s.modeUntil);
  const camKey=keyFor("cam");
  txt(s.modetxt[0],camKey);txt(s.modetxt[1],MODES[mode]);
  const sig=`${v.id}/${type}/${mode}`;
  const changed=s.signature!==sig;
  if(changed){s.root.dataset.type=type;s.root.dataset.view=mode===1?"cockpit":"chase"}
  if(!full){
    [s.hit,s.condition,s.motion,s.startup,s.arm].forEach(el=>show(el,false));
    s.signature=sig;s.stamp=-Infinity;return;
  }
  // Keep a hit confirmation stable while rapidly turning the camera, and fade it quietly.
  if(!changed&&near>=s.stamp&&near-s.stamp<.05)return;
  s.signature=sig;s.stamp=near;
  const q=snapshot(g,v,def[v.type],weapons,metrics(g,v,def[v.type]));
  show(s.motion,true);txt(s.speed[0],q.speed);
  txt(s.second[0],q.air?q.agl:q.gear);
  txt(s.second[1],q.air?"m yer":"vites");
  show(s.condition,!!(q.status||q.drive));txt(s.condition,q.status||q.drive);
  s.condition.dataset.warn=q.damaged?"yes":"no";
  // Use only a compact rotor-power line during startup, not a tutorial banner.
  show(s.startup,q.air&&q.rotor<98);
  if(q.air&&q.rotor<98){
    txt(s.spin[0],`Rotor  ${q.rotor}%`);s.spin[1].style.setProperty("--power",q.rotor+"%");
  }
  show(s.arm,true);txt(s.armtxt[0],q.kind+(q.air?`  ${q.ammo}/12`:""));txt(s.armtxt[1],q.ready);
  s.arm.dataset.wait=q.ready==="Hazır"?"no":"yes";
  show(s.hit,!!q.confirmation);
  if(q.confirmation){
    txt(s.hit,q.confirmation.text);s.hit.style.opacity=q.confirmation.opacity;
  }
}
export function dispose(g){
  const s=state.get(g);if(!s)return;
  hide(s);s.root.remove();state.delete(g);
}
