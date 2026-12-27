import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const src=fs.readFileSync(new URL("../vehicle-ui.js",import.meta.url),"utf8");
const {snapshot,confirmedHit,cameraLabel,resetCamera,cycleCamera,ownsRotorPrompt}=await import("data:text/javascript,"+encodeURIComponent(src));
const v={id:11,type:"tank",x:5,y:10,z:15,hp:1000,fT:[0]};
const def={hp:1000};
const meters={speed:37,gear:"D2",secondary:"ARAZİ",hp:[1,1,1,1],zones:["ZIRH","MOTOR","SOL PALET","SAĞ PALET"]};
const make=()=>({me:{seat:0,alive:true},cfg:{driveHud:true},t:10,tp:true,myV:{...v},w:{floor:()=>7}});
test("driver camera order and non-driver cycle are unchanged",()=>{
 const g=make();
 resetCamera(g,0);
 assert.equal(cameraLabel(g),"Takip");
 for(const name of ["Kokpit","Yüksek takip","Takip"]){cycleCamera(g);assert.equal(cameraLabel(g),name)}
 g.me.seat=1;resetCamera(g,1);assert.equal(cameraLabel(g),"Kokpit");
 cycleCamera(g);assert.equal(cameraLabel(g),"Takip");
 cycleCamera(g);assert.equal(cameraLabel(g),"Kokpit");
});
test("tank readout keeps measured movement and only actionable status",()=>{
 const g=make(), m=snapshot(g,v,def,{},meters);
 assert.equal(m.speed,37); assert.equal(m.gear,"D2"); assert.equal(m.status,""); assert.equal(m.ready,"Hazır");
 const worn={...meters,hp:[.9,.6,.3,.8]};
 const hit=snapshot(g,{...v,fT:[11.2],hp:590},def,{},worn);
 assert.equal(hit.status,"SOL PALET 30%");assert.equal(hit.ready,"Dolum 1,2 sn");assert.equal(hit.damaged,true);
});
test("flight readiness and actual altitude, rotor and load follow the game",()=>{
 const g=make();
 const h={...v,type:"heli",y:68,rot:.74,hr:11,hrl:.78};
 const m=snapshot(g,h,def,{},meters);
 assert.equal(m.agl,61);assert.equal(m.rotor,74);assert.equal(m.ammo,11);assert.equal(m.ready,"Dolum 0,8 sn");
 assert.equal(ownsRotorPrompt(g,h),true);
 g.cfg.driveHud=false;assert.equal(ownsRotorPrompt(g,h),false);
});
test("damage readout is confirmed, seat bound and expires",()=>{
 const g=make();
 confirmedHit(g,17.5,0);g.t+=.1;confirmedHit(g,8.5,2);
 assert.equal(snapshot(g,v,def,{},meters).confirmation?.text,"İmha  +26");
 g.t+=1.4;
 assert.equal(snapshot(g,v,def,{},meters).confirmation,null);
 g.me.seat=1;confirmedHit(g,30,0);
 assert.equal(snapshot(g,v,def,{},meters).confirmation,null);
});
