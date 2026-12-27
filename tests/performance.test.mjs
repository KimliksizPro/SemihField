// Smoke the pure rendering helpers without WebGL or additional dependencies.
// Run from project root: node --test tests/performance.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {actorOccluded,DynamicResolution,quality,RecordPool,modelLod,newBulletPool,bulletRecord,
  newParticlePool,emitParticle} from "../performance.js";

const input=(steps,start,delta,ms,ctrl,scale=1,active=true)=>{
  let next=scale, lows=[scale];
  for(let i=0;i<steps;i++){next=ctrl.update(ms,start+i*delta,active,next);lows.push(next);}
  return {scale:next,min:Math.min(...lows),max:Math.max(...lows)};
};

test("dynamic resolution handles spikes, sustains bounded scale, then recovers",()=>{
  for(const q of Object.values(quality)){
    const d=new DynamicResolution(q);
    const first=input(9,0,17,14,d).scale;
    assert.equal(d.update(90,153,true,first),1);
    assert.equal(d.update(900,180,true,1),1);
    assert.equal(input(400,200,18,10,d).scale,1);
    let scale=1,firstChange=0,now=7000;
    for(let n=0;n<870;n++){
      const ms=q.goal*(scale*.78+.47);
      now+=ms;
      scale=d.update(ms,now,true,scale);
      if(scale<1&&!firstChange)firstChange=n;
      assert.ok(scale>=q.floor&&scale<=1);
    }
    assert.ok(firstChange>13,'never change scale immediately');
    assert.ok(scale<1,'lower scale during sustained rendering pressure');
    const stable=scale;
    assert.equal(input(100,now,20,50,d,stable,false).scale,stable);
    const recovery=input(1800,now+2000,16,10,d,stable,true);
    assert.equal(recovery.scale,1);
  }
});

test("a lower resolution cannot repeatedly trade quality for no frame-time gain",()=>{
  const d=new DynamicResolution(quality.mid);
  let s=1,changes=0;
  for(let n=0;n<630;n++){
    const next=d.update(56,n*56,true,s);
    if(next!==s)changes++;
    s=next;
  }
  assert.ok(changes>=2&&changes<=4);
  assert.equal(s,1);
});

test("LOD boundaries have hysteresis and differ by quality",()=>{
  for(const [name,q] of Object.entries(quality)){
    const k=q.lod[0];
    assert.equal(modelLod(q,k,0),0,name);
    assert.equal(modelLod(q,k,1),1,name);
    assert.equal(modelLod(q,k*.85,1),0,name);
    assert.equal(modelLod(q,k*1.14,0),1,name);
    assert.equal(modelLod(q,210,0),3,name);
  }
  assert.ok(modelLod(quality.ultra,75,0)<modelLod(quality.low,95,0));
});

test("occlusion only when one opaque solid completely covers expanded actor bounds",()=>{
  const wall=(extra={},piece={})=>({kind:"wall",parts:[{s:0,m:8,x:0,y:1.4,z:15,
    sx:12,sy:5,sz:.7,yaw:0,rx:0,rz:0,...extra}],...piece});
  const cam={x:0,y:1.7,z:0};
  const hide=(piece,x=0,y=0,z=35,ray=()=>({col:{id:0}}),camera=cam)=>
    actorOccluded({pieces:[piece],ray},camera,x,y,z);
  assert.equal(hide(wall()),true);
  assert.equal(hide(wall({yaw:.3})),true);
  assert.equal(hide(wall({sx:.9})),false,'partially exposed sides');
  assert.equal(hide(wall({sy:1.6})),false,'low cover');
  assert.equal(hide(wall({s:1})),false,'curved shapes');
  assert.equal(hide(wall({rx:.07})),false,'unknown rotated geometry');
  assert.equal(hide(wall({m:16})),false,'non-structural material');
  assert.equal(hide(wall({}, {dead:true})),false,'destruction');
  assert.equal(hide(wall({z:48})),false,'occluder behind target');
  assert.equal(hide(wall(),14),false,'edge peeking');
  assert.equal(hide(wall(),0,5),false,'vertical peek');
  assert.equal(hide(wall(),0,0,8),false,'too near');
  assert.equal(hide(wall(),0,0,35,()=>null),false,'no center candidate');
  assert.equal(hide(wall(),0,0,35,()=>({col:{id:0}}),{x:0,y:1.7,z:15}),false,'camera inside');
  const left=wall({x:-1,sx:1.3}).parts[0],right=wall({x:1,sx:1.3}).parts[0];
  assert.equal(hide(wall({}, {parts:[left,right]})),false,'gap between parts');
  const piece=wall();
  assert.ok(hide(piece));piece.dead=true;assert.ok(!hide(piece));piece.dead=false;assert.ok(hide(piece));
});

test("expiry, overflow and reset reuse fixed pool records",()=>{
  const p=new RecordPool(30,(_,i)=>({id:i}));
  const instances=new Set(p.free);
  for(let round=0;round<80;round++){
    for(let i=0;i<40;i++)p.take();
    assert.equal(p.active.length,30);
    p.update(o=>o.id%2===0);
    assert.equal(p.active.length,15);
    const ids=new Set([...p.active,...p.free]);
    assert.equal(ids.size,30);
    for(const record of ids)assert.ok(instances.has(record));
    p.clear();
    assert.equal(p.free.length,30);
  }
  assert.equal(p.dropped,800);
  const b=newBulletPool(),n=b.free.at(-1);
  bulletRecord(1,2,3,4,5,6,"test",{}, {x:0,y:0,z:0},2,b);
  assert.equal(b.active[0],n);
  b.update(()=>false);
  assert.equal(n.mz,null);
  assert.equal(n.w,null);
  const smoke=newParticlePool(1);
  emitParticle(smoke,1,2,3,4,5,6,0,1,2,[0,1,0],1,2,12,6,11,.8,.27,.6);
  const old=smoke.active[0];
  smoke.clear();
  emitParticle(smoke,1,2,3,4,5,6,0,1,2,[0,0,1],1,2,undefined,undefined,undefined,.8,.27,.6);
  assert.equal(old,smoke.active[0]);assert.equal(old.em,0);assert.equal(old.g,0);
});
