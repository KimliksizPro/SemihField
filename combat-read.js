/** SemihField V2.0.1: brief, player-relative bearings and conservative target readability. */
const PI=Math.PI, MAX_CUES=3;
const style={
  near:{life:.86,hold:.28,tint:"#ffd17b",title:"YAKIN ATIŞ",priority:0},
  hit:{life:1.25,hold:.48,tint:"#ff8c8b",title:"İSABET",priority:2},
  armor:{life:1.16,hold:.41,tint:"#ffe3aa",title:"ZIRHA İSABET",priority:1},
};
const limit=(x,l,h)=>Math.max(l,Math.min(h,x));
const full=a=>Math.atan2(Math.sin(a),Math.cos(a));

export function addDirection(state, type, x,z, px,pz, now, intensity=1){
  if(!style[type]||![x,z,px,pz,now].every(Number.isFinite))return false;
  const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz),az=d<.36?null:Math.atan2(dx,dz);
  if(az===null&&type==="near")return false;
  const t=style[type], k=limit(Number.isFinite(intensity)?intensity:1,0.2,1);
  for(let i=state.length-1;i>=0;i--)if(state[i].until<=now)state.splice(i,1);
  const old=state.find(c=>az===null?c.az===null:c.az!==null&&Math.abs(full(az-c.az))<.39);
  if(old){
    if(style[old.type].priority>t.priority)return false;
    // Small variations within a burst can't make the cue jitter from side to side.
    if(old.type!==type || now-old.start>.24){old.az=az;old.start=now}
    old.type=type;old.until=now+t.life;old.intensity=Math.max(old.intensity,k);return true;
  }
  if(state.length>=MAX_CUES){
    const weakest=state.reduce((a,b)=>style[b.type].priority<style[a.type].priority||
      (style[b.type].priority===style[a.type].priority&&b.until<a.until)?b:a);
    if(style[weakest.type].priority>t.priority)return false;
    state.splice(state.indexOf(weakest),1);
  }
  state.push({type,az,start:now,until:now+t.life,intensity:k});return true;
}
export function bearing(az, cameraYaw){
  // The game's yaw points in +Z; the rendered eye looks along camera -Z.
  return az===null?null:full(cameraYaw-PI-az);
}
export function sector(relative){
  if(relative===null)return "YAKINDA";
  return ["ÖN","SAĞ ÖN","SAĞ","SAĞ ARKA","ARKA","SOL ARKA","SOL","SOL ÖN"]
    [(Math.round(relative/(PI/4))+8)%8];
}
export function liveDirections(state, now){
  for(let i=state.length-1;i>=0;i--)if(state[i].until<=now)state.splice(i,1);
  return state;
}

export function drawDirections(hud,state,time,yaw) {
  const c=hud.x, w=hud.w, h=hud.h, u=hud.u;
  const cx=w*.5,cy=h*.5,r=Math.max(60,Math.min(146*u,h*.2,w*.19));
  const cues=liveDirections(state,time);
  if(!cues.length)return;
  const order=cues.slice().sort((a,b)=>style[a.type].priority-style[b.type].priority);
  const highest=order[order.length-1];
  c.save();
  for(const cue of order){
    const p=style[cue.type], alpha=limit((cue.until-time)/Math.max(.12,p.life-p.hold),0,1);
    const angle=bearing(cue.az,yaw);
    if(angle===null)continue;
    const dmg=cue.type!=="near", spread=dmg?.24:.16;
    c.save();
    c.globalAlpha=alpha*(.79+cue.intensity*.21);
    c.translate(cx,cy);c.rotate(angle);c.lineCap="round";c.lineJoin="round";
    const d=(dmg?2.5:1.75)*u;
    // Dark keyline first: the same symbol reads against noon snow or a dark interior.
    for(const [color,thick] of [["#141927",d+3.2*u],[p.tint,d]]){
      c.strokeStyle=color;c.lineWidth=thick;c.beginPath();
      if(dmg){
        c.arc(0,0,r,-PI/2-spread,-PI/2+spread);
        c.moveTo(-5*u,-r-5*u);c.lineTo(0,-r-12*u);c.lineTo(5*u,-r-5*u);
        if(cue.type==="armor"){
          c.moveTo(-4*u,-r+6*u);c.lineTo(4*u,-r+6*u);
        }
      }else{
        c.arc(0,0,r,-PI/2-spread,-PI/2-.037);
        c.moveTo(r*Math.cos(-PI/2+.037),r*Math.sin(-PI/2+.037));
        c.arc(0,0,r,-PI/2+.037,-PI/2+spread);
      }
      c.stroke();
    }
    c.restore();
  }
  const p=style[highest.type], alpha=limit((highest.until-time)/(p.life-p.hold),0,1);
  const rel=bearing(highest.az,yaw);
  const label=rel===null?(highest.type==="armor"?"ZIRH HASARI":"YAKIN HASAR"):p.title+"  ·  "+sector(rel);
  const y=cy+r+21*u;
  c.globalAlpha=alpha*.98;c.font=`700 ${Math.max(12,15*u)}px "Barlow Condensed",sans-serif`;
  c.textAlign="center";c.textBaseline="middle";
  const ww=c.measureText(label).width+18*u;
  c.fillStyle="rgba(18,24,31,.88)";c.fillRect(cx-ww*.5,y-9*u,ww,18*u);
  c.fillStyle=p.tint;c.fillText(label,cx,y);
  c.restore();
}

