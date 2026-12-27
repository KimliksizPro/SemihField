import test from "node:test";
import assert from "node:assert/strict";
import {airframe,splashProfiles,landingDamage,obstacleDamage,waterDamage,crashReport,
 vehicleBulletFactor,vehicleContact,infantryContact,impactOrigin,infantrySplash,vehicleSplash} from "../vehicle-balance.js";

const w={height:()=>0,los:()=>true};
const def={hl:3.5,hw:1.6,h:2.5};
test("tank and helicopter splash follow one visible envelope",()=>{
  for(const [kind,s] of Object.entries(splashProfiles)){
    const p={x:4,y:0,z:0};
    const near=infantrySplash(w,[0,.1,0],p,1.75,s.r,s.dmg);
    const middle=infantrySplash(w,[0,.1,0],{...p,x:s.r*.8},1.75,s.r,s.dmg);
    const far=infantrySplash(w,[0,.1,0],{...p,x:s.r+2},1.75,s.r,s.dmg);
    assert.ok(near>middle&&middle>0,kind);assert.equal(far,0,kind);
    assert.equal(infantrySplash({...w,los:()=>false},[0,.1,0],p,1.75,s.r,s.dmg),0);
    const low=infantrySplash({...w,los:(x,y,z,a,b)=>b>1.3},[0,.1,0],p,1.75,s.r,s.dmg);
    assert.ok(low<near&&low>0);
    const v={type:"tank",x:0,y:16,z:0,yaw:0},from=[0,16,7];
    const a=vehicleSplash(w,from,v,def,s.vehicleRadius,149);
    assert.ok(a>0);
    assert.equal(vehicleSplash({...w,los:()=>false},from,v,def,s.vehicleRadius,149),0);
    assert.equal(vehicleSplash(w,[0,2,7],v,def,s.vehicleRadius,149),0);
  }
});
test("arcade contact checks body extent, stance, projectile segment, and hull yaw",()=>{
  const v={type:"tank",x:0,y:2,z:10,yaw:0};
  assert.ok(vehicleContact(v,def,1.45,3,0,0,0,1,30)>6);
  assert.equal(vehicleContact(v,def,2.2,3,0,0,0,1,30),-1);
  v.yaw=Math.PI/2;
  assert.ok(vehicleContact(v,def,2.2,3,0,0,0,1,30)>8);
  assert.equal(vehicleContact(v,def,0,5,0,0,0,1,5),-1);
  const p={x:0,y:0,z:6};
  assert.ok(infantryContact(p,1.78,.14,1.41,0,0,0,1,10)>5);
  assert.equal(infantryContact(p,.62,.14,1.41,0,0,0,1,10),-1);
  assert.equal(infantryContact(p,1.78,.14,1.41,0,0,0,1,3),-1);
  assert.equal(infantryContact(p,1.78,-1,1.41,0,0,0,1,10),-1);
});
test("impact origin moves outside the contact side, not through a wall",()=>{
  let p=impactOrigin(w,2,.04,3,[1,0,0],1,0,0);
  assert.ok(p[0]<2&&p[1]>=.09);
  p=impactOrigin(w,2,12,3,[0,1,0],0,-1,0);
  assert.ok(p[1]>12);
  p=impactOrigin(w,2,-.01,3,null);
  assert.equal(p[1],.09);
});
test("helicopter stays vulnerable without severe low-speed and ordinary damage spikes",()=>{
  assert.ok(airframe.hp>620&&airframe.hp<1000);
  assert.ok(vehicleBulletFactor('heli','poyraz')<.42);
  assert.ok(vehicleBulletFactor('heli','hmg')>vehicleBulletFactor('heli','poyraz'));
  assert.equal(landingDamage(5,4),0);
  assert.ok(landingDamage(12,4)>0&&landingDamage(12,4)<180);
  assert.ok(landingDamage(16,25)>landingDamage(12,4));
  assert.ok(obstacleDamage(5)===0&&obstacleDamage(9)>0);
  assert.ok(waterDamage(3,4)>0&&waterDamage(3,4)<150);
  assert.ok(crashReport(2000,'heli')<airframe.hp);
  assert.equal(crashReport(2000,'tank'),2000);
});
