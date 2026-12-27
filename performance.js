// Rendering-only performance controls. The simulation never reads these values.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

export const quality=Object.freeze({
  lite:Object.freeze({floor:.68,goal:32,lod:[5,23,69],cadence:[1,2,4,7],shadow:31,gun:72}),
  low:Object.freeze({floor:.58,goal:23,lod:[8,28,78],cadence:[1,2,3,6],shadow:48,gun:100}),
  mid:Object.freeze({floor:.57,goal:19,lod:[11,37,96],cadence:[1,1,3,5],shadow:72,gun:127}),
  high:Object.freeze({floor:.58,goal:18.4,lod:[14,43,111],cadence:[1,1,2,4],shadow:95,gun:156}),
  ultra:Object.freeze({floor:.6,goal:18.4,lod:[17,51,133],cadence:[1,1,2,4],shadow:112,gun:175}),
});

export class DynamicResolution {
  constructor(profile){
    this.profile=profile;
    this.deadline=0;this.retryAfter=0;this.trial=null;
    this.reset();
  }
  reset(){
    this.count=0;this.sum=0;this.spikes=0;this.average=0;this.bad=0;this.good=0;
  }
  update(ms,now,active,scale){
    if(!active||!Number.isFinite(ms)||ms<=0||ms>=180){
      this.reset();
      this.trial=null;
      return scale;
    }
    const {goal,floor}=this.profile;
    this.count++;
    this.sum+=clamp(ms,4,goal*3);
    if(ms>goal*1.45) this.spikes++;
    // Independently weighted per-frame estimate + batch time. Look at sustained
    // pressure, not shader compilation, a tab switch or a single slow frame.
    if(this.count<16||(this.sum<500&&this.count<38))return scale;
    const mean=this.sum/this.count,spikeRatio=this.spikes/this.count;
    this.average=this.average?this.average*.53+mean*.47:mean;
    this.count=this.sum=this.spikes=0;
    if(now<this.deadline)return scale;
    if(this.trial){
      if(this.average>this.trial.before*.96){
        // CPU/vsync bound: stop chasing the same frame time at a blurrier scale.
        this.retryAfter=now+19000;
        scale=this.trial.scale;
        this.trial=null;this.deadline=now+2300;this.reset();
        return scale;
      }
      this.trial=null;
    }
    const bad=this.average>goal*1.12||this.average>goal&&spikeRatio>.3;
    const good=this.average<goal*.91&&spikeRatio<.1;
    this.bad=bad?this.bad+1:0;
    this.good=good?this.good+1:0;
    if(this.bad>=2&&scale>floor&&now>=this.retryAfter){
      const next=Math.max(floor,scale-(this.average>goal*1.5?.14:.09));
      this.trial={scale,before:Math.max(mean,this.average)};
      this.bad=this.good=0;this.deadline=now+2200;
      this.average=0;return Math.round(next*100)/100;
    }
    if(this.good>=5&&scale<1){
      this.bad=this.good=0;this.deadline=now+3800;
      return Math.min(1,Math.round((scale+.05)*100)/100);
    }
    return scale;
  }
}

// Small active list + fixed-capacity free list. Keeps record identities stable
// across hits, expiry and round resets. Overflow is bounded and observable.
export class RecordPool {
  constructor(capacity, make=()=>({}), clean=null){
    this.capacity=capacity;this.free=Array.from({length:capacity},make);
    this.active=[];this.dropped=0;this.highWater=0;this.clean=clean;
  }
  take(){
    const p=this.free.pop();
    if(!p){this.dropped++;return null;}
    this.active.push(p);
    if(this.active.length>this.highWater)this.highWater=this.active.length;
    return p;
  }
  copy(data){
    const p=this.take();
    if(p)Object.assign(p,data);
    return p;
  }
  release(p){
    if(this.clean)this.clean(p);
    this.free.push(p);
  }
  update(keep){
    const a=this.active;
    let n=0;
    for(let i=0;i<a.length;i++){
      const p=a[i];
      if(keep(p)) a[n++]=p;
      else this.release(p);
    }
    a.length=n;
    return n;
  }
  clear(){for(const p of this.active)this.release(p);this.active.length=0;}
}

export function bulletRecord(x,y,z,vx,vy,vz,n,w,mz,i,pool){
  const b=pool.take();
  if(!b)return;
  b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;
  b.n=n;b.w=w;b.l=0;b.mz=mz;b.tr=0;b.i=i;
}
export const newBulletPool=()=>new RecordPool(768,()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,n:'',w:null,l:0,mz:null,tr:0,i:0}),
  p=>{p.w=p.mz=null;});

