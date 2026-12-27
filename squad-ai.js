// SemihField 1.6 • Solo simulation. No renderer, timers or extra dependencies.
// Opponents exist in the decision layer only as a visible actor or an expiring
// immutable ping. A ping changes a walk/look target; it never authorizes a shot.
// Distances are SemihField balance units, intentionally independent of player weapons.
export const botCombatRanges=Object.freeze({
  poyraz:60,lodos:65,meltem:44,kible:27,karayel:63,kesisleme:88,imbat:35,
  hmg:75,topcu:86,hroket:74,rocket:66,frag:27,
});
const fogPresets={ogle:.00035,altin:.0007,sabah:.0034,firtina:.0016};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));

export function botVisibilityScale(mode,weather,y=0) {
  const fog=Number.isFinite(weather?.fog)?weather.fog:(fogPresets[mode]??.0007);
  const rain=Number.isFinite(weather?.rain)?clamp(weather.rain,0,1):0;
  const density=fog*Math.exp(-clamp(y,0,130)*.012);
  return 1-.43*smooth((density-.00105)/.004)-rain*.14;
}
export function botDistanceBand(key,difficulty,weatherFactor=1) {
  const diff=clamp(difficulty|0,0,3);
  const limit=(botCombatRanges[key]??52)*[.89,1,1.07,1.11][diff]*weatherFactor;
  return {limit,preferred:limit*.76,falloff:limit*.62};
}

