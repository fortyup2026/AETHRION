import {height,build} from './mundo.js'
const $=s=>document.getElementById(s), icon=s=>'<svg aria-hidden="true"><use href="#'+s+'"/></svg>'
const {cos,sin,PI,atan2,min,max,hypot,round,abs}=Math,clamp=(x,a,b)=>max(a,min(x,b)),mix=(x,y,t)=>x+(y-x)*t
const {places:raw,groups,tours}=window.CETRIOS
const places=raw.map(p=>({...p,x:p.x*1536,z:p.y*1024,town:['capital','city'].includes(p.type)||['islas-tronox','islas-aureas','colinas-vorlen','valle-arden','lagos-eldra'].includes(p.id)}))
const profiles={
 aethrion:[49,48],liedor:[12,13],cicus:[12,7],velmor:[15,21],'pesero-hielo':[11,6],darvanis:[19,29],
 'lagos-eldra':[10,17],'valle-arden':[12,17],serynth:[15,26],'colinas-vorlen':[10,6],
 'puerto-libar':[13,23],'reino-kaeldor':[17,24],'reino-drakonia':[16,27],'reino-luxoria':[18,29],
 'reino-azzura':[15,22],'tierras-heladas':[9,21],'islas-tronox':[14,33],'islas-aureas':[12,11]
}
for(let p of places){[p.radius,p.top]=profiles[p.id]||[0,p.id==='desierto-kael'?20:4]}
const by=id=>places.find(p=>p.id===id),title=p=>p.id==='roca-guardian'?'Lomira':p.name
const panel=$('panel'),sheet=$('sheet'),plane=$('chart').getContext('2d'),mini=$('mini').querySelector('canvas').getContext('2d')
const radar=new Image();radar.src='terrain/radar.webp'
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let w,h,ratio,H,view,chosen=by(location.hash.slice(1))||places[0],mapMode=false,names=true,mist=true,hour='Día',night=0,dusk=0,minutes=0
let map={x:768,z:512,k:1},cam={},tween,trip,speed=1,msg,keys=new Set(),joyX=0,joyY=0,climb=0,quality=1,frameAt=0
let points=new Map(),lastPinch=0,held=false
const zoom=()=>min(w/1536,h/1024)*map.k
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function note(t){clearTimeout(msg);$('msg').hidden=false;$('msg').textContent=t;msg=setTimeout(()=>$('msg').hidden=true,2600)}
function choose(p){
 chosen=p;history.replaceState(null,'','#'+p.id);$('thumb').src=p.views[0].thumb
 $('category').textContent=p.id==='roca-guardian'?'Lomira':p.label;$('name').textContent=p.name
 for(let q of places)q.node.classList.toggle('chosen',q===p)
}
function resetStick(){joyX=joyY=0;$('stick').lastElementChild.style.transform='none'}
function reset(){resetStick();keys.clear();climb=0;points.clear();lastPinch=0}
function show(k,t,html){
 reset();sheet.innerHTML='<small>'+k+'</small><h2 id="title">'+t+'</h2>'+html
 if(!panel.open)panel.showModal();panel.scrollTop=0
}
function close(){if(panel.open)panel.close()}
$('close').onclick=close
panel.onclick=e=>{let b=panel.getBoundingClientRect();if(e.target===panel&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))close()}
function resize(){
 w=innerWidth;h=innerHeight;ratio=min(devicePixelRatio,1.65,Math.sqrt(1980000/(w*h)))
 $('chart').width=w*ratio;$('chart').height=h*ratio;plane.setTransform(ratio,0,0,ratio,0,0)
 view?.resize(w,h,ratio*quality)
}
function safe(x,z){
 const r=hypot(x-735.74,z-478.2)
 let y=max(0,H(x,z))
 if(r<56)y=max(y,12+min(12,(56-r)*2),12+max(0,50-r*1.8))
 for(let p of places)if((p.radius||p.id==='desierto-kael')&&p!==places[0]){
 let l=hypot(p.x-x,p.z-z),r=p.radius||8
 if(l<r+5)y=max(y,H(p.x,p.z)+p.top*clamp((r+5-l)/(r*.79),0,1))
 }
 return y+4.5
}
function pose(p){
 const capital=p===places[0],peak=['tierras-heladas','montana-fuego'].includes(p.id)
 let d=(capital?148:peak?144:p.radius?max(42,p.top*1.56+p.radius*1.06):84)*(w<h?1.22:1)
 let x=p.x,z=p.z+d,look=max(3,H(x,p.z))+(capital?10:p.radius?p.top*.32:5),y=max(look+d*(peak?.28:capital?.37:p.radius?.325:.43),safe(x,z)+13)
 for(let j=0;j<22;j++){let t=j/25;y=max(y,(H(x,z-d*t)+5-look*t)/(1-t))}
 return {x,z,y,yaw:0,pitch:-atan2(y-look,d)}
}
// Ground-level traversal is separate from the five panoramic stops.
let walking=false
function pedestrian(x,z){
 return (deckAt(x,z)??max(.12,H(x,z)))+1.78
}
function blocked(x,z){
 if(H(x,z)<.18&&deckAt(x,z)===null)return true
 let dx=abs(x-735.744),dz=abs(z-478.208),r=hypot(dx,dz)
 if(r<48&&(min(dx,dz)>=1.35||r<13.4))return true
 if(deckAt(x,z)!==null)return false
 if(places.some(p=>{
 if(!p.radius||p===places[0])return false
 let r=hypot(x-p.x,z-p.z)
 if(p.id==='darvanis'&&abs(x-p.x)<1.38&&z-p.z>8.65)return false
 if(p.id==='pesero-hielo'&&abs(x-p.x)<1.54&&z-p.z>-3.4)return false
 return r<p.radius-.1
 }))return true
 const arch=by('desierto-kael')
 if(abs(z-arch.z)<2.4&&abs(abs(x-arch.x)-5)<1.95)return true
 return false
}
function walkMode(v){
 walking=v;$('world').classList.toggle('walking',v)
 $('drone').setAttribute('aria-pressed',String(!mapMode&&!v))
 $('street').setAttribute('aria-pressed',String(v))
 $('mode').textContent=v?'A pie':mapMode?'Relieve':trip?'Piloto automático':'Vuelo libre'
 $('up').parentElement.hidden=v
}
function land(p){
 close();cancel();switchMap(false);choose(p);walkMode(true)
 const stop=stops.get(p.id)
 if(stop.zone==='mar'){walkMode(false);plan(p.id,'oeste');return}
 let goal={x:stop.x,z:stop.z,yaw:atan2(p.x-stop.x,stop.z-p.z)}
 const r=dist(goal,p)
 goal.y=pedestrian(goal.x,goal.z)
 let aim=max(.5,H(p.x,p.z))+(p===places[0]?14:p.id==='desierto-kael'?8:p.radius?p.top*.37:2)
 goal.pitch=clamp(atan2(aim-goal.y,r),-.44,.57)
 if(reduce)cam=goal
 else tween={from:{...cam},to:goal,t:0,seconds:clamp(dist(cam,goal)/120,1.45,3.6),lift:clamp(dist(cam,goal)*.16,0,143)}
 note('Usá el mando para avanzar y arrastrá para mirar.')
}
function lift(){
 if(!walking)return
 cancel();walkMode(false);cam.y=max(cam.y+28,safe(cam.x,cam.z)+7);cam.pitch=-.32
}
function center(p=chosen,now=false){
 cancel();walkMode(false);let to=pose(p)
 if(now||reduce){cam=to;return}
 const r=dist(cam,to)
 tween={from:{...cam},to,t:0,seconds:clamp(r/125,.77,3.2),lift:clamp(r*.27,2,164)}
}
function fly(p,now=false){close();cancel();switchMap(false);choose(p);center(p,now)}
function bounds(){
 map.k=clamp(map.k,.85,12)
 let x=min(768,w*.3/zoom()),z=min(512,h*.3/zoom())
 map.x=clamp(map.x,x,1536-x);map.z=clamp(map.z,z,1024-z)
}
function switchMap(mode){
 reset();walkMode(false);if($("lite"))$("lite").hidden=mode;mapMode=mode;$('chart').hidden=!mode;$('air').hidden=mode;$('stick').hidden=mode||!!trip
 $('map').setAttribute('aria-pressed',String(mode));$('drone').setAttribute('aria-pressed',String(!mode))
 $('mini').hidden=$('north').hidden=mode
 $('mode').textContent=mode?'Relieve':trip?'Piloto automático':'Vuelo libre'
 for(let [id,t] of [['up',mode?'Acercar':'Subir'],['down',mode?'Alejar':'Bajar']]){
 $(id).title=t;$(id).setAttribute('aria-label',t)}
 if(mode){
  let p=trip?sample(trip.points,trip.s):chosen
  map.x=p.x;map.z=p.z;map.k=trip?3.2:w<h?1.96:1.15;bounds()
  if(trip)play(false)
  note('Tocá un camino o una ruta de barco para recorrerla.')
 }
}
function adjust(a,x=w/2,y=h/2){
 if(walking||(trip&&!mapMode))return
 if(mapMode){
 let s=zoom();map.k*=Math.exp(a*.024);bounds()
 map.x+=(x-w/2)*(1/s-1/zoom());map.z+=(y-h/2)*(1/s-1/zoom());bounds()
 }else{cancel();cam.y=clamp(cam.y+a*max(.23,cam.y*.013),safe(cam.x,cam.z),760)}
}
function pointer(ctx,x,z,deg,r){
 ctx.save();ctx.translate(x,z);ctx.rotate(deg);ctx.fillStyle='#ffe5a83d';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r*4,-2.17,-.97);ctx.fill()
 ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(.74*r,r*.87);ctx.lineTo(0,.51*r);ctx.lineTo(-.74*r,r*.87);ctx.closePath()
 ctx.fillStyle='#ffda87';ctx.strokeStyle='#102032';ctx.lineWidth=r*.18;ctx.stroke();ctx.fill();ctx.restore()
}
function drawPath(ctx,k,x,z,ps=trip?.points){
 if(!ps)return;ctx.save()
 ctx.lineJoin='round';ctx.lineCap='round'
 let start=0
 for(let j=1;j<=ps.length;j++){
  if(j<ps.length&&ps[j].kind===ps[start].kind)continue
  ctx.beginPath()
  for(let n=max(0,start-1);n<j;n++){let p=ps[n];ctx.lineTo(x+p.x*k,z+p.z*k)}
  ctx.lineWidth=6;ctx.strokeStyle='#08232b';ctx.stroke();ctx.lineWidth=3.3
  ctx.strokeStyle=ps[start].water?'#78e5ed':ps[start].kind==='nieve'?'#439dfa':'#ffcf75'
  if(ps[start].water)ctx.setLineDash([7,6])
  ctx.stroke();ctx.setLineDash([]);start=j
 }
 for(let p of [ps[0],ps.at(-1)]){ctx.beginPath();ctx.arc(x+p.x*k,z+p.z*k,5,0,PI*2);ctx.lineWidth=2;ctx.fillStyle='#ffe19b';ctx.fill();ctx.strokeStyle='#142b35';ctx.stroke()}
 ctx.restore()
}
function drawMap(){
 const ctx=mapMode?plane:mini,k=mapMode?zoom():trip?1.75:.53,W=mapMode?w:380,L=mapMode?h:250
 const point=trip?sample(trip.points,trip.s):cam
 const x=W/2-(mapMode?map.x:point.x)*k,z=L/2-(mapMode?map.z:point.z)*k
 ctx.fillStyle='#103347';ctx.fillRect(0,0,W,L);ctx.drawImage(radar,x,z,k*1536,k*1024)
 ctx.fillStyle=mapMode?'#04182725':'#05193170';ctx.fillRect(0,0,W,L)
 if(mapMode)trace(ctx,k,x,z)
 ctx.fillStyle='#ffe1a4';ctx.strokeStyle='#071924';ctx.lineWidth=mapMode?1.5:3
 for(let p of places){ctx.beginPath();ctx.arc(x+p.x*k,z+p.z*k,p===chosen?7:mapMode?3:4,0,2*PI);ctx.stroke();ctx.fill()}
 drawPath(ctx,k,x,z);pointer(ctx,x+point.x*k,z+point.z*k,cam.yaw,mapMode?11:19)
}
for(let p of places){
 const b=p.node=document.createElement('button');b.className='tag'
 b.innerHTML='<span>'+icon(p===places[0]?'crown':p.town?'i-pin':'peak')+title(p)+'</span><i></i>'
 b.onclick=()=>p===chosen&&!mapMode?detail(p):fly(p)
 $('labels').append(b)
}
function markers(){
 $('labels').hidden=!names||walking||!!trip&&!mapMode;if($('labels').hidden)return
 const used=[],top=trip?157:w<801&&h>631?128:h<540?60:90
 for(let id of ['stick','stack','detail','mini','trip','trackNav','msg']){
 if($(id).hidden)continue
 let b=$(id).getBoundingClientRect();used.push([b.left-4,b.top-4,b.right+4,b.bottom+4])
 }
 for(let p of [...places].sort((a,b)=>(b===chosen)-(a===chosen)||dist(a,cam)-dist(b,cam))){
 let b=p.node,x,y,visible=true
 if(mapMode){x=w/2+(p.x-map.x)*zoom();y=h/2+(p.z-map.z)*zoom()}
 else{
 const e=view.screen(p.x,max(1,H(p.x,p.z))+(p===places[0]?47:p.id==='desierto-kael'?20:p.top),p.z)
 x=e[0]*w;y=e[1]*h;visible=e[2]&&dist(cam,p)<max(445,cam.y*2)
 }
 let width=b.size+(p===chosen?12:0),L=x-width/2,R=x+width/2,T=y-(p===chosen?68:58),B=y+4
 if(!visible||L<5||R>w-5||T<top||B>h-(w<801?90:101)||used.some(r=>L<r[2]&&R>r[0]&&T<r[3]&&B>r[1])){b.hidden=true;continue}
 b.hidden=false;b.style.transform='translate('+round(x)+'px,'+round(y)+'px) translate(-50%,-95%)'
 used.push([L-9,T-7,R+9,B+6])
 }
}
function gallery(p,index=0){
 close();window.cetriosTour.open({...p,id:'photo'},index)
}
function localScene(p){
 const v=p.views.at(-1)
 return '<button class="scene" id="localScene"><img src="'+v.thumb+'" alt=""><span><small>A nivel del suelo</small><b>'+v.caption+'</b></span>'+icon('i-expand')+'</button>'
}
function detail(p){
 show(p.label,p.name,localScene(p)+'<div class="wrap"><button id="picture" class="outline">'+icon('i-expand')+'Paisaje</button><button id="visit" class="outline">'+icon('droneIcon')+'Sobrevolar</button></div><button id="walkHere" class="solid">'+icon('walk')+'Recorrer a pie</button><button class="outline" id="routeHere">Cómo llegar</button>'+(tours[p.id]?'<button id="pano" class="outline">Ver panorámica 360°</button>':'')+'<p>'+p.description+'</p>'+(p.children.length?'<p>'+p.children.join(' · ')+'</p>':'')+'<a class="row" href="clasico.html#'+p.id+'">'+icon('i-globe')+'Ficha clásica'+(p.heraldry?' e insignias':'')+'</a>')
 sheet.insertAdjacentHTML('afterbegin','<button class="heroButton" aria-label="Ampliar paisaje"><img class="hero" src="'+p.views[0].src+'" alt=""></button>')
 $('picture').onclick=sheet.querySelector('.heroButton').onclick=()=>gallery(p)
 $('localScene').onclick=()=>gallery(p,p.views.length-1)
 $('visit').onclick=()=>fly(p)
 $('walkHere').onclick=()=>land(p)
 $('routeHere').onclick=()=>plan(p.id==='aethrion'?'darvanis':'aethrion',p.id)
 if($('pano'))$('pano').onclick=()=>walk(p,0)
}
const simple=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function search(){
 show('Destinos','Explorar Cetrios','<input autofocus type="search" placeholder="Buscá un lugar o una región" aria-label="Buscar destino" id="query" autocomplete="off"><div id="results"></div>')
 const input=$('query'),list=$('results')
 function filter(){
 let q=simple(input.value.trim());list.replaceChildren()
 const score=p=>simple(p.name).includes(q)?0:p.children.some(t=>simple(t).includes(q))?1:2
 for(let p of [...places].sort((a,b)=>score(a)-score(b))){
 const sub=groups.find(g=>g.id===p.group).name
 const match=p.children.find(t=>simple(t).includes(q))
 if(!simple([p.name,p.id==='tierras-heladas'?'reino de hielo reino del hielo':'',p.label,sub,...p.children,p.description].join(' ')).includes(q))continue
 let row=document.createElement('button');row.className='row'
 row.innerHTML='<img alt="" src="'+p.views[0].thumb+'"><b>'+p.name+'<small>'+(q&&match?match+' · ':'')+sub+'</small></b>'+icon(tours[p.id]?'walk':'i-pin')
 row.onclick=()=>fly(p);list.append(row)
 }
 if(!list.childElementCount)list.innerHTML='<p>Probá con otro nombre del atlas.</p>'
 list.scrollTop=0
 }
 input.oninput=filter;input.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()}
 filter();input.focus()
}
function walk(p,i){fly(p,true);window.cetriosTour.open(p,i)}
function allPhotos(scroll=0){
 const entries=[]
 for(const p of [chosen,...places.filter(p=>p!==chosen)])for(const [i,v] of p.views.entries()){
  if(i===p.views.length-1||(p.id==='darvanis'&&i===1))entries.push({p,v,i})
 }
 show('29 escenas · 28 destinos','Vida en Cetrios','<div class="album">'+entries.map(({p,v},i)=>'<button data-photo="'+i+'"><img loading="lazy" alt="" src="'+v.thumb+'"><b>'+title(p)+'</b><span>'+v.caption+'</span></button>').join('')+'</div>')
 panel.scrollTop=scroll
 for(const b of sheet.querySelectorAll('[data-photo]'))b.onclick=()=>{
  const {p,i}=entries[b.dataset.photo],pos=panel.scrollTop
  gallery(p,i)
  $('tour-dialog').addEventListener('close',()=>allPhotos(pos),{once:true})
 }
}
function street(){
 let entries=[]
 for(let p of places)for(let [i,t] of (tours[p.id]||[]).entries())entries.push({p,t,i})
 entries.sort((a,b)=>(b.p===chosen)-(a.p===chosen))
 show('A nivel del suelo','Calle 360°',localScene(chosen)+'<button id="roads" class="solid">'+icon('routeIcon')+'Recorrer los caminos</button><button class="outline" id="albumButton">'+icon('i-expand')+'Ver las 29 escenas</button>'+'<button class="solid"  id="walk3d">'+icon('walk')+'Recorrer '+title(chosen)+' a pie</button><p>En Rutas, tocá el camino para avanzar y arrastrá para mirar. Los cruces entre continentes se hacen en barco. Para mirar alrededor desde un punto fijo, elegí una de las cinco panorámicas.</p>'+entries.map(({p,t},idx)=>'<button class="row" data-stop="'+idx+'"><img alt="" src="'+t.src+'"><b>'+t.name+'<small>'+p.name+'</small></b>'+icon('walk')+'</button>').join('')+(!tours[chosen.id]?'<button id="local" class="outline">Ver paisaje de '+title(chosen)+'</button>':''))
 $('localScene').onclick=()=>gallery(chosen,chosen.views.length-1)
 $('roads').onclick=()=>plan()
 $('albumButton').onclick=()=>allPhotos()
 $('walk3d').onclick=()=>land(chosen)
 for(let btn of sheet.querySelectorAll('[data-stop]'))btn.onclick=()=>{let {p,i}=entries[btn.dataset.stop];walk(p,i)}
 if($('local'))$('local').onclick=()=>detail(chosen)
}
// Plan on the same polylines used to bake the earth tracks. Blue links are ferries.
const stops=new Map(Object.entries(window.PARADAS).map(([id,[x,z,name,zone,port]])=>[id,{id,x,z,name,zone,port}]))
const network=new Map([...stops.keys()].map(id=>[id,[]])),paths=[],decks=[],ports=[...stops.values()].filter(p=>p.port)
const kinds={tierra:'Tierra',barco:'Barco',puente:'Puente',nieve:'Nieve'}
for(const [from,to,first,last,line,kind] of window.CAMINOS){
 const water=kind==='barco',pts=line.map(([x,z,level])=>({x,z,level,kind,water}))
 let size=0
 for(let i=1;i<pts.length;i++)size+=dist(pts[i-1],pts[i])
 if(kind==='puente')decks.push(...pts)
 const cost=size+(water?420:0)
 const e={from,to,kind,water,pts,cost,size}
 paths.push(e);network.get(from).push(e)
 network.get(to).push({...e,from:to,to:from,pts:pts.slice().reverse()})
}
function deckAt(x,z){
 let dx=abs(x-735.744),dz=abs(z-478.208),r=hypot(dx,dz)
 if(min(dx,dz)<1.55&&r<66&&r>12.8)return 12.23
 for(const p of ports)if(abs(x-p.x)<2.5&&abs(z-p.z)<2.5)return 1.31
 if(x>596&&x<764&&z>586&&z<693){
  let best=2.2,h=null
  for(const p of decks){let d=hypot(x-p.x,z-p.z);if(d<best){best=d;h=p.level}}
  return h
 }
 return null
}
function compilePath(edges){
 let points=[],legs=[],length=0
 for(const e of edges){
  const start=length
  for(let p of e.pts){
   if(points.length){
    let d=dist(p,points.at(-1))
    if(d<.001)continue
    length+=d
   }
   let y=p.water?0:p.kind==='puente'?p.level:deckAt(p.x,p.z)??H(p.x,p.z)
   points.push({...p,y:y+.20,s:length})
  }
  legs.push({...e,start,end:length})
 }
 return {points,legs,a:stops.get(edges[0].from),b:stops.get(edges.at(-1).to),length,duration:length/8.6}
}
function itinerary(a,b){
 if(a.id===b.id)return null
 let todo=new Set(network.keys()),best={[a.id]:0},prev={}
 while(todo.size){
  let u=[...todo].reduce((i,j)=>(best[j]??Infinity)<(best[i]??Infinity)?j:i)
  if(u===b.id||best[u]===undefined)break
  todo.delete(u)
  for(const e of network.get(u)){
   if(a.zone===b.zone&&e.water)continue
   if(best[u]+e.cost<(best[e.to]??Infinity)){
    best[e.to]=best[u]+e.cost;prev[e.to]=e
   }
  }
 }
 const edges=[]
 for(let id=b.id;id!==a.id;){
  let e=prev[id];if(!e)return null
  edges.unshift(e);id=e.from
 }
 return compilePath(edges)
}
function sample(ps,s){
 let i=0,j=ps.length-1
 while(j-i>1){let m=(i+j)>>1;if(ps[m].s<s)i=m;else j=m}
 const a=ps[i],b=ps[j],f=clamp((s-a.s)/(b.s-a.s),0,1)
 return {x:mix(a.x,b.x,f),z:mix(a.z,b.z,f),y:mix(a.y,b.y,f)}
}
function trace(ctx,k,x,z){
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round'
 for(const e of paths){
  ctx.beginPath()
  for(const p of e.pts)ctx.lineTo(x+k*p.x,z+k*p.z)
  ctx.lineWidth=e.water?1.25:clamp(k*2,1.45,4)
  ctx.strokeStyle=e.water?'#8beafeac':e.kind==='nieve'?'#1165a8':'#ffe8b6c4'
  ctx.setLineDash(e.water?[4,6]:[]);ctx.stroke()
 }
 ctx.setLineDash([])
 for(const p of ports){
  ctx.beginPath();ctx.arc(x+k*p.x,z+k*p.z,3.6,0,2*PI);ctx.fillStyle='#91edf1';ctx.fill()
  ctx.strokeStyle='#0a2939';ctx.lineWidth=1.5;ctx.stroke()
 }
 ctx.restore()
}
function mapTap(u,v){
 const k=zoom(),q={x:map.x+(u-w/2)/k,z:map.z+(v-h/2)/k}
 let best=16/k,hit,pt
 for(const e of paths)for(const p of e.pts){
  let d=dist(p,q);if(d<best){best=d;hit=e;pt=p}
 }
 if(!hit){note('Tocá una línea dorada para caminar o una celeste para navegar.');return}
 let rev=network.get(hit.to).find(e=>e.to===hit.from)
 let options=[hit,rev]
 show(kinds[hit.kind]+' · Vista a nivel del suelo','Elegí un sentido',options.map((e,i)=>'<button class="row" data-way="'+i+'">'+icon('i-next')+'Hacia '+stops.get(e.to).name+'</button>').join('')+'<p>Vas a empezar en el punto que tocaste. En Cruces podés elegir el siguiente tramo.</p>')
 for(const b of sheet.querySelectorAll('[data-way]'))b.onclick=()=>{
  let e=options[+b.dataset.way],r=compilePath([e])
  begin(r,false,r.points[e.pts.indexOf(pt)].s)
 }
}
function plan(origin=trip?.a.id??chosen.id,end=trip?.b.id){
 if(typeof origin!=='string')origin=trip?.a.id??chosen.id
 const option=p=>'<option value="'+p.id+'">'+(p.id==='roca-guardian'?'Lomira · ':'')+p.name+(p.id==='tierras-heladas'?' · Reino de Hielo':'')+'</option>'
 const options='<optgroup label="Destinos">'+places.map(option).join('')+'</optgroup><optgroup label="Muelles">'+ports.map(option).join('')+'</optgroup><optgroup label="Cruces">'+[...stops.values()].filter(p=>!p.port&&!by(p.id)).map(option).join('')+'</optgroup>'
 show('GPS de Cetrios','Trazar una ruta','<canvas id="path" width="680" height="284"></canvas><label for="origin">Origen</label><select id="origin">'+options+'</select><button id="swap" aria-label="Intercambiar origen y destino">'+icon('swap')+'</button><label for="dest">Destino</label><select id="dest">'+options+'</select><div id="stages"></div><p id="length"></p><button id="stepGo" class="solid">'+icon('walk')+'Explorar paso a paso</button><button id="go" class="outline">'+icon('play')+'Viaje automático</button>')
 let o=$('origin'),d=$('dest'),ctx=$('path').getContext('2d'),route
 o.value=origin;d.value=end??(origin==='aethrion'?'tierras-heladas':'aethrion')
 function update(){
  const a=stops.get(o.value),b=stops.get(d.value)
  route=itinerary(a,b)
  let X=(route?.points||[a]).map(p=>p.x),Z=(route?.points||[a]).map(p=>p.z)
  let s=min(600/(max(...X)-min(...X)+50),237/(max(...Z)-min(...Z)+50))
  let x=340-(max(...X)+min(...X))*s/2,z=142-(max(...Z)+min(...Z))*s/2
  ctx.fillStyle='#13394d';ctx.fillRect(0,0,680,284);ctx.drawImage(radar,x,z,1536*s,1024*s)
  $('go').disabled=$('stepGo').disabled=!route;$('stages').replaceChildren()
  if(!route){$('length').textContent='Elegí dos lugares distintos.';return}
  drawPath(ctx,s,x,z,route.points)
  let prev
  for(const leg of route.legs){
   if(leg.kind===prev)continue
   let btn=document.createElement('button');btn.className=leg.kind
   btn.textContent=kinds[leg.kind];btn.title='Empezar en '+stops.get(leg.from).name
   btn.onclick=()=>begin(route,false,leg.start);$('stages').append(btn);prev=leg.kind
  }
  $('length').textContent='Tocá una etapa para empezar ahí. El viaje completo dura '+Math.ceil(route.duration/speed)+' s a '+String(speed).replace('.',',')+'×.'
 }
 o.onchange=d.onchange=update;$('swap').onclick=()=>{[o.value,d.value]=[d.value,o.value];update()}
 $('go').onclick=()=>begin(route,true);$('stepGo').onclick=()=>begin(route,false);update()
}
function play(v){
 if(!trip)return
 trip.play=v;trip.step=null
 let label=v?'Pausar':'Continuar'
 $('pause').title=label;$('pause').setAttribute('aria-label',label);$('pause').innerHTML=icon(v?'pauseIcon':'play')
}
function resetLook(){if(trip)trip.turn=trip.tilt=0}
function begin(r,playing=false,s=0){
 if(!r)return
 close();cancel();if(by(r.b.id))choose(by(r.b.id))
 trip={...r,s,turn:0,tilt:0,air:false,arrived:false}
 switchMap(false);$('trip').hidden=$('trackNav').hidden=false;$('world').classList.add('flying')
 $('gps').setAttribute('aria-pressed','true');$('gps').setAttribute('aria-label','Cambiar ruta')
 view.route(r.points);play(playing);travel(0)
 if(!playing&&s<r.length)note('Tocá para avanzar. Arrastrá para mirar alrededor.')
}
function cancel(){
 tween=null;if(!trip)return
 trip=null;view.route(null);$('trip').hidden=$('trackNav').hidden=true
 $('world').classList.remove('flying');$('gps').setAttribute('aria-pressed','false');$('gps').setAttribute('aria-label','Rutas')
 $('mode').textContent=mapMode?'Relieve':'Vuelo libre';$('stick').hidden=mapMode
 $('street').setAttribute('aria-pressed','false');$('drone').setAttribute('aria-pressed',String(!mapMode))
 $('up').parentElement.hidden=false
 delete cam.ship;cam.y=max(cam.y,safe(cam.x,cam.z)+7);cam.pitch=-.29
}
function jump(s){
 if(!trip)return
 play(false);trip.s=clamp(s,0,trip.length);resetLook();travel(0)
}
function step(dir){
 const l=trip;if(!l)return
 let from=l.s,to=(l.step?.to??from)+dir*6
 play(false)
 const near=dir>0?l.legs.find(e=>e.end>from+.001)?.end:[...l.legs].reverse().find(e=>e.start<from-.001)?.start
 if(near!==undefined)to=dir>0?min(near,to):max(near,to)
 to=clamp(to,0,l.length)
 if(dir>0&&from>=l.length){crossings();return}
 if(reduce){jump(to);return}
 l.step={from,to,t:0}
}
function crossings(){
 const l=trip;if(!l)return;play(false)
 const current=l.legs.find(e=>l.s<e.end-.001)||l.legs.at(-1)
 const id=l.s-current.start<.01?current.from:current.to
 const node=stops.get(id),options=network.get(id)
 const at=dist(node,sample(l.points,l.s))<.05
 show(at?'Estás en':'Próximo cruce',node.name,
  (at?'':'<button class="solid" id="toJunction">Avanzar hasta el cruce</button>')+
  '<p>Elegí por dónde seguir desde acá.</p>'+options.map((e,i)=>'<button class="row" data-edge="'+i+'">'+icon('i-next')+'<b>'+stops.get(e.to).name+'<small>'+kinds[e.kind]+'</small></b></button>').join('')+
  '<button class="outline" id="replan">Trazar ruta desde acá</button>'+(by(id)?'<button class="outline" id="infoStop">Ver '+node.name+'</button>':'')+
  '<h3>Tu recorrido</h3>'+l.legs.map((e,i)=>'<button class="row" data-seek="'+i+'"><b>'+stops.get(e.from).name+'<small>'+kinds[e.kind]+' · Hacia '+stops.get(e.to).name+'</small></b></button>').join(''))
 if(!at)$('toJunction').onclick=()=>{close();jump(current.end)}
 $('replan').onclick=()=>plan(id,id===l.b.id?(id==='aethrion'?'tierras-heladas':'aethrion'):l.b.id)
 if(by(id))$('infoStop').onclick=()=>detail(by(id))
 for(let b of sheet.querySelectorAll('[data-edge]'))b.onclick=()=>begin(compilePath([options[+b.dataset.edge]]))
 for(let b of sheet.querySelectorAll('[data-seek]'))b.onclick=()=>{close();jump(l.legs[+b.dataset.seek].start)}
}
function travel(dt){
 const l=trip
 if(l.play)l.s=min(l.length,l.s+dt*speed*8.6)
 if(l.step){
  let a=l.step,t=min(1,a.t+=dt/.48)
  l.s=mix(a.from,a.to,t*t*(3-2*t))
  if(t===1){l.s=a.to;l.step=null}
 }
 const s=l.s,edge=l.legs.find(e=>s<e.end-.0001)||l.legs.at(-1),ps=l.points
 const p=sample(ps,s),back=sample(ps,max(s-2,edge.start)),next=sample(ps,min(edge.end,s+5.2))
 const water=edge.water,here=stops.get(edge.to)
 let heading=atan2(next.x-back.x,back.z-next.z)
 let grade=water?0:atan2(next.y-back.y,max(.1,dist(next,back)))
 let pitch=clamp(grade-.145,-.55,.33)
 const goal=by(l.b.id)
 if(goal&&!water&&dist(goal,p)>1.5&&l.length-s<10){
  let f=1-(l.length-s)/10;f=f*f*(3-2*f)
  const a=atan2(goal.x-p.x,p.z-goal.z)-heading
  heading+=atan2(sin(a),cos(a))*f
  pitch=mix(pitch,clamp(atan2(H(goal.x,goal.z)+goal.top*.34-p.y-1.6,dist(p,goal)),-.23,.51),f)
 }
 const dif=heading-(l.heading??heading)
 l.heading=dt?heading-atan2(sin(dif),cos(dif))*Math.exp(-dt*9):heading
 const wave=reduce?0:sin(clock*1.77)*.055
 let y=water?2.58+wave:edge.kind==='puente'?p.y+1.6:max(pedestrian(p.x,p.z),p.y+1.54)
 let yaw=l.heading+l.turn
 cam={x:p.x,z:p.z,y,yaw,pitch:clamp(pitch+l.tilt,-1.22,1.18)}
 if(water)cam.ship={x:p.x,z:p.z,y:wave,yaw:l.heading}
 if(l.air){
  let cx=p.x-21*sin(yaw),cz=p.z+21*cos(yaw),height=y+17
  for(let i=0;i<11;i++){
   let f=i/12
   height=max(height,(safe(mix(cx,p.x,f),mix(cz,p.z,f))+1-y*f)/(1-f))
  }
  Object.assign(cam,{x:cx,z:cz,y:height,pitch:clamp(atan2(y-height,21)+l.tilt,-1.48,.7)})
 }
 if(l.s>=l.length){
  if(!l.arrived){play(false);l.arrived=true;note('Llegaste a '+l.b.name)}
 }else l.arrived=false
 $('leg').textContent=l.arrived?'Llegaste':kinds[edge.kind]+' · '+round(s/l.length*100)+' %'
 $('routeName').textContent=(l.arrived?'':'Hacia ')+here.name
 $('scrub').value=round(s/l.length*10000)
 $('street').setAttribute('aria-pressed',String(!mapMode&&!l.air));$('drone').setAttribute('aria-pressed',String(!mapMode&&l.air))
 $('up').parentElement.hidden=!mapMode
}
$('scrub').oninput=e=>jump(trip.length*Number(e.target.value)/10000)
$('prevStep').onclick=()=>step(-1);$('nextStep').onclick=()=>step(1);$('branch').onclick=crossings
$('pause').onclick=()=>{if(!trip)return;if(trip.arrived)jump(0);play(!trip.play)}
$('stop').onclick=()=>{cancel();note(mapMode?'Mapa de Cetrios':'Vuelo libre')}
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;$('speed').textContent=String(speed).replace('.',',')+'×'}
function settings(){
 show('Piloto','Opciones del atlas','<button id="tags" class="row" aria-pressed="'+names+'">'+icon('i-pin')+'Nombres · '+(names?'Visibles':'Ocultos')+'</button><button class="row" id="full">'+icon('i-expand')+(document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa')+'</button><a class="row" href="clasico.html">'+icon('i-globe')+'Globo y mapa clásico</a><button id="back" class="row">'+icon('target')+'Volver a Aethrion</button><p>En Rutas, elegí dos lugares. Tocá la calle para avanzar y arrastrá para mirar alrededor. Desde Cruces podés tomar un desvío. En el mapa, las líneas celestes punteadas son rutas de barco.</p><p>Mové el mando para volar y arrastrá el paisaje para mirar alrededor. Usá + y − o dos dedos para cambiar la altura.</p><p>En computadora, usá W, A, S, D para volar, las flechas para mirar y E o Q para subir o bajar. Pulsá / para buscar.</p><small>Sobre este atlas</small><p>El relieve, la altura y las rutas son interpretaciones del mapa de Cetrios. Los edificios, las cinco panorámicas y las escenas con habitantes son recreaciones artísticas. Tocá la ficha del destino para ver sus imágenes.</p>')
 $('tags').onclick=()=>{names=!names;close()}
 $('back').onclick=()=>fly(places[0])
 $('full').hidden=!document.fullscreenEnabled
 $('full').onclick=async()=>{close();try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('Pantalla completa no disponible')}}
}
function light(){
 show('Cielo de Cetrios','Luz y atmósfera',['Día','Atardecer','Noche','Ciclo automático'].map((s,i)=>'<button class="row" aria-pressed="'+(hour===s)+'" data-hour="'+s+'">'+icon(i===2?'moon':'sun')+s+'</button>').join('')+'<button class="outline" id="mist">'+(mist?'Reducir':'Aumentar')+' bruma</button>')
 for(let b of sheet.querySelectorAll('[data-hour]'))b.onclick=()=>{hour=b.dataset.hour;minutes=0;$('day').innerHTML=icon(hour==='Noche'?'moon':'sun');close();if(mapMode)switchMap(false)}
 $('mist').onclick=()=>{mist=!mist;close();if(mapMode)switchMap(false)}
}
let audio,gain,sound=false
$('sound').onclick=async()=>{
 try{
 if(!audio){
 audio=new AudioContext();let b=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate),s=audio.createBufferSource(),arr=b.getChannelData(0),v=0
 for(let i=0;i<arr.length;i++){v=(v+Math.random()*.029-.0145)/1.018;arr[i]=v}
 s.buffer=b;s.loop=true;gain=audio.createGain();gain.gain.value=0
 let filter=audio.createBiquadFilter();filter.frequency.value=445;s.connect(filter);filter.connect(gain);gain.connect(audio.destination);s.start()
 }
 await audio.resume();sound=!sound;gain.gain.setTargetAtTime(sound?.85:0,audio.currentTime,.3)
 $('sound').innerHTML=icon(sound?'i-sound':'mute');$('sound').setAttribute('aria-pressed',String(sound))
 }catch{note('Audio no disponible')}
}
$('home').onclick=()=>fly(places[0]);$('options').onclick=settings;$('day').onclick=light
$('detail').onclick=()=>detail(chosen);$('gps').onclick=()=>plan();$('search').onclick=search;$('street').onclick=()=>{if(!trip)return street();trip.air=false;switchMap(false);resetLook();travel(0)}
$('map').onclick=$('mini').onclick=()=>{if(walking){lift();center()}switchMap(true)}
$('drone').onclick=()=>{if(walking){lift();return}if(trip){trip.air=true;switchMap(false);resetLook();travel(0);return}if(mapMode)switchMap(false);else note('Mové el mando para volar. Arrastrá el paisaje para girar.')}
$('focus').onclick=()=>{if(trip){if(mapMode)switchMap(true);else resetLook();return}if(walking)land(chosen);else if(!mapMode)center();else switchMap(true)}
$('north').onclick=()=>{if(trip){trip.turn=-trip.heading;return}cancel();cam.yaw=0}
for(let el of document.querySelectorAll('button[title]'))el.setAttribute('aria-label',el.title)
for(let [id,sign] of [['up',1],['down',-1]]){
 let b=$(id)
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);adjust(sign*7);climb=sign}
 b.onlostpointercapture=b.onpointercancel=()=>climb=0
 b.onclick=e=>{if(!e.detail)adjust(sign*10)}
}
const stick=$('stick')
function steer(e){let b=stick.getBoundingClientRect(),r=b.width*.29,x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,len=max(r,hypot(x,y))
 joyX=x/len;joyY=-y/len;stick.lastElementChild.style.transform='translate('+joyX*r+'px,'+(-joyY)*r+'px)'}
