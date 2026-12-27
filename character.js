// SemihField 1.5 • oyuncu hareketi, birinci şahıs pozu ve karakter ayrıntıları.
// All distances are local game units; viewmodel poses never change weapon stats.
const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi, x));
const blend = (a, b, rate, dt) => a + (b-a) * (1-Math.exp(-rate*dt));
const smooth = x => (x=clamp(x), x*x*(3-2*x));
const peak = (t,a,b,c) => smooth((t-a)/(b-a)) * (1-smooth((t-b)/(c-b)));

// Walk rhythm, lateral displacement, rise, roll, running carry, proximity range.
const poses = {
  poyraz:    [1.00,.010,.011,.020, .03, .93],
  lodos:     [ .94,.011,.013,.016, .12,1.08],
  meltem:    [1.12,.008,.009,.024,-.14, .75],
  karayel:   [ .84,.016,.018,.032, .19,1.04],
  kesisleme: [ .91,.013,.014,.021, .16,1.18],
  kible:     [ .98,.011,.013,.027, .08,1.02],
  imbat:     [1.17,.007,.010,.032,-.12, .62],
  samyeli:   [ .81,.006,.018,.026,-.22, .95],
  tamir:     [1.08,.008,.009,.031,-.12, .60],
  bicak:     [1.20,.018,.016,.050,-.16, .52]
};
export function reset(pl) {
  pl.lean=pl.wall=pl.slTilt=pl.vaultTilt=pl.slideLock=0;
}

// Moving the eye rather than the camera alone keeps the projected reticle,
// the local hit test and the rendered sight in the same place.
export function updateView(game,dt,down) {
  const pl=game.pl, p=pl.p, w=pl.w;
  const enabled=!pl.lad && !pl.m && !pl.swim && !pl.chute;
  const side=+(!!down('leanR')) - +(!!down('leanL'));
  const target=enabled && p.ground && !pl.sl && !pl.sprint && pl.st!==2 ? side : 0;
  const y=p.y+pl.eye+pl.yo+clamp(pl.dip,-.22,.05);
  const cos=Math.cos(pl.yaw), sin=Math.sin(pl.yaw);
  let lean=blend(pl.lean,target,14,dt);
  if (Math.abs(lean)<.001 || !enabled) lean=0;
  if (lean) {
    const sign=Math.sign(lean);
    let max=.32;
    for (const drop of [0,.115]) {
      const hit=w.ray(p.x,y-drop,p.z,-sign*cos,0,sign*sin,.44);
      if(hit) max=Math.min(max,Math.max(0,hit.t-.115));
    }
    lean=sign*Math.min(Math.abs(lean),max/.32);
  }
  pl.lean=lean;
  pl.slTilt=blend(pl.slTilt,pl.sl>0?clamp(pl.sl*3.5):0,15,dt);
  pl.vaultTilt=pl.m?.vault ? Math.sin(Math.PI*clamp(pl.m.t)) : 0;
  const reach=(poses[game.wn]||poses.poyraz)[5], pitch=pl.pitch;
  const cp=Math.cos(pitch), sp=Math.sin(pitch);
  const x=p.x-lean*cos*.32,z=p.z+lean*sin*.32;
  let wall=0;
  if(enabled && game.wn!=='bicak' && game.wn!=='tamir') {
    for(const height of [0,-.13]) {
      const h=w.ray(x,y+height-.055*Math.abs(lean),z,sin*cp,sp,cos*cp,reach);
      if(h) wall=Math.max(wall,smooth((reach-h.t)/(reach*.67)));
    }
  }
  pl.wall=blend(pl.wall,wall,wall>pl.wall?22:11,dt);
}
export function shiftEye(pl,out) {
  out.x-=Math.cos(pl.yaw)*pl.lean*.32;
  out.z+=Math.sin(pl.yaw)*pl.lean*.32;
  out.y-=Math.abs(pl.lean)*.055+pl.slTilt*.15+pl.vaultTilt*.14;
  return out;
}

