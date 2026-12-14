import * as T from './lib/three.js'
const {abs,hypot,max,min,cos,sin,PI,floor}=Math,tau=PI*2
export function height(data){
 return (x,z)=>{
 let u=max(0,min(767.999,x/2)),v=max(0,min(511.999,z/2)),j=floor(u)+769*floor(v),s=u%1,t=v%1
 return ((data[j]*(1-s)+data[j+1]*s)*(1-t)+(data[j+769]*(1-s)+data[j+770]*s)*t)/340-40
 }
}
const env={time:{value:0},night:{value:0},dust:{value:1},dusk:{value:0},cloud:{value:null}}
function material(code,attributes='',varyings='',setup='',extra={}){
 const base='varying vec3 p;'+varyings
 return new T.ShaderMaterial({uniforms:{...env,...extra},side:T.DoubleSide,vertexShader:base+attributes+`
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;`+setup+`gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:base+`
 uniform float time,night,dust,dusk;
 uniform sampler2D cloud;
 const vec3 sun=vec3(-.64,.36,-.68);
 vec3 horizon(vec3 u){
 return mix(mix(vec3(.76,.86,.91),vec3(1.,.63,.43),dusk)+vec3(.36,.18,.03)*pow(max(0.,dot(u,sun)),6.),vec3(.10,.19,.29),night);}
 vec3 light(vec3 c){return c*mix(mix(vec3(1.),vec3(1.15,.78,.62),dusk),vec3(.22,.31,.52),night);}
 vec4 foggy(vec3 c){
 vec3 v=p-cameraPosition;
 return vec4(mix(c,horizon(normalize(v)),1.-exp(-pow(length(v)/(436.+cameraPosition.y*.9),1.95)*dust)),1.);
 }
 `+code})
}
const skyShader=material(`
 float moon(vec3 a,vec3 v,float r){float d=length(normalize(a)-v)/r;return (1.-smoothstep(.95,1.,d))*.9+.11*exp(-d);}
 void main(){
 vec3 v=normalize(p-cameraPosition);
 vec3 col=mix(horizon(v),mix(mix(vec3(.076,.28,.5),vec3(.23,.16,.34),dusk),vec3(.008,.01,.06),night),pow(smoothstep(-.07,.73,v.y),.46));
 float q=distance(sun,v);
 col+=(1.-night)*vec3(1.,.77,.51)*(.074/(.074+q*q)+1.-smoothstep(.03,.034,q));
 vec2 uv=v.xz/max(.06,v.y+.07);
 vec2 k=uv*282.;
 col+=night*step(.998,fract(sin(dot(floor(k),vec2(89.75,10.125)))*1671.7))*(1.-smoothstep(.05,.4,length(fract(k)-.5)));
 col+=vec3(.83,.9,1.)*(.23+.71*night+.25*dusk)*(moon(vec3(.34,.21,-1.),v,.049)+moon(vec3(.46,.29,-1.),v,.026));
 vec2 st=uv*.11+vec2(time*.0016,0.);
 float a=.71*texture2D(cloud,st).r+.29*texture2D(cloud,st*2.2).g;
 col=mix(col,mix(vec3(.99,.95,.89),vec3(.23,.32,.44),night),smoothstep(.51,.76,a)*.69*smoothstep(-.05,.21,v.y));
 gl_FragColor=vec4(col,1.);}`)
const ocean=material(`
 void main(){
 vec2 q=p.xz*.016;
 vec3 a=texture2D(cloud,q*vec2(1.,2.9)+time*vec2(.021,.003)).rgb;
 vec3 b=texture2D(cloud,q*1.78-time*vec2(.012,.018)).rgb;
 vec3 view=normalize(cameraPosition-p),n=normalize(vec3(.36*(a.r-b.r),1.,.48*(a.b-b.g)));
 vec3 c=mix(vec3(.027,.224,.31),vec3(.11,.67,.68),smoothstep(-16.,1.,depth));
 c+=.09*(a.r+b.g-1.)+vec3(.59,.63,.65)*smoothstep(-2.,.2,depth)*smoothstep(.75,1.39,a.r+b.g+.09*sin(depth*4.+time));
 c=mix(light(c),horizon(-view),.68*pow(max(0.,1.-view.y),4.));
 c+=vec3(1.,.89,.61)*pow(max(0.,dot(reflect(-view,n),sun)),80.)*(1.-night*.8);
 gl_FragColor=foggy(c);}`,'attribute float beach;','varying float depth;','depth=beach;')
const props=material(`
 void main(){
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  vec2 uv=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y)*vec2(1.87,3.84);
  uv.x+=mod(floor(uv.y),2.)*.5;
  float grain=texture2D(cloud,(p.xz+vec2(p.y*.35,p.y))*.31).b;
  float line=smoothstep(0.,.115,min(fract(uv.x),fract(uv.y)));
  float detail=(.79+.21*line)*(.79+.39*grain);
  float weight=(1.-smoothstep(17.,111.,distance(cameraPosition,p)))*(1.-abs(n.y));
  vec3 col=paint*mix(1.,detail,weight);
  gl_FragColor=foggy(paint.r>.925&&paint.g>.57&&paint.b<.55?paint*(.85+.5*night):light(col));
 }`,'attribute vec3 tone;','varying vec3 paint;','paint=tone;')
function mesh(scene,P,I,mat,key,attr){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I)
 if(key)g.setAttribute(key,attr)
 const m=new T.Mesh(g,mat);scene.add(m);return m
}
function scenery(scene,base,tex,wheel){
 const land=material(`uniform sampler2D terrain,tracks;
 void main(){
 vec2 st=vec2((1.5*p.x+.5)/2304.,1.-(1.5*p.z+.5)/1536.);
 vec3 a=texture2D(terrain,st).rgb;
 float grain=texture2D(cloud,p.xz*.75).b;
 float gap=4.*(1.-texture2D(tracks,st).r);
 float rut=abs(gap-1.012+(grain-.5)*.119);
 float mark=1.-smoothstep(.065,.255,rut);
 a*=(.91+.18*grain)*(1.-.39*mark+.06*(1.-smoothstep(.12,.21,abs(rut-.22))));
 if(p.z>195.)a=mix(a,a*vec3(.67,.83,.55),.59*(1.-smoothstep(.11,.56,gap)));
 float cloudShade=smoothstep(.52,.77,texture2D(cloud,p.xz*.0025+vec2(time*.001,0.)).r);
 a*=(1.+.235*(texture2D(cloud,p.xz*.117).b-.5))*(1.-.17*cloudShade);
 gl_FragColor=foggy((a.r>.87&&a.g<.51)?a:light(a));
 }`,'','','',{terrain:{value:tex},tracks:{value:wheel}})
 for(let q=0;q<8;q++)for(let r=0;r<12;r++){
 const P=[],I=[],V=[],J=[],Y=[]
 for(let z=0;z<=64;z++)for(let x=0;x<=64;x++){
 let u=128*r+x*2,v=128*q+z*2,h=base(u,v),i=Y.length
 P.push(u,h,v);V.push(u,0,v);Y.push(h)
 if(!x||!z)continue
 let a=Y[i-66],b=Y[i-65],c=Y[i-1]
 if(max(h,a,b,c)>-.1)I.push(i-66,i-1,i-65,i-1,i,i-65)
 if(min(h,a,b,c)<.1)J.push(i-66,i-1,i-65,i-1,i,i-65)
 }
 if(I.length)mesh(scene,P,I,land)
 if(J.length)mesh(scene,V,J,ocean,'beach',new T.Float32BufferAttribute(Y,1))
 }
 mesh(scene,[-2000,-.5,-2000,-2000,-.5,3000,3500,-.5,3000,3500,-.5,-2000],[0,1,2,2,3,0],ocean,'beach',new T.Float32BufferAttribute([-30,-30,-30,-30],1))
}
export function buildings(scene,H,places,treeTex){
 const fog=document.createElement('canvas').getContext('2d');fog.canvas.width=768;fog.canvas.height=512;fog.drawImage(treeTex,0,0)
 const forest=fog.getImageData(0,0,768,512).data
 let P=[],C=[],I=[],seed=288
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const flush=()=>{if(P.length)mesh(scene,P,I,props,'tone',new T.BufferAttribute(new Uint8Array(C),3,true));P=[];C=[];I=[]}
 function vert(x,y,z,c,f){P.push(x,y,z);C.push(min(255,(c>>16)*f),min(255,(c>>8&255)*f),min(255,(c&255)*f))}
 function face(a,b,c,d,t,l=1){let i=P.length/3;for(let v of [a,b,c,d])vert(...v,t,l);I.push(i,i+1,i+2,i,i+2,i+3)}
 function pillar(x,y,z,r,h,t,n,col,rot=0){
 for(let j=0;j<n;j++){
 let a=tau*j/n+rot,b=tau*(j+1)/n+rot,l=.79-.25*sin((a+b)/2)-.13*cos((a+b)/2),i=P.length/3
 vert(x+sin(a)*r,y,z+cos(a)*r,col,.72*l);vert(x+sin(b)*r,y,z+cos(b)*r,col,.72*l)
 vert(x+sin(b)*t,y+h,z+cos(b)*t,col,1.22*l);I.push(i,i+1,i+2)
 if(t){vert(x+sin(a)*t,y+h,z+cos(a)*t,col,1.22*l);vert(x,y+h,z,col,1.09);I.push(i,i+2,i+3,i+2,i+3,i+4)}
 }}
 function block(x,y,z,w,h,b,a,c){
 const pt=(i,j,k)=>[x+i*cos(a)+j*sin(a),y+k,z+j*cos(a)-i*sin(a)]
 let vs=[[-w,-b],[-w,b],[w,b],[w,-b]],up=vs.map(v=>pt(...v,h)),down=vs.map(v=>pt(...v,0))
 for(let j=0;j<4;j++){let n=(j+1)%4;face(down[j],up[j],up[n],down[n],c,.73+.22*cos(j*PI/2+a))}
 face(...up,c,1.08)
 }
 const stone=0xb9a588,dark=0x343440,gold=0xcf994e,glow=0xffbf66
 function spire(x,y,z,r,h,col=dark,full=false){
 pillar(x,y,z,r,h*.66,r*.86,8,col)
 pillar(x,y+h*.64,z,r,h*.042,r,8,gold)
 pillar(x,y+h*.675,z,r*1.2,h*.342,0,8,0x232632)
 if(!full)return
 pillar(x,y+h,z,.11*r,.104*h,0,5,glow)
 for(let j=0;j<8;j++){
 let a=j*PI/4
 pillar(x+sin(a)*r*.96,y,z+cos(a)*r*.96,r*.1,h*.61,.09*r,4,stone)
 a+=PI/8
 for(let k=0;k<3;k++){
 let l=r*(.95-k*.032),u=x+sin(a)*l,v=z+cos(a)*l,t=y+h*(.18+k*.153),dx=.087*r*cos(a),dz=.087*r*sin(a)
 face([u-dx,t,v+dz],[u+dx,t,v-dz],[u+dx,t+h*.096,v-dz],[u-dx,t+h*.096,v+dz],glow)
 }
 }
 }
 // Local plans follow the silhouettes of the original landscape plates.
 const coal=0x414351,slate=0x394450,ivory=0xe6d9b8,amber=0xe3b365,pale=0xb9bec2,blue=0x405675,
       timber=0x75533e,umber=0x604235,brick=0xb46748,iron=0x282b36,copper=0x52928c
 function house(u,v,b,w,t,a,wall,roof,wh=.8){
  let y=max(.08,H(u,v)),c=cos(a),s=sin(a)
  block(u,y-.56,v,w,t+.56,b,a,wall)
  const pt=(i,j,k)=>[u+i*c+j*s,y+t+k,v+j*c-i*s]
  let l=pt(-w*1.11,0,wh),r=pt(w*1.11,0,wh)
  for(let d of [-1,1]){
   let p=pt(-w*1.11,d*b*1.2,0),q=pt(w*1.11,d*b*1.2,0)
   face(p,q,r,l,roof,d<0?1.23:.7)
   face(pt(d*w,-b,0),pt(d*w,b,0),pt(d*w,0,wh),pt(d*w,0,wh),wall,.79)
   let j=pt(d*w*.45,b+.017,-t*.38)
   face(j,pt(d*w*.45+.18,b+.017,-t*.38),pt(d*w*.45+.18,b+.017,-t*.38+.27),pt(d*w*.45,b+.017,-t*.38+.27),rnd()>.5?glow:iron)
  }
  if(rnd()>.51)block(u+.38*w,y+t+.2,v,.12,wh+.04,.15,a,wall)
 }
 function cityPlan(p,y){
  const {x,z,id}=p
  const config={
   'darvanis':[18,0x504e51,0x282835,0x918273],'velmor':[14,0xa69886,0x474d5c,0xcac4ba],
   'pesero-hielo':[10,timber,0xcdd9d9,0x7c6855],'liedor':[11,0xd0af7e,0x6e635b,ivory],
   'cicus':[11,0xd4b188,0xac5f39,0xe2c497],'puerto-libar':[12,pale,0x4b555c,ivory],
   'lagos-eldra':[9,0xb1aba1,0x454e5a,0xb8d1d8],'valle-arden':[11,0xadacaa,0x46617c,0xc4d6df],
   'serynth':[14,0x9b9179,0x36463e,0xd5bb82],'colinas-vorlen':[9,0x938066,0x824939,timber],
   'reino-kaeldor':[16,0x898581,0x3d3842,0xcfb191],'reino-drakonia':[15,0x724e41,0x41292b,0xc7794c],
   'reino-luxoria':[17,0xeadbbf,0xc89145,ivory],'reino-azzura':[14,ivory,0x416b89,0xf8f1dd],
   'tierras-heladas':[8,0x788da1,0x233550,0xb6ddeb],'islas-tronox':[13,0x473c40,0x1e1d26,0xb26e41],
   'islas-aureas':[11,0xf0dcaf,0xb25f3c,ivory]
  }[id]
  if(!config)return
  const [R,wall,roof,rim]=config
  const B=(a,c,w,d,h,base=0,col=wall,ang=0)=>block(x+a,y+base,z+c,w,h,d,ang,col)
  function drum(a,c,r,h,base=0,col=wall,n=12,t=r){pillar(x+a,y+base,z+c,r,h,t,n,col,PI/n)}
  function pennant(a,c,h,s,col){
   let u=x+a,v=z+c
   pillar(u,y+h,v,.038,1.48*s,.02,4,rim)
   face([u,y+h+1.44*s,v],[u+1.57*s,y+h+1.05*s,v-.36],[u+.88*s,y+h+.99*s,v-.16],[u,y+h+.69*s,v],col)
  }
  function tower(a,c,r,h,kind='spire',foot=0,rich=false){
   const square=['keep','bell'].includes(kind),n=square?4:8,m=square?1.37:1
   let b=h*({spire:.63,keep:.96,bell:.8,dome:.81,cap:.74,needle:.56}[kind]||.65)
   drum(a,c,r*1.12*m,b*.24,foot,wall,n,r*m)
   drum(a,c,r*m,b*.78,foot+b*.23,wall,n,r*m*.93)
   for(let ratio of rich?[.24,.59,.915,.985]:[.91,.98])drum(a,c,r*m*(ratio>.9?1.06:1.01),min(b*.056,.21),foot+b*ratio,ratio===.985?rim:wall,n)
   for(let i=0;i<n;i++){
    const ang=(i+1)*tau/n,s=sin(ang),k=cos(ang)
    if(rich){
     let l=ang-PI/n
     drum(a+sin(l)*r*m*.96,c+cos(l)*r*m*.96,r*.121,b*.96,foot,rim,5,r*.083)
     if(i%2===0)drum(a+sin(l)*r*m*.96,c+cos(l)*r*m*.96,r*.137,b*.217,foot+b*.94,roof,5,0)
    }
    for(let ratio of rich?[.32,.65]:[.62]){
     let edge=m*r*Math.cos(PI/n)*(1.015-.055*ratio),ww=r*(square?.20:.105),ht=min(b*.185,r*1.53)
     const pt=(dx,dy)=>[x+a+s*edge+dx*k,y+foot+b*ratio+dy,z+c+k*edge-dx*s]
     let tone=rnd()>.57?0xffb462:0x211c20
     face(pt(-ww,0),pt(ww,0),pt(ww,ht*.73),pt(-ww,ht*.73),tone)
     face(pt(-ww,ht*.73),pt(ww,ht*.73),pt(0,ht),pt(0,ht),tone)
    }
   }
   if(kind==='keep'){
    for(let i=-1;i<=1;i++)for(let s of [-1,1]){
     B(a+i*r*.77,c+s*r*.89,r*.21,r*.163,.44,foot+b,wall)
     B(a+s*r*.89,c+i*r*.77,r*.163,r*.21,.44,foot+b,wall)
    }
   }else if(kind==='dome'){
    for(let i=0;i<5;i++)drum(a,c,1.15*r*cos(i*PI/10),(h-b)*(sin((i+1)*PI/10)-sin(i*PI/10)),foot+b+(h-b)*sin(i*PI/10),roof,12,1.15*r*cos((i+1)*PI/10))
   }else{
    drum(a,c,r*(id==="darvanis"?1.01:1.156)*m,(h-b)*.29,foot+b,roof,n,r*.62*m)
    drum(a,c,r*.62*m,(h-b)*.71,foot+b+(h-b)*.29,roof,n,0)
   }
   if(id==='darvanis'&&rich){
    for(let j=0;j<8;j++){
     let t=PI*(j+.5)/4,u=a+sin(t)*r*.995,v=c+cos(t)*r*.995
     drum(u,v,.126*r,h*.24,foot+h*.54,wall,5,.09*r)
     drum(u,v,.127*r,h*.13,foot+h*.772,roof,5,0)
    }
   }
   if(rich&&kind!=='keep')drum(a,c,.094,min(1.5,r*.9),foot+h-.18,amber,5,0)
  }
  function curtain(r,depth,high,n,posts,gate=true){
   for(let i=0;i<n;i++){
    let t=i*tau/n,a=r*sin(t),b=depth*cos(t),l=hypot(r*cos(t),depth*sin(t))*PI/n,angle=Math.atan2(depth*sin(t),r*cos(t))
    if(gate&&abs(a)<1.65&&abs(b)>depth*.8)continue
    B(a,b,l+.085,.44,high+.65,-.55,wall,angle)
    B(a,b,l+.095,.57,.29,high,rim,angle)
    if(id==='darvanis'){
     let u=a+.53*sin(angle),v=b+.53*cos(angle)
     B(u,v,.15,.18,high+.05,-.05,wall,angle)
     B(u,v,.23,.23,1.11,-.07,wall,angle)
     for(let j of [-1,1]){
      B(u+j*.54*cos(angle),v-j*.54*sin(angle),.052,.042,.57,high-1.03,iron,angle)
     }
     B(a,b,l+.12,.53,.33,.07,wall,angle)
    }
    for(let j of [-1,1])B(a+j*l*cos(angle)*.5,b-j*l*sin(angle)*.5,.23,.49,.36,high+.26,wall,angle)
    if(i%posts===0)tower(a,b,.89,high*1.68,'cap')
   }
  }
  function gate(v,r,high){
   for(let d of [-1,1])tower(d*(r+1.07),v,1.19,high,'spire',0,true)
   for(let q=0;q<12;q++){
    const A=q*PI/12,G=(q+1)*PI/12,pt=(u,k,l)=>[x+k*cos(u),y+2.85+k*sin(u),z+v+l]
    for(let t of [-.62,.62])face(pt(A,r,t),pt(G,r,t),pt(G,r+.65,t),pt(A,r+.65,t),q%2?wall:rim)
    face(pt(A,r,-.62),pt(G,r,-.62),pt(G,r,.62),pt(A,r,.62),iron)
   }
   B(0,v,r+.59,.74,.45,r+3.35,rim)
   if(id==='darvanis'){
    B(0,v,r+.52,.61,1.03,r+3.52,wall)
    B(0,v,r+.64,.68,.21,r+4.5,rim)
    for(let i=-2;i<=2;i++){
     B(i*.696,v+.62,.12,.04,.62,r+3.68,iron)
     B(i*.86,v,.16,.58,.25,r+4.73,wall)
    }
    for(let d of [-1,1]){
     B(d*2.96,v+1.16,.33,.03,2.45,2.56,0x70292a)
     B(d*2.96,v+1.209,.036,.024,1.27,3.12,amber)
     B(d*2.96,v+1.209,.2,.024,.074,3.72,amber)
    }
   }
  }
  function district(rad,count,w,d,skip=.16,offset=0){
   for(let i=0;i<count;i++){
    let a=tau*i/count+offset,u=sin(a)*rad,v=cos(a)*rad*d
    if(abs(u)<2.06||abs(v)<1.53||rnd()<skip)continue
    house(x+u,z+v,w*.75,w*(.88+.18*rnd()),1.08+rnd()*1.62,a,rnd()<.48?wall:rim,rnd()>.73?timber:roof,.49+.59*rnd())
   }
  }
  function jetty(a,c,l,t){
   const s=sin(t),d=cos(t),b=H(x+a,z+c)
   for(let i=0;i<l;i++){
    let u=x+a+i*s,v=z+c+i*d,top=max(.91,H(u,v)+.18,b*(1-i/l)+.37)
    block(u,top-.33,v,.92,.31,.55,t,timber)
    if(i%3===0)for(let j of [-1,1])pillar(u+j*d*.84,-1,v-j*s*.84,.13,top+1.55,.12,5,umber)
   }
  }
  switch(id){
   case 'darvanis':
    curtain(16.9,14.9,3.7,44,4);gate(14.9,1.85,10.9)
    district(12.7,33,.99,.9,.04);district(10.2,24,.96,.79,.06,.19)
    drum(0,-1,8.36,2.4,-.25,coal,12,7.89)
    curtain(8.4,7.5,5.2,24,3);gate(7.5,1.63,12.5)
    B(0,-1,4,3.7,7,2);B(0,-1,4.24,3.92,.43,8.94,rim)
    tower(0,-2.2,2.21,26,'needle',2,true)
    for(let j of [-1,1])for(let k of [-1,1]){
     tower(j*1.66,-2.2+k*1.62,.62,18.88,'needle',2)
    }
    for(let j=-4;j<=4;j++){
     B(j*.83,2.72,.18,.41,8.73,2,wall)
     B(j*.83,3.15,.07,.02,1.87,8.18,j%3?iron:glow)
     drum(j*.83,2.72,.32,4.1,10.64,roof,5,0)
    }
    for(let d of [-1,1]){
     tower(d*3.03,-1.9,1.36,21.2,'spire',2,true)
     tower(d*5.9,.5,1,16.8,'needle',2,true)
     tower(d*2.15,3.05,1.33,15.6,'needle',2,true)
     tower(d*11.9,10.45,.83,11.25,'spire',0,true)
     tower(d*14.55,-7.55,1.19,13.6)
     for(let j=0;j<3;j++)tower(d*(1.16+j*1.73),-5.1,.74,17.5-1.68*j,'needle',2)
     pennant(d*2.92,14.9,10.9,.88,0x652a25)
     for(let j=0;j<4;j++){
      let u=d*(7.22+j*2.42)
      B(u,-.8,1.24,.42,.64,7.51,wall)
      B(u,-.8,.35,.46,7.51,0,wall)
      drum(u,-.8,.47,j%2?4:6,8.1,roof,5,0)
     }
    }break
   case 'velmor':
    curtain(13.5,12.6,2.7,28,4);district(10.8,24,1,.99);district(8.1,18,.93,.93)
    B(0,-2,5.7,4.7,3,-.25);B(0,-2,4.8,3.5,6,2.75,rim)
    tower(-1,-2,2.36,16.8,'bell',3,true);tower(3.6,-4,1.5,10.8,'keep',3,true)
    tower(-4.7,0,1.24,10.9,'cap',3);tower(4.3,1.3,1.44,13,'spire',2,true)
    gate(12.3,1.42,7.9);break
   case 'pesero-hielo':
    for(let i of [-8,-5,4.7,7.9])for(let j=-6;j<=7;j+=3.55)house(x+i,z+j,.93,1.27,1.55+rnd(),.12,timber,0xc1c5bc,1.12)
    house(x,z-6,1.78,2.86,2.65,0,umber,0xbfc8cb,1.86)
    B(2,-6,.43,.44,5.6,0,0x8a7867);break
   case 'liedor':
    district(9.6,22,1,.93,.06);district(7,16,.94,.86,.06)
    B(0,-3.5,4,1.85,3.8);tower(1.64,-3.3,1.34,11.8,'bell',0,true)
    for(let i=-3;i<=3;i++)drum(i,-1.52,.19,3.75,0,ivory,6)
    drum(0,3,1.72,.43,0,rim);drum(0,3,1.48,.08,.43,copper);drum(0,3,.29,2.1,.48,rim,6)
    break
   case 'cicus':
    for(let s of [-1,1])for(let j=-3;j<=3;j++){
     house(x+8*s,z+2.64*j,.96,1.21,1.9+rnd(),PI/2,wall,roof)
     if(abs(j)>1)house(x+4*s,z+2.64*j,.96,1.23,2.07+rnd(),PI/2,rim,roof)
    }
    for(let s of [-1,1]){tower(s*3,-1,1.11,6.1,'keep',0,true);pennant(s*3,-1,6.1,1,blue)}
    B(0,-1,2,1.02,.54,3.29,rim)
    break
   case 'lagos-eldra':
    for(let i=0;i<8;i++){
     let l=i*PI/4
     jetty(sin(l)*8.33,cos(l)*8.33,13,l)
     tower(sin(l)*5.55,cos(l)*5.55,.72,7+6*rnd(),'needle')
    }
    tower(0,0,2.09,12.5,'dome',0,true);tower(-2,-2,1.19,16.3,'spire',0,true)
    district(8,19,.8,1,.1);break
   case 'valle-arden':
    district(9.65,21,1,.87,.18)
    B(0,-2,4.1,2.7,4.6)
    for(let s of [-1,1])for(let t of [-1,1])tower(4*s,-2+2.7*t,1.25,t<0?11:8,'cap',0,true)
    tower(0,-2,1.82,15.6,'needle',0,true);break
   case 'serynth':
    district(12.1,23,.92,.95,.32);district(9.5,20,.92,.98,.16)
    B(-1,-1,5.9,2.44,5.1)
    for(let [u,v,r,h] of [[-5,-3,1.25,19],[-2,-3,1.51,16],[0,-1,1.65,25],[3,1,1.48,21],[5,-3,1.11,13],[-5,3,1.12,11]])tower(u,v,r,h,'needle',0,true)
    for(let k=0;k<11;k++)drum(-6+k,2,.29,6.5,0,rim,6)
    B(-1,2,5.29,.48,.47,6.27,rim);break
   case 'colinas-vorlen':
    district(8.4,18,.94,.93,.14);district(5.1,11,1,.93,.13)
    house(x,z-3,1.38,2.21,2.83,0,timber,roof,1.52)
    break
   case 'puerto-libar':
    B(-1,-2,7,5,3.1,-.4,pale)
    tower(-3,-3,1.82,19,'spire',2.7,true);tower(1,-2,1.86,10.9,'dome',2.7,true)
    for(let s of [-1,1])tower(4.8*s,1,1.11,13,'spire',2.7,true)
    for(let i=-2;i<=2;i++){jetty(10.6,i*3.3,14,PI/2-.15*i);house(x-7+i*3,z+8,1.15,1.25,1.75,0,ivory,brick)}
    break
   case 'reino-kaeldor':
    district(14.8,29,1.21,.92,.07);district(11,20,1.08,.98,.08,.3)
    curtain(8.2,7.3,3.4,24,4)
    tower(0,-1,2.24,22.5,'spire',0,true);B(-.5,-2,4.1,3.24,6)
    for(let s of [-1,1]){
     tower(4*s,-3.5,1.42,17.6,'bell',0,true);tower(3*s,2,1.38,12.7,'spire',0,true)
     tower(7*s,0,1.08,10,'cap')
    }break
   case 'reino-drakonia':
    district(14,30,.96,.99,.09);district(10.9,22,1,.9,.04)
    for(let i=0;i<3;i++)B(-1,-1,8.8-i*2,7.2-i*1.9,2.36,i*2.32,i%2?rim:wall)
    for(let s of [-1,1])for(let j of [-1,1])tower(-1+6.92*s,-1+5.5*j,1.52,j>0?8:13,'keep',2,true)
    for(let j=-2;j<=2;j++)tower(-1+j*1.98,-1+abs(j),j?1.21:1.49,19-3.6*abs(j),'needle',6.95,true)
    break
   case 'reino-luxoria':
    district(15.5,34,1.1,.88,.06);district(12,25,.87,.86,.07)
    for(let j=0;j<3;j++){
     drum(0,0,10.2-1.94*j,1.58,j*1.63,wall,12)
     drum(0,0,10.36-j*1.94,.21,1.49+j*1.63,amber,12)
    }
    tower(0,-1,2.64,22.8,'spire',4.88,true)
    for(let i=0;i<8;i++)tower(5.45*sin(i*PI/4),5.45*cos(i*PI/4),1.17,i%2?9.35:13.66,i%2?'dome':'spire',4.8,true)
    for(let t=0;t<9;t++)B(0,12.6-t*.95,2.3,.62,.49+t*.5,0,ivory)
    break
   case 'reino-azzura':
    district(12.9,27,1.02,.94,.09);district(9.4,19,.95,.94,.1)
    B(0,-2,6.2,3.4,4.25);tower(0,-2,2.74,13.3,'dome',3,true)
    for(let j of [-1,1]){tower(4.96*j,-4,1.29,20.4,'spire',0,true);tower(4.9*j,1,1.15,11.7,'cap',0,true)}
    for(let i=-5;i<=5;i++)drum(i,2,.19,4.4,0,ivory,6)
    B(0,2,5.83,.5,.58,4.1,rim);break
   case 'tierras-heladas':
    for(let j=-3;j<=3;j++)tower(1.82*j,-2+abs(j),1.21,19.4-3.38*abs(j),'needle',0,j%2===0)
    break
   case 'islas-tronox':
    curtain(11.73,10.95,5,26,3);gate(10.8,1.35,10)
    drum(0,0,8.32,4.6,0,iron,7,7.5)
    for(let j=0;j<12;j++)tower(6.34*sin(j*PI/6),6.34*cos(j*PI/6),1.12,7.3+rnd()*11,'needle',4.4,j%2===0)
    tower(-1.3,-1.2,2.04,26.9,'needle',4.42,true);tower(2.2,1.4,1.6,17.6,'spire',4.45,true)
    break
   case 'islas-aureas':
    district(10,21,.99,.93,.12);district(6.98,15,.99,.8,.12)
    tower(0,-2,2.4,8.1,'dome',0,true);tower(3.2,-2.2,1.12,9.8,'bell',0,true)
    for(let j=-1;j<=1;j++)jetty(j*4.3,9.5,19,.19*j)
  }
 }
 // Small features on the surveyed path, oriented along its tangent.
 function wagon(x,z,a){
  const s=sin(a),c=cos(a),X=(u,v)=>x+u*c+v*s,Z=(u,v)=>z+v*c-u*s
  const B=(u,v,w,d,b,h,color)=>{let l=X(u,v),m=Z(u,v);block(l,H(l,m)+b,m,w,h,d,a,color)}
  B(0,0,.69,1,.61,.21,umber)
  for(let j of [-1,1]){
   B(.676*j,0,.05,1,.82,.47,timber)
   B(0,.97*j,.66,.05,.82,.47,timber)
   B(.36*j,1.83,.046,1.41,.72,.069,umber)
   for(let k of [-.72,.72]){
    const u=.75*j,y=H(X(u,k),Z(u,k))+.46
    const P=(r,t)=>[X(u,k+r*cos(t)),y+r*sin(t),Z(u,k+r*cos(t))]
    for(let i=0;i<12;i++){
     let t=i*tau/12,e=t+tau/12
     face(P(.46,t),P(.46,e),P(.36,e),P(.36,t),iron)
     if(i%2===0)face(P(.39,t-.11),P(.39,t+.11),P(.046,e),P(0,t),timber)
    }
   }
  }
  const base=H(x,z)
  for(let i=0;i<8;i++){
   const P=(j,k)=>[X(.67*cos(j*PI/8),k),base+1.29+sin(j*PI/8)*.63,Z(.67*cos(j*PI/8),k)]
   face(P(i,-1),P(i,1),P(i+1,1),P(i+1,-1),0xd1b283,.63+.48*sin(i*PI/8))
  }
  // A harnessed pack horse
  let color=rnd()>.5?0x613d2f:0x8f6347
  B(0,2.63,.27,.64,.81,.55,color);B(0,2.51,.3,.2,1.15,.24,0x412d28)
  for(let j of [-1,1])for(let k of [-1,1])B(.165*j,2.64+.45*k+.08*j,.067,.076,-.05,.96,color)
  B(0,3.16,.169,.2,1.16,.57,color);B(0,3.42,.149,.245,1.51,.277,color)
  B(0,3.63,.117,.12,1.41,.18,iron);B(0,1.97,.078,.079,.44,.79,iron)
  for(let j of [-1,1])B(.089*j,3.27,.033,.05,1.78,.14,color)
 }
 // Deck in ship space. The ship follows the sea lane independently of the viewer.
 for(let j=0;j<24;j++){
  const z=3.15-j*.39,w=1.78*Math.sqrt(max(.01,1-((z+1.5)/4.72)**2))
  block(0,-.54,z,w,1.43,.20,0,j%2?timber:0x886049)
  for(const q of [-1,1]){
   block(w*q,.83,z,.09,.33,.212,0,umber)
   if(j%3===0)pillar(w*q,1,z,.065,.54,.06,5,timber)
   block(w*q,1.49,z,.095,.075,.227,0,0xb7844a)
  }
 }
 pillar(0,.85,2.05,.15,7.8,.1,9,timber)
 for(let q of [-1,1]){
  pillar(.75*q,1,-5.67,.085,.83,.078,6,timber);pillar(.75*q,1.83,-5.67,.117,.24,.12,6,glow)
  face([0,7.83,2],[.025,7.84,2],[.79*q,1.6,-5.54],[.74*q,1.6,-5.54],umber)
  face([0,2.85,2.2],[2.8*q,3.1,2.2],[2.35*q,7.78,2.18],[0,7.88,2.18],ivory)
 }
 const ferry=mesh(scene,P,I,props,'tone',new T.BufferAttribute(new Uint8Array(C),3,true))
 P=[];C=[];I=[];ferry.visible=false
 const docks=new Set()
 const clearOfPaths=(x,z,r)=>!window.CAMINOS.some(e=>e[4].some(p=>abs(p[0]-x)<r&&hypot(p[0]-x,p[1]-z)<r))
 for(const [a,b,left,right,path,kind] of window.CAMINOS){
  const n=path.length
  if(kind==='barco'){
   for(const [id,[x,z]] of [[a,path[0]],[b,path[n-1]]]){
    if(!window.PARADAS[id][4]||docks.has(id))continue
    docks.add(id)
    for(let j=-6;j<=6;j++)block(x,1.01,z+j*.38,2.51,.30,.18,0,j%2?0x976e4b:timber)
    for(let i of [-1,1])for(let j of [-1,1]){
     const lit=clearOfPaths(x+2.25*i,z+j*2.25,1.18)
     pillar(x+2.25*i,-2,z+j*2.25,.17,lit?4.6:3.24,.14,6,umber)
     if(!lit)continue
     pillar(x+2.25*i,2.6,z+j*2.25,.2,.4,.19,6,glow)
     pillar(x+2.25*i,3,z+j*2.25,.28,.26,.04,6,iron)
    }
   }
  }else if(kind==='puente'){
   for(let j=1;j<n;j++){
    let [u,v,t]=path[j-1],[x,z,y]=path[j],ang=Math.atan2(x-u,z-v)
    const X=(x+u)/2,Z=(z+v)/2,Y=(y+t)/2,half=hypot(x-u,z-v)/2+.018
    block(X,Y-.38,Z,2.21,.39,half,ang,j%2?0x905d3d:0x9b704f)
    for(let sign of [-1,1]){
     let a=X+sign*2.02*cos(ang),b=Z-sign*2.02*sin(ang)
     if(!clearOfPaths(a,b,1.02))continue
     block(a,Y+.93,b,.085,.095,half+.02,ang,timber)
     if(j%3===1)pillar(a,-3,b,.22,Y+4.12,.109,6,umber)
     if(j%9===1)pillar(a,Y+1.12,b,.12,.29,.12,5,glow)
    }
   }
  }else{
   if(n>55&&kind!=='nieve'){
    let i=floor(n*.55),[x,z]=path[i],ang=Math.atan2(path[i+1][0]-x,path[i+1][1]-z)
    if(H(x,z)>4&&abs(H(...path[i+2])-H(...path[i-1]))<1.65&&hypot(x-736,z-478)>72)wagon(x+2.85*cos(ang),z-2.85*sin(ang),ang)
   }
   for(let i=6;i<n-4;i++){
    let [x,z]=path[i],ang=Math.atan2(path[i+1][0]-x,path[i+1][1]-z)
    for(let s of [-1,1]){
     let u=x+s*3*cos(ang),v=z-s*3*sin(ang),y=H(u,v)
     if(kind==='nieve'){
      if(i%11===0){
       pillar(u,y-.38,v,.115,2.51,.084,7,0xab382a);pillar(u,y+1.48,v,.119,.32,.119,7,ivory)
       pillar(u,y+2.13,v,.137,.29,.132,6,glow)
      }
      if(rnd()<.51||i>n-16)continue
      const r=5.7+8*rnd(),f=3.2+rnd()*5.3
      u=x+s*r*cos(ang);v=z-s*r*sin(ang);y=H(u,v)
      if(y<3.1||hypot(u-751,v-143)<13||!clearOfPaths(u,v,2.2))continue
      pillar(u,y-.6,v,.18,f*.66,.12,5,timber)
      for(let h=0;h<3;h++){
       let b=y+f*(.15+h*.19),w=f*(.25-h*.036)
       pillar(u,b,v,w,f*.46,0,8,0x274948)
       pillar(u,b+f*.081,v,w*.9,f*.409,0,8,0xd0e0eb)
      }
     }else if(i%23===4&&s===(i%2?1:-1)&&hypot(x-736,z-478)>73&&clearOfPaths(u,v,1.18)){
      pillar(u,y-.36,v,.106,2.19,.078,6,umber)
      pillar(u,y+1.83,v,.164,.3,.17,6,glow)
      pillar(u,y+2.13,v,.24,.22,0,6,iron)
     }
    }
   }
  }
  flush()
 }
 for(let p of places){
 let {x,z,id}=p,y=max(.07,H(x,z)),city=id==='aethrion'
 if(!city)cityPlan(p,y)
 if(city){
 let size=1,wall=stone
 pillar(x,y-1,z,size*46,1.05,46*size,48,0x9e8663)
 if(city){
 for(let [r,h,n] of [[46,4,88],[23,3,48]])for(let j=0;j<n;j++){
 let a=tau*j/n,u=x+sin(a)*r,v=z+cos(a)*r
 if(j%(n/4)){block(u,y-1,v,r*PI/n+.08,h+1,.62,a,0x877e74);block(u,y+h-.2,v,r*PI/n+.12,.32,.74,a,stone)}
 if(j%4===2)spire(u,y,v,.97,h+3,0x857362)
 }
 for(let j=0;j<4;j++){
 let a=j*PI/2,dx=sin(a),dz=cos(a)
 block(x+dx*55,y-1,z+dz*55,2.25,1.2,11,a,stone)
 block(x+dx*27,y+.04,z+dz*27,1.51,.13,21,a,0xe3c197)
 for(let side of [-1,1]){
 for(let k=0;k<7;k++){
 let l=46+k*3.1,u=x+dx*l+side*dz*1.9,v=z+dz*l-side*dx*1.9
 pillar(u,-1,v,.55,y+1.95,.34,5,stone);pillar(u,y+.95,v,.25,.46,.2,4,glow)
 }
 spire(x+dx*46+side*dz*2.75,y,z+dz*46-side*dx*2.75,1.7,11,dark,true)
 }
 }}
 for(let rad of [14,19,27,32,37,42]){
 const n=floor(rad*.59)*4
 for(let j=0;j<n;j++){
 if(j%(n/4)===0)continue
 let a=tau*j/n,l=(rad+rnd()*1.3)*size,u=x+sin(a)*l,v=z+cos(a)*l,b=size*(1.41+rnd()*.52),t=(2+rnd()*3.9)*size
 pillar(u,y,v,b,t,b,4,[wall,0xb69c78,0xd5b890,0x8e7866][floor(rnd()*4)],a+.785)
 pillar(u,y+t,v,b*1.09,b*1.28,0,4,[0x5e5152,0x825844,0x354456][floor(rnd()*3)],a+.785)
 if(city&&rnd()>.36){let g=u+sin(a)*b*.73,f=v+cos(a)*b*.73,m=y+t*.48
 face([g-.18,m,f],[g+.18,m,f],[g+.18,m+.54,f],[g-.18,m+.54,f],glow)}
 }}
 let h=44,c=dark
 pillar(x,y,z,12*size,3*size,12*size,16,stone)
 spire(x,y,z,city?4:1.75,h,c,true)
 for(let i=0;i<(city?19:6);i++){let a=i*2.4,l=size*(5+rnd()*5)
 spire(x+sin(a)*l,y,z+cos(a)*l,city?1.23+rnd()*.91:.62,h*(.37+rnd()*.45),c,city)}
 if(city)for(let i=0;i<24;i++)spire(x+sin(i*PI/12)*12,y,z+cos(i*PI/12)*12,.76,9+rnd()*8,0x786552)
 }
 if(id==='desierto-kael'){
 for(let s of [-1,1])block(x+s*5,y,z,1.45,13,2,0,0xba8053)
 for(let j=0;j<20;j++){let a=PI*j/20,b=PI*(j+1)/20
 const pt=(u,r,t)=>[x+cos(u)*r,y+13+sin(u)*r,z+t]
 for(let t of [-2,2])face(pt(a,3.55,t),pt(a,6.45,t),pt(b,6.45,t),pt(b,3.55,t),0xc18d5c,j%2?.89:1)
 for(let r of [3.55,6.45])face(pt(a,r,-2),pt(a,r,2),pt(b,r,2),pt(b,r,-2),0x865937)
 }
 }
 if(id==='roca-guardian'){
 const base=H(x,z+15)
 for(let j of [-1,1])pillar(x+j*2.4,base-8,z+15,.96,14,.87,7,0x484343)
 block(x,base+5,z+15,3.45,1.6,1.3,0,0x554e47)
 block(x,base-4,z+15,1.72,9,.45,0,0x171f25)
 }
 if(['bosque-korvan','bosque-luminar'].includes(id)){
 pillar(x,-.6,z,6,.78,5.9,26,0x4ff3d5)
 for(let j=0;j<12;j++)pillar(x+sin(j*PI/6)*9,-1,z+cos(j*PI/6)*9,1,8+rnd()*4,.43,5,0x687f7a)
 }
 flush()
 }
 for(let j=0;j<6;j++)for(let i=0;i<9;i++){
 for(let k=0;k<4750;k++){
 let x=(i+rnd())*1536/9,z=(j+rnd())*1024/6,m=forest[4*(floor(z/2)*768+floor(x/2))]/255
 if(m<rnd()||hypot(x-736,z-478)<63)continue
 let y=H(x,z),h=(1.35+rnd()*3.64)*(.47+m*.67)
 if(y<4||places.some(p=>((p.radius||0)>0||p.id==='desierto-kael')&&hypot(p.x-x,p.z-z)<(p.radius||10)+.7))continue
 let c=[0x274e3d,0x274739,0x33543b,0x365740,0x45653f,0x5a713f][floor(rnd()*6)]
 pillar(x,y-.29,z,h*.041,h*.66,h*.035,3,0x533d32)
 pillar(x,y+h*.14,z,h*.251,h*.68,0,5,c)
 pillar(x,y+h*.41,z,h*.174,h*.63,0,5,c,.49)
 if(rnd()<.27)pillar(x,y+h*.28,z,h*.237,h*.47,0,5,c,1.31)
 }
 flush()
 }
 return ferry
}
export async function build(canvas,places,H){
 const R=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const s=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.28,4000),v=new T.Vector3(),load=new T.TextureLoader()
 const [tex,cloud,woods,wheel]=await Promise.all(['relieve.webp','bruma.webp','woods.png','huellas.png'].map(t=>load.loadAsync('terrain/'+t)))
 tex.anisotropy=min(4,R.capabilities.getMaxAnisotropy());cloud.wrapS=cloud.wrapT=T.RepeatWrapping;env.cloud.value=cloud
 skyShader.depthWrite=false;skyShader.side=T.BackSide
 const sky=new T.Mesh(new T.SphereGeometry(3090,36,24),skyShader);sky.renderOrder=-4;s.add(sky)
 scenery(s,H,tex,wheel);const ship=buildings(s,H,places,woods.image);woods.dispose()
 let path
 return {
 resize(w,h,dpr){R.setPixelRatio(dpr);R.setSize(w,h,false);cam.fov=w<h?62:55;cam.aspect=w/h;cam.updateProjectionMatrix()},
 render(c,t,n,d,m){ship.visible=!!c.ship
 if(c.ship){ship.position.set(c.ship.x,c.ship.y,c.ship.z);ship.rotation.y=-c.ship.yaw}
 cam.position.set(c.x,c.y,c.z);cam.rotation.set(c.pitch,-c.yaw,0,'YXZ');sky.position.copy(cam.position)
 env.time.value=t;env.night.value=n;env.dusk.value=d;env.dust.value=m;R.render(s,cam)},
 screen(x,y,z){v.set(x,y,z).project(cam);return [(1+v.x)/2,(1-v.y)/2,v.z>=-1&&v.z<=1]},
 route(points){if(path){s.remove(path);path.material.dispose();path.geometry.dispose();path=null}
 if(points){
 const verts=[],colors=[]
 for(let j=4;j<points.length-1;j+=6){
  let q=points[j],after=points[j+1],a=Math.atan2(after.x-q.x,after.z-q.z)
  if(places.some(p=>p.radius&&hypot(q.x-p.x,q.z-p.z)<p.radius))continue
  if(q.water)continue;let l=.87
  for(let d of [-1,1])for(let [x,z] of [[0,.9],[d*.71,-.52],[0,-.04]]){
   let u=q.x+l*(x*cos(a)+z*sin(a)),v=q.z+l*(z*cos(a)-x*sin(a))
   verts.push(u,max(q.y,H(u,v)+.12),v);colors.push(...(q.kind==='nieve'?[.025,.34,.78]:[1,.81,.31]))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 path=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));s.add(path)}}
 }
}