stick.onpointerdown=e=>{if(walking&&tween)cam=tween.to;cancel();stick.setPointerCapture(e.pointerId);steer(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
stick.onlostpointercapture=stick.onpointercancel=resetStick
for(let canvas of [$('air'),$('chart')]){
 canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY})
 if(points.size===2){lastPinch=dist2();for(let p of points.values())p.moved=true}
 }
 const dist2=()=>{let [a,b]=[...points.values()];return hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointermove=e=>{
 const prev=points.get(e.pointerId);if(!prev)return
 const dx=e.clientX-prev.x,dy=e.clientY-prev.y;prev.x=e.clientX;prev.y=e.clientY
 if(!prev.moved&&hypot(prev.px-e.clientX,prev.py-e.clientY)<5)return
 prev.moved=true
 if(points.size===2){let d=dist2();if(lastPinch>3&&d>3)adjust(Math.log(d/lastPinch)*(mapMode?42:-70));lastPinch=d;return}
 if(mapMode){map.x-=dx/zoom();map.z-=dy/zoom();bounds()}
 else if(trip){trip.turn-=dx*.005;trip.tilt=clamp(trip.tilt+dy*.004,-1.2,1.15)}
 else{if(walking&&tween)cam=tween.to;cancel();if(walking)cam.y=pedestrian(cam.x,cam.z);cam.yaw-=dx*.005;cam.pitch=clamp(cam.pitch+dy*.004,$('lite')?-.97:-1.49,.93)}
 }
 canvas.onpointerup=e=>{
  const p=points.get(e.pointerId);points.delete(e.pointerId);lastPinch=0
  if(!p||p.moved)return
  if(mapMode)mapTap(e.clientX,e.clientY)
  else if(trip)step(1)
 }
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{points.delete(e.pointerId);lastPinch=0}
 canvas.onwheel=e=>{e.preventDefault();adjust(clamp(e.deltaY*.081,-11,11)*(mapMode?-1:1),e.clientX,e.clientY)}
}
function busy(){return panel.open||$('tour-dialog').open}
window.onkeydown=e=>{
 if(busy()||e.altKey||e.ctrlKey||e.metaKey)return
 let k=e.key.toLowerCase()
 if(trip&&!mapMode&&e.target!==$('scrub')){
  if(['w','s','arrowup','arrowdown'].includes(k)){e.preventDefault();step(['w','arrowup'].includes(k)?1:-1);return}
  if(['a','d','arrowleft','arrowright'].includes(k)){e.preventDefault();trip.turn+=['a','arrowleft'].includes(k)?-.14:.14;return}
  if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();$('pause').click();return}
  if(k!=='escape'&&k!=='/')return
 }
 if(e.target===$('scrub')&&k!=='escape')return
 if(k==='/'){e.preventDefault();search()}
 if(k==='escape'){lift();cancel();switchMap(false)}
 if(['w','s','a','d','arrowup','arrowdown','arrowright','arrowleft','e','q','+','-','='].includes(k)){
 e.preventDefault();if(walking&&tween)cam=tween.to;if(!mapMode)cancel();keys.add(k)}
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase());window.onblur=reset
document.addEventListener('visibilitychange',()=>{reset();if(audio&&sound)(document.hidden?audio.suspend():audio.resume()).catch(()=>{})})
const key=k=>Number(keys.has(k))
function advance(dt){
 const side=joyX+key('d')-key('a'),forward=joyY+key('w')-key('s'),up=climb+key('e')+key('+')+key('=')-key('q')-key('-')
 if(up)adjust(up*dt*53)
 if(mapMode){map.x+=(side+key('arrowright')-key('arrowleft'))*dt*430/zoom();map.z+=(-forward+key('arrowdown')-key('arrowup'))*dt*430/zoom();bounds()}
 if(trip){travel(dt);return}
 if(tween){
 const l=tween,t=min(1,l.t+=dt/l.seconds),f=t*t*(3-2*t)
 for(let n of ['x','y','z','pitch'])cam[n]=mix(l.from[n],l.to[n],f)
 cam.yaw=l.from.yaw+atan2(sin(l.to.yaw-l.from.yaw),cos(l.to.yaw-l.from.yaw))*f
 cam.y=max(walking?pedestrian(cam.x,cam.z):safe(cam.x,cam.z),cam.y+sin(f*PI)*l.lift)
 if(t===1)tween=null;return
 }
 if(mapMode)return
 cam.yaw+=(key('arrowright')-key('arrowleft'))*dt*1.4;cam.pitch=clamp(cam.pitch+dt*(key('arrowup')-key('arrowdown')),$('lite')?-.97:-1.49,.93)
 const step=dt*(walking?6.3:clamp(cam.y*.66,17,238))
 if(forward||side){
 let oldX=cam.x,oldZ=cam.z
 cam.x=clamp(cam.x+step*(forward*sin(cam.yaw)+side*cos(cam.yaw)),-30,1566)
 cam.z=clamp(cam.z+step*(-forward*cos(cam.yaw)+side*sin(cam.yaw)),-36,1240)
 if(walking){
 if(blocked(cam.x,cam.z)){
 if(!blocked(oldX,cam.z))cam.x=oldX
 else if(!blocked(cam.x,oldZ))cam.z=oldZ
 else{cam.x=oldX;cam.z=oldZ}
 }
 cam.y=pedestrian(cam.x,cam.z)
 }else cam.y=max(cam.y,safe(cam.x,cam.z))
 let closest=places.find(p=>dist(p,cam)<30);if(closest&&closest!==chosen&&(!walking||dist(chosen,cam)>60))choose(closest)
 }
}
let last=0,clock=0,fpsStart=0,count=0
function loop(ms){
 requestAnimationFrame(loop)
 let dt=min((trip||tween) ? .55 : .12,(ms-last)*.001)
 if(busy()||document.hidden){last=ms;return}
 if(dt<.015&&last)return
 last=ms;clock+=dt;advance(dt);minutes+=dt
 const auto=hour==='Ciclo automático',a=minutes*PI/60,amt=reduce?1:min(1,dt*2.5)
 night=mix(night,auto?clamp(.5-cos(a)*1.6,0,1):Number(hour==='Noche'),amt)
 dusk=mix(dusk,auto?max(0,1-abs(cos(a))*2.9):Number(hour==='Atardecer'),amt)
 if(!mapMode){
 view.render(cam,reduce?0:clock,night,dusk,mist?1:.45)
 if(!fpsStart)fpsStart=ms
 count++
 if(ms-fpsStart>2600){if(!$('lite')&&count<37&&quality>.62){quality*=.79;resize()}count=0;fpsStart=ms}
 }
 drawMap()
 if(ms-frameAt>33||mapMode){
 frameAt=ms;markers();$('north').lastElementChild.style.transform='rotate('+(-cam.yaw)+'rad)'
 $('alt').textContent=walking?(['Norte','Noreste','Este','Sudeste','Sur','Sudoeste','Oeste','Noroeste'][(round(cam.yaw*4/PI)%8+8)%8]):mapMode?map.k.toFixed(1).replace('.',',')+'×':round(max(0,cam.y-max(0,H(cam.x,cam.z)))*10)+' m'
 }
}
async function init(){
 resize()
 const [data]=await Promise.all([fetch('terrain/alturas.bin').then(r=>r.arrayBuffer()),radar.decode(),document.fonts.ready])
 H=height(new Uint16Array(data));cam=pose(chosen)
 for(let p of places)p.node.size=p.node.offsetWidth
 choose(chosen);switchMap(false)
 try{if(!$('air').getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'}))throw new Error("WebGL 2 no disponible");view=await build($('air'),places,H)}
 catch(error){
 console.info("Vista de bajo consumo",error)
 let canvas=document.createElement('canvas');canvas.id="lite";canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";$('air').before(canvas)
 view=await (await import('./lite.js')).lite(canvas,radar,H,places)
 }
 resize();loop(performance.now());$('loading').hidden=true
 const query=new URLSearchParams(location.search)
 if(query.has('ruta')){
  const from=stops.get(query.get('desde')||'aethrion'),to=stops.get(query.get('ruta'))
  if(from&&to&&from!==to){
   const r=itinerary(from,to),leg=r.legs.find(l=>l.kind===query.get('tramo'))
   if(leg)begin(r,false,leg.start+(leg.kind==='nieve'?min(9,leg.size*.2):0))
   else plan(from.id,to.id)
  }
 }
}
window.onresize=resize
window.onhashchange=()=>{const p=by(location.hash.slice(1));if(p)fly(p)}
init().catch(e=>{console.error(e);$('loading').querySelector('span').textContent='No se pudo iniciar el vuelo. Abrí el atlas clásico.'})
