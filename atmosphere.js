// SemihField, V1.4. All weather state belongs to this game, not the window.
// uFront = (precipitation, retained water, cloud cover, wave multiplier).
// The same four numbers drive the sky, terrain and both water render paths.
const mix = (a, b, w) => a + (b - a) * w;
const sat = n => Math.max(0, Math.min(1, n));
const smooth = x => (x = sat(x), x * x * (3 - 2 * x));
const dirty = new WeakMap();

// Each local solo round owns a client heightfield and a separate simulation
// heightfield. Both sample w.h. The pristine encoded height field never changes.
export function restoreCraters(world, heightUniform) {
  const indices = dirty.get(world);
  if (!indices) return;
  for (const i of indices) world.h[i] = world.u16[i] / 320 - 30;
  dirty.delete(world);
  const map = heightUniform.value;
  if (map?.image.data === world.h) map.needsUpdate = true;
}

function crater(app, u, x, z, size) {
  const w = app.w, sim = app.game?.net?.sim?.w;
  if (!app.isSolo || sim?.id !== w.id || Math.max(Math.abs(x), Math.abs(z)) > 505) return;
  if (w.height(x,z) < .7 || w.normal(x,z)[1] < .84) return;
  const radius = size * 3.15, depth = size * .43;
  const cx = x + 512, cz = z + 512;
  const soil = (a,b) => {
    const i = a + b*1024;
    // Keep buildings, rock faces, frozen lake and paved ground anchored.
    const p = i*8, s = w.splat;
    return w.cover[i] > -59 ? 0 : sat(1 - (s[p+3] + s[p+5] + s[p+7] + (app.map.bio ? s[p+2] : 0))/255);
  };
  if (soil(Math.floor(cx),Math.floor(cz)) < .33) return;
  let wc = dirty.get(w), sc = dirty.get(sim);
  if (!wc) dirty.set(w, wc = new Set());
  if (!sc) dirty.set(sim, sc = new Set());
  // Smooth bowl with a low displaced rim. Clamp repeated hits to preserve
  // traversability and the baseline nav mesh. Upload only on an actual event.
  let touched = false;
  for (let b=Math.ceil(cz-radius); b<=cz+radius; b++) {
    for (let a=Math.ceil(cx-radius); a<=cx+radius; a++) {
      const r = Math.hypot(a-cx,b-cz)/radius;
      if (r >= 1) continue;
      const i = a+b*1025, base = w.u16[i]/320-30;
      const delta = (.16*smooth((r-.52)/.26)*smooth((1-r)/.22) - smooth(1-r/.79))*soil(a,b)*depth;
      if (!delta || base < .58) continue;
      const h = Math.max(.18,base-.72,Math.min(base+.12,w.h[i]+delta));
      wc.add(i); sc.add(i);
      w.h[i] = sim.h[i] = h;
      touched = true;
    }
  }
  if (touched) u.uHgt.value.needsUpdate = true;
}

