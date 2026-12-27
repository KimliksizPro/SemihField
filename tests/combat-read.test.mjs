import assert from "node:assert/strict";
import fs from "node:fs";
const src=fs.readFileSync(new URL("../combat-read.js",import.meta.url),"utf8");
const {addDirection,bearing,sector,liveDirections,shotPasses,targetRead,drawDirections,drawTarget}=await import("data:text/javascript,"+encodeURIComponent(src));
const eye={x:0,y:1.4,z:0};
const cams={position:{...eye}};
const fire=(dist,offset,range,y=1.4)=>shotPasses(eye,{x:dist,z:offset,y},{x:-1,y:0,z:0},range);
assert.equal(fire(100,4,120).d,4);
assert.equal(fire(100,4,70),null);
assert.equal(fire(100,6,120),null);
assert.equal(fire(100,3,120,8),null);
assert.equal(fire(-100,2,120),null);
for(const [x,z,label] of [[-6,0,"SAĞ"],[6,0,"SOL"],[0,6,"ÖN"],[0,-6,"ARKA"]]){
 const a=[];
 assert.equal(addDirection(a,"near",x,z,0,0,0),true);
 assert.equal(sector(bearing(a[0].az,Math.PI)),label);
 assert.equal(sector(bearing(a[0].az,Math.PI*2)),{SAĞ:"SOL",SOL:"SAĞ",ÖN:"ARKA",ARKA:"ÖN"}[label]);
 assert.ok(addDirection(a,"hit",x+.02,z+.01,0,0,.1));
 assert.equal(a[0].type,"hit"); assert.equal(a.length,1);
 assert.equal(addDirection(a,"near",x,z,0,0,.12),false);
 assert.equal(liveDirections(a,.8).length,1);
 assert.equal(liveDirections(a,1.5).length,0);
}
const a=[];assert.equal(addDirection(a,"hit",null,3,0,0,3),false);
assert.equal(addDirection(a,"hit",0,.1,0,0,3),true);
assert.equal(a[0].az,null);
addDirection(a,"armor",-5,-5,0,0,3);addDirection(a,"near",0,-1,0,0,3);addDirection(a,"near",5,-5,0,0,3);
assert.equal(a.length,3);
const drawn=[];
const c=new Proxy({},{
 get:(o,k)=> k==="measureText" ? (()=>({width:105})) :
   ["fillText","arc","lineTo","stroke","save","restore","fillRect","moveTo","rotate","translate","beginPath","closePath","fill"].includes(k)?((...vs)=>{drawn.push([k,...vs])}):o[k]
});
drawDirections({x:c,w:960,h:540,u:1},a,3,Math.PI);
assert.equal(drawn.find(([m])=>m==="fillText")[1],"YAKIN HASAR");
assert(drawn.some(([m])=>m==="arc"));
function actor(x,z,team=1,ext={}){return {id:x+z,x,z,y:0,alive:true,dead:0,veh:0,team,f:0,spot:1,name:"SECRET",sol:{vis:true,g:{visible:true}},...ext}}
const targets=new Map([[1,actor(0,30)],[2,actor(10,10,0)],[3,actor(7,30)],[4,actor(-5,10,1,{veh:8})]]);
const hud={x:c,w:960,h:540,u:1,proj:(x,y,z)=>z>0?[480+x*4,270]:null};
const game={cfg:{},P:targets,me:{id:9,team:0},ads:0,w:{los:()=>true}};
const read=(front,fog)=>targetRead(hud,game,cams,eye,fog,front,()=>1.8);
assert.equal(read().x,480);assert.equal("name" in read(),false);
game.w.los=(a,b,c,d,e,f)=>d!==0;assert.equal(read().x,508); // other visible target, spotted first one stays hidden
game.w.los=()=>false;assert.equal(read(),null);
game.w.los=()=>true;cams.position.z=-5;game.w.los=(x,y,z)=>z>=0;assert.equal(read(),null); // third-person view blocked
cams.position.z=0;game.w.los=()=>true;assert.equal(read(null,{x:2,y:.028,w:4}),null);
game.cfg.threatTag=false;assert.equal(read(),null);game.cfg.threatTag=true;
targets.clear();targets.set(0,actor(0,90));assert(read());assert.equal(read([.8,.9,.85,1]),null);
targets.clear(); targets.set(0,actor(0,31,1,{sol:{vis:true,g:{visible:true,rotation:{y:Math.PI/2}},jp:[{},{},{},{x:0,y:1.4,z:1.5}]}}));
assert.equal(read().x,486);
game.fx={p:[{x:.75,y:1.4,z:15.5,life:2,t:.32,s0:2,s1:5,a:.87,tile:0,em:0}]};
assert.equal(read(),null); // dense intervening smoke; ray to animated neck is otherwise open
game.fx.p[0].x-=10;assert.equal(read().x,486);
drawTarget(hud,{x:480,y:270,dy:11,alpha:1});assert.equal(drawn.filter(([m])=>m==="fillText").length,1);
console.log("PASS bearing directions, rotation, expiration, priority, bounded and clipped near pass, hostile-only LOS + weather target");
