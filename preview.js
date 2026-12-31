let pv=document.querySelector('#preview'),pc=null,gpu=null;const pause=document.querySelector('#pause'),seek=document.querySelector('#seek'),time=document.querySelector('#time');let paused=false,origin=performance.now(),phase=0,frameLast=0;
function gpuPreview(canvas){
 const g=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false});if(!g)return null;
 const shader=(type,source)=>{const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s;};
 const program=g.createProgram();g.attachShader(program,shader(g.VERTEX_SHADER,'attribute vec2 position;attribute vec2 uv;varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position,0.,1.);}'));g.attachShader(program,shader(g.FRAGMENT_SHADER,CinemaGPU.fragment));g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
 g.useProgram(program);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,0,0,1,-1,1,0,-1,1,0,1,1,1,1,1]),g.STATIC_DRAW);for(const [n,o] of [['position',0],['uv',8]]){const a=g.getAttribLocation(program,n);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,16,o);}
 let loaded=0;for(const [i,[name,url]] of [['plateMap','plate-hd.png'],['actorMap','actor-hd.png'],['lightMap','lights.png'],['titleMap','title-mask.png'],['cardMap','card-digital-hd.png']].entries()){
  const t=g.createTexture(),img=new Image();g.uniform1i(g.getUniformLocation(program,name),i);img.onload=()=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);loaded++;};img.src=url;
 }
 const pLoc=g.getUniformLocation(program,'phase');g.uniform1f(g.getUniformLocation(program,'motion'),matchMedia('(prefers-reduced-motion: reduce)').matches?0:1);g.viewport(0,0,canvas.width,canvas.height);g.clearColor(0,0,0,0);
 return ms=>{if(loaded<5)return;g.clear(g.COLOR_BUFFER_BIT);g.uniform1f(pLoc,ms/6000);g.drawArrays(g.TRIANGLE_STRIP,0,4);};
}
try{gpu=gpuPreview(pv);}catch(e){console.warn('Preview WebGL fallback',e);}
if(!gpu){const next=pv.cloneNode();pv.replaceWith(next);pv=next;pc=pv.getContext('2d');pc.scale(pv.width/CinemaEffect.W,pv.height/CinemaEffect.H);}
function draw(ms){if(gpu)gpu(ms);else CinemaEffect.frame(pc,ms);}
function updateTime(v){if(seek)seek.value=String(Math.round(v));if(time)time.value=(v/1000).toFixed(1).replace('.',',')+' s';}
function setPaused(v){paused=v;pause.setAttribute('aria-pressed',String(v));pause.textContent=v?'Riproduci anteprima':'Pausa anteprima';if(!v)origin=performance.now()-phase;}
function render(t){requestAnimationFrame(render);if(paused||t-frameLast<16)return;frameLast=t;phase=(t-origin)%CinemaEffect.period;draw(phase);updateTime(phase);}
pause.addEventListener('click',()=>setPaused(!paused));
seek?.addEventListener('input',()=>{setPaused(true);phase=Number(seek.value);draw(phase);updateTime(phase);});
requestAnimationFrame(render);