// One instanced draw. Recycle a world-space volume around the camera; never
// rain through roofed cells or overlay the viewmodel. Lite uses hardware depth.
function rainMesh(R, u, lib) {
  const { Geometry, Attribute, Instance, Material, Mesh, DoubleSide } = lib;
  const n = [1050,1750,2850,4150,5650][R.qi+1] || 1050;
  const geo = new Geometry();
  geo.setAttribute("position", new Attribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  geo.setIndex([0,1,2,0,2,3]);
  const seeds = new Float32Array(4*n);
  let seed = 43129;
  for (let i=0; i<seeds.length; i++) seeds[i] = (seed=seed*16807%2147483647)/2147483647;
  geo.setAttribute("aDrop", new Instance(seeds,4));
  const mat = new Material({
    uniforms:{...u, uDrift:{value:0}},
    transparent:true, side:DoubleSide, depthTest:!!R.q.lite, depthWrite:false, toneMapped:false,
    vertexShader:`
      uniform vec3 uCamP;
      uniform float uTime, uDrift, uWind;
      uniform vec4 uFront;
      uniform highp sampler2D uCover;
      uniform vec2 uRes;
      attribute vec4 aDrop;
      varying vec2 vQ;
      varying float vOpacity;
      void main(){
        vec3 box=vec3(29.,19.,29.);
        float speed=12.5+6.*aDrop.w;
        vec3 pos=aDrop.xyz*box + vec3(2.4*uDrift, -uTime*speed, 1.35*uDrift);
        pos = mod(pos-uCamP+.5*box,box)-.5*box+uCamP;
        vec4 center=viewMatrix*vec4(pos,1.);
        float d=-center.z;
        vec3 slant=mat3(viewMatrix)*normalize(vec3(2.4*uWind,-speed,1.35*uWind));
        vec2 axis=normalize(slant.xy+vec2(.0001));
        float width=max(.005, .86*max(d,.1)/(projectionMatrix[1][1]*uRes.y));
        vec3 offset=slant*position.y*(.098+.102*aDrop.w);
        offset.xy+=vec2(-axis.y,axis.x)*width*position.x;
        float roof=texture2D(uCover,(pos.xz+512.)/1024.).r;
        vOpacity=step(roof+.1,pos.y)*smoothstep(.5,2.,d)*(1.-smoothstep(10.,14.,length(pos-uCamP)));
        vOpacity*= (.15+.20*aDrop.w)*smoothstep(0.,.25,uFront.x);
        vQ=position.xy;
        gl_Position=projectionMatrix*(center+vec4(offset,0.));
      }`,
    fragmentShader:`
      precision highp float;
      uniform highp sampler2D uDepth;
      uniform vec2 uRes;
      varying vec2 vQ;
      varying float vOpacity;
      void main(){
        ${R.q.lite ? '' : 'if(texture2D(uDepth,gl_FragCoord.xy/uRes).r<gl_FragCoord.z) discard;'}
        float fade=(1.-abs(vQ.x)*.7)*smoothstep(-1.,.65,vQ.y);
        gl_FragColor=vec4(vec3(.71,.84,.96),vOpacity*fade);
      }`
  });
  mat.forceSinglePass = true;
  const mesh = new Mesh(geo, mat);
  mesh.name="Yağmur";
  mesh.frustumCulled=false; mesh.renderOrder=23; mesh.visible=false;
  R.trans.add(mesh);
  return {mesh,n};
}

export function createAtmosphere(app, lib) {
  const { u } = lib, R=app.R, front=u.uFront.value;
  const {mesh,n}=rainMesh(R,u,lib);
  let elapsed=0, wet=0, lastPreset, lastMap, lastGame, gustTime=0;
  const current = {rain:0,fog:0,wind:0,wet:0};
  function update(dt) {
    const preset=R.sky.P, map=app.map, game=app.game;
    const mode=game?.time || app.skyN;
    const active=!!app.cfg.dynamicWeather, snow=!!map.bio;
    const moving=!(game && app.isSolo && app.ui.mode==="pause");
    const step=moving ? Math.min(dt,.25) : 0;
    if (lastPreset!==preset || lastMap!==map || lastGame!==game) {
      elapsed=0;
      wet=mode==="firtina" && active && !snow ? .77 : 0;
      lastPreset=preset; lastMap=map; lastGame=game;
    }
    elapsed+=step;
    // Broad fronts cross the map on a ~3-minute cycle. Time of day controls
    // the opening state; a storm can arrive without rebuilding the sky map.
    const phase=elapsed*.035 + ({firtina:1.35, sabah:.03, altin:-.73, ogle:-1.47}[mode]??0);
    const cover=active ? smooth((Math.sin(phase)+.39)*.74) : 0;
    const rain=active ? smooth((cover-.46)/.54)*(.82+.18*Math.sin(elapsed*.29+1.3)) : 0;
    const fog=active ? .37*cover+.52*smooth((Math.sin(phase-.72)-.08)*1.14) : 0;
    const wind=(snow?1.5:1)*(active ? .89+.74*cover+.19*Math.sin(elapsed*.82)+.1*Math.sin(elapsed*1.73) : 1);
    const water=active && !snow ? rain : 0;
    wet=active && !snow ? mix(wet, water, 1-Math.exp(-step*(water > wet ? .34 : .027))) : 0;
    u.uWind.value=wind;
    front[0]=water; front[1]=wet; front[2]=cover; front[3]=1+.57*water+.11*cover;
    const [base,falloff,lum,haze]=preset.fog;
    u.uFog.value.set(base+.0036*fog,falloff*(1-.26*fog),lum*(1-.16*cover),haze+2.1*fog);
    const [mask,scale,density]=preset.cloud;
    u.uCloud.value.set(mask-.09*cover,scale,Math.min(.9,density+.15*cover),0);
    for (const light of R.lights) light.intensity=1-.39*cover;
    u.uSunCol.value.setRGB(...preset.sun).multiplyScalar(preset.si*(1-.44*cover));
    gustTime+=wind*Math.min(dt,.5);
    u.uGust.value=mesh.material.uniforms.uDrift.value=gustTime;
    mesh.geometry.instanceCount=Math.ceil(n*water);
    mesh.visible=water>.01 && !R.post.under;
    // Cold map retains its native snow layer rather than superposing rain.
    if(app.kis?.snow) app.kis.snow.geometry.setDrawRange(0, Math.round(app.kis.snow.geometry.attributes.position.count * (active ? .46 + .54 * rain : 1)));
    current.rain=water; current.fog=u.uFog.value.x; current.wind=wind; current.wet=wet;
  }

  function blast(fx,kind,x,y,z,size) {
    const floor=fx.w.height(x,z);
    const ground=y-floor<1.35 && y-floor>-.65;
    if (ground) crater(app,u,x,z,size);
    if ((x-R.cam.position.x)**2+(z-R.cam.position.z)**2>230**2) return;
    // Low rolling material and a darker rising core have separate lifetimes.
    const budget = [3,5,8,11,14][R.qi+1]||3;
    const surface=app.map.bio ? [.75,.8,.86] : current.wet>.5 ? [.29,.245,.215] : [.61,.48,.32];
    for(let j=0;j<budget;j++){
      const angle=j*2.4+Math.random()*.36, dx=Math.cos(angle), dz=Math.sin(angle);
      if(ground) fx.smoke(x+dx*size,y+.14,z+dz*size,{
        s0:.7*size,s1:3.6*size,life:1.7+Math.random()*.8,c:surface,
        a:.44-.14*current.wet,vx:dx*7,vy:.3+Math.random(),vz:dz*7,drag:2.8,g:.64,soft:.6
      });
      fx.smoke(x+dx*size*.35,y+.56,z+dz*size*.35,{
        s0:.65*size,s1:5.1*size,life:4.2+Math.random()*2.3,c:[.095,.09,.088],
        a:.56,vx:dx*2.1,vy:2+Math.random()*2.4,vz:dz*2.1,drag:1.18,g:-.5,soft:1.6
      });
    }
  }
  return {update,blast,current};
}
