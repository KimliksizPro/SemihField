import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const moduleURL = (src) => "data:text/javascript;base64," + Buffer.from(src).toString("base64");
const local = (name) => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const voiceURL = moduleURL(local("radio-voice.js"));
const voice = await import(voiceURL);
const sound = await import(moduleURL(local("soundscape.js").replace('./radio-voice.js', voiceURL)));
const captions = {
 join: ["MERKEZ","Merkezden ekibe. Bağlantı kuruldu."],
 lead: ["EKİP","Birlikte ilerliyoruz. Tamam."],
 claim: ["MERKEZ","Bölge bizde."],
 lost: ["MERKEZ","Dikkat, bölgeyi kaybettik."],
 medic: ["DESTEK","Sağlık çantası burada."],
 resupply: ["DESTEK","İkmal hazır."],
 warn: ["EKİP","Dikkat, yakında bina çöktü!"],
 ack: ["EKİP","Anlaşıldı. Tamam."],
 victory: ["MERKEZ","Görev tamamlandı. Elinize sağlık."],
 defeat: ["MERKEZ","Tur sona erdi. Bağlantı kesiliyor."],
};
const durations = {
 join: 53040, lead: 39120, claim: 30720, lost: 60720, medic: 43680,
 resupply: 44160, warn: 57360, ack: 27840, victory: 61440, defeat: 64560,
};
function node(){
 const param = {setTargetAtTime(){}};
 return {connect(){}, gain:{...param},frequency:{...param},delayTime:{...param},pan:{...param}};
}
function fakeAudio(){
 const au = {n:0, vol:1, b:{}, plays:[], fx:node(),rv:node(),lp:node(),
  c:{createGain:node,createBiquadFilter:node,createDelay:node,createStereoPanner:node,
     createBuffer(ch,length,rate){
        assert.equal(ch, 1);
        const samples=new Float32Array(length);
        return {sampleRate:rate,duration:length/rate,getChannelData(){return samples}};
     }},
  buf(){return {}},
  play(key,vol,opts){
    const source={key,vol,opts,stopped:false,stop(){this.stopped=true}};
    au.plays.push(source);
    return source;
  }};
 return au;
}
test("all ten offline voices decode to the submitted clip lengths and signed 24 kHz PCM", () => {
 assert.deepEqual(Object.keys(voice.radioSamples).sort(),Object.keys(captions).sort());
 const au = fakeAudio();
 sound.init(au,{});
 for(const [cue,encoded] of Object.entries(voice.radioSamples)){
   const pcm = Buffer.from(encoded, "base64");
   const audio = au.b["sf18_"+cue], samples=audio.getChannelData(0);
   assert.equal(audio.sampleRate,24000,cue);
   assert.equal(pcm.length,durations[cue]*2,cue);
   assert.equal(samples.length,durations[cue],cue);
   assert.equal(samples[0],0,cue);
   assert.equal(samples.at(-1),0,cue);
   let min=1,max=-1;
   for(let i=0;i<samples.length;i++){
     const expected=pcm.readInt16LE(i*2)/32768;
     if(samples[i]!==expected)assert.fail(`${cue}: PCM mismatch at sample ${i}`);
     min=Math.min(min,samples[i]);max=Math.max(max,samples[i]);
   }
   assert(min < -.12 && min > -.61 && max > .12 && max < .61,cue);
 }
});
test("each radio cue plays only its matched clip; captions, reply and switches stay independent", () => {
 const au=fakeAudio(), cfg={}, field=sound.init(au,cfg);
 const game={au,me:{alive:true},ui:{},view:"play",t:1};
 const priorDoc=globalThis.document, priorSet=globalThis.setTimeout, priorClear=globalThis.clearTimeout;
 const pending=new Map();
 let n=0;
 try{
   globalThis.document={createElement:()=>({
     setAttribute(){}, style:{}, append(...children){this.children=children},remove(){this.removed=true},
   }), body:{append(node){this.last=node}}};
   globalThis.setTimeout=(fn,ms)=>{pending.set(++n,{fn,ms});return n};
   globalThis.clearTimeout=(id)=>{pending.delete(id)};
   function check(cue){
     const [sender,line]=captions[cue];
     assert.equal(field.caption,line);
     assert.equal(field.line.children[0].textContent,sender+"  /  ");
     assert.equal(field.line.children[1],line);
     const [open,speech,close]=au.plays.slice(-3);
     assert.equal(open.key,"sf18_static");
     assert.equal(speech.key,"sf18_"+cue);
     assert.equal(speech.opts.j,0);
     assert.equal(close.key,"sf18_static");
     assert(close.opts.at>=speech.opts.at+au.b[speech.key].duration+.019);
   }
   sound.radio(game,"join");check("join");
   assert.equal(pending.get(field.reply).ms,3250);
   pending.get(field.reply).fn();check("ack");
   const previousClose = field.radioClose;
   game.t+=20;sound.radio(game,"join");check("lead");
   assert(previousClose.stopped);
   for(const key of ["claim","lost","medic","resupply","warn","ack","victory","defeat"]){
     game.t+=20;sound.radio(game,key);check(key);
   }
   cfg.sfVoice=false;sound.mixChanged(au);
   assert.equal(field.voice,null);
   assert.equal(field.caption,captions.defeat[1]);
   const played = au.plays.length;
   game.t+=20;sound.radio(game,"claim");
   assert.equal(au.plays.length,played+2);
   assert(au.plays.slice(-2).every(x=>x.key==="sf18_static"));
   assert.equal(field.caption,captions.claim[1]);
   cfg.sfRadio=false;sound.mixChanged(au);
   assert.equal(field.caption,"");
   assert.equal(field.radioClose,null);
   game.t+=20;sound.radio(game,"victory");
   assert.equal(au.plays.length,played+2);
   assert.equal(field.caption,"");
 }finally{
   globalThis.document=priorDoc;globalThis.setTimeout=priorSet;globalThis.clearTimeout=priorClear;
 }
});
