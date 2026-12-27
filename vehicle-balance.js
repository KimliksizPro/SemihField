// SemihField V2.0.2: arbitrary arcade gameplay values, not physical simulation data.
export const airframe=Object.freeze({hp:840,fireRatio:.18,burnRate:.008});
export const splashProfiles=Object.freeze({
  shell:Object.freeze({r:10.5,dmg:148,vehicleRadius:9.3,vehicleDirect:445}),
  hydra:Object.freeze({r:8.1,dmg:106,vehicleRadius:7.4,vehicleDirect:191}),
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

export function landingDamage(down,speed) {
  return Math.max(0,Math.max(down-7.5,0)**1.37*14,Math.max(speed-13,0)*7);
}
export function obstacleDamage(approach) {return Math.max(0,approach-6)**1.14*12;}
export function waterDamage(down,speed) {return 73+Math.min(95,landingDamage(down,speed));}
export function crashReport(amount,type) {return type==='heli'?Math.min(340,Math.max(0,amount)):amount;}
export function vehicleBulletFactor(type,key) {
  return type==='tank' ? key==='hmg'?.06:0 : type==='heli' ? key==='hmg'?.4:.25 : .35;
}

function slab(x,y,z,dx,dy,dz,minx,miny,minz,maxx,maxy,maxz,maxT) {
  let lo=0,hi=maxT;
  const clips=[[x,dx,minx,maxx],[y,dy,miny,maxy],[z,dz,minz,maxz]];
  for(const [origin,dir,min,max] of clips){
    if(Math.abs(dir)<1e-7){
      if(origin<min||origin>max)return -1;
      continue;
    }
    const a=(min-origin)/dir,b=(max-origin)/dir;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    if(lo>hi)return -1;
  }
  return lo;
}

export function vehicleContact(v,def,x,y,z,dx,dy,dz,maxT) {
  const radius=maxT+Math.hypot(def.hw,def.hl)+.2;
  if(Math.abs(x-v.x)>radius||Math.abs(z-v.z)>radius||y-v.y>def.h+maxT+.2||v.y-y>maxT+.2)return -1;
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw),rx=x-v.x,rz=z-v.z;
  const lx=rx*c-rz*s,lz=rx*s+rz*c,vx=dx*c-dz*s,vz=dx*s+dz*c;
  // Enclosing the rendered fuselage/chassis envelope, not its former large sphere.
  const hw=def.hw+(v.type==='heli'?.07:.1),hl=def.hl+.15,h=def.h+.13;
  return slab(lx,y-v.y,lz,vx,dy,vz,-hw,-.08,-hl,hw,h,hl,maxT);
}

function sphere(rx,ry,rz,dx,dy,dz,rr) {
  const k=rx*dx+ry*dy+rz*dz,b=rx*rx+ry*ry+rz*rz-rr;
  if(b<=0)return 0;
  if(k>0||k*k<b)return -1;
  return -k-Math.sqrt(k*k-b);
}
export function infantryContact(p,height,x,y,z,dx,dy,dz,maxT){
  // Upright game capsule shrinks with posture. A tip never hits through world geometry.
  const rad=.36,a=rad,b=Math.max(rad,height-rad),rx=x-p.x,ry=y-p.y,rz=z-p.z;
  if(Math.abs(rx)>maxT+rad||Math.abs(rz)>maxT+rad||ry>height+maxT+rad||-ry>maxT+rad)return -1;
  let near=maxT+.01;
  for(const end of [a,b]){
    const t=sphere(rx,ry-end,rz,dx,dy,dz,rad*rad);
    if(t>=0&&t<=maxT)near=Math.min(near,t);
  }
  const k=dx*dx+dz*dz,C=rx*rx+rz*rz-rad*rad;
  if(C<=0&&ry>=a&&ry<=b) return 0;
  if(k>1e-8){
    const dot=rx*dx+rz*dz,disc=dot*dot-k*C;
    if(disc>=0){
      const root=Math.sqrt(disc);
      for(const t of [(-dot-root)/k,(-dot+root)/k]){
        if(t>=0&&t<=maxT&&ry+dy*t>=a&&ry+dy*t<=b)near=Math.min(near,t);
      }
    }
  }
  return near<=maxT?near:-1;
}

export function impactOrigin(world,x,y,z,n,dx=0,dy=0,dz=0) {
  // Put the LOS origin on the side that actually exploded. Detonating inside
  // a wall or below terrain can make an otherwise visible blast hit nobody.
  if(n&&n.length>=3&&n.every(Number.isFinite)){
    const side=n[0]*dx+n[1]*dy+n[2]*dz>0?-1:1;
    x+=n[0]*.19*side;y+=n[1]*.19*side;z+=n[2]*.19*side;
  }
  const floor=world.height(x,z);
  if(Number.isFinite(floor)&&y<floor+.09) y=floor+.09;
  return [x,y,z];
}
const visible=(w,from,x,y,z)=>w.los(from[0],from[1],from[2],x,y,z);

export function infantrySplash(w,from,p,height,radius,base) {
  // Distance to capsule edge, then foot/torso/head exposure. A complete shield
  // always stops splash (no near-zero bypass); low cover can shield some samples.
  const d=Math.hypot(Math.max(0,Math.hypot(p.x-from[0],p.z-from[2])-.28),
    from[1]-clamp(from[1],p.y+.28,p.y+Math.max(.28,height-.16)));
  if(d>=radius)return 0;
  let exposed=0;
  if(visible(w,from,p.x,p.y+height*.28,p.z))exposed+=.24;
  if(visible(w,from,p.x,p.y+height*.58,p.z))exposed+=.48;
  if(visible(w,from,p.x,p.y+height*.87,p.z))exposed+=.28;
  return base*(1-(d/radius)**1.4)*exposed;
}

export function vehicleSplash(w,from,v,def,radius,base) {
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw),dx=from[0]-v.x,dz=from[2]-v.z;
  const x=dx*c-dz*s,z=dx*s+dz*c,y=from[1]-v.y;
  const sx=clamp(x,-def.hw,def.hw),sz=clamp(z,-def.hl,def.hl),sy=clamp(y,.12,def.h);
  const d=Math.hypot(x-sx,y-sy,z-sz);
  if(d>=radius)return 0;
  const nx=v.x+sx*c+sz*s,nz=v.z+sz*c-sx*s;
  let exposed=visible(w,from,nx,v.y+sy,nz)?.58:0;
  if(visible(w,from,v.x,v.y+def.h*.46,v.z)) exposed+=.27;
  if(visible(w,from,v.x,v.y+def.h*.84,v.z)) exposed+=.15;
  const armor=v.type==='tank'?.72:1;
  return base*armor*(1-(d/radius)**1.32)*exposed;
}