const particle=()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,s0:0,s1:0,life:0,c:null,a:0,tile:0,em:0,
  drag:0,g:0,soft:0,r:0,vr:0,t:0,d:0});
export const newParticlePool=capacity=>new RecordPool(capacity,particle,p=>{p.c=null;});
export function emitParticle(pool,x,y,z,vx,vy,vz,s0,s1,life,c,a,tile,em,drag,g,soft,r,vr){
  const p=pool.take();
  if(!p)return null;
  p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.s0=s0;p.s1=s1;p.life=life;p.c=c;
  p.a=a;p.tile=tile;p.em=em||0;p.drag=drag||0;p.g=g||0;p.soft=soft||0;
  p.r=r;p.vr=vr;p.t=0;p.d=0;
  return p;
}

export function modelLod(profile,distance,previous){
  let level=previous<0||previous>3?0:previous;
  const range=profile.lod;
  while(level<3&&distance>range[level]*1.09)level++;
  while(level>0&&distance<range[level-1]*.9)level--;
  return level;
}

function interiorBox(p){
  if(p.s!==0||Math.abs(p.rx||0)>.001||Math.abs(p.rz||0)>.001||
      p.sx<.35||p.sy<1.8||p.sz<.35) return null;
  // Large, opaque axis-yawed authored cubes only. Inset to be more conservative
  // than shader/geometry tolerance. Do not treat a whole house as one solid AABB.
  return {x:p.x,y:p.y,z:p.z,c:Math.cos(p.yaw||0),s:Math.sin(p.yaw||0),
    hx:p.sx/2-.06,hy:p.sy/2-.06,hz:p.sz/2-.06};
}
function hitBox(b,fx,fy,fz,tx,ty,tz){
  const dx=tx-fx,dy=ty-fy,dz=tz-fz;
  const ox=(fx-b.x)*b.c-(fz-b.z)*b.s,oy=fy-b.y,oz=(fx-b.x)*b.s+(fz-b.z)*b.c;
  const ex=dx*b.c-dz*b.s,ey=dy,ez=dx*b.s+dz*b.c;
  if(Math.abs(ox)<=b.hx&&Math.abs(oy)<=b.hy&&Math.abs(oz)<=b.hz) return false;
  let near=.001,far=.975;
  let a,bound;
  if(Math.abs(ex)<1e-8){if(Math.abs(ox)>=b.hx)return false;}
  else {a=(-b.hx-ox)/ex;bound=(b.hx-ox)/ex;near=Math.max(near,Math.min(a,bound));far=Math.min(far,Math.max(a,bound));}
  if(Math.abs(ey)<1e-8){if(Math.abs(oy)>=b.hy)return false;}
  else {a=(-b.hy-oy)/ey;bound=(b.hy-oy)/ey;near=Math.max(near,Math.min(a,bound));far=Math.min(far,Math.max(a,bound));}
  if(Math.abs(ez)<1e-8){if(Math.abs(oz)>=b.hz)return false;}
  else {a=(-b.hz-oz)/ez;bound=(b.hz-oz)/ez;near=Math.max(near,Math.min(a,bound));far=Math.min(far,Math.max(a,bound));}
  return near<far;
}

const boxes=new WeakMap();
const opaque=new Set([7,8,9,10,11,12,13]); // Architectural layer IDs, never foliage/water/glass.
export function actorOccluded(world,camera,x,y,z){
  const dx=x-camera.x,dy=y+1-camera.y,dz=z-camera.z,d=Math.hypot(dx,dy,dz);
  if(d<18||d>290)return false;
  const hit=world.ray(camera.x,camera.y,camera.z,dx/d,dy/d,dz/d,d-2.2);
  const piece=hit&&world.pieces?.[hit.col?.id];
  if(!piece||piece.dead||!['wall','cover','floor'].includes(piece.kind))return false;
  let solid=boxes.get(piece);
  if(!solid){
    solid=[];
    let largest=0;
    for(const p of piece.parts) largest=Math.max(largest,p.sx*p.sy*p.sz);
    for(const p of piece.parts){
      if(!opaque.has(p.m)||p.sx*p.sy*p.sz<largest*.35)continue;
      const box=interiorBox(p);
      if(box)solid.push(box);
    }
    boxes.set(piece,solid);
  }
  for(const b of solid){
    // A single convex opaque part must cover every corner of an expanded
    // actor box. Never combine rays through different walls across a gap.
    let all=true;
    for(let i=0;i<8;i++)if(!hitBox(b,camera.x,camera.y,camera.z,
      x+(i&1?1.65:-1.65),y+(i&2?2.70:-.55),z+(i&4?1.65:-1.65))){all=false;break;}
    if(all)return true;
  }
  return false;
}