// Follow the existing bob phase with a per-loadout stride. Leave ADS centered.
export function pose(vm,e,t,x,y,z,pitch,yaw,roll) {
  const [rate,travel,rise,tilt,carry]=poses[vm.n]||poses.poyraz;
  const p=e.motion, ads=e.ads, hip=1-smooth(ads);
  const slide=p?.slTilt||0, vault=p?.vaultTilt||0;
  const pace=e.ground?clamp(e.speed/5):0, sprint=smooth(vm.sp);
  const moving=pace*(1-slide)*(1-vault);
  vm.stride15=((vm.stride15||0)+t*rate*(4.2+e.speed*1.18)*(moving>.04?1:0))%(Math.PI*2);
  const g=vm.stride15, step=Math.sin(g), swing=Math.cos(g);
  const swingWeight=moving*hip*(1+sprint*.65)*(e.reload>=0?.25:1);
  x+=swing*travel*swingWeight;
  y+=(.22-Math.abs(step))*rise*swingWeight;
  z+=Math.sin(g*2-.4)*.006*swingWeight;
  roll+=(swing*tilt+sprint*(.5*carry+step*.03))*swingWeight;
  pitch+=(Math.sin(g*2)*tilt*.4-sprint*carry*.42)*swingWeight;
  yaw+=(step*tilt*.66+carry*sprint)*swingWeight;
  if(p) {
    const protect=e.reload>=0?.3:1;
    const near=p.wall*protect;
    // Raise the front of the viewmodel near cover. With a centered sight,
    // travel only along the view axis rather than moving the aiming point.
    z+=near*(.048+.042*hip);
    x+=(near*.018-p.lean*.014-slide*.022)*hip;
    y-=(near*.055+slide*.038+vault*.03)*hip;
    pitch+=(near*.64-slide*.12)*hip;
    roll+=(near*.21-p.lean*.085+slide*.24-vault*.34)*hip;
    yaw+=(-near*.21+slide*.1+vault*.32)*hip;
  }
  if(e.reload>=0) {
    const j=e.reload;
    if(e.empty) {
      const dip=peak(j,.08,.32,.56), recover=peak(j,.68,.82,.985);
      y-=dip*.025; pitch+=recover*.105; roll-=dip*.115; z+=recover*.029;
    } else {
      const keep=peak(j,.13,.34,.62), settle=peak(j,.53,.61,.79);
      x-=keep*.033; pitch-=keep*.055; roll+=keep*.19; y+=settle*.019;
    }
  }
  vm.h.position.set(x,y,z);
  vm.h.rotation.set(pitch,yaw,roll,'YXZ');
}

// A slide can curve a little with movement keys; hard impacts stop it.
// Do not allow an endless sprint/slide chain or a slide into a ladder.
export function steer(pl,dt,input) {
  pl.slideLock=Math.max(0,pl.slideLock-dt);
  if(!pl.sl)return;
  if(input.s && pl.sd) {
    const da=-input.s*dt*1.1, c=Math.cos(da),s=Math.sin(da);
    const [x,z]=pl.sd;
    pl.sd[0]=x*c+z*s;pl.sd[1]=z*c-x*s;
  }
  if(input.f<0 || !pl.p.ground || pl.m || pl.lad) pl.sl=0;
}
export function stopSlide(pl) {
  if(pl.sl && Math.hypot(pl.p.vx,pl.p.vz)<1.8) pl.sl=0;
}

