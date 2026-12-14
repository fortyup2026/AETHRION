
/* Dependency-free perspective viewer. A full panorama is sampled as a sphere;
   ordinary photographs are explicitly kept as bounded, explorable photographs. */
(() => {
 'use strict';
 const PI=Math.PI,TAU=PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const $=id=>document.getElementById(id);
 const shader=`precision highp float;
 uniform sampler2D panorama;uniform vec2 resolution;uniform float tangent;
 uniform vec3 basisR;uniform vec3 basisU;uniform vec3 basisF;uniform vec2 texel;
 void main(){
  vec2 q=gl_FragCoord.xy/resolution*2.0-1.0;
  vec3 ray=normalize(q.x*(resolution.x/resolution.y)*tangent*basisR+q.y*tangent*basisU+basisF);
  vec2 uv=vec2(fract(atan(ray.x,ray.z)/6.28318530718+0.5),0.5-asin(clamp(ray.y,-1.0,1.0))/3.14159265359);
  vec3 color=texture2D(panorama,uv).rgb;
  // Feather just the wrap boundary; the rest of the artwork is unchanged.
  float edge=1.0-smoothstep(0.0,0.004,min(uv.x,1.0-uv.x));
  vec3 joined=(texture2D(panorama,vec2(texel.x*.5,uv.y)).rgb+texture2D(panorama,vec2(1.0-texel.x*.5,uv.y)).rgb)*.5;
  gl_FragColor=vec4(mix(color,joined,edge),1.0);
 }`;
 class TourViewer{
  constructor({viewport,canvas,photo,hotspots,onReady,onError,onNavigate}){
   Object.assign(this,{viewport,canvas,photo,hotspots,onReady,onError,onNavigate});
   this.pointers=new Map();this.active=false;this.ready=false;this.attempt=0;this.frame=0;
   this.yaw=0;this.pitch=0;this.fov=72;this.photoZoom=1;this.pan={x:0,y:0};
   this.initRenderer();this.bind();
   this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(viewport);
  }
  initRenderer(){
   try{
    const gl=this.canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)throw Error('No WebGL');
    const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader compilation failed');return s;};
    const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,'attribute vec2 position;void main(){gl_Position=vec4(position,0.0,1.0);}'));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,shader));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link failed');gl.useProgram(program);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    this.gl=gl;this.program=program;this.uniforms={};['resolution','tangent','basisR','basisU','basisF','panorama','texel'].forEach(name=>this.uniforms[name]=gl.getUniformLocation(program,name));
    this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.fallback();if(this.active&&this.image&&this.scene.projection==='equirectangular'){try{this.readPixels();this.ready=true;this.invalidate();}catch(error){this.onError(error);}}});
   }catch(_){this.fallback();}
  }
  fallback(){
   const canvas=document.createElement('canvas');canvas.id='tour-canvas';canvas.hidden=this.scene?.projection==='photo';canvas.setAttribute('aria-hidden','true');this.canvas.replaceWith(canvas);this.canvas=canvas;this.gl=null;this.ctx=canvas.getContext('2d',{alpha:false});this.cpu=document.createElement('canvas');
  }
  load(scene){
   const attempt=++this.attempt;this.active=true;this.ready=false;this.scene=scene;this.hotspots.replaceChildren();this.pointers.clear();this.viewport.classList.remove('dragging');this.reset();
   this.canvas.hidden=scene.projection!=='equirectangular';this.photo.hidden=scene.projection==='equirectangular';
   const image=new Image();this.image=image;
   image.onload=()=>{if(attempt!==this.attempt||!this.active)return;try{
    if(scene.projection==='equirectangular')this.upload();else{this.photo.src=scene.src;this.photo.alt=scene.alt||scene.name;}
    this.makeHotspots();this.ready=true;this.resize();this.onReady();
   }catch(error){this.ready=false;this.onError(error);}};
   image.onerror=()=>{if(attempt===this.attempt&&this.active){this.ready=false;this.onError(new Error('Scene unavailable'));}};
   image.src=scene.src;
  }
  upload(){
   if(this.gl){try{
    const gl=this.gl;let source=this.image;const limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),4096);
    if(source.naturalWidth>limit||source.naturalHeight>limit){const c=document.createElement('canvas'),scale=Math.min(limit/source.naturalWidth,limit/source.naturalHeight);c.width=Math.round(source.naturalWidth*scale);c.height=Math.round(source.naturalHeight*scale);c.getContext('2d').drawImage(source,0,0,c.width,c.height);source=c;}
    if(this.texture)gl.deleteTexture(this.texture);this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,source);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Texture upload failed');
   }catch(_){this.fallback();this.readPixels();}}else this.readPixels();
  }
  readPixels(){const c=document.createElement('canvas');c.width=this.image.naturalWidth;c.height=this.image.naturalHeight;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(this.image,0,0);this.pixels=ctx.getImageData(0,0,c.width,c.height);}
  basis(){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),sp=Math.sin(this.pitch),cp=Math.cos(this.pitch);return{R:[c,0,-s],U:[-sp*s,cp,-sp*c],F:[cp*s,sp,cp*c]};}
  resize(){const r=this.viewport.getBoundingClientRect();this.width=r.width;this.height=r.height;this.dpr=Math.min(devicePixelRatio||1,2);if(this.width&&this.height){this.canvas.width=Math.round(this.width*this.dpr);this.canvas.height=Math.round(this.height*this.dpr);this.invalidate();}}
  invalidate(){if(!this.active||this.frame)return;this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw();});}
  draw(){
   if(!this.active||!this.ready||!this.width||!this.height)return;
   if(this.scene.projection!=='equirectangular'){this.drawPhoto();return;}
   const b=this.basis(),t=Math.tan(this.fov*PI/360);
   if(this.gl){const gl=this.gl,u=this.uniforms;gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.useProgram(this.program);gl.uniform2f(u.resolution,this.canvas.width,this.canvas.height);gl.uniform1f(u.tangent,t);gl.uniform2f(u.texel,1/this.image.naturalWidth,1/this.image.naturalHeight);gl.uniform3fv(u.basisR,b.R);gl.uniform3fv(u.basisU,b.U);gl.uniform3fv(u.basisF,b.F);gl.drawArrays(gl.TRIANGLES,0,6);}else this.drawCPU(b,t);
   this.positionHotspots(b,t);
  }
  drawPhoto(){
   const scale=Math.min(this.width/this.image.naturalWidth,this.height/this.image.naturalHeight)*this.photoZoom,w=this.image.naturalWidth*scale,h=this.image.naturalHeight*scale;
   this.pan.x=clamp(this.pan.x,-Math.max(0,w-this.width)/2,Math.max(0,w-this.width)/2);this.pan.y=clamp(this.pan.y,-Math.max(0,h-this.height)/2,Math.max(0,h-this.height)/2);
   this.photo.style.width=w+'px';this.photo.style.height=h+'px';this.photo.style.transform=`translate(${(this.width-w)/2+this.pan.x}px,${(this.height-h)/2+this.pan.y}px)`;
  }
  drawCPU(b,t){
   const scale=Math.min(this.dpr,this.pointers.size?.55:1.25,Math.sqrt((this.pointers.size?180000:850000)/(this.width*this.height))),w=Math.max(1,Math.round(this.width*scale)),h=Math.max(1,Math.round(this.height*scale));
   this.cpu.width=w;this.cpu.height=h;const ctx=this.cpu.getContext('2d'),out=ctx.createImageData(w,h),p=this.pixels,src=p.data,aspect=this.width/this.height;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const rx=(2*(x+.5)/w-1)*aspect*t,ry=(1-2*(y+.5)/h)*t,wx=rx*b.R[0]+ry*b.U[0]+b.F[0],wy=rx*b.R[1]+ry*b.U[1]+b.F[1],wz=rx*b.R[2]+ry*b.U[2]+b.F[2],len=Math.sqrt(rx*rx+ry*ry+1);
    const u=Math.atan2(wx,wz)/TAU+.5,v=.5-Math.asin(clamp(wy/len,-1,1))/PI;
    const tx=clamp(u*p.width-.5,0,p.width-1),ty=clamp(v*p.height-.5,0,p.height-1),ix=Math.floor(tx),iy=Math.floor(ty),fx=tx-ix,fy=ty-iy,xx=Math.min(ix+1,p.width-1),yy=Math.min(iy+1,p.height-1),di=(y*w+x)*4;
    const edge=clamp(1-Math.min(u,1-u)/.004,0,1),seam=edge*edge*(3-2*edge);
    for(let k=0;k<3;k++){const a=src[(iy*p.width+ix)*4+k]*(1-fx)+src[(iy*p.width+xx)*4+k]*fx,c=src[(yy*p.width+ix)*4+k]*(1-fx)+src[(yy*p.width+xx)*4+k]*fx,color=a*(1-fy)+c*fy,joined=(src[iy*p.width*4+k]+src[(iy*p.width+p.width-1)*4+k])*.5;out.data[di+k]=color+(joined-color)*seam;}out.data[di+3]=255;
   }
   ctx.putImageData(out,0,0);this.ctx.drawImage(this.cpu,0,0,this.canvas.width,this.canvas.height);
  }
  makeHotspots(){this.nodes=(this.scene.links||[]).map(link=>{const button=document.createElement('button');button.className='tour-hotspot';button.innerHTML='<svg aria-hidden="true"><use href="#i-next"/></svg>';const label=document.createElement('span');label.textContent=link.label;button.append(label);button.setAttribute('aria-label',link.label);button.addEventListener('click',()=>this.onNavigate(link.to));this.hotspots.append(button);return{link,button};});}
  positionHotspots(b,t){for(const {link,button} of this.nodes||[]){const v=[Math.cos(link.pitch)*Math.sin(link.yaw),Math.sin(link.pitch),Math.cos(link.pitch)*Math.cos(link.yaw)],dot=a=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2],z=dot(b.F),x=(.5+dot(b.R)/z/(t*(this.width/this.height))* .5)*this.width,y=(.5-dot(b.U)/z/t*.5)*this.height;button.hidden=!(z>.1&&x>82&&x<this.width-82&&y>80&&y<this.height-155);button.style.left=x+'px';button.style.top=y+'px';}}
  reset(){this.yaw=this.scene?.yaw||0;this.pitch=this.scene?.pitch||0;this.fov=72;this.photoZoom=1;this.pan={x:0,y:0};this.invalidate();}
  zoomBy(factor){if(this.scene?.projection==='equirectangular')this.fov=clamp(this.fov/factor,45,95);else this.photoZoom=clamp(this.photoZoom*factor,1,5);this.invalidate();}
  move(dx,dy){if(this.scene?.projection==='equirectangular'){const speed=2*Math.tan(this.fov*PI/360)/Math.max(this.height,100);this.yaw=((this.yaw-dx*speed+PI)%TAU+TAU)%TAU-PI;this.pitch=clamp(this.pitch+dy*speed,-1.25,1.25);}else{this.pan.x+=dx;this.pan.y+=dy;}this.invalidate();}
  stop(){this.active=false;this.ready=false;++this.attempt;if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.pointers.clear();this.hotspots.replaceChildren();this.viewport.classList.remove('dragging');this.photo.removeAttribute('src');this.image=null;this.pixels=null;if(this.texture&&this.gl)this.gl.deleteTexture(this.texture);this.texture=null;}
  bind(){
   const xy=e=>({x:e.clientX,y:e.clientY});
   this.viewport.addEventListener('pointerdown',e=>{if(!this.ready||e.target.closest('button'))return;this.pointers.set(e.pointerId,xy(e));this.viewport.setPointerCapture(e.pointerId);this.viewport.classList.add('dragging');});
   this.viewport.addEventListener('pointermove',e=>{const old=this.pointers.get(e.pointerId);if(!old)return;if(this.pointers.size===2){const other=[...this.pointers].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(before>5)this.zoomBy(after/before);}else this.move(e.clientX-old.x,e.clientY-old.y);this.pointers.set(e.pointerId,xy(e));});
   const end=e=>{this.pointers.delete(e.pointerId);if(!this.pointers.size)this.viewport.classList.remove('dragging');this.invalidate();};['pointerup','pointercancel','lostpointercapture'].forEach(name=>this.viewport.addEventListener(name,end));
   this.viewport.addEventListener('wheel',e=>{e.preventDefault();this.zoomBy(Math.exp(-e.deltaY*.001));},{passive:false});
   this.viewport.addEventListener('keydown',e=>{if(e.target!==this.viewport)return;let handled=true;if(e.key==='ArrowRight')this.move(-45,0);else if(e.key==='ArrowLeft')this.move(45,0);else if(e.key==='ArrowUp')this.move(0,40);else if(e.key==='ArrowDown')this.move(0,-40);else if(e.key==='+'||e.key==='=')this.zoomBy(1.15);else if(e.key==='-')this.zoomBy(1/1.15);else if(e.key==='Home')this.reset();else handled=false;if(handled)e.preventDefault();});
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.invalidate();});
  }
 }
 window.CetriosTourViewer=TourViewer;
 const dialog=$('tour-dialog');let viewer,currentScenes=[],sceneIndex=0,returnFocus,loadingTimer;
 function setBusy(busy){dialog.classList.toggle('tour-busy',busy);$('tour-loading').hidden=!busy;$('tour-viewport').setAttribute('aria-busy',String(busy));}
 function loadScene(index){if(index<0||index>=currentScenes.length)return;sceneIndex=index;clearTimeout(loadingTimer);$('tour-error').hidden=true;setBusy(true);[...$('tour-stops').children].forEach((button,i)=>button.setAttribute('aria-current',i===index?'step':'false'));$('tour-viewport').setAttribute('aria-label',currentScenes[index].name+'. Arrastrá para mirar. Flechas del teclado para mover.');viewer.load(currentScenes[index]);if(dialog.open)$('tour-stops').children[index]?.scrollIntoView({block:"nearest",inline:"nearest"});loadingTimer=setTimeout(()=>{if(dialog.open&&!viewer.ready){setBusy(false);$('tour-error').hidden=false;}},15000);}
 function open(place,photoIndex=0){
  returnFocus=document.activeElement;const panoramas=window.CETRIOS.tours[place.id];dialog.classList.toggle("galeria",!panoramas);currentScenes=panoramas||place.views.map((v,i)=>({id:String(i),name:v.caption,src:v.src,alt:v.alt,projection:'photo',links:[]}));
  $('tour-title').textContent=place.name;$('tour-kind').textContent=panoramas?'RECORRIDO 360°':'VISTA EXPLORABLE';$('tour-instructions').textContent=panoramas?'Arrastrá para mirar alrededor · Pellizcá para acercar':'Arrastrá para recorrer la foto · Pellizcá para acercar';$('tour-disclosure').textContent=panoramas?'Recreación artística · Desplazamiento entre puntos':'Recreación artística de Cetrios';
  $('tour-stops').replaceChildren();currentScenes.forEach((s,i)=>{const button=document.createElement('button');button.textContent=(currentScenes.length>1?(i+1)+'. ':'')+s.name;button.addEventListener('click',()=>loadScene(i));$('tour-stops').append(button);});
  if(!dialog.open)dialog.showModal();
  if(!viewer)viewer=new TourViewer({viewport:$('tour-viewport'),canvas:$('tour-canvas'),photo:$('tour-photo'),hotspots:$('tour-hotspots'),onReady:()=>{clearTimeout(loadingTimer);setBusy(false);$('tour-error').hidden=true;},onError:()=>{clearTimeout(loadingTimer);setBusy(false);$('tour-error').hidden=false;},onNavigate:id=>{const next=currentScenes.findIndex(s=>s.id===id);if(next>=0){loadScene(next);$('tour-viewport').focus();}}});
  $('tour-fullscreen').hidden=!dialog.requestFullscreen;loadScene(clamp(photoIndex,0,currentScenes.length-1));$('tour-viewport').focus();
 }
 function close(){clearTimeout(loadingTimer);viewer?.stop();setBusy(false);if(document.fullscreenElement===dialog)document.exitFullscreen().catch(()=>{});if(dialog.open)dialog.close();if(returnFocus?.isConnected)returnFocus.focus();}
 $('close-tour').addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('keydown',e=>e.stopPropagation());
 $('tour-retry').addEventListener('click',()=>loadScene(sceneIndex));$('tour-zoom-in').addEventListener('click',()=>viewer?.zoomBy(1.18));$('tour-zoom-out').addEventListener('click',()=>viewer?.zoomBy(1/1.18));$('tour-reset').addEventListener('click',()=>viewer?.reset());
 $('tour-fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement===dialog)await document.exitFullscreen();else await dialog.requestFullscreen();}catch(_){$('tour-fullscreen').hidden=true;}});
 document.addEventListener('fullscreenchange',()=>{const full=document.fullscreenElement===dialog;$('tour-fullscreen').setAttribute('aria-pressed',String(full));$('tour-fullscreen').setAttribute('aria-label',full?'Salir de pantalla completa':'Pantalla completa');viewer?.resize();});
 window.cetriosTour={open,close};
})();

