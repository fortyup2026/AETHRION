// Renderer for devices with no WebGL2. Relief scan lines and a software depth buffer
// for the same scene geometry as the main renderer.
import {buildings} from './mundo.js'
const {max,min,abs,floor,ceil,hypot,sin,cos,tan}=Math
export async function lite(canvas,radar,H,places){
 const ctx=canvas.getContext('2d',{alpha:false}),t=document.createElement('canvas').getContext('2d')
 const bank=await Promise.all(['woods.png','relieve.webp','huellas.png'].map(async file=>{let im=new Image();im.src='terrain/'+file;await im.decode();return im}))
 t.canvas.width=2304;t.canvas.height=1536;t.drawImage(bank[1],0,0)
 const pixels=t.getImageData(0,0,2304,1536).data
 t.drawImage(bank[2],0,0)
 const grooves=t.getImageData(0,0,2304,1536).data
 for(let i=0;i<pixels.length;i+=4)pixels[i+3]=grooves[i]
 t.canvas.width=1
 function smoothSample(idx,l,r,a,b){
  return ((1-a)*pixels[idx]+a*pixels[idx+l])*(1-b)+((1-a)*pixels[idx+r]+a*pixels[idx+l+r])*b
 }
 const models=[]
 buildings({add(m){
  const g=m.geometry;g.computeBoundingSphere()
  const {center,radius}=g.boundingSphere
  models.push({v:g.attributes.position.array,C:g.attributes.tone.array,I:g.index.array,x:center.x,z:center.z,r:radius,s:new Float32Array(g.attributes.position.array.length)})
 }},H,places,bank[0])
 const hull=models.shift(),local=hull.v.slice()
 let c,f,w,h,right,dir,sky,depth,buffer,route,di,mo,bl,sw,depthFog,last='',changed=0,W,L
 function project(x,y,z){let a=x-c.x,b=z-c.z,d=a*dir-b*right;return [.5+(a*right+b*dir)*f/(d*w),(sky+(c.y-y)*f/d)/h,d>2]}
 function geometry(col,m){
 const {v,C,I,s,x,z,r}=m,dist=hypot(x-c.x,z-c.z)
 if(dist-r>315+c.y||((x-c.x)*dir-(z-c.z)*right)<-r||abs((x-c.x)*right+(z-c.z)*dir)>r+dist*w/(2*f))return
 let fog=1-Math.exp(-dist*dist*depthFog)
 for(let i=0;i<v.length;i+=3){
 let u=v[i]-c.x,a=v[i+2]-c.z,d=u*dir-a*right
 s[i]=w*.5+(u*right+a*dir)*f/d;s[i+1]=sky+(c.y-v[i+1])*f/d;s[i+2]=1/d
 }
 for(let j=0;j<I.length;j+=3){
 let i=I[j]*3,b=I[j+1]*3,d=I[j+2]*3,x0=s[i],y0=s[i+1],x1=s[b],y1=s[b+1],x2=s[d],y2=s[d+1]
 let l=max(0,ceil(min(x0,x1,x2))),rr=min(w-1,floor(max(x0,x1,x2))),u=max(0,ceil(min(y0,y1,y2))),bt=min(h-1,floor(max(y0,y1,y2)))
 if(l>rr||u>bt||s[i+2]<=0||s[b+2]<=0||s[d+2]<=0)continue
 let ba=x1-x0,bb=y1-y0,ca=x2-x0,cb=y2-y0,det=ba*cb-ca*bb
 if(abs(det)<.22)continue
 let inv=1/det,dt=s[i+2],du=s[b+2]-dt,dv=s[d+2]-dt
 let glow=C[i]>236&&C[i+1]>146&&C[i+2]<141
 const red=(C[i]*.36+C[b]*.32+C[d]*.32)*(glow?1:di)*(1-fog)+fog*di*176
 const green=(C[i+1]*.36+C[b+1]*.32+C[d+1]*.32)*(glow?1:mo)*(1-fog)+fog*mo*206
 const blue=(C[i+2]*.36+C[b+2]*.32+C[d+2]*.32)*(glow?1:bl)*(1-fog)+fog*bl*223
 for(let y=u;y<=bt;y++)for(let x=l;x<=rr;x++){
 const a=((x-x0)*cb-(y-y0)*ca)*inv,k=((y-y0)*ba-(x-x0)*bb)*inv
 if(a<0||k<0||a+k>1)continue
 let idx=x+y*w,z=dt+du*a+dv*k
 if(z<=depth[idx])continue
 depth[idx]=z;idx*=4
 let tone=1
 if(z>1/130&&!glow){
  const Y=(v[i+1]*dt*(1-a-k)+v[b+1]*s[b+2]*a+v[d+1]*s[d+2]*k)/z
  const zz=(x-w*.5)/(f*z),X=(zz*right+dir/z+c.x),Z=(zz*dir-right/z+c.z)
  let noise=((Math.imul(x,135721)^Math.imul(y,583217))&127)/127
  tone=.924+.152*noise
  if(red>green*.89&&abs(v[i+1]-v[b+1])>.04){
   const row=Y*4,course=(abs(v[i]-v[b])+abs(v[i]-v[d])>abs(v[i+2]-v[b+2])+abs(v[i+2]-v[d+2])?X:Z)*1.86+(.5*(floor(row)&1))
   const joint=(row-floor(row)<.118||course-floor(course)<.09)?.79:1
   tone*=joint*(.94+((Math.imul(floor(course),857)^Math.imul(floor(row),467))&255)/2125)
  }
  if(green>red*1.1)tone*=.85+noise*.31
 }
 col[idx]=red*tone;col[idx+1]=green*tone;col[idx+2]=blue*tone
 }
 }
 }
 function resolution(newW){
 w=canvas.width=newW;h=canvas.height=floor(L*w/W);f=h*(W<L?.837:.96)
 buffer=ctx.createImageData(w,h);depth=new Float32Array(w*h)
 }
 return {route(p){route=p;last=''},screen:project,resize(x,y){W=x;L=y;resolution(min(W,850));last=''},
 render(camera,time,night,dusk,mist){
 c=camera;dir=sin(c.yaw);right=cos(c.yaw)
 const key=[c.x,c.y,c.z,c.pitch,c.yaw,Math.round(night*35),Math.round(dusk*35),mist].join('/')
 if(last!==key){changed=performance.now();last=key}
 let stable=performance.now()-changed>160
 let size=stable?min(W,1460):min(W,640)
 if(w!==size)resolution(size)
 else if(stable&&sw===key&&(time===0||time%1>.045))return
 sw=key;sky=h*.5+tan(c.pitch)*f
 let col=buffer.data
 di=1-.81*night+.11*dusk;mo=1-.71*night-.18*dusk;bl=1-.52*night-.4*dusk
 depthFog=mist/(441+c.y*.91)**2
 let ss=stable?.15:.39
 for(let i=0;i<w;i++){
 let l=(i-w*.5)/f,dx=dir+l*right,dz=-right+l*dir,bottom=h
 for(let d=1.2;d<1600&&bottom>0;d+=ss+d*(stable?.0031:.012)){
 let x=c.x+d*dx,z=c.z+d*dz,out=x<0||x>=1536||z<0||z>=1024
 let y=out?0:H(x,z),top=max(0,floor(sky+(c.y-max(y,0))*f/d))
 if(top>=bottom)continue
 let j=4*(floor(z*1.5)*2304+floor(x*1.5)),m=1-Math.exp(-d*d*depthFog)
 const off=.954+.096*((i*47+d*7)%5)/5
 let r,g,b
 if(y>0){
 if(d<154&&j>=0&&x<1535&&z<1023){
  let fu=x*1.5-floor(x*1.5),fv=z*1.5-floor(z*1.5)
  r=smoothSample(j,4,9216,fu,fv);g=smoothSample(j+1,4,9216,fu,fv);b=smoothSample(j+2,4,9216,fu,fv)
  let gap=4-smoothSample(j+3,4,9216,fu,fv)/63.75
  let rut=abs(gap-1.01),tone=1-.36*min(1,max(0,(.26-rut)/.19))
  let grass=z<195?0:min(1,max(0,(.48-gap)*2))
  r*=tone*(1-grass*.22);g*=tone*(1-grass*.09);b*=tone*(1-grass*.25)
 }else{r=pixels[j];g=pixels[j+1];b=pixels[j+2]}
 }
 else{let shore=out?0:max(0,1+y/10),foam=sin(x*5+time*.8+z*.45)*sin(z*1.7-time*.33)*12
 r=13+22*shore+foam;g=68+94*shore+foam;b=89+83*shore+foam}
 r=(r*off*(1-m)+179*m)*di;g=(g*off*(1-m)+208*m)*mo;b=(b*off*(1-m)+222*m)*bl
 let iz=1/d
 while(bottom>top){let idx=--bottom*w+i;depth[idx]=iz
 let grain=d<110?(.908+((Math.imul(idx,1787)^Math.imul(i,1813)^(idx>>7))&127)/695):1
 idx*=4;col[idx]=r*grain;col[idx+1]=g*grain;col[idx+2]=b*grain;col[idx+3]=255}
 }
 while(bottom>0){let idx=--bottom*w+i,m=max(0,min(1,1-(sky-bottom)/h*1.9))
 depth[idx]=0;idx*=4;col[idx]=(23+156*m)*di;col[idx+1]=(75+133*m)*mo;col[idx+2]=(147+75*m)*bl;col[idx+3]=255}
 }
 for(let model of models)geometry(col,model)
 if(c.ship){
  const {x,y,z,yaw}=c.ship,cs=cos(yaw),sn=sin(yaw),v=hull.v
  hull.x=x;hull.z=z
  for(let i=0;i<v.length;i+=3){
   v[i]=x+cs*local[i]-sn*local[i+2];v[i+1]=local[i+1]+y;v[i+2]=z+sn*local[i]+cs*local[i+2]
  }
  geometry(col,hull)
 }
 ctx.putImageData(buffer,0,0)
 for(let i of [.31,.51]){
 let x=w*.5+f*tan(i-c.yaw),y=sky-f*(i*.42)
 if(cos(i-c.yaw)<0||x<0||x>=w||y<0||y>=h||depth[floor(x)+floor(y)*w]>0)continue
 ctx.fillStyle='rgba(252,243,209,'+(.32+.58*night)+')';ctx.beginPath();ctx.arc(x,y,f*(.07-i*.084),0,6.29);ctx.fill()
 }
 if(route)for(let j=4;j<route.length-1;j+=6){
 let p=route[j],[x,y,k]=project(p.x,p.y,p.z),q=route[j+1]
 x*=w;y*=h
 if(!k||x<0||y<0||x>=w||y>=h)continue
 let d=(p.x-c.x)*dir-(p.z-c.z)*right
 if(d>103||depth[floor(x)+floor(y)*w]>1/(d-1.5))continue
 let [u,v]=project(q.x,q.y,q.z),l=min(12,max(2,.83*f/d))
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v*h-y,u*w-x))
 if(p.water){ctx.restore();continue};ctx.fillStyle=p.kind==='nieve'?'#2085db':'#ffdb8d';ctx.beginPath();ctx.moveTo(l,0);ctx.lineTo(-l,.8*l);ctx.lineTo(-.22*l,0);ctx.lineTo(-l,-.8*l);ctx.fill();ctx.restore()
 }
 }}
}