// Pass fully over a narrow barrier, not just onto its top. Probe a capsule
// across the whole path and at the landing zone before committing to it.
export function tryVault(pl,forward) {
  const p=pl.p,w=pl.w;
  if(!forward || !p.ground || pl.st!==0 || pl.swim || pl.m || pl.lad || pl.chute || pl.sl) return false;
  const dx=Math.sin(pl.yaw), dz=Math.cos(pl.yaw);
  const hit=w.ray(p.x,p.y+.48,p.z,dx,0,dz,1.09);
  const col=hit?.col;
  if(!col || col.k!==0 || col.tree!=null || col.y0>p.y+.45)return false;
  const height=col.y1-p.y;
  if(height<.48 || height>1.24)return false;
  const floorCol=w.floorCol;
  try {
    const up=col.y1+.075, radius=.335, stand=1.84;
    let distance=0, land=p.y;
    // Find a full standing-width landing, excluding the original obstacle.
    for(let d=hit.t+.49;d<=2.42;d+=.12) {
      const x=p.x+dx*d,z=p.z+dz*d;
      const f=w.floor(x,z,up+.02,radius);
      if(f-p.y>.34 || p.y-f>.56 || f<-.7) continue;
      if(w.push({x,y:f+.025,z},radius,stand,.02)) continue;
      if(w.ceil(x,z,f+.12,radius)<up+stand)continue;
      distance=d;land=f;break;
    }
    if(!distance) return false;
    for(let j=0;j<=12;j++) {
      const x=p.x+dx*distance*j/12,z=p.z+dz*distance*j/12;
      if(Math.max(Math.abs(x),Math.abs(z))>504.6 || w.height(x,z)>up ||
          w.push({x,y:up,z},radius,stand,0) ||
          w.ceil(x,z,Math.min(land,p.y)+.3,radius)<up+stand) return false;
    }
    pl.m={vault:true,t:0,d:(pl.sprint?.43:.54)+distance*.053+height*.07,
      x0:p.x,y0:p.y,z0:p.z,x1:p.x+dx*distance,y1:land,z1:p.z+dz*distance,
      up,exit:pl.sprint?5:3.1,dx,dz};
    pl.on.mantle(); p.vx=p.vy=p.vz=0; p.ground=false;
    pl.sprint=false;pl.air=0;
    return true;
  }finally{ w.floorCol=floorCol; }
}
export function vaultStep(pl,dt) {
  const p=pl.p,v=pl.m,oldY=p.y;
  v.t=Math.min(1,v.t+dt/v.d);
  const t=v.t, cross=smooth((t-.22)/.55);
  p.x=v.x0+(v.x1-v.x0)*cross; p.z=v.z0+(v.z1-v.z0)*cross;
  p.y=t<.22 ? v.y0+(v.up-v.y0)*smooth(t/.22) : v.up+(v.y1-v.up)*smooth((t-.77)/.23);
  if(t>=1) {
    p.ground=true;pl.air=0;pl.top=p.y;pl.m=null;
    p.vx=v.dx*v.exit;p.vz=v.dz*v.exit;pl.dv=-.95;
    pl.on.land(.22);
  }
  pl.sprint=false;pl.finish(dt,oldY,false);
}

