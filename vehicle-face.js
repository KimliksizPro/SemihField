// Display-only instrument art for SemihField's fictional vehicles.
const tau=Math.PI*2, clamp=(n,max=1)=>Math.max(0,Math.min(max,n));
const num=(n,places=0)=>Number.isFinite(n)?n.toFixed(places).replace(".",","):"0";
const colors={metal:"#343831",face:"#202620",hole:"#121815",ticks:"#c4c5ae",paper:"#e3e1c8",warm:"#e4b56d",risk:"#ca7660"};
function line(c,x,y,a,b,stroke,width=1){
 c.beginPath();c.strokeStyle=stroke;c.lineWidth=width;c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
function fill(c,s,...args){c.fillStyle=s;c.fillRect(...args)}
function text(c,label,x,y,size,style=colors.paper,weight=600,align="left"){
 c.fillStyle=style;c.font=`${weight} ${size}px "Barlow Condensed",Arial,sans-serif`;
 c.textAlign=align;c.textBaseline="middle";c.fillText(label,x,y);
}
function bolts(c,pts) {
 for(const [x,y] of pts){
  c.beginPath();c.arc(x,y,3.9,0,tau);c.fillStyle="#131715";c.fill();
  c.beginPath();c.arc(x-.2,y-.5,2.8,0,tau);c.fillStyle="#74756a";c.fill();
  line(c,x-1.55,y+1.1,x+1.45,y-1.25,"#20251f",.9)
 }
}
function frame(c,air){
 const F=air?[[4,223],[21,77],[69,22],[443,22],[492,77],[508,223]]:[[0,223],[27,56],[63,39],[449,39],[485,56],[512,223]];
 c.beginPath();for(let j=0;j<F.length;j++)c[j?"lineTo":"moveTo"](...F[j]);c.closePath();
 const g=c.createLinearGradient(0,20,0,220);
 g.addColorStop(0,"#565b51");g.addColorStop(.22,"#343933");g.addColorStop(1,"#222822");
 c.fillStyle=g;c.fill();c.strokeStyle="#242824";c.lineWidth=2.4;c.stroke();c.save();c.clip();
 fill(c,air?"#333a33":"#3b3d35",0,199,512,25);
 // Molded brow, narrow rubbed edge, and dark channel beneath it.
 for(const [y,h,s] of [[air?22:39,12,"#2b302a"],[air?32:49,2,"#656a5b"],[air?34:51,6,"#252c26"]])fill(c,s,4,y,504,h);
 c.restore()
}
function ring(c,x,y,r,f,scale,max,value,unit){
 c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle="#1a211d";c.fill();c.strokeStyle="#444c42";c.lineWidth=3;c.stroke();
 c.beginPath();c.arc(x,y,r-5,0,tau);c.fillStyle="#1a211c";c.fill();c.lineWidth=1.5;c.strokeStyle="#101612";c.stroke();
 const a0=Math.PI*.75,total=Math.PI*1.5;
 for(let j=0;j<=scale*3;j++){
  const th=a0+j/(scale*3)*total, a=Math.cos(th),b=Math.sin(th), major=j%3===0;
  const inner=r-(major?18:12),outer=r-8;
  line(c,x+inner*a,y+inner*b,x+outer*a,y+outer*b,major?"#e4e0c9":colors.ticks,major?2.1:1);
  if(major){
   const n=j/3; text(c,num(n/scale*max),x+(r-27)*a,y+(r-27)*b,12.7,colors.paper,600,"center")
  }
 }
 const angle=a0+clamp(f)*total, ex=Math.cos(angle),ey=Math.sin(angle);
 line(c,x-ex*12,y-ey*12,x+ex*(r-10),y+ey*(r-10),"#1a1c14",4.6);
 line(c,x-ex*12,y-ey*12,x+ex*(r-10),y+ey*(r-10),colors.warm,2.7);
 c.beginPath();c.arc(x,y,4,0,tau);c.fillStyle="#888878";c.fill();
 text(c,value,x,y+r*.59,26,colors.paper,700,"center");
 text(c,unit,x,y+r*.83,11.5,colors.ticks,650,"center")
}
function slot(c,x,y,w,h){
 fill(c,"#66685a",x,y,w,h);fill(c,"#222821",x+1,y+1,w-2,h-2);fill(c,colors.hole,x+3,y+3,w-6,h-5);
 line(c,x+3,y+2,x+w-3,y+2,"#313a30",1)
}
function tank(c,d) {
 frame(c,false);
 bolts(c,[[52,73],[459,73],[33,199],[479,199]]);
 slot(c,64,75,384,111);
 line(c,197,90,197,167,"#44483b",1);
 text(c,d.speed,83,124,57,colors.paper,700);
 text(c,"km/sa",87,158,17,colors.ticks,650);
 text(c,d.gear,175,146,32,colors.warm,700,"center");
 text(c,"dev/dk",220,97,16,colors.ticks,600);
 const n=clamp(d.rpm/3000);
 for(let j=0;j<18;j++){
  const level=n*18-j,w=8,x=219+j*11.2;
  fill(c,"#3b3a31",x,116,w,16);
  if(level>0)fill(c,j>14?colors.risk:"#c9af70",x,116,w*clamp(level),16);
 }
 for(const [j,n] of [[0,0],[6,1],[12,2],[17,3]]){
  const x=223+j*11.2;
  line(c,x,136,x,140,"#999986",1);text(c,String(n),x,148,13,colors.ticks,600,"center");
 }
 text(c,d.rpm,428,160,27,colors.paper,700,"right");
 if(d.alarm)text(c,d.alarm,220,162,16,colors.warm,700);
 line(c,78,208,432,208,"#54594e",1.35);
}
function air(c,d) {
 frame(c,true);
 bolts(c,[[55,70],[457,70],[31,204],[481,204]]);
 const top=Math.max(60,Math.ceil(d.top/40)*40), rotor=d.rotor;
 ring(c,132,119,66,d.speed/top,4,top,d.speed,"km/sa");
 ring(c,385,119,66,rotor/100,4,100,rotor+"%","ROTOR");
 slot(c,211,74,94,85);
 text(c,"YERDEN",258,91,15,colors.ticks,650,"center");
 text(c,d.agl,258,117,39,colors.paper,700,"center");
 text(c,"m",258,141,14,colors.ticks,650,"center");
 line(c,223,169,292,169,"#5c6155",1.25);
 const vy=Math.abs(d.climb)<.15?0:d.climb;
 text(c,(vy>0?"+":"")+num(vy,1)+" m/sn",258,184,20,colors.paper,650,"center");
 if(d.alarm)text(c,d.alarm,258,205,14,colors.warm,700,"center")
}
export function drawVehicleFace(c,type,d) {
 c.clearRect(0,0,512,224);
 if(type==="heli")air(c,d);else tank(c,d);
}
