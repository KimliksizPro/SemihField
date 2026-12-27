import test from 'node:test';
import assert from 'node:assert/strict';
import {createSquadAI,botCombatRanges,botDistanceBand,botVisibilityScale} from '../squad-ai.js';

const F={PRONE:2,CROUCH:1};
const A=createSquadAI({F,vehicle:{tank:{seats:[{p:[0,1.2,0]}]}},height:f=>f&F.PRONE?.62:f&F.CROUCH?1.25:1.78,
  angle:(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),random:()=>.4});
const make=(z=26)=>({p:{id:1,alive:true,x:0,y:2,z:0,pitch:0,yaw:0,team:0,f:0,b:{tgt:2,acquireAt:0}},
  o:{id:2,alive:true,x:0,y:2,z,pitch:0,yaw:Math.PI,team:1,f:0},
  game:{o:{time:'ogle',diff:1},t:1,w:{los:()=>true},V:new Map()}});
test('weapon game ranges are distinct and only cautiously extend with difficulty',()=>{
  assert.ok(botCombatRanges.kible<botCombatRanges.meltem&&botCombatRanges.meltem<botCombatRanges.poyraz);
  assert.ok(botCombatRanges.poyraz<botCombatRanges.kesisleme&&botCombatRanges.hmg<botCombatRanges.topcu);
  const spans=['kible','poyraz','kesisleme','hmg','topcu'].map(key=>[0,1,2,3].map(i=>botDistanceBand(key,i).limit));
  for(const limits of spans){assert.ok(limits[0]<limits[1]&&limits[1]<limits[2]&&limits[2]<limits[3]);assert.ok(limits[3]<100);}
});
test('sight is not permission to shoot; reaction, team, recent stance and protection are separate',()=>{
  const {p,o,game:g}=make(75);
  assert.ok(A.visible(g,p,o));
  assert.equal(A.shotWindow(g,p,o,'poyraz'),0);
  assert.ok(A.shotWindow(g,p,o,'kesisleme')>0);
  o.z=35; p.b.acquireAt=1.6;
  assert.equal(A.shotWindow(g,p,o,'poyraz'),0,'reaction still pending');
  p.b.acquireAt=0;assert.ok(A.shotWindow(g,p,o,'poyraz')>.8);
  p.b.tgt=0;assert.equal(A.shotWindow(g,p,o,'poyraz'),0);
  p.b.tgt=2; o.prot=3;assert.equal(A.shotWindow(g,p,o,'poyraz'),0);assert.equal(A.visible(g,p,o),false);
  o.prot=0;o.team=0;assert.equal(A.visible(g,p,o),false);assert.equal(A.shotWindow(g,p,o,'poyraz'),0);
  o.team=1;o.z=-30;assert.equal(A.visible(g,p,o),false);
  o.z=64;o.f=F.PRONE;assert.equal(A.visible(g,p,o),false);
});
test('fog, rain and elevation affect range and near shots remain dangerous',()=>{
  const {p,o,game:g}=make(55);
  assert.ok(A.shotWindow(g,p,o,'poyraz')>0);
  assert.ok(botVisibilityScale('sabah')<botVisibilityScale('ogle'));
  assert.ok(botVisibilityScale('sabah',{fog:.0055,rain:1})<botVisibilityScale('sabah'));
  assert.ok(botVisibilityScale('sabah',{fog:.004,rain:0},100)>botVisibilityScale('sabah',{fog:.004,rain:0},0));
  g.sightWeather={fog:.006,rain:1};assert.equal(A.shotWindow(g,p,o,'poyraz'),0);
  o.z=22;assert.ok(A.shotWindow(g,p,o,'poyraz')>0);
  o.y=50;assert.equal(A.shotWindow(g,p,o,'poyraz'),0,'height counts toward range');
  assert.equal(A.visible(g,p,o),false,'past sight elevation cone');
});
test('a wall from the firing origin stops the shot even if standing eye can see',()=>{
  const {p,o,game:g}=make();
  g.w.los=(x,y)=>y>3;
  assert.ok(A.visible(g,p,o));
  assert.equal(A.shotWindow(g,p,o,'poyraz',[.5,2.3,.5]),0);
  g.w.los=()=>false;assert.equal(A.visible(g,p,o),false);assert.equal(A.shotWindow(g,p,o,'poyraz'),0);
});
test('vehicle and infantry use explicit source height and reduced edge confidence',()=>{
  const {p,o,game:g}=make(50);
  p.veh=10;p.seat=0;g.V.set(10,{type:'tank',y:4});
  assert.equal(A.sourceY(g,p),5.8);
  const near=A.shotWindow(g,p,o,'hmg');o.z=69;const edge=A.shotWindow(g,p,o,'hmg');
  assert.ok(near>edge&&edge>0);
  o.z=78;assert.equal(A.shotWindow(g,p,o,'hmg'),0);
  assert.ok(A.shotWindow(g,p,o,'topcu')>0);
  o.z=95;assert.equal(A.shotWindow(g,p,o,'topcu'),0);
});
