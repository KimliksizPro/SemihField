/** V2.0 maps. Terrain/nav/render data derive from the same meter-space layouts. */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a,b,t) => a + (b - a) * t;
const phase = Math.PI;
const routes = (rows) => rows.map(([w,a,...p]) => ({w,a,p}));
const west = [-370, -8], east = [370, 8];
const vadi = {
  id:"vadi", name:"Kızıl Vadi", district:"Kuru kanyon · iç bölge", label:"Teraslar · kara / hava",
  desc:"Kızıl kumtaşı duvarlarının arasında üç güzergâh: tabanda maden hattı, kuzeyde yüksek teras, güneyde kuru dere. Açık düzlükler, dar kaya geçitleri ve maden yapıları.",
  preview:"maps/vadi.svg", procedural:true, dir:"", bio:0, time:"altin", terrainTint:[1.40,.81,.57], ground:[.28,.13,.067], gulls:0,
  load:["Kanyon hazırlanıyor","Teraslar ve maden yolları","Kumtaşı sırtları"],
  av:{x:0,z:4}, end:{x:0,z:0,r:112,h:59}, over:{x:0,z:4,r:285,h:148,y:28},
  pal:{P:[[145,100,64],[179,126,77],[216,172,113],[160,78,47],[210,152,101],[147,125,110],[240,202,159],[110,92,77]],
    road:["#c8a48a","#e3c29a"],tree:"rgba(74,83,51,.62)",edge:"#61412e",roof:"#865143",floor:"#b8a186",void:"#945d40"},
  bases:[west,east],
  flags:[
    ["A","Kuzey Terası",-156,-154,24],["B","Cevher Tesisi",0,4,26],
    ["C","Kuru Dere",-166,161,27],["D","Kızıl Sırt",176,-163,25],["E","Batık Ocak",155,156,26]
  ],
  roads:routes([
    [12,0,[-381,-8],[-286,-20],[-204,-22],[-112,-3],[0,4],[119,-6],[224,-14],[291,0],[381,8]],
    [8,0,[-286,-20],[-260,-75],[-217,-127],[-156,-154],[-73,-143],[11,-154],[89,-174],[176,-163],[230,-99],[291,0]],
    [9,0,[-286,-20],[-246,42],[-226,99],[-166,161],[-80,151],[5,122],[84,129],[155,156],[241,119],[269,57],[291,0]],
    [7,0,[-73,-143],[-56,-91],[-58,-46],[-38,0]], [7,0,[84,129],[61,83],[77,40],[104,-5]]
  ]),
  shots:{home:{p:[74,65,99],t:[-8,32,-49],f:45,n:"Cevher Tesisi"},
    solo:{p:[-160,65,-56],t:[-142,45,-160],f:47,n:"Kuzey Terası"},
    set:{p:[-232,36,100],t:[-157,18,162],f:44,n:"Kuru Dere"},
    keys:{p:[127,53,242],t:[154,17,153],f:45,n:"Batık Ocak"},
    sea:{p:[-310,52,134],t:[-115,38,-7],f:46,v:[4,-1,-1]},
    koy:{p:[120,46,57],t:[3,18,0],f:46,v:[-4,-1,-2]},
    fener:{p:[249,108,-199],t:[174,38,-166],f:48,v:[-3,-3,0],sx:.68}},
  seed:7153
};
const delta = {
  id:"delta", name:"Fener Deltası", district:"Gelgit adaları · kıyı", label:"Kıyı yolları · kara / deniz / hava",
  desc:"İki lagünün çevresinde kuzey ve güney kıyı yolları, ortada tersane. Dolgu geçitleriyle adaları dolaş ya da kanallardan tekneyle dış kıyıya çık.",
  preview:"maps/delta.svg", procedural:true, dir:"", bio:0, time:"sabah", terrainTint:[.88,1.04,1.15], ground:[.10,.157,.151], gulls:1,
  load:["Delta hazırlanıyor","Lagün, dolgu geçitleri, tersane","Kıyı ve gelgit kanalları"],
  av:{x:0,z:7}, end:{x:0,z:7,r:116,h:42}, over:{x:0,z:7,r:265,h:117,y:5},
  pal:{P:[[108,142,129],[164,161,132],[198,198,163],[110,125,130],[186,180,153],[130,143,140],[218,212,165],[90,107,110]],
    road:["#afb6b1","#dad4b3"],tree:"rgba(48,97,79,.61)",edge:"#394f4f",roof:"#9e7258",floor:"#b4bab3"},
  bases:[west,east],
  flags:[
    ["A","Kuzey Dolgusu",-171,-177,25],["B","Tersane",0,8,27],
    ["C","Fener Burnu",-175,172,25],["D","Rüzgâr İstasyonu",171,-177,24],["E","Balıkçı Rıhtımı",170,169,25]
  ],
  roads:routes([
    [12,1,[-381,-8],[-293,-9],[-205,-6],[-103,-7],[0,8],[95,22],[208,20],[288,8],[381,8]],
    [9,1,[-293,-9],[-265,-79],[-226,-144],[-171,-177],[-65,-198],[52,-195],[171,-177],[229,-146],[272,-84],[288,8]],
    [9,1,[-293,-9],[-265,70],[-233,141],[-175,172],[-60,192],[65,188],[170,169],[228,142],[272,84],[288,8]],
    [8,0,[-102,-7],[-102,-34],[-101,-55]], [8,0,[95,22],[97,52],[93,68]]
  ]),
  shots:{home:{p:[72,44,134],t:[-14,9,2],f:48,n:"Tersane"},
    solo:{p:[-277,44,-103],t:[-164,9,-179],f:46,n:"Kuzey Dolgusu"},
    set:{p:[-255,42,253],t:[-172,10,174],f:45,n:"Fener Burnu"},
    keys:{p:[84,29,249],t:[170,8,169],f:44,n:"Balıkçı Rıhtımı"},
    sea:{p:[-62,27,255],t:[-153,14,151],f:43,v:[-2,-1,-3]},
    koy:{p:[56,41,114],t:[0,10,-5],f:45,v:[-1,0,-3]},
    fener:{p:[-226,62,224],t:[-172,18,173],f:45,v:[3,-2,-2],sx:.68}},
  seed:52141
};
for (const m of [vadi,delta]) {
  m.shots.lan = m.shots.home;
  m.v = m.bases.flatMap(([x,z], team) => {
    const d = team ? -1 : 1, yaw = d * phase / 2;
    return [["jeep",team,x+22*d,z+13,yaw],["jeep",team,x+31*d,z+13,yaw],["tank",team,x+24*d,z-16,yaw],
      ["heli",team,x-24*d,z,yaw], ...(m.id === "delta" ? [["boat",team,x+28*d,z+63,yaw],["boat",team,x+31*d,z-63,yaw]] : [])];
  });
  m.v.push(...(m === delta ? [["jeep",-1,-172,-156,-1.5],["jeep",-1,173,150,1.57],["boat",-1,6,79,1.57]] :
    [["jeep",-1,-155,-134,1.57],["jeep",-1,138,144,-1.57],["tank",-1,19,-10,1.57]]));
}
export const newMaps = {vadi,delta};
const ridge = (x,z,a,b,rx,rz,h) => h * Math.exp(-3 * (((x-a)/rx)**2 + ((z-b)/rz)**2));
function segments(roads) {
  return roads.flatMap((r,j) => r.p.slice(1).map(([u,v],i) => {
    const [x,z]=r.p[i], dx=u-x, dz=v-z, l=dx*dx+dz*dz;
    return {x,z,u,v,dx,dz,l,w:r.w,a:r.a,j};
  }));
}
function segDist(s,x,z) {
  const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/s.l);
  return Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz);
}
function roadNear(list,x,z,r) {
  let d=r, seg=null;
  for (const s of list) {
    if (x < Math.min(s.x,s.u)-d || x > Math.max(s.x,s.u)+d || z < Math.min(s.z,s.v)-d || z > Math.max(s.z,s.v)+d) continue;
    const g=segDist(s,x,z);
    if (g<d) { d=g; seg=s; }
  }
  return [d,seg];
}
function terrain(m, list) {
  const isDelta = m===delta;
  return (x,z)=>{
    const grain=Math.sin(x*.047+z*.028)*Math.cos(z*.061-x*.018);
    const [d,s]=roadNear(list,x,z,100);
    if (isDelta) {
      // These causeways are geometry in the heightfield, not uncrossable decoration.
      const cover=1-ramp(s?.j===0?35:25,s?.j===0?69:51,d+(grain-.2)*7);
      const shoal=.9*Math.sin(x*.018+z*.04)+.75*Math.cos(z*.02-x*.024);
      let land=lerp(-8+shoal,5.4+grain*.65,cover);
      land+=ridge(x,z,-176,174,59,63,9)*cover;
      land+=ridge(x,z,171,-177,75,58,4)*cover;
      land=lerp(land,4.6,1-ramp(13,25,d));
      land=lerp(land,5.4,1-ramp(24,46,Math.min(Math.hypot(x-west[0],z-west[1]),Math.hypot(x-east[0],z-east[1]))));
      // Two openings between the lagoons and open water; bridges carry the roads above.
      const cutN=ramp(94,127,-z)*(1-ramp(8,16,Math.abs(x-52)));
      const cutS=ramp(94,127,z)*(1-ramp(8,16,Math.abs(x+60)));
      return lerp(land,-7.6+shoal,Math.max(cutN,cutS));
    }
    const low=15+3.0*Math.cos(x*.011)+.9*grain;
    let rock=ridge(x,z,-112,-83,132,58,42)+ridge(x,z,111,-91,142,79,52)
      +ridge(x,z,-111,76,102,60,47)+ridge(x,z,147,69,118,64,39)
      +ridge(x,z,-294,-218,161,113,67)+ridge(x,z,293,-231,165,112,64)
      +ridge(x,z,-270,246,164,143,57)+ridge(x,z,301,232,153,164,73)
      +32*ramp(226,353,Math.abs(z))+27*ramp(399,496,Math.abs(x));
    // Eroded horizontal bedding, softened at the foot of the mesas.
    rock+=2.4*Math.sin(rock*.43)*ramp(8,31,rock)+ramp(12,36,rock)*grain*2.2;
    const terrace=s?.j===1 ? 18+14*ramp(77,164,Math.abs(z)) : s?.j===2 ? 14+.8*Math.sin(x*.025) : s?.j>=3 ? 17+6*ramp(8,124,Math.abs(z)) : 16+2.1*Math.cos(x*.012);
    return lerp(terrace,low+rock,ramp(10,51,d));
  };
}
function rng(seed) {
  return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
}
function scenery(m,height,list) {
  const r=rng(m.seed), objs=[], trees=[], bush=[], rocks=[], used=[];
  const h=(x,z)=>Math.round(height(x,z)*100)/100;
  const nearSpawn=(x,z)=>m.bases.some(([a,b])=>Math.hypot(x-a,z-b)<21)||m.v.some(v=>Math.hypot(x-v[2],z-v[3])<10);
  const put=(t,x,z,yaw=0,y=h(x,z))=>{ objs.push([t,x,y,z,yaw,objs.length+1]); used.push([x,z]); };
  const line=(t,x,z,dx,dz,n,yaw=0)=>{for(let i=0;i<n;i++)put(t,x+i*dx,z+i*dz,yaw)};
  for (const [x,z] of m.bases) {
    const d=x<0?1:-1, yaw=d*phase/2;
    put("helipad",x-d*24,z-.1,yaw);
    put("flagpole",x-d*7,z-11,yaw);
    put("tent",x+d*5,z+24,yaw);
    put("crates",x+d*15,z+23,yaw);
    put("office",x+d*12,z-27,yaw);
    put("watchtower",x-d*11,z-28,yaw);
    line("stonewall",x-d*6,z+31,d*4.5,0,3);
  }
  if(m===vadi){
    put("oreloader",-14,-23,0);
    put("oreloader",169,139,phase*.5);
    put("headframe",18,28,phase*.5);
    put("conveyor",31,30,phase*.5);
    put("warehouse",-20,24,0);
    put("silo",12,-23,0); put("silo",19,-26,0);
    put("office",-178,-174,phase);
    put("radio",-149,-177,.2);
    put("stoneblock",-176,177,0); put("stoneblock",-165,181,.22); put("stoneblock",-154,180,0);
    put("minecart",135,172,0); put("shed",153,177,phase); put("minecart",145,173,.3);
    put("watchtower",178,-141,0); put("warehouse",202,-160,phase*.5);
    line("stonewall",-183,-169,3.7,0,3); line("stonewall",157,-183,4,0,4);
    line("barrier",-29,-11,8,0,3); line("barrier",7,17,8,0,3);
    for (const [x,z] of [[-245,-54],[-222,79],[53,-171],[69,113],[235,132],[238,-110]]) {
      put("signpost",x+7,z+9,.1);
      put("stoneblock",x-2,z-8,.3);
    }
  } else {
    put("tideframe",-21,-14,0); put("tideframe",18,-10,0);
    put("tidecrossing",52,-195,phase*.5,4.55);
    put("tidecrossing",-60,192,phase*.5,4.55);
    put("warehouse",-25,29,0); put("office",29,36,phase);
    put("lighthouse",-178,201,0); put("shed",-156,183,.1);
    put("tideframe",188,187,phase*.5); put("shed",155,188,-.14);
    put("office",-188,-198,0); put("container",-150,-194,0);
    put("windmill",162,-206,0); put("windmill",191,-201,.3);
    put("radio",188,-162,0);
    for(const [x,z] of [[-42,-35],[48,-28],[-122,-184],[-150,167],[150,155],[171,191]]) {
      put("container2",x,z,0); put("container",x+7,z+4,phase*.5);
    }
    for(const [x,z] of [[-102,-64],[92,73],[-166,-213],[193,213]]) {
      put("pier",x,z,0,1.5);
      put("rowboat",x+6,z+9,.3,0);
    }
    line("barrier",-32,18,8,0,3); line("barrier",6,31,8,0,3);
  }
  for(const [, , x, z, rad] of m.flags) {
    for(let i=0;i<12;i++) {
      const a=r()*phase*2, d=rad*(.56+r()*.62), px=Math.round(x+d*Math.cos(a)), pz=Math.round(z+d*Math.sin(a));
      if(height(px,pz)<1.6||roadNear(list,px,pz,7)[1]||used.some(([x,z])=>Math.hypot(x-px,z-pz)<6)||nearSpawn(px,pz))continue;
      put(["barrel","crates","stoneblock","sandbag","crate"][i%5],px,pz,a);
    }
  }
  for(let i=0;i<2600;i++) {
    const x=Math.round(946*r()-473), z=Math.round(848*r()-424), y=h(x,z);
    if(y<1.5||m.flags.some(([, ,a,b])=>Math.hypot(x-a,z-b)<19)||nearSpawn(x,z)||
        roadNear(list,x,z,9)[1]||used.some(([a,b])=>Math.hypot(x-a,z-b)<9))continue;
    const sl=Math.max(Math.abs(y-h(x+2,z)),Math.abs(y-h(x,z+2)));
    if(sl>1.1)continue;
    if(r()<.35)rocks.push([x,y,z,6.28*r(),.6+2.15*r(),Math.floor(r()*3),.6+r()*.6]);
    else if(m===delta&&r()<.24 || m===vadi&&r()<.077)trees.push([m===delta?2:1,x,y,z,6.28*r(),.57+r()*.65]);
    else if(r()<.69)bush.push([4+Math.floor(2*r()),x,y,z,6.28*r(),.58+r()*.47]);
  }
  return {objs,trees,bush,rocks};
}
/** Payload used by the game's regular heightfield, physics, nav and minimap loaders. */
export function buildMap20(id) {
  const m=newMaps[id];
  if(!m)return null;
  const n=1025, size=(n-1)**2, samples=n*n, bytes=2*samples+8*size+512*512, buffer=new ArrayBuffer(bytes);
  const h16=new Uint16Array(buffer,0,samples), splat=new Uint8Array(buffer,2*samples,8*size);
  const ao=new Uint8Array(buffer,2*samples+8*size);
  const lines=segments(m.roads), evaluate=terrain(m,lines);
  const K=257, sample=new Float32Array(K*K);
  for(let iz=0;iz<K;iz++)for(let ix=0;ix<K;ix++)sample[iz*K+ix]=evaluate(ix*4-512,iz*4-512);
  const height=(x,z)=>{
    x=clamp((x+512)*.25,0,255.9999); z=clamp((z+512)*.25,0,255.9999);
    const a=x|0,b=z|0,o=b*K+a;
    return lerp(lerp(sample[o],sample[o+1],x-a),lerp(sample[o+K],sample[o+K+1],x-a),z-b);
  };
  for(let z=0;z<n;z++)for(let x=0;x<n;x++)h16[z*n+x]=Math.round((height(x-512,z-512)+30)*320);
  const cc=new Float32Array(n), ss=new Float32Array(n);
  for(let i=0;i<n;i++){cc[i]=Math.cos(i*.041)+.4*Math.sin(i*.084);ss[i]=Math.sin(i*.036);}
  const coast=m===delta;
  for(let z=0;z<1024;z++)for(let x=0;x<1024;x++) {
    const o=z*n+x,h=h16[o]/320-30, q=(z*1024+x)*8;
    const sl=Math.max(Math.abs(h16[o+1]-h16[o]),Math.abs(h16[o+n]-h16[o]))/320;
    const gr=cc[x]*ss[z];
    const rock=ramp(.23,coast?.65:1.0,sl)*(coast?.58:.98);
    const other=Math.round(rock*255);
    const soft=Math.round((255-other)*(coast?ramp(2.7,6.2,h+gr*.6):.13*ramp(-.4,.55,gr)*ramp(39,11,h)));
    splat[q]=soft; splat[q+3]=other; splat[q+(coast?2:1)]=255-other-soft;
    if(!(x&1)&&!(z&1))ao[(z/2)*512+x/2]=235+Math.floor(15*ramp(.4,.8,gr*.5+.5));
  }
  // Rasterize surveyed roads over the biome layers (map-space widths shared with the minimap).
  for(const s of lines){
    const width=s.w*.5, radius=Math.ceil(width+2.6);
    for(let z=Math.max(-512,Math.floor(Math.min(s.z,s.v)-radius));z<=Math.min(511,Math.ceil(Math.max(s.z,s.v)+radius));z++)
      for(let x=Math.max(-512,Math.floor(Math.min(s.x,s.u)-radius));x<=Math.min(511,Math.ceil(Math.max(s.x,s.u)+radius));x++){
        const d=segDist(s,x+.5,z+.5), k=1-ramp(width-1,width+2.2,d);
        if(k<.03)continue;
        const q=((z+512)*1024+x+512)*8, target=s.a?7:4;
        if(k*235>splat[q+target]){
          const v=Math.round(k*235);
          const f=(255-v)/Math.max(1,255-splat[q+target]);
          for(let j=0;j<8;j++)if(j!==target)splat[q+j]=Math.round(splat[q+j]*f);
          splat[q+target]=v;
        }
      }
  }
  const points=m.flags.map(([id,name,x,z,r])=>({id,name,x,z,r,y:height(x,z)}));
  const bases=m.bases.map(([x,z],i)=>({x,z,y:height(x,z),yaw:(i?-1:1)*phase*.5}));
  return [buffer,{id:m.id,points,bases,roads:m.roads,...scenery(m,height,lines)}];
}
/** Civilian landmarks modeled with game-native materials and collision primitives. */
export function addMapLandmarks(reg,M) {
  reg.oreloader = n => {
    const steel=0x7f5941, accent=0xc8824b, base=0xab8065;
    n.piece("floor",1e9);
    n.box(M.CONC,base,0,-.52,0,16,.60,9);
    for(const x of [-6,6])for(const z of [-3,3]) {
      n.box(M.CONC,base,x,.04,z,1.2,.48,1.2);
      n.box(M.PAINT,steel,x,.52,z,.47,8.5,.47);
    }
    n.piece("roof",360);
    n.box(M.CORR,accent,0,8.6,0,14,1.1,7.1);
    for(const z of [-3.65,3.65])n.box(M.PAINT,steel,0,8.35,z,14.5,.37,.27);
    for(let i=0;i<6;i++)for(const z of [-3.1,3.1])
      n.box(M.PAINT,steel,-5+i*2,6.92,z,2.2,.18,.13,{rz:i%2?.64:-.64,col:0});
    n.piece("prop",140);
    n.box(M.CORR,0x554234,0,6.35,0,6.7,2.15,5.45);
    n.box(M.CORR,steel,0,5.2,0,2.9,1.15,3);
    n.box(M.PAINT,accent,-2.65,4.18,0,4,1,1.85,{rz:-.48});
  };
  reg.tidecrossing = n => {
    const teal=0x477982, deck=0x858f8a, amber=0xcb985c;
    n.piece("floor",1e9);
    n.box(M.PAINT,deck,0,-.65,0,11,.65,46);
    n.p.cols[n.p.cols.length-1].deck=1;
    for(const x of [-5.3,5.3]) {
      n.box(M.PAINT,teal,x,0,0,.35,1.02,46);
      n.box(M.PAINT,amber,x,.98,0,.4,.12,46,{col:0});
      n.box(M.PAINT,teal,x,-1.02,0,.31,.42,45,{col:0});
      for(const z of [-20.5,20.5])n.box(M.CONC,deck,x,-8,z,1.3,7.35,2.4);
      for(let z=-20;z<=20;z+=4)n.box(M.PAINT,teal,x,1.08,z,.15,.2,.4,{col:0});
    }
  };
  reg.tideframe = n => {
    const teal=0x4b8690, amber=0xf6b452, brace=0x31575e;
    n.piece("floor",1e9);
    for(const x of [-6.25,6.25])for(const z of [-4,4]) {
      n.box(M.CONC,0x708181,x,-.65,z,1.55,1,1.5);
      n.box(M.PAINT,teal,x,.35,z,.45,11.1,.44);
      n.box(M.PAINT,brace,x,.55,z,2.75,.3,.13,{rz:-Math.sign(x)*.68,col:0});
    }
    n.piece("roof",330);
    n.box(M.PAINT,amber,0,11.3,0,14.7,.8,.55);
    for(const x of [-6.3,6.3])n.box(M.PAINT,teal,x,11.06,0,.45,.5,9.15);
    for(const z of [-2.4,2.4]) {
      n.box(M.PAINT,brace,0,11.76,z,13.9,.27,.19);
      for(let i=-6;i<=6;i+=2)n.box(M.PAINT,teal,i,11.13,z,2.3,.36,.22,{rz:i%4===0?.6:-.6,col:0});
    }
    n.piece("prop",95);
    n.box(M.PAINT,amber,1.4,10.75,0,1.6,.66,1.55);
    n.box(M.PAINT,brace,1.4,7.05,0,.05,3.65,.05,{col:0});
    n.box(M.PAINT,amber,1.4,6.79,0,.5,.32,.45,{col:0});
  };
}