export function createSquadAI({ F, vehicle, loadout, weapons, height, angle, random }) {
  const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  const bearing = (a,b) => Math.atan2(b.x-a.x,b.z-a.z);
  const groundRide = v => v && !v.dead && ['tank','jeep','motor'].includes(v.type);
  const roleClasses = [0,2,1,3];

  // Stable groups until a team composition change. Keep short squads balanced.
  function group(sim) {
    sim.squads = [];
    for(const team of [0,1]) {
      const bots = [...sim.P.values()].filter(p=>p.bot && p.team===team);
      const count = Math.ceil(bots.length/4);
      for(let j=0;j<count;j++) {
        const members = bots.filter((_,k)=>k%count===j);
        const squad = {team,index:j,members,goal:null,until:0,ride:null,check:0,report:null};
        sim.squads.push(squad);
        members.forEach((p,k)=>{
          p.squad = squad; p.slot = k;
          p.b.goalT = 0; p.b.goal = null; p.b.moveTo = null;
        });
      }
    }
  }

  function spawn(sim,p) {
    const w = loadout(p,p.prim);
    sim.botInit(p);
    Object.assign(p.b,{mag:w.mag,reserve:w.res,capacity:w.res,clip:w.mag,
      rk:p.cls===1 ? 4 : 0, scan:random()*.19,think:0,px:p.x,pz:p.z,
      alert:null,cover:null,moveTo:null,rideUntil:sim.t+13,at:null,
      active:'rally',duck:0});
    p.wi = weapons.indexOf(p.prim);
    p.heard = -100; p.lastFire = -100; p.noise = null;
  }

  function revive(sim,p) {
    if(sim.over || sim.t<p.respT || p.team<0 || (sim.o.mode!=='av' && sim.tk[p.team]<=0)) return;
    p.cls = roleClasses[p.slot ?? 0];
    const buddy = p.squad.members.find(q=>q!==p && q.alive && !q.veh &&
      sim.t-q.hurtT>6 && !q.b.tgt && !q.b.alert && sim.t>q.prot);
    if(buddy && random()<.6) return sim.spawn(p,buddy.id);
    const flags = sim.pts.filter(c=>c.own===p.team && !c.n[1-p.team]);
    sim.spawn(p, flags.length && random()<.72 ? flags[Math.floor(random()*flags.length)].id : null);
  }

  function objective(sim,p) {
    const q = p.squad;
    if(!q.goal || q.until<=sim.t) {
      const lead = q.members.find(m=>m.alive) || p;
      let best = -Infinity;
      q.goal = 'B';
      for(const c of sim.pts) {
        const busy = sim.squads.filter(o=>o!==q && o.team===q.team && o.goal===c.id).length;
        const value = c.own!==q.team ? 3.8 : Math.abs(c.cap)<.96 ? 4 : .2;
        const score = value - dist(lead,c)*.011 - busy*1.4 + random()*1.6;
        if(score>best){best=score; q.goal=c.id;}
      }
      q.until = sim.t + 17 + random()*10;
      // No flags in team hunt: choose a walkable point near the game's centre,
      // never the nearest opposing player's live position.
      if(!sim.pts.length) {
        q.until = sim.t+6+random()*4;
        q.patrol = sim.map.av;
        for(let i=0;i<9;i++) {
          const a=random()*Math.PI*2,r=12+random()*40;
          const x=sim.map.av.x+Math.sin(a)*r,z=sim.map.av.z+Math.cos(a)*r;
          if(sim.nav.free(x,z)){q.patrol={x,z};break;}
        }
      }
    }
    const b=p.b;
    if(b.goal!==q.goal) b.spot=null;
    b.goal=q.goal; b.goalT=q.until;
    b.at=q.patrol ? [q.patrol.x,q.patrol.z] : null;
  }

  function eye(p) {
    return height(p.f)*.87;
  }
  function reach(sim,p,o,key) {
    const air=botVisibilityScale(sim.o.time,sim.sightWeather,Math.max(0,Math.min(p.y,o.y)));
    return botDistanceBand(key,sim.o.diff,air);
  }
  function sourceY(sim,p) {
    const ride=sim.V.get(p.veh),seat=ride&&vehicle[ride.type]?.seats[p.seat];
    return ride&&seat?ride.y+seat.p[1]+.6:p.y+eye(p);
  }
  function targetY(p) {
    return p.y+(p.veh?1.2:height(p.f)*.65);
  }
  function visible(sim,p,o) {
    if(!o || !o.alive || o.team===p.team || o.prot>sim.t) return false;
    const y=sourceY(sim,p),y2=targetY(o);
    const d=dist(p,o),distance=Math.hypot(d,y-y2);
    const posture=o.veh ? 1 : o.f&F.PRONE ? .6 : o.f&F.CROUCH ? .82 : 1;
    const linger=p.b.tgt===o.id?1.055:1;
    const notice=(p.veh||p.cls===3?116:94)*botVisibilityScale(sim.o.time,sim.sightWeather,Math.max(0,Math.min(p.y,o.y)));
    if(distance>notice*posture*linger) return false;
    if(Math.abs(angle(p.yaw,bearing(p,o)))>1.22*linger) return false;
    return Math.abs(Math.atan2(y2-y,d||.05)-p.pitch)<.91 && sim.w.los(p.x,y,p.z,o.x,y2,o.z);
  }
  function shotWindow(sim,p,o,key,origin) {
    if(!o || p.b.tgt!==o.id || !o.alive || o.team===p.team || o.prot>sim.t || !Number.isFinite(p.b.acquireAt) || p.b.acquireAt>sim.t) return 0;
    const y=sourceY(sim,p);
    const x=origin?.[0]??p.x, z=origin?.[2]??p.z, fy=origin?.[1]??y, ty=targetY(o);
    const distance=Math.hypot(o.x-x,ty-fy,o.z-z);
    const {limit,falloff}=reach(sim,p,o,key);
    if(distance>limit || !sim.w.los(x,fy,z,o.x,ty,o.z)) return 0;
    // Avoid an abrupt jump from easy hits to a hard cutoff. Visibility alone never
    // authorizes a hit; low confidence becomes inaccurate/cautious at the edge.
    const fade=smooth((distance-falloff)/Math.max(1,limit-falloff));
    return 1-.7*fade;
  }
  function noise(sim,p,range) {
    // One fixed, coarse sound sample per event. Don't follow a silent actor.
    if(!p || !p.alive || (p.noise && p.noise.time>sim.t-.16)) return;
    p.noise={x:Math.round(p.x/5)*5,y:p.y+1,z:Math.round(p.z/5)*5,
             time:sim.t,range,until:sim.t+2.25,kind:'sound'};
  }
  function ambient(sim) {
    sim.humanPilots ??= [];
    sim.humanPilots.length=0;
    for(const v of sim.V.values()) if(!v.dead && !groundRide(v) && v.seats[0] &&
        !sim.P.get(v.seats[0])?.bot) sim.humanPilots.push(v);
    // Sprint and engine sounds, never a continuously updating target location.
    for(const p of sim.P.values()) {
      if(!p.alive || (sim.tick+p.id)%14!==0 || sim.t-p.lastFire<.5) continue;
      const ride=sim.V.get(p.veh);
      if(ride && !p.seat && Math.hypot(ride.vx,ride.vz)>5) noise(sim,p,32);
      else if(!ride && p.f&F.SPRINT && Math.hypot(p.vx,p.vz)>3) noise(sim,p,13);
    }
  }
  function perceive(sim,p,dt) {
    const b=p.b,q=p.squad;
    if(b.alert?.until<=sim.t) b.alert=null;
    const current=sim.P.get(b.tgt);
    // Check LOS every frame for the current actor; expensive *searches* are staggered.
    let found=visible(sim,p,current) ? current : null;
    if((b.scan-=dt)<=0){
      b.scan=.23+random()*.13;
      let best=found ? dist(p,found)*.78 : Infinity;
      let ping=null,volume=0;
      for(const o of sim.P.values()) {
        if(o.team===p.team || !o.alive || o.prot>sim.t) continue;
        const d=dist(p,o);
        if(o!==current && d<best && visible(sim,p,o)) {best=d; found=o;}
        if(found) continue;
        const sound=o.noise;
        if(sound && sim.t-sound.time<.64 && sound.time>(b.listened??-1)) {
          const r=dist(p,sound);
          if(r<sound.range){
            const loud=1-r/sound.range-(sim.w.los(p.x,p.y+1,p.z,sound.x,sound.y,sound.z)?0:.38);
            if(loud>volume){ping=sound; volume=loud;}
          }
        }
      }
      if(!found && ping) {
        b.listened=ping.time;
        if(!b.alert || b.alert.time<ping.time) b.alert=ping;
      }
      if(!found && q.report && q.report.until>sim.t && (!b.alert || q.report.time>b.alert.time)
          && Math.hypot(p.x-q.report.fromX,p.z-q.report.fromZ)<34) {
        b.alert=q.report;
      }
    }
    if(!found) {
      if(b.tgt) {b.burst=0;b.fa=0;b.scoped=0;}
      b.tgt=0; b.lost=1; b.last=null; return null;
    }
    const diff=sim.o.diff;
    if(b.tgt!==found.id) {
      const far=smooth((dist(p,found)-18)/67);
      const aimDelay=[.97,.72,.58,.47][diff]+.34*far+.14*random();
      b.acquireAt=sim.t+aimDelay;
      b.see=aimDelay;
      b.burst=0;b.fa=0;
      b.err=[.11,.075,.05,.034][diff]*(.8+random()*.6);
      b.tgt=found.id;
    }
    b.lost=0;
    if(!b.alert || b.alert.kind!=='sight' || sim.t-b.alert.time>.16){
      b.alert={x:found.x,y:found.y+1,z:found.z,time:sim.t,until:sim.t+3.1,kind:'sight',
               fromX:p.x,fromZ:p.z};
      q.report=b.alert;
    }
    return found;
  }

  function resupply(p) {
    const b=p.b;
    b.reserve=Math.min(b.capacity,b.reserve+Math.ceil(b.clip*.3));
  }
  function reload(p,dt) {
    const b=p.b;
    if(b.rel===undefined) return;
    p.f|=F.RELOAD;
    if((b.rel-=dt)>0) return;
    b.rel=undefined;
    if(b.sidearm) {b.mag=loadout(p,'imbat').mag; return;}
    const count=Math.max(0,Math.min(b.reserve,b.clip-Math.max(0,b.mag)));
    b.reserve-=count;
    b.mag=Math.max(0,b.mag)+count;
  }
  function equipment(sim,p) {
    const b=p.b;
    if(weapons[p.wi]==='samyeli' && b.cool<=0) p.wi=weapons.indexOf(b.sidearm?'imbat':p.prim);
    if(!b.sidearm && b.reserve===0 && b.mag<=0) {
      b.sidearm=true; b.rel=undefined; b.mag=loadout(p,'imbat').mag;
      p.wi=weapons.indexOf('imbat'); b.burst=0;
    } else if(b.sidearm && b.reserve>0) {
      b.sidearm=false; b.mag=0; b.rel=loadout(p,p.prim).reload;
      p.wi=weapons.indexOf(p.prim); b.burst=0;
    }
  }

  function aid(sim,p) {
    const need = o => o.hp<78 || (o.bot ? o.b.reserve<o.b.capacity*.7 || o.nades<1
      : o.lastFire>0 && sim.t-o.lastFire<2 && sim.t-(o.lastAid??-30)>14);
    if(need(p)){
      const kit=sim.crates.find(c=>c.team===p.team && c.k==='kit' && c.t>0 && dist(p,c)<17
        && Math.abs(c.y-p.y)<2 && sim.w.los(p.x,p.y+1,p.z,c.x,c.y+.6,c.z));
      if(kit) return {x:kit.x,z:kit.z,stop:2.5,kind:'recover'};
    }
    if(p.cls!==2 || p.gadT>sim.t) return null;
    let ally=null,score=Infinity;
    for(const m of sim.P.values()){
      if(m===p || !m.alive || m.veh || m.team!==p.team || !need(m)) continue;
      const d=dist(p,m),cost=d+(m.squad===p.squad?0:5);
      if(d<21 && cost<score && Math.abs(p.y-m.y)<3 && sim.w.los(p.x,p.y+1,p.z,m.x,m.y+1,m.z)){
        ally=m; score=cost;
      }
    }
    if(!ally && need(p)) ally=p;
    if(!ally) return null;
    if(dist(p,ally)<4) {
      sim.gadget(p,'kit',[p.x,p.y,p.z]);
      ally.lastAid=sim.t;
      return {x:p.x,z:p.z,stop:1,kind:'supply'};
    }
    return {x:ally.x,z:ally.z,stop:2,kind:'support'};
  }

  function passengerRide(sim,p) {
    // Non-road craft need a human at the controls. Don't route them through
    // the terrain field or take over their pilot seat when the player exits.
    if(!sim.humanPilots) return null;
    for(const v of sim.humanPilots) {
      const pilot=sim.P.get(v.seats[0]);
      if(!pilot || pilot.bot || !pilot.alive || pilot.team!==p.team || !v.seats.includes(0) ||
         v.dead || v.hp<vehicle[v.type].hp*.35 || dist(p,v)>15 ||
         Math.abs(v.y-p.y)>2.9 || Math.hypot(v.vx,v.vy,v.vz)>2) continue;
      if(v.type==='heli' && v.y-sim.w.floor(v.x,v.z,v.y+.6,.4)>.9) continue;
      return v;
    }
    return null;
  }

  function crew(sim,p) {
    const q=p.squad,b=p.b;
    const passenger=passengerRide(sim,p);
    if(!passenger && (b.rideUntil<sim.t || !sim.pts.length)) return null;
    let v=q.ride;
    if(v && (sim.V.get(v.id)!==v || !groundRide(v) || v.team!==p.team ||
             !v.seats.includes(0) || v.hp<vehicle[v.type].hp*.3 || q.rideEnd<sim.t)){
      v=q.ride=null;
    }
    // One crew per squad; keep one parked jeep available at the home base.
    if(passenger) v=passenger;
    if(!v && q.members.some(m=>m.veh)) return null;
    if(!v && q.check<=sim.t) {
      q.check=sim.t+.65;
      let best=53,parked=false;
      for(const x of sim.V.values()){
        if(!groundRide(x) || x.team!==p.team || x.hp<vehicle[x.type].hp*.4 ||
          !x.seats.includes(0) || sim.squads.some(s=>s!==q && s.ride===x && s.rideEnd>sim.t)) continue;
        if(!parked && x.type==='jeep' && !x.seats.some(Boolean)) {parked=true; continue;}
        const driver=sim.P.get(x.seats[0]);
        const d=dist(p,x);
        if(d<best && (!driver || (driver.squad===q || (!driver.bot && d<8)))){v=x;best=d;}
      }
      if(v){q.ride=v;q.rideEnd=sim.t+10;}
    }
    if(!v || dist(p,v)>57 || Math.hypot(v.vx,v.vz)>5) return null;
    const d=dist(p,v);
    if(d<4.6 && Math.abs(v.y-p.y)<2.9) {
      const seats=vehicle[v.type].seats;
      const gun=v.seats.findIndex((id,i)=>!id && i>0 && seats[i].w);
      const index=!v.seats[0] ? 0 : gun>=0 ? gun : v.seats.indexOf(0);
      if(index>=0) sim.enter(p,v.id,index);
      if(p.veh) {
        if(index===0) {v.boardUntil=sim.t+3.8; v.dropping=0;}
        b.role=index===0?'driver':seats[index].w?'gunner':'rider';
        b.active=b.role; b.rideUntil=0; b.rel=undefined;
        b.footMag=b.mag; b.footWeapon=p.wi; b.vq=0;
        return null;
      }
    }
    return {x:v.x,z:v.z,stop:1.5,kind:'board'};
  }
  function waitForCrew(sim,p,v) {
    if(sim.over) return true;
    if(v.boardUntil>sim.t && v.seats.includes(0) && p.squad.members.some(m=>m!==p && !m.veh &&
       m.alive && m.b.rideUntil>sim.t && dist(m,v)<23)) {
      v.vx=v.vz=0; return true;
    }
    return false;
  }
  function dismount(sim,p) {
    const b=p.b;
    if(!b?.role) return;
    p.wi=b.footWeapon; b.mag=b.footMag; b.role=null; b.moveTo=null; b.rideUntil=0;
    b.think=0; b.tgt=0; b.active='rally'; b.rel=undefined; b.burst=0;
    b.px=p.x; b.pz=p.z; b.stuck=0;
  }

  // Short, bounded terrain samples: a candidate must be walkable, reachable
  // from the bot and hidden from a previously observed *point*, not a live actor.
  function cover(sim,p,mark) {
    const b=p.b;
    if(b.cover && b.cover.until>sim.t && sim.nav.free(b.cover.x,b.cover.z,p.y) &&
        !sim.w.los(mark.x,mark.y,mark.z,b.cover.x,b.cover.y+.82,b.cover.z)) return b.cover;
    b.cover=null;
    if(b.nextCover>sim.t) return null;
    b.nextCover=sim.t+.65+random()*.5;
    const start=random()*Math.PI*2;
    for(let i=0;i<16;i++) {
      const a=start+i*2.4,r=2.5+(i%4)*1.8,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
      if(!sim.nav.free(x,z,p.y)) continue;
      const y=sim.w.floor(x,z,p.y+1,.3);
      if(Math.abs(y-p.y)>1.35 || !sim.w.los(p.x,p.y+1,p.z,x,y+1,z)) continue;
      if(!sim.w.los(mark.x,mark.y,mark.z,x,y+.82,z)){
        return b.cover={x,y,z,stop:.85,kind:'cover',until:sim.t+2.2};
      }
    }
    return null;
  }
  function decide(sim,p,o) {
    const b=p.b,q=p.squad,m=b.alert;
    const aidTarget=aid(sim,p);
    if(m && (p.hp<57 || b.rel!==undefined || b.duck>0 || sim.t-p.hurtT<1.8)){
      const c=cover(sim,p,m);
      if(c) return c;
    }
    if(aidTarget && (!o || aidTarget.kind==='supply' || p.hp<55)) return aidTarget;
    if(!o && !m) {
      const pick=crew(sim,p);
      if(p.veh || pick) return pick;
    }
    if(o){
      const key=b.sidearm?'imbat':p.prim;
      const band=reach(sim,p,o,key);
      if(dist(p,o)>band.limit*.88){
        return {x:o.x,z:o.z,stop:band.preferred,kind:'approach'};
      }
    }
    if(m && dist(p,m)<58) {
      // Separate game lanes for the two wide slots; use a cached report only.
      const side=p.slot===2 ? -1 : p.slot===3 ? 1 : 0;
      if(side && dist(p,m)>9) {
        const a=bearing(p,m),r=Math.min(13,dist(p,m)*.38);
        const x=p.x+r*(Math.sin(a)*.45+side*Math.cos(a)),
              z=p.z+r*(Math.cos(a)*.45-side*Math.sin(a));
        if(sim.nav.free(x,z,p.y)) return {x,z,stop:1.6,kind:'flank'};
      }
      if(!o) return {x:m.x,z:m.z,stop:4,kind:'search'};
    }
    if(o) return null;
    const lead=q.members.find(a=>a.alive && !a.veh);
    if(lead && lead!==p && dist(lead,p)<46 && dist(lead,p)>5) {
      const d=p.slot===1 ? 0 : p.slot===2 ? -4 : 4;
      const a=Math.atan2(lead.vx,lead.vz);
      return {x:lead.x+Math.cos(a)*d-Math.sin(a)*3,z:lead.z-Math.sin(a)*d-Math.cos(a)*3,
              stop:2,kind:'regroup'};
    }
    return null;
  }

  function plan(sim,p,dt) {
    if(!p.alive){revive(sim,p);return null;}
    if(sim.over){p.f&=~(F.SPRINT|F.FIRE);return null;}
    const b=p.b;
    if(!b.goal || b.goalT<=sim.t || b.goal!==p.squad.goal) objective(sim,p);
    const o=perceive(sim,p,dt);
    if(p.veh){
      const v=sim.V.get(p.veh);
      if(v && !v.seats[0] && groundRide(v) && v.hp>vehicle[v.type].hp*.3 &&
        !v.seats.some(k=>k && !sim.P.get(k)?.bot) && !(v.dropping>sim.t)) {
        v.seats[p.seat]=0; v.seats[0]=p.id; p.seat=0; b.role=b.active='driver'; b.vq=0;
      }
      sim.botVeh(p,b,o,!!o,dt);
      if(!p.veh) dismount(sim,p);
      return null;
    }
    dismount(sim,p);
    equipment(sim,p);
    if(!o&&b.moveTo?.kind==='approach'){b.moveTo=null;b.think=0;}
    if(b.think<=sim.t || (o && b.moveTo?.kind==='board')) {
      b.think=sim.t+.24+random()*.17;
      b.moveTo=decide(sim,p,o);
    }
    if(p.veh) return null;
    if(!b.alert && ['search','flank','cover'].includes(b.moveTo?.kind)) b.moveTo=null;
    b.active=b.moveTo?.kind || (o?'engage':'rally');
    return {target:o};
  }

  function steer(sim,p,dx,dz,speed,yaw,dt) {
    const b=p.b,d=b.moveTo;
    if(!b.tgt && b.alert) yaw=bearing(p,b.alert);
    if(!b.tgt && b.duck>0) b.duck-=dt;
    if(!d) return [dx,dz,speed,yaw];
    p.f &= ~F.SPRINT;
    if(dist(p,d)<d.stop){
      if(d.kind==='cover') p.f|=F.CROUCH;
      return [0,0,0,yaw];
    }
    const a=bearing(p,d);
    const sign=(p.id%2 ? -1 : 1)*(b.n%2 ? -1 : 1);
    for(const k of [0,.54,-.54,1.05,-1.05,1.55,-1.55]) {
      const x=Math.sin(a+sign*k),z=Math.cos(a+sign*k);
      if(sim.nav.free(p.x+x*1.6,p.z+z*1.6,p.y) && sim.nav.free(p.x+x*.8,p.z+z*.8,p.y)){
        const limit=d.kind==='approach' ? 4.7 : b.tgt ? 3 : d.kind==='search' ? 3.8 : 5.9;
        return [x,z,limit,b.tgt || b.alert ? yaw : a];
      }
    }
    return [dx,dz,speed,yaw];
  }
  return {group,spawn,objective,noise,ambient,plan,steer,reload,resupply,waitForCrew,visible,reach,sourceY,targetY,shotWindow};
}