// Fold new cloth patches and kneepads into the existing skinned draw. Only
// near LODs reference them; neither extra draw calls nor shadow passes.
const variants=new Map();
export function gear(team,cls) {
  const key=team*8+cls;
  if(variants.has(key))return variants.get(key);
  const verts=[],tri=[];
  const fabric=team ? [82,76,62] : [71,84,88];
  const accent=team ? [245,125,68] : [77,177,218];
  const piping=[37,42,39], thread=[196,189,160];
  function quad(bone,color,v1,v2,v3,v4) {
    const i=verts.length/10;
    const ax=v2[0]-v1[0],ay=v2[1]-v1[1],az=v2[2]-v1[2];
    const bx=v3[0]-v1[0],by=v3[1]-v1[1],bz=v3[2]-v1[2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    const k=127/Math.max(.000001,Math.hypot(nx,ny,nz));
    for(const v of [v1,v2,v3,v4])verts.push(...v,nx*k,ny*k,nz*k,...color,bone);
    tri.push(i,i+1,i+2,i+2,i+3,i);
  }
  for(const side of [-1,1]) {
    const arm=side===1?5:8;
    const badge=(u,v,r)=>{
      const a=u*side;
      const d=.111-v;
      return [( .185+.571*d+.821*r*Math.cos(a))*side,
              1.425-.821*d+.571*r*Math.cos(a),-.014+r*Math.sin(a)];
    };
    const arc=(a,b,u,v,r,color)=>{
      const n=Math.ceil((b-a)/.32);
      for(let j=0;j<n;j++) {
        const c=a+(b-a)*j/n,d=a+(b-a)*(j+1)/n;
        quad(arm,color,badge(c,u,r),badge(c,v,r),badge(d,v,r),badge(d,u,r));
      }
    };
    arc(-1.09,1.09,-.051,.051,.073,piping);
    arc(-.99,.99,-.046,.046,.075,fabric);
    arc(-.99,.99,.014,.049,.077,accent);
    // Visible class tags, not a new team-identification system.
    for(let j=0;j<=cls;j++) {
      const a=(j-.5*cls)*.28;
      arc(a-.06,a+.06,-.029,.007,.0765,thread);
    }
    const knee=side===1?19:20;
    const ring=(i,r,z)=> {
      const a=i*Math.PI/4;
      return [side*.11+Math.cos(a)*.073*r,.5+Math.sin(a)*.097*r,z];
    };
    for(let n=0;n<8;n++) {
      quad(knee,piping,ring(n,1,.039),ring(n+1,1,.039),ring(n+1,.86,.085),ring(n,.86,.085));
      quad(knee,fabric,ring(n,.86,.085),ring(n+1,.86,.085),ring(n+1,.59,.104),ring(n,.59,.104));
    }
    for(let i=0;i<3;i++)quad(knee,fabric,ring(i,.59,.104),ring(i+1,.59,.104),ring(6-i,.59,.104),ring(7-i,.59,.104));
    for(let y of [.479,.499,.519])
      quad(knee,piping,[side*.11-.026,y,.105],[side*.11+.026,y,.105],[side*.11+.026,y+.005,.105],[side*.11-.026,y+.005,.105]);
  }
  const out={count:verts.length/10,write(offset,pos,norm,aV,color,bones,weights,lods) {
    for(let j=0;j<verts.length;j+=10) {
      const i=offset+j/10;
      for(let k=0;k<3;k++) {
        pos[i*3+k]=verts[j+k];norm[i*4+k]=Math.round(verts[j+3+k]);color[i*4+k]=verts[j+6+k];
      }
      aV[i*4]=255;aV[i*4+2]=236;bones[i*4]=verts[j+9];weights[i*4]=255;
    }
    for(let j of tri)lods[0].push(offset+j),lods[1].push(offset+j);
  }};
  variants.set(key,out); return out;
}

const bodyVisible={intersectsSphere:()=>true};
// The local player doesn't normally have a third-person rig until death.
// Seed it with a standing/crouching pose, not zero-length constraints.
export function settlePose(rig,e) {
  if(!rig.dead && (e.local || rig.jp[3].distanceToSquared(rig.jp[0])<.02)) {
    rig.acc=0;
    rig.update({...e,dead:0},.02,rig.g.position,bodyVisible);
  }
}
// Capture a small, bounded local reaction from the game's existing events.
export function hitMotion(game,victim,source) {
  const local=victim.id===game.me.id,p=local?game.pl.p:victim;
  const x=source&&source!==victim?p.x-source.x:0, z=source&&source!==victim?p.z-source.z:0;
  const d=Math.hypot(x,z)||1;
  victim.motion15={x:x/d,z:z/d,vx:clamp(p.vx||0,-5,5),vz:clamp(p.vz||0,-5,5)};
  if(victim.sol) victim.sol.dead=0;
}
export function impulse(rig,e,v) {
  const a=e.motion;
  if(a) {
    const dx=a.x*1.7+a.vx*.47,dz=a.z*1.7+a.vz*.47;
    const c=Math.cos(e.yaw),s=Math.sin(e.yaw);
    v.x=v.x*.22+dx*c-dz*s;
    v.z=v.z*.22+dx*s+dz*c;
  }
  rig.contact15=new Float32Array(16);
  rig.time15=-1;
  return v;
}
// Existing Verlet solver works in model space. Sample animated joints, not
// just the origin's tangent plane, to settle them on banks and uneven floors.
export function contacts(rig,e,normal) {
  const w=e.world, ground=rig.contact15;
  if(!w || rig.lod>1 || !ground)return null;
  if(rig.dt-rig.time15<.038)return ground;
  rig.time15=rig.dt;
  const c=Math.cos(e.yaw),s=Math.sin(e.yaw),save=w.floorCol;
  for(let i=0;i<16;i++){
    const b=rig.V[i];
    const wx=e.x+b.x*c+b.z*s,wz=e.z+b.z*c-b.x*s;
    const y=clamp(w.floor(wx,wz,e.y+.42,.04)-e.y,-.54,.42);
    ground[i]=b.x*normal.x+y*normal.y+b.z*normal.z;
  }
  w.floorCol=save;
  return ground;
}
