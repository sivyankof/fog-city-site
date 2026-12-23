// Слова сцены. Язык ставит lang.js в <html lang>.
const words={
 ru:{m:' м',open:'Нью-Йорк · открыто',today:'сегодня',walking:'В пути',claimed:'Ваш!',block:'Квартал ваш!',blockShort:'Квартал ваш',
  streets:['33-я улица','Шестая авеню','34-я улица','Пятая авеню'],
  directions:['Идём на запад по 33-й улице.','Поворачиваем на Шестую авеню.','Идём на восток по 34-й улице.','Сворачиваем на Пятую авеню.','Круг замкнут. Квартал ваш!'],
  blockYours:'Квартал <em>ваш!</em>',cityYours:'Город <em>открыт!</em>',world:'Впереди <em>весь мир.</em>',
  clearing:'туман расходится',revealed:'город открыт',walks:'Прогулка за прогулкой',explored:'100% открыто',
  pause:'Остановить движение',resume:'Включить движение',menu:'Меню',close:'Закрыть'},
 en:{m:' m',open:'New York · open',today:'today',walking:'Walking',claimed:'Yours!',block:'This block is yours!',blockShort:'Block is yours',
  streets:['West 33rd St','Sixth Avenue','West 34th St','Fifth Avenue'],
  directions:['Walk west on 33rd Street.','Turn north onto Sixth Avenue.','Follow 34th Street east.','Turn right onto Fifth Avenue.','The loop is closed. This block is yours!'],
  blockYours:'This block is <em>yours!</em>',cityYours:'The city is <em>open!</em>',world:'A world to <em>explore.</em>',
  clearing:'Clearing the fog',revealed:'City open',walks:'Walk after walk',explored:'100% open',
  pause:'Pause motion',resume:'Resume motion',menu:'Menu',close:'Close'}
}
const lang=()=>document.documentElement.lang==='ru'?'ru':'en',say=()=>words[lang()]
const $=q=>document.querySelector(q), root=document.documentElement,header=$('header'),dlg=$('dialog'),motion=$('#motion'),canvas=$('canvas'),ctx=canvas.getContext('2d')
let still=matchMedia('(prefers-reduced-motion: reduce)').matches,w,h,frame,px=0,py=0,x=0,y=0
const links=[...document.querySelectorAll('header nav a')], sections=links.map(a=>$(a.hash))
const sparks=Array.from({length:105},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6])
function size(){
 w=canvas.width=innerWidth;h=canvas.height=innerHeight;scrollScene()
}
function scrollScene(){
 const offset=$('.story').getBoundingClientRect().top
 root.style.setProperty('--y',still?'0px':Math.min(scrollY,h)*.02+'px')
 root.style.setProperty('--x',(still?19:Math.max(-1,Math.min(1,-offset/h))*-4+19)+'%')
 header.classList.toggle('dark',scrollY>45)
 const active=sections.filter(s=>s.getBoundingClientRect().top<h*.46).pop()
 links.forEach((a,i)=>a.classList.toggle('active',sections[i]===active))
}
function draw(t){
 if(+canvas.style.opacity===0&&canvas.style.opacity!==''){frame=requestAnimationFrame(draw);return}
 ctx.clearRect(0,0,w,h)
 x+=(px-x)*.045;y+=(py-y)*.045
 ctx.fillStyle='#ffdc78'
 for(const [a,b,z,f] of sparks){
 const k=t*.001,r=.65+z*z*2.15
 let u=a*w+Math.sin(k*.5+f)*19+x*z*38,v=h-((b*h+k*(6+z*17)+scrollY*z*.24)%h)+y*z*35
 ctx.globalAlpha=(.46+.42*Math.sin(f+k*2))*(v<h*.22?.48:1)
 ctx.beginPath();ctx.arc(u,v,r,0,Math.PI*2);ctx.fill()
 if(z>.64){ctx.globalAlpha*=.14;ctx.beginPath();ctx.arc(u,v,r*2.6,0,7);ctx.fill()}
 }
 frame=requestAnimationFrame(draw)
}
function update(){
 cancelAnimationFrame(frame);root.classList.toggle('still',still)
 motion.title=still?say().resume:say().pause;motion.setAttribute('aria-label',motion.title)
 size();if(!still)frame=requestAnimationFrame(draw)
}
motion.onclick=()=>{still=!still;update()}
onresize=size;onscroll=scrollScene;onpointermove=e=>{px=e.clientX/w-.5;py=e.clientY/h-.5}
$('#menu').onclick=()=>header.classList.toggle('open')
header.querySelectorAll('a').forEach(a=>a.onclick=()=>header.classList.remove('open'))
update()
// Midtown Manhattan, metres east and south of 40.748787 N, 73.986395 W.
const route=[[114,113],[103,106],[-130,-23],[-137,-27],[-155,-37],[-152,-43],[-128,-86],[-119,-103],[-114,-113],[-106,-108],[-86,-97],[122,19],[145,31],[156,37],[150,48],[118,106],[114,113]]
const dist=[0],block=new Path2D()
route.forEach(([a,b],i)=>{
 block.lineTo(a,b)
 if(i)dist.push(dist[i-1]+Math.hypot(a-route[i-1][0],b-route[i-1][1]))
})
const total=dist.at(-1),clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>clamp(v)**2*(3-2*clamp(v))
function leg(sec){
 const metres=total*clamp(sec/14)
 return [4,8,13,16].filter(i=>metres>=dist[i]).length
}
function point(d){
 let i=1
 while(dist[i]<d&&i<route.length-1)i++
 const [a,b]=route[i-1],[u,v]=route[i],k=clamp((d-dist[i-1])/(dist[i]-dist[i-1]))
 return [a+k*(u-a),b+k*(v-b)]
}
function layer(width,height){
 const c=document.createElement('canvas');c.width=width;c.height=height
 return c.getContext('2d')
}
const views=[...document.querySelectorAll('.map')].map(el=>{
 const c=layer(576,1280);el.append(c.canvas);return c
})
const city=new Image(),hud=new Image(),walker=new Image()
walker.src='home/hero-walk.webp'
city.src='home/manhattan.webp'
const setHud=()=>{hud.src='home/hud-'+lang()+'.webp';return hud.decode()}
const clouds=layer(420,720),fog=layer(360,800)
function makeClouds(){
 const pixels=clouds.createImageData(420,720),v=new Float32Array(420*720)
 let seed=127
 for(let size=128;size>=2;size/=2){
 const n=Math.ceil(420/size)+1,lattice=Float32Array.from({length:n*(Math.ceil(720/size)+1)},()=>((seed=seed*16807%2147483647)/2147483647-.5)*size**.46)
 for(let j=0;j<720;j++)for(let i=0;i<420;i++){
 const a=i/size,b=j/size,q=Math.floor(a)+Math.floor(b)*n,r=ease(a%1),s=ease(b%1)
 v[j*420+i]+=((1-r)*lattice[q]+r*lattice[q+1])*(1-s)+((1-r)*lattice[q+n]+r*lattice[q+n+1])*s
 }}
 v.forEach((f,i)=>pixels.data.set([78+f*5,91+f*5,131+f*6,255],i*4))
 clouds.putImageData(pixels,0,0)
}
makeClouds()
const brush=layer(160,160),grad=brush.createRadialGradient(80,80,0,80,80,80)
grad.addColorStop(0,'#000');grad.addColorStop(.52,'#000a');grad.addColorStop(1,'#0000')
brush.fillStyle=grad;brush.fillRect(0,0,160,160)
function stamp(a,b,r){fog.drawImage(brush.canvas,a-r,b-r,2*r,2*r)}
const samples=Array.from({length:Math.ceil(total/6)},(_,i)=>point(i*6))
const overlay=layer(576,1280)
// Distances are measured from the first block. Stagger the closest streets
// individually, then let the reveal travel through whole neighborhoods.
const cityWide=new Image(),downtown=new Image()
// Тяжёлые карты города и Земля грузятся, когда первый экран уже виден
const later=new Promise(r=>addEventListener('load',()=>setTimeout(r,200)))
later.then(()=>{cityWide.src='home/city.webp';downtown.src='home/center.webp';return Promise.all([cityWide.decode(),downtown.decode()])}).then(()=>{prev=-10}).catch(()=>{})
const zones=districts.map(([radius,x,y,size,points],i)=>{
 const path=new Path2D()
 for(const point of points)path.lineTo(...point)
 path.closePath()
 const at=i<6?.035+i*.047:.31+.53*Math.log(radius/244)/Math.log(15500/244)
 return {path,x,y,size,at}
})
let quality=1,slow=0,moving=false,inView=()=>true
function uncover(q){
 const wide=q>.34?120*Math.pow(270,ease((q-.06)/.92))*.5:0
 for(const zone of zones){
  if(q<=zone.at)break
  if(Math.hypot(zone.x,zone.y)+zone.size<wide||!inView(zone))continue
  if(q>.75&&zone.at<.46)continue
  const k=ease((q-zone.at)/.074)
  fog.globalAlpha=k
  fog.fill(zone.path)
  fog.strokeStyle='black';fog.lineWidth=16;fog.stroke(zone.path)
  stamp(zone.x,zone.y,zone.size*.92*k)
 }
 fog.globalAlpha=1
 const spread=120*Math.pow(270,ease((q-.06)/.92))
 if(q>.06){
  fog.globalAlpha=ease((q-.06)/.28)
  stamp(0,0,spread)
  stamp(0,0,spread*.94)
  fog.globalAlpha=1
 }
}
function illuminate(c,q,z){
 for(const zone of zones){
  if(q<=zone.at)break
  const k=ease((q-zone.at)/.074)
  const pulse=1-ease((q-zone.at-.05)/.12)
  if(q>.91)break
  const alpha=k*(.21+.79*pulse)*(1-ease((q-.63)/.28))
  if(alpha<.015||!inView(zone))continue
  c.globalAlpha=alpha
  c.fillStyle='#39efba62';c.fill(zone.path)
  c.strokeStyle=q<.42?'#6affe1':'#ffd376'
  c.lineWidth=Math.min(12,2.4/z)
  c.stroke(zone.path)
  if(pulse>.05){
   c.fillStyle='#ffdc78'
   c.beginPath();c.arc(zone.x,zone.y,Math.min(28,4/z),0,Math.PI*2);c.fill()
  }
 }
 c.globalAlpha=1
}
function paint(c,sec,blend=0,W=576,H=1280,q=0){
 const CW=c.canvas.width,CH=c.canvas.height
 const fit=Math.min(CW/576,CH/1280)
 const scale=blend?CW/W:1
 
 const wide=blend?Math.max(CW/480,CH/530):2.24
 const origin=Math.min(CW/415,CH/588)
 const pull=ease(q/.944)
 const finalZoom=origin*Math.pow(Math.min(CW,CH)/32400/origin,pull)
 const fadeOut=ease((q-.2)/.32)

 const d=total*clamp(sec/14),[a,b]=point(d),claim=ease((sec-14)/1.45)
 const zoom=blend?(2.24*fit*(1-blend)+wide*blend)*(1-claim)+finalZoom*claim:2.24-claim*.9,camX=a*.79,camY=b*.79
 const tx=CW*.5-zoom*(camX*(1-claim)),ty=CH*(593/1280+blend*.022+claim*blend*.032)-zoom*(camY*(1-claim))
 c.setTransform(zoom,0,0,zoom,tx,ty)
 c.fillStyle="#182138";c.fillRect(-1800,-1800,3600,3600)
 if(q>0){
  c.resetTransform();c.fillStyle='#09132c';c.fillRect(0,0,CW,CH)
  c.setTransform(zoom,0,0,zoom,tx,ty)
  if(cityWide.naturalWidth&&q>.26)c.drawImage(cityWide,-21000,-21000,42000,42000)
  if(downtown.naturalWidth&&q<.63){
   c.globalAlpha=1-ease((q-.38)/.25)
   c.drawImage(downtown,-3200,-3200,6400,6400)
  }
  c.globalAlpha=1-ease(q/.25)
 }
 if(q<.25)c.drawImage(city,-360,-480,720,960)
 c.globalAlpha=1
 fog.setTransform(1,0,0,1,0,0);fog.globalCompositeOperation='source-over'
 const textureScale=Math.max(CW/360,CH/800)
 fog.scale(fog.canvas.width*textureScale/CW,fog.canvas.height*textureScale/CH);fog.drawImage(clouds.canvas,-83+Math.sin(sec*.29)*26,-76+Math.cos(sec*.32)*35,540,958)
 fog.globalCompositeOperation='destination-out'
 const fx=fog.canvas.width/CW,fy=fog.canvas.height/CH
 fog.setTransform(zoom*fx,0,0,zoom*fy,tx*fx,ty*fy)
 for(let k=0;k<255;k+=9)stamp(114+k*.874,113+k*.486,68)
 for(let i=0;i<samples.length&&i*6<=d;i++){
 const [u,v]=samples[i],r=(56+Math.sin(i*.68)*4+Math.cos(i*.31)*4)*(.56+.44*ease((d-i*6)/66))
 stamp(u,v,r)
 }
 stamp(a,b,50)
 for(let k=0;k<220;k+=12)stamp(-155-k*.485,-37+k*.874,58)
 inView=o=>Math.abs(o.x*zoom+tx-CW/2)<CW/2+o.size*zoom&&Math.abs(o.y*zoom+ty-CH/2)<CH/2+o.size*zoom
 if(q>0&&q<.94)uncover(q)
 c.resetTransform()
 c.globalAlpha=1-ease((q-.705)/.235)
 c.drawImage(fog.canvas,0,0,CW,CH);c.globalAlpha=1
 c.setTransform(zoom,0,0,zoom,tx,ty)
 if(q>0&&q<.91)illuminate(c,q,zoom)
 if(claim){
 c.globalAlpha=claim*(1-fadeOut);c.fillStyle='#22edb94d';c.fill(block);c.strokeStyle='#58ffdb';c.lineWidth=7;c.stroke(block);c.globalAlpha=1
 }
 c.globalAlpha=1-ease(q/.19)
 c.beginPath();c.moveTo(...route[0]);route.forEach((p,i)=>{if(dist[i]<d)c.lineTo(...p)});c.lineTo(a,b)
 c.strokeStyle='#ffcb53';c.shadowColor='#ffad25';c.shadowBlur=10;c.lineWidth=1.6;c.setLineDash([2,4]);c.stroke();c.setLineDash([]);c.shadowBlur=0
 const [u,v]=point(d-10),[f,g]=point(d+10)
 c.resetTransform();c.save();c.translate(tx+a*zoom,ty+b*zoom);c.rotate(Math.atan2(g-v,f-u))
 const avatar=(1-blend)*fit+blend*scale*Math.min(1.12,Math.max(.69,W/1300))
 c.scale(avatar,avatar)
 const swing=d<total?Math.sin(sec*14):0
 const glow=c.createRadialGradient(0,0,4,0,0,146);glow.addColorStop(0,'#ffb43899');glow.addColorStop(1,'#ffca5500')
 c.fillStyle=glow;c.beginPath();c.moveTo(0,0);c.arc(0,0,146,-.49,.49);c.fill()
 c.strokeStyle='#ffc65b88';c.lineWidth=3;c.beginPath();c.arc(0,0,49+swing*2,0,Math.PI*2);c.stroke()
 const step=d<total?Math.floor(sec*20)%16:0,cell=walker.naturalWidth/4
 if(cell)c.drawImage(walker,step%4*cell,(step>>2)*cell,cell,cell,-62,-62,124,124)
 c.restore();c.globalAlpha=1
 if(q>.48){
  const edge=Math.min(CW,CH)
  const rim=c.createRadialGradient(tx,ty,edge*.31,tx,ty,edge*.64)
  rim.addColorStop(0,'#07112a00');rim.addColorStop(1,'#07112a')
  c.globalAlpha=ease((q-.48)/.25);c.fillStyle=rim;c.fillRect(0,0,CW,CH);c.globalAlpha=1
 }
 if(blend){
 const shade=c.createLinearGradient(0,0,0,CH)
 shade.addColorStop(0,'#050b26cc');shade.addColorStop(.28,'#060d2400');shade.addColorStop(.67,'#060d2400');shade.addColorStop(1,'#040a20e8')
 c.globalAlpha=blend;c.fillStyle=shade;c.fillRect(0,0,CW,CH);c.globalAlpha=1
 if(claim){
 c.save();c.translate(tx,ty);c.scale(avatar*claim*(1-.78*pull),avatar*claim*(1-.78*pull));c.globalAlpha=1-ease((q-.38)/.25)
 c.shadowColor='#12ffcf';c.shadowBlur=22;c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(-14,28);c.lineTo(-14,-36);c.stroke()
 c.fillStyle='#63ffcc';c.beginPath();c.moveTo(-12,-34);c.lineTo(35,-17);c.lineTo(-12,-2);c.fill();c.restore()
 }
 }
 if(blend<1){
 overlay.clearRect(0,0,576,1280);drawHUD(overlay,d,claim,sec)
 c.globalAlpha=1-ease(blend*1.8);c.drawImage(overlay.canvas,0,0,CW,CH);c.globalAlpha=1
 }
}
function drawHUD(c,d,claim,sec){
 // Original game HUD, with live distance and walking state.
 function crop(x,y,w,h,r){
 c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();c.drawImage(hud,0,0);c.restore()
 }
 crop(17,89,299,97,48)
 for(const [x,y,r] of [[545,227,17],[524,284,36],[524,374,36],[524,462,34],[524,1012,36],[288,1013,71]])crop(x-r,y-r,2*r,2*r,r)
 crop(17,1065,542,193,44)
 c.fillStyle='#313d65';c.fillRect(38,1124,170,32)
 c.font='600 21px Manrope';c.fillStyle='#f0f3ff';c.fillText(say().open,43,1146)
 if(sec<13.9){
 c.globalAlpha=1-ease((sec-13)/.9)
 c.save();c.beginPath();c.roundRect(287,845,336,86,42);c.clip();c.drawImage(hud,0,0);c.restore()
 c.save();c.beginPath();c.arc(333,888,43,0,Math.PI*2);c.clip();c.drawImage(hud,0,0);c.restore()
 c.fillStyle='#29355a';c.fillRect(376,887,140,30);c.font='800 22px Manrope';c.fillStyle='#ffdd89';c.fillText(Math.max(1,Math.round((total-d)*.38))+say().m+' · +150',377,910);c.globalAlpha=1
 }
 c.fillStyle='#253458';c.fillRect(92,1176,118,61)
 c.fillStyle='white';c.font='800 25px Manrope';c.fillText(Math.round(d)+say().m,99,1205);c.font='600 20px Manrope';c.fillText(say().today,99,1229)
 function label(text,y,width){
 const gold=c.createLinearGradient(0,y,0,y+54);gold.addColorStop(0,'#fff4bf');gold.addColorStop(1,'#ffaf30')
 c.fillStyle=gold;c.beginPath();c.roundRect(288-width/2,y,width,54,27);c.fill()
 c.textAlign='center';c.fillStyle='#452614';c.font='800 26px Manrope';c.fillText(text,288,y+35);c.textAlign='left'
 }
 label(claim?say().claimed:say().walking,1061,160)
 if(claim){c.globalAlpha=claim;label(say().block,742,237);c.font='800 76px Manrope';c.fillStyle='#69ffce';c.fillText('⚑',259,616);c.globalAlpha=1}
 c.fillStyle='white';c.font='600 21px Manrope';c.fillText('5:29',60,50);c.fillText('86%',466,50)
 c.beginPath();c.roundRect(211,18,154,40,22);c.fillStyle='#070915';c.fill()
}
const skip=$('#skip'),again=$('#again'),statusText=$('#status')
let start,preview=0,animation,lastPaint=-1,ready=false
const anchor=$('.anchor'),device=$('.device'),opening=$('#opening'),tracker=$('.tracker'),victory=$('.victory'),intro=$('.intro')
let geometry,prev=-10,pos=0,velocity=0,lastTick=0
function measure(){
 const box=anchor.getBoundingClientRect(),base=opening.getBoundingClientRect()
 geometry={width:anchor.offsetWidth,height:anchor.offsetHeight,cx:box.left+box.width/2,cy:box.top-base.top+box.height/2,W:base.width,H:base.height,range:($('#home').offsetHeight-base.height)*465/1720,angle:getComputedStyle(anchor).position==='relative'?4:6}
 prev=-10
}
function immerse(t){
 const {width,height,cx,cy,W,H,range,angle}=geometry
 const target=still?0:Math.min(3.92,Math.max(0,scrollY/Math.max(1,range)))
 // Exact critically damped response: smooth starts and a soft coast to rest
 // independent of refresh rate. Keep native wheel, touch and keyboard input.
 const dt=Math.max(0,Math.min(.075,(t-lastTick)/1000))
 if(still||!lastTick||document.hidden||target>3.9){
  pos=target;velocity=0
 }else{
  const gap=pos-target
  const omega=10.6+10*ease(Math.abs(gap)/.56)
  const decay=Math.exp(-omega*dt),momentum=(velocity+omega*gap)*dt
  pos=clamp((target+(gap+momentum)*decay)/3.92)*3.92
  velocity=(velocity-omega*momentum)*decay
  if(Math.abs(pos-target)<.000022&&Math.abs(velocity)<.00025){pos=target;velocity=0}
 }
 if(lastTick&&Math.abs(velocity)>.01&&t-lastTick<400){slow=slow*.9+(t-lastTick)*.1;if(slow>26&&quality>.5){quality-=.17;slow=16}}
 lastTick=t
 if(!velocity&&moving&&quality<1)prev=-10 // остановились: последний кадр — чёткий
 moving=!!velocity
 const p=pos,entry=ease(p/.235),center=ease(p/.17),fade=ease(p/.115),end=ease((p-3.697)*5)
 const q=clamp((p-.982)/.733),space=clamp((p-1.769)/.643)
 const sec=still?16:1.55+.7*clamp(p/.23)+11.75*clamp((p-.23)/.555)+2*clamp((p-.785)/.115)
 const claimed=ease((sec-14)/1.45)
 if(prev===p&&p>0)return
 if(p===0&&prev===0&&scrollY>0)return
 prev=p
 const ow=width+(W+28-width)*ease((p-.028)/.207),oh=height+(H+28-height)*ease(p/.195)
 const left=cx+(W/2-cx)*center,top=cy+(H/2-cy)*center
 device.style.cssText='width:'+ow+'px;height:'+oh+'px;transform:translate('+(left-ow/2)+'px,'+(top-oh/2)+'px) rotate('+angle*(1-center)+'deg);border-radius:'+(width*.12*(1-entry))+'px'
 intro.style.opacity=1-fade;intro.style.translate=(-fade*16)+'vw 0'
 intro.inert=fade>.95;skip.classList.toggle('on',fade>.95&&end<.05)
 $('.scroll').style.opacity=1-fade
 header.style.opacity=Math.min(1,1-fade+end);header.style.pointerEvents=fade>.95&&end<.5?'none':''
 canvas.style.opacity=1-fade+end
 tracker.style.opacity=ease((p-.19)/.06)
 tracker.querySelector('.where').textContent=claimed>.65?say().blockShort:say().streets[Math.min(3,leg(sec))]
 tracker.querySelector('i').style.width=100*clamp(sec/14)+'%'
 tracker.querySelector('b').textContent=Math.round(total*clamp(sec/14))+say().m+'  ·  '+Math.round(100*clamp(sec/14))+'%'
 const title= q>.43?say().cityYours:say().blockYours
 if(victory.querySelector('h2').innerHTML!==title)victory.querySelector('h2').innerHTML=title
 const reveal=claimed*(1-ease(q/.13))+ease((q-.82)/.13)
 victory.style.opacity=reveal;victory.style.transform='translateY('+((1-reveal)*24)+'px)'
 if(q>0){
  tracker.style.opacity=1-ease(q/.056)+ease((q-.07)/.09)
  if(q>.06){
   const completed=ease((q-.06)/.88)
   tracker.querySelector('.where').textContent=q<.935?say().clearing:say().revealed
   tracker.querySelector('i').style.width=100*completed+'%'
   tracker.querySelector('b').textContent=q<.935?say().walks:say().explored
  }
 }
 const c=views[0],iw=ow-device.clientLeft*2,ih=oh-device.clientTop*2
 const factor=Math.min(2,Math.max(1,devicePixelRatio,576/iw),1920/iw)
 const soft=Math.max(Math.min(1,factor),factor*(entry===1&&velocity?quality:1))
 const rw=entry?Math.round(iw*soft):576,rh=entry?Math.round(ih*soft):1280
 if(c.canvas.width!==rw||c.canvas.height!==rh){c.canvas.width=rw;c.canvas.height=rh}
 const fw=entry===1?Math.round(rw*.54):360,fh=entry===1?Math.round(rh*.54):800
 if(fog.canvas.width!==fw||fog.canvas.height!==fh){fog.canvas.width=fw;fog.canvas.height=fh}
 if(space>0){
  const show=ease((space-.84)/.15)
  tracker.style.opacity=1-ease(space/.084)
  victory.style.opacity=1-ease(space/.085)+show
  if(space>.5){
   victory.querySelector('h2').innerHTML=say().world
   victory.style.transform='translateY('+((1-show)*16)+'px)'
  }
  if(space<.22)paint(c,16,1,iw,ih,1)
  c.save();c.globalAlpha=ease(space/.22)
  orbit.render(c,space,clamp((p-2.48)/1.16))
  c.restore()
 }else paint(c,sec+(p===0&&!still?.1*Math.sin((t-start)/600):0),entry,iw,ih,q)
}
measure()
addEventListener('resize',()=>{measure();run()})
document.fonts.ready.then(measure)
function animateWalk(t){
 if(!ready)return
 const sec=still?16:dlg.open?Math.max(0,(t-preview)/1000):((t-start)/1000+3.3)%19
 if(!dlg.open)immerse(t)
 if(dlg.open){
 if(t-lastPaint>14||lastPaint<0){
 paint(views[dlg.open?1:0],sec);lastPaint=t
 if(dlg.open){
 const caption=say().directions[leg(sec)]
 if(statusText.textContent!==caption)statusText.textContent=caption
 again.hidden=sec<14
 }}
 }
 if(!still)animation=requestAnimationFrame(animateWalk)
}
function run(){measure();cancelAnimationFrame(animation);lastPaint=-1;animateWalk(performance.now())}
function replay(){preview=performance.now();run()}
again.onclick=replay
document.querySelectorAll('.play').forEach(b=>b.onclick=()=>{dlg.showModal();replay()})
$('#close').onclick=()=>dlg.close()
dlg.onclose=run
$('.scroll').onclick=e=>{e.preventDefault();scrollTo({top:still?opening.offsetHeight:geometry.range*.24,behavior:still?'instant':'smooth'})}
motion.addEventListener('click',run)
// Язык сменили кнопкой: перерисовать сцену и панель игры на новом языке
function relabel(){
 $('#menu').setAttribute('aria-label',say().menu);$('#close').setAttribute('aria-label',say().close)
 motion.title=still?say().resume:say().pause;motion.setAttribute('aria-label',motion.title)
}
relabel()
new MutationObserver(()=>{relabel();setHud().catch(()=>{}).then(()=>{prev=-10;if(ready)run()})}).observe(root,{attributes:true,attributeFilter:['lang']})
const fonts=['600','800'].map(w=>document.fonts.load(w+' 20px Manrope','Fog Туман'))
Promise.all([city.decode(),setHud(),walker.decode(),...fonts]).catch(()=>{}).then(()=>{ready=true;start=performance.now();run()})

