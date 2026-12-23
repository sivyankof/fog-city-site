// Orthographic ray / sphere intersection, centered initially over Manhattan.
const orbit=(()=>{
 const surface=document.createElement('canvas'),gl=surface.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false})
 const patch=document.createElement('canvas'),mask=patch.getContext('2d')
 const stars=document.createElement('canvas'),sky=stars.getContext('2d')
 let ready=false,program
 function compile(type,src){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,'#version 300 es\n'+src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 async function init(){
  if(!gl)throw Error('software mode')
  program=gl.createProgram()
  compile(gl.VERTEX_SHADER,`
  void main(){
   vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   gl_Position=vec4(2.*v-1.,0.,1.);
  }`)
  compile(gl.FRAGMENT_SHADER,`
  precision highp float;
  uniform vec2 center;
  uniform float radius,turn,time,spin,tilt,west;
  uniform sampler2D night,day,clouds,localMap;
  out vec4 pixel;
  void main(){
   vec2 p=(gl_FragCoord.xy-center)/radius;
   float r=length(p);
   float edge=1.-r;
   float sunlight=max(0.,dot(p,vec2(-.81,.58)));
   if(r>1.){
    float halo=exp(edge*29.)*.35+exp(edge*130.)*.75;
    float dawn=pow(clamp(sunlight/r,0.,1.),35.);
    pixel=vec4(mix(vec3(.12,.43,1.),vec3(.69,.94,1.),dawn),halo*(.48+sunlight)+dawn*.42*exp(edge*12.));
    return;
   }
   vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
   float lat=radians(40.748787-10.850287*turn-tilt),lon=radians(-73.986395-.023605*turn+spin);
   float z=n.z*cos(lat)-n.y*sin(lat);
   vec2 uv=vec2(.5+(lon+atan(n.x,z))/6.2831853,.5-asin(clamp(n.y*cos(lat)+n.z*sin(lat),-1.,1.))/3.14159265);
   vec3 dark=textureLod(night,uv,max(0.,log2(810./radius))).rgb;
   vec2 hi=(uv*vec2(13500.,6750.)-vec2(3075.,947.))/1800.;
   float mask=1.-smoothstep(.39,.5,max(abs(hi.x-.5),abs(hi.y-.5)));
   dark=mix(dark,texture(localMap,hi).rgb,mask*(1.-smoothstep(.32,.54,time)));
   dark*=mix(.07,1.,smoothstep(.2,.44,time));
   vec3 earth=textureLod(day,uv,0.).rgb;
   vec4 vapor=textureLod(clouds,uv+vec2(.014*time+.019*spin/360.,0.),0.);
   float cloud=vapor.a*vapor.r;
   float light=dot(n,normalize(vec3(-.84,.58,-.58)));
   float sun=smoothstep(-.1,.52,light);
   float detail=smoothstep(.23,.48,time);
   float amber=smoothstep(.15,.83,dark.r)*(.27+.73*detail);
   vec3 base=vec3(.012,.036,.095)+dark*vec3(.55,.65,.78)+earth*vec3(.055,.105,.17);
   base+=amber*vec3(1.05,.60,.19);
   vec3 lit=earth*vec3(.79,1.08,1.31)+vec3(.033,.12,.24);
   vec3 color=mix(base,lit,sun);
   color*=mix(.48+.52*detail,1.,smoothstep(.0,.32,r*radius/min(center.x,center.y)));
   color+=vec3(.62,.79,1.)*cloud*(.13+.73*sun);
   float fres=pow(1.-n.z,2.4);
   color+=vec3(.09,.4,1.)*fres*(.8+sun);
   color+=vec3(.51,.89,1.)*pow(1.-n.z,7.)*(.55+sun);
   color+=vec3(.43,.68,.9)*pow(sunlight,26.);
   pixel=vec4(color,1.);
  }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  await Promise.all(earthImages.map(async(src,i)=>{
   const img=new Image();img.src=src;await img.decode()
   gl.activeTexture(gl.TEXTURE0+i)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.generateMipmap(gl.TEXTURE_2D)
   gl.uniform1i(gl.getUniformLocation(program,['night','day','clouds','localMap'][i]),i)
  }))
  ready=true
  prev=-10
 }
 function fallback(){ready=false;if(window.earthImages)loadNight()}
 surface.addEventListener('webglcontextlost',fallback)
 // Снимки Земли большие: берём их после первого экрана
 const pictures=()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src='home/earth-data.js';s.onload=ok;s.onerror=no;document.body.append(s)})
 addEventListener('load',()=>setTimeout(()=>pictures().then(init).catch(fallback),400))
 function background(w,h){
  if(stars.width===w&&stars.height===h)return
  stars.width=w;stars.height=h
  sky.fillStyle='#020617';sky.fillRect(0,0,w,h)
  let seed=3412
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const m=Math.min(w,h)
  for(let i=0;i<180;i++){
   const x=rand()*w,y=h*(.75-.55*x/w)+m*(rand()-.5)*.51,r=m*(.03+.29*rand())
   const g=sky.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,i%3?'#2859ac14':'#703eae16');g.addColorStop(1,'#06092200')
   sky.fillStyle=g;sky.fillRect(x-r,y-r,2*r,2*r)
  }
  for(let i=0;i<w*h/580;i++){
   let x=rand()*w,y=rand()*h,r=.24+Math.pow(rand(),6)*1.5
   sky.fillStyle=['#ffffff','#b0d5ff','#ffe2ad'][i%3];sky.globalAlpha=.25+.75*rand()
   sky.beginPath();sky.arc(x,y,r,0,7);sky.fill()
   if(r>1.57){sky.globalAlpha=.16;sky.fillRect(x-4*r,y-.5,r*8,1);sky.fillRect(x-.5,y-4*r,1,r*8)}
  }
  sky.globalAlpha=1
 }
 // City centers in degrees. The first value is the angle at which the city lights up.
 const stops=[
 [1,'Minsk',53.90,27.56],[6,'Cairo',30.04,31.24],[11,'Istanbul',41.01,28.98],
 [17,'Nairobi',-1.29,36.82],[22,'Dubai',25.2,55.27],[30,'Mumbai',19.08,72.88],
 [39,'Delhi',28.61,77.21],[48,'Dhaka',23.81,90.41],[55,'Bangkok',13.76,100.5],
 [62,'Singapore',1.29,103.85],[69,'Hanoi',21.03,105.85],[75,'Shanghai',31.23,121.47],
 [83,'Seoul',37.57,126.98],[91,'Tokyo',35.68,139.69],[98,'Manila',14.6,120.98],
 [106,'Jakarta',-6.21,106.85],[114,'Perth',-31.95,115.86],[122,'Melbourne',-37.81,144.96],
 [131,'Sydney',-33.87,151.21],[143,'Brisbane',-27.47,153.03],[155,'Auckland',-36.85,174.76],
 [168,'Suva',-18.14,178.44],[181,'Apia',-13.83,-171.75],[194,'Honolulu',21.31,-157.86],
 [205,'Papeete',-17.54,-149.57],[218,'San Francisco',37.77,-122.42],[226,'Vancouver',49.28,-123.12],
 [234,'Los Angeles',34.05,-118.24],[240,'Mexico City',19.43,-99.13],[246,'Chicago',41.88,-87.63],
 [252,'Toronto',43.65,-79.38],[258,'New York',40.71,-74.01],[265,'Havana',23.11,-82.37],
 [272,'Bogotá',4.71,-74.07],[278,'Lima',-12.05,-77.04],[284,'Santiago',-33.45,-70.67],
 [290,'Buenos Aires',-34.6,-58.38],[296,'São Paulo',-23.55,-46.63],[302,'Rio de Janeiro',-22.91,-43.17],
 [309,'Dakar',14.72,-17.47],[316,'Casablanca',33.57,-7.59],[322,'Lisbon',38.72,-9.14],
 [328,'Madrid',40.42,-3.7],[334,'London',51.51,-.13],[339,'Paris',48.86,2.35],
 [344,'Rome',41.9,12.5],[349,'Berlin',52.52,13.4],[354,'Warsaw',52.23,21.01]
 ]
 // Start in New York and travel east. Allow extra scroll distance for the opening city.
 const tour=stops.map(([angle,...city])=>[(angle-258+360)%360,...city])
  .sort((a,b)=>a[0]-b[0]).map(([a,...city])=>[a===0?0:8+a*.97,...city])
 const russian={'Minsk':'Минск', 'Cairo':'Каир', 'Istanbul':'Стамбул', 'Nairobi':'Найроби', 'Dubai':'Дубай', 'Mumbai':'Мумбаи', 'Delhi':'Дели', 'Dhaka':'Дакка', 'Bangkok':'Бангкок', 'Singapore':'Сингапур', 'Hanoi':'Ханой', 'Shanghai':'Шанхай', 'Seoul':'Сеул', 'Tokyo':'Токио', 'Manila':'Манила', 'Jakarta':'Джакарта', 'Perth':'Перт', 'Melbourne':'Мельбурн', 'Sydney':'Сидней', 'Brisbane':'Брисбен', 'Auckland':'Окленд', 'Suva':'Сува', 'Apia':'Апиа', 'Honolulu':'Гонолулу', 'Papeete':'Папеэте', 'San Francisco':'Сан-Франциско', 'Vancouver':'Ванкувер', 'Los Angeles':'Лос-Анджелес', 'Mexico City':'Мехико', 'Chicago':'Чикаго', 'Toronto':'Торонто', 'New York':'Нью-Йорк', 'Havana':'Гавана', 'Bogotá':'Богота', 'Lima':'Лима', 'Santiago':'Сантьяго', 'Buenos Aires':'Буэнос-Айрес', 'São Paulo':'Сан-Паулу', 'Rio de Janeiro':'Рио-де-Жанейро', 'Dakar':'Дакар', 'Casablanca':'Касабланка', 'Lisbon':'Лиссабон', 'Madrid':'Мадрид', 'London':'Лондон', 'Paris':'Париж', 'Rome':'Рим', 'Berlin':'Берлин', 'Warsaw':'Варшава'}
 const rad=Math.PI/180
 function beacons(c,x,y,r,spin,tilt){
  const phi=(29.8985-tilt)*rad
  const factor=Math.min(c.canvas.width,c.canvas.height)/850
  let active
  c.save()
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip()
  for(const [angle,name,lat,lon] of tour){
   const age=spin-angle
   if(age<0)break
   const lambda=(lon+74.01-spin)*rad,beta=lat*rad
   const east=Math.cos(beta)*Math.sin(lambda),forward=Math.cos(beta)*Math.cos(lambda)
   const depth=Math.sin(beta)*Math.sin(phi)+forward*Math.cos(phi)
   if(depth<=0)continue
   const X=x+r*east,Y=y-r*(Math.sin(beta)*Math.cos(phi)-forward*Math.sin(phi))
   const rise=ease(age/1.9),pulse=1-ease(age/11),fade=ease(depth/.22)*rise
   const size=factor*(16+22*pulse)*(.6+.4*depth)
   c.globalAlpha=fade
   const glow=c.createRadialGradient(X,Y,0,X,Y,size)
   glow.addColorStop(0,'#fff9b4');glow.addColorStop(.14,'#ffc035');glow.addColorStop(.44,'#ff912b77');glow.addColorStop(1,'#ff6b0000')
   c.fillStyle=glow;c.fillRect(X-size,Y-size,2*size,2*size)
   c.fillStyle='#fffde3';c.beginPath();c.arc(X,Y,factor*(3.25+3*pulse),0,Math.PI*2);c.fill()
   if(pulse>0){
    c.globalAlpha=fade*pulse
    c.strokeStyle='#ffdf86';c.lineWidth=factor*1.9;c.beginPath();c.arc(X,Y,factor*(9+age*3.6),0,Math.PI*2);c.stroke()
   }
   active={X,Y,name,age,fade,onRight:Math.sin(lambda+age*rad)>0}
  }
  c.restore()
  if(!active)return
  const {X,Y,age,fade,onRight}=active,name=lang()==='ru'?russian[active.name]:active.name
  const opacity=fade*(1-ease((age-(active.name==='New York'?12:8))/5))*(1-ease((spin-357)/3))
  const font=Math.max(15,Math.min(28,(c.canvas.width<c.canvas.height?31:22)*factor))
  c.save();c.font='800 '+font+'px Manrope';c.textBaseline='middle'
  const width=c.measureText(name).width+font*1.4
  const left=onRight?X-width-font*1.55:X+font*1.55,top=Y-font*.84
  c.globalAlpha=opacity;c.fillStyle='#08122ae8';c.strokeStyle='#ffc65eba';c.lineWidth=1.2*factor
  c.beginPath();c.roundRect(left,top,width,font*1.68,font*.84);c.fill();c.stroke()
  c.fillStyle='#fff1bc';c.fillText(name,left+font*.7,Y)
  c.restore()
 }
 // When WebGL is unavailable, project the night texture onto the same sphere on the CPU.
 let pixels
 const software=document.createElement('canvas'),sw=software.getContext('2d')
 function loadNight(){
  const image=new Image()
  image.onload=()=>{
   software.width=2048;software.height=1024
   sw.drawImage(image,0,0,2048,1024);pixels=sw.getImageData(0,0,2048,1024).data
   software.width=software.height=540;prev=-10
  }
  image.src=earthImages[0]
 }
 function cpu(c,x,y,r,spin,tilt,west){
  const phi=rad*(29.8985-tilt),cp=Math.cos(phi),sp=Math.sin(phi),image=sw.createImageData(540,540)
  for(let i=0;i<540*540;i++){
   const X=(i%540-270)/270,Y=(270-Math.floor(i/540))/270,d=1-X*X-Y*Y
   if(d<=0)continue
   const Z=Math.sqrt(d)
   const u=(.5+((-74.01+spin)*rad+Math.atan2(X,Z*cp-Y*sp))/(2*Math.PI))*2048
   const v=(.5-Math.asin(Y*cp+Z*sp)/Math.PI)*1024
   const j=4*((Math.floor(u)&2047)+Math.min(1023,Math.floor(v))*2048)
   const rim=(1-Z)**3,light=Math.max(0,Y-X-Z)*38
   image.data[i*4]=pixels[j]*1.45+rim*70+light
   image.data[i*4+1]=pixels[j+1]*1.36+rim*145+light+5
   image.data[i*4+2]=pixels[j+2]*1.25+rim*255+light+20
   image.data[i*4+3]=255
  }
  sw.putImageData(image,0,0);c.save();c.globalAlpha=ease(west/9)
  c.drawImage(software,x-r,y-r,r*2,r*2);c.restore()
 }
 function render(c,t,progress=0){
  const spin=360*(.68*progress+.32*ease(progress))
  const west=86.567*ease((t-.49)/.20)
  const tilt=43*ease((spin-5)/38)-43*ease((spin-42)/55)+25*ease((spin-111)/80)+22*ease((spin-205)/46)-47*ease((spin-264)/84)

  const w=c.canvas.width,h=c.canvas.height,m=Math.min(w,h)
  const turn=ease((t-.49)/.49),k=ease(t/.96)
  const size=6371000/32400
  const radius=m*size*Math.pow((w<h?.413:.343)/size,k)
  const x=w/2,y=h*(.517+(w<h?-.012:.05)*turn)
  background(w,h)
  c.resetTransform();if(t>.22||!ready)c.drawImage(stars,0,0)
  if(ready){
   if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;gl.viewport(0,0,w,h)}
   gl.uniform2f(gl.getUniformLocation(program,'center'),x,h-y)
   for(const [key,val] of [['time',t],['west',west],['spin',spin],['tilt',tilt],['turn',turn],['radius',radius]])gl.uniform1f(gl.getUniformLocation(program,key),val)
   gl.drawArrays(gl.TRIANGLES,0,3)
   c.drawImage(surface,0,0)
  }else if(pixels){
   cpu(c,x,y,radius,spin,tilt,9)
  }
  if(spin>0)beacons(c,x,y,radius,spin,tilt)
  if(t<.39){
   const r=radius*42000/6371000
   if(patch.width!==1600&&cityWide.naturalWidth){
    patch.width=patch.height=1600
    mask.drawImage(cityWide,0,0,1600,1600)
    mask.globalCompositeOperation='destination-in'
    const edge=mask.createRadialGradient(800,800,360,800,800,800)
    edge.addColorStop(0,'white');edge.addColorStop(1,'#ffffff00')
    mask.fillStyle=edge;mask.fillRect(0,0,1600,1600)
   }
   c.save();c.globalAlpha*=1-ease((t-.16)/.27)
   c.drawImage(patch,x-r/2,y-r/2,r,r)
   c.restore()
  }
  const phi=(40.748787-10.850287*turn)*Math.PI/180,delta=(.023605*turn)*Math.PI/180,lat=40.748787*Math.PI/180
  const a=x+radius*Math.cos(lat)*Math.sin(delta),b=y-radius*(Math.sin(lat)*Math.cos(phi)-Math.cos(lat)*Math.sin(phi)*Math.cos(delta))
  c.save();c.globalAlpha=.72*ease(t/.24)*(1-ease((t-.72)/.25))
  const glow=c.createRadialGradient(a,b,0,a,b,m*.036)
  glow.addColorStop(0,'#ffe998');glow.addColorStop(.15,'#ffb341ad');glow.addColorStop(1,'#ffad2100')
  c.fillStyle=glow;c.fillRect(a-m*.036,b-m*.036,m*.12,m*.12)
  c.fillStyle='#fff7d1';c.beginPath();c.arc(a,b,m*.005,0,7);c.fill()
  c.restore()
 }
 return {render,surface}
})()