/** Closest point on an actual (wall-clipped) fired ray to the player's physical position. */
export function shotPasses(eye,muzzle,dir,range,radius=4.8,minTravel=2) {
  if(!Number.isFinite(range)||range<=minTravel)return null;
  const x=eye.x-muzzle.x,y=eye.y-muzzle.y,z=eye.z-muzzle.z;
  const t=limit(x*dir.x+y*dir.y+z*dir.z,0,range);
  if(t<minTravel)return null;
  const dx=x-dir.x*t,dy=y-dir.y*t,dz=z-dir.z*t,len=Math.hypot(dx,dy,dz);
  if(len>radius)return null;
  return {x:muzzle.x+dir.x*t,y:muzzle.y+dir.y*t,z:muzzle.z+dir.z*t,d:len};
}

function fogOpacity(eye,y,dist,fog) {
  if(!fog||dist<1)return 0;
  const d=Math.abs(y-eye.y)<.1?.1:(y-eye.y), k=Math.max(.001,fog.y);
  const od=fog.x*Math.exp(-k*Math.max(eye.y,0))*(-Math.expm1(-k*d))/(k*d)*dist+fog.w*dist*dist*1e-7;
  return 1-Math.exp(-Math.max(0,od));
}
function smokeBlocks(eye,x,y,z,particles){
  if(!particles?.length)return false;
  const dx=x-eye.x, dy=y-eye.y, dz=z-eye.z, dist2=dx*dx+dy*dy+dz*dz;
  let transmission=1;
  for(const p of particles){
    if(p.em||p.tile>1||p.s1<.8||p.a<.09||p.t>=p.life)continue;
    const px=p.x-eye.x,py=p.y-eye.y,pz=p.z-eye.z;
    const t=(px*dx+py*dy+pz*dz)/dist2;
    if(t<0||t>1)continue;
    const n=p.t/p.life,r=.52*(p.s0+(p.s1-p.s0)*(1-(1-n)**2));
    const q=(px-dx*t)**2+(py-dy*t)**2+(pz-dz*t)**2;
    if(q<r*r){
      transmission*=1-p.a*(1-n)*Math.min(1,n*9+.25)*(1-q/(r*r));
      if(transmission<.58)return true;
    }
  }
  return false;
}
/** At most one ground target, inside the aim cone and visible to the actual eye. */
export function targetRead(hud,game,camera,eye,fog,front,stance){
  if(game.cfg.threatTag===false||game.me.team<0)return null;
  const w=hud.w,h=hud.h,s=hud.u, zoom=game.ads>.55;
  const radius=limit((zoom?68:102)*s,42,Math.min(w,h)*.19);
  const maxRange=112-56*limit(front?.[2]||0,0,1)-22*limit(front?.[0]||0,0,1);
  const candidates=[];
  for(const v of game.P.values()){
    if(v.id===game.me.id||v.team<0||v.team===game.me.team||!v.alive||v.dead||v.veh||
       !v.sol?.vis||v.sol.g?.visible===false)continue;
    const height=stance(v.f);
    const bone=v.sol.jp?.[3], cy=Math.cos(v.sol.g?.rotation?.y||0), sy=Math.sin(v.sol.g?.rotation?.y||0);
    const x=v.x+(bone?bone.x*cy+bone.z*sy:0), z=v.z+(bone?bone.z*cy-bone.x*sy:0);
    const y=v.y+(bone&&bone.y>.1?bone.y:height*.82);
    const d=Math.hypot(x-eye.x,y-eye.y,z-eye.z);
    if(d<1||d>maxRange||fogOpacity(eye,y,d,fog)>.45)continue;
    const p=hud.proj(x,y,z,camera);
    if(!p||p[0]<18||p[0]>w-18||p[1]<16||p[1]>h-12)continue;
    const r=Math.hypot(p[0]-w*.5,p[1]-h*.5);
    if(r>radius)continue;
    candidates.push({x,y,z,p,d,score:r+d*.055});
  }
  // Limit scene raycasts even for large fights; choose visible geometry, never spot state or name.
  candidates.sort((a,b)=>a.score-b.score);
  for(let j=0;j<Math.min(candidates.length,4);j++){
    const {x,y,z,p,d}=candidates[j],cam=camera.position;
    if(game.w.los(eye.x,eye.y,eye.z,x,y,z)&&
       game.w.los(cam.x,cam.y,cam.z,x,y,z)&&
       !smokeBlocks(cam,x,y,z,game.fx?.p)){
      return {x:p[0],y:p[1],dy:Math.max(7,Math.min(21,80/d))*s,alpha:limit(1.15-d/maxRange*.46,.55,1)};
    }
  }
  return null;
}
export function drawTarget(hud,target){
  if(!target)return;
  const c=hud.x,u=hud.u, size=5*u, y=target.y-target.dy-size;
  c.save();c.globalAlpha=target.alpha;c.translate(target.x,y);
  // Small outlined downward tag: no name, distance, motion trail or persistent outline.
  c.beginPath();c.moveTo(-size,-size*.52);c.lineTo(size,-size*.52);c.lineTo(0,size*.63);c.closePath();
  c.fillStyle="#ffd1a5";c.fill();c.lineWidth=1.85*u;c.strokeStyle="#381e25";c.stroke();c.restore();
}