const originalLabels = {
  ada:["Akdeniz · ada","Kara / deniz / hava"],
  gecit:["Karlı dağ geçidi · yüksek arazi","Kara / hava · kar motoru"]
};
export function mapCards20(registry, mark, root) {
  return Object.values(registry).map((map,i) => {
    const image = map.preview || map.dir+"onizleme.webp";
    const title = map.district || originalLabels[map.id]?.[0] || "";
    return `<button ${mark("map",map.id)} type="button" aria-label="${map.name} · ${title}">
      <div class="sf-card-art"><img src="${root}assets/${image}" alt="" width="320" height="150"><span class="sf-card-index">${String(i+1).padStart(2,"0")}</span>${map.preview?'<span class="sf-new">YENİ</span>':""}</div>
      <span class="sf-card-name">${map.name}</span><small>${title}</small>
    </button>`;
  }).join("");
}
export function territory20(map) {
  return `<span class="sf-map-label">${map.label||originalLabels[map.id]?.[1]||""}</span><p class="mapd">${map.desc}</p>`;
}
export function bindMapChooser20(root) {
  const grid=root.querySelector(".sf-map-grid");
  grid.addEventListener("keydown",e=>{
    const cards=Array.from(grid.querySelectorAll("button"));
    const current=cards.indexOf(e.target);
    const n=getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length;
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[e.key];
    if(current<0 || (step===undefined && e.key!=="Home" && e.key!=="End"))return;
    const target=e.key==="Home"?0:e.key==="End"?cards.length-1:clamp(current+step,0,cards.length-1);
    e.preventDefault();e.stopPropagation();cards[target].focus();
  });
}
