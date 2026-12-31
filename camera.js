/* CineDeck camera lifecycle. The same vendored MindAR 1.2.5 controller does
 * recognition; each session owns its stream, controller, calibrated resize and callbacks. */
(function(){
 function once(video,name,condition,ms=12000){
  if(condition())return Promise.resolve();
  return new Promise((resolve,reject)=>{
   let timeout;const end=()=>{clearTimeout(timeout);video.removeEventListener(name,check);video.removeEventListener('error',error);};
   const check=()=>{if(condition()){end();resolve();}};
   const error=()=>{end();reject(new Error('Video element error'));};
   video.addEventListener(name,check);video.addEventListener('error',error);
   timeout=setTimeout(()=>{end();reject(new Error('Timeout waiting for '+name));},ms);check();
  });
 }
 // Compare small greyscale samples only in the tracked card region. Normalise
 // brightness and contrast so illumination changes do not masquerade as motion.
 // No frames are retained beyond the current reference; no network transmission.
 function scoreFrames(a,b,region,w,h){
  if(!a||!b||a.length!==b.length)return 0;
  let x0=0,y0=0,x1=w,y1=h;
  if(region){[x0,y0,x1,y1]=region;}
  x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(w,Math.ceil(x1));y1=Math.min(h,Math.ceil(y1));
  const n=(x1-x0)*(y1-y0);if(n<32)return 0;
  let ma=0,mb=0,aa=0,bb=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*w+x;ma+=a[i];mb+=b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}
  ma/=n;mb/=n;
  const sa=Math.sqrt(Math.max(1,aa/n-ma*ma)),sb=Math.sqrt(Math.max(1,bb/n-mb*mb));
  const scale=Math.max(.5,Math.min(2,sa/sb));let sum=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*w+x;sum+=Math.abs((a[i]-ma)-(b[i]-mb)*scale);}
  return sum/n;
 }
 function sample(s){
  const v=s.video;if(!v||v.readyState<2||!v.videoWidth||!v.videoHeight)return null;
  try{
   if(!s.sampleCanvas){s.sampleCanvas=document.createElement('canvas');const ratio=128/Math.max(v.videoWidth,v.videoHeight);s.sampleCanvas.width=Math.max(1,Math.round(v.videoWidth*ratio));s.sampleCanvas.height=Math.max(1,Math.round(v.videoHeight*ratio));s.sampleCtx=s.sampleCanvas.getContext('2d',{willReadFrequently:true});}
   const w=s.sampleCanvas.width,h=s.sampleCanvas.height;s.sampleCtx.drawImage(v,0,0,w,h);const data=s.sampleCtx.getImageData(0,0,w,h).data,g=new Uint8Array(w*h);
   for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=(data[j]*77+data[j+1]*150+data[j+2]*29)>>8;
   return g;
  }catch{return null;}
 }
 function poseIsAligned(system){
  const s=system?._cineSession;if(!s||!s.poseSignature||!s.sampleCanvas)return true;
  const now=performance.now();if(now-(s.checkAt||0)<65)return s.aligned!==false;s.checkAt=now;
  const current=sample(s);if(!current)return s.aligned!==false;
  s.motionScore=scoreFrames(s.poseSignature,current,s.bounds,s.sampleCanvas.width,s.sampleCanvas.height);
  // A stale pose may be stable numerically but no longer line up with the live
  // image. In that case show the actual card until a fresh match is available.
  s.aligned=s.motionScore<(s.aligned===false?15:20);return s.aligned;
 }
 function stop(system){
  const s=system?._cineSession;if(!s||s.closed)return;s.closed=true;
  s.abort?.abort();s.stopLoop?.();s.observer?.disconnect();if(s.raf)cancelAnimationFrame(s.raf);
  if(s.resize){window.removeEventListener('resize',s.resize);window.visualViewport?.removeEventListener('resize',s.resize);system.el?.removeEventListener('rendererresize',s.resize);}
  for(const anchor of system.anchorEntities||[]){try{anchor.el.updateWorldMatrix(null);}catch{}}
  try{s.controller?.dispose();}catch(e){console.warn('CineDeck tracker cleanup',e);}
  try{for(const t of s.stream?.getTracks()||[])t.stop();s.video?.pause();s.video?.remove();}catch{}
  if(system._cineSession===s){system.controller=null;system.video=null;system._cineSession=null;}
 }
 function configure(system,{isCurrent,onVideo,onError}){
  if(!system||typeof system._resize!=='function')return;
  stop(system);
  const s={closed:false,stream:null,video:null,controller:null,misses:new Map(),lastGood:new Map(),abort:new AbortController()};
  system._cineSession=s;
  const active=()=>isCurrent()&&!s.closed&&system._cineSession===s;
  function show(index,matrix){for(const a of system.anchorEntities||[])if(a.targetIndex===index)a.el.updateWorldMatrix(matrix);}
  function resize(){
   if(!active()||!s.video?.isConnected||!s.controller||!s.video.videoWidth||!system.container?.clientWidth||!system.container.clientHeight)return;
   // The vendor method uses the real video dimensions and the SAME cover crop
   // for the camera projection. It also removes any intrinsic-size thumbnail.
   system._resize();s.video.classList.remove('cine-pending');
  }
  s.resize=()=>{if(!active()||s.raf)return;s.raf=requestAnimationFrame(()=>{s.raf=null;resize();})};
  async function startTracker(){
   if(!active())return;
   const C=window.MINDAR?.IMAGE?.Controller;
   if(!C)throw new Error('Motore AR non disponibile');
   s.controller=new C({inputWidth:s.video.videoWidth,inputHeight:s.video.videoHeight,maxTrack:1,filterMinCF:system.filterMinCF,filterBeta:system.filterBeta,missTolerance:system.missTolerance,warmupTolerance:system.warmupTolerance});
   system.controller=s.controller;
   resize();
   window.addEventListener('resize',s.resize);window.visualViewport?.addEventListener('resize',s.resize);system.el?.addEventListener('rendererresize',s.resize);
   if(typeof ResizeObserver!=='undefined'){s.observer=new ResizeObserver(s.resize);s.observer.observe(system.container);}
   const response=await fetch(new URL('./targets.mind',document.baseURI),{signal:s.abort.signal});
   if(!response.ok)throw new Error('Immagine di riconoscimento non disponibile');
   const bytes=await response.arrayBuffer();if(!active())return;
   const {dimensions}=s.controller.addImageTargetsFromBuffer(bytes);if(!active())return;
   for(const a of system.anchorEntities||[])if(a.targetIndex<dimensions.length)a.el.setupMarker(dimensions[a.targetIndex]);
   await s.controller.dummyRun(s.video);if(!active())return;
   resize();system.ui?.hideLoading();system.ui?.showScanning();system.el.emit('arReady');
   // Use actual MindAR matching and tracking, but own the frame loop so a
   // failed incremental track can be immediately recovered via fresh detection.
   // No unchanged/invalid pose is reported as a new successful observation.
   let pose=null,filtered=null,last=0,streak=0,misses=0,running=false,displayVisible=false;
   const T=AFRAME.THREE;
   function smooth(raw,now){
    const m=new T.Matrix4().fromArray(raw),position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();
    m.decompose(position,rotation,scale);
    if(!filtered||now-last>500){filtered={position,rotation,scale};return raw;}
    const size=dimensions[0][0],distance=filtered.position.distanceTo(position),angle=filtered.rotation.angleTo(rotation),movement=Math.max(distance/(size*.018),angle/.06);
    const alpha=Math.min(1,.48+.52*movement);
    filtered.position.lerp(position,alpha);filtered.rotation.slerp(rotation,alpha);filtered.scale.copy(scale);
    return new T.Matrix4().compose(filtered.position,filtered.rotation,filtered.scale).toArray();
   }
   function schedule(){
    if(!active()||running)return;
    if(s.video.requestVideoFrameCallback){s.videoFrame=s.video.requestVideoFrameCallback(step);}
    else s.trackRAF=requestAnimationFrame(step);
   }
   async function step(){
    if(!active()||running)return;
    running=true;let next=null,signature=sample(s);
    try{
     if(pose){
      const features=await s.controller.track(s.video,pose,0);
      if(active()&&features?.worldCoords?.length>=4)next=await s.controller.trackUpdate(pose,features);
     }
     if(!active())return;
     if(!next){
      signature=sample(s);
      const {featurePoints}=await s.controller.detect(s.video);
      if(!active())return;
      const result=await s.controller.match(featurePoints,0);next=result?.modelViewTransform||null;
     }
     if(!active())return;
     const now=performance.now();
     if(next){
      const raw=s.controller.getWorldMatrix(next,0);
      if(raw?.length===16&&raw.every(Number.isFinite)){
       pose=next;misses=0;streak++;
       const matrix=smooth(raw,now);last=now;
       if(streak>=2||displayVisible){
        s.poseSignature=signature;s.checkAt=0;
        // Project the known target to the actual sensor frame, then crop the
        // small motion comparison to the card rather than unrelated scenery.
        try{const [w,h]=dimensions[0],M=new T.Matrix4().fromArray(raw),P=new T.Matrix4().fromArray(s.controller.getProjectionMatrix()),sw=s.sampleCanvas.width,sh=s.sampleCanvas.height;
         const b=[[0,h,0],[w,h,0],[w,0,0],[0,0,0]].map(q=>{const p=new T.Vector3(...q).applyMatrix4(M).applyMatrix4(P);return [(p.x+1)*sw/2,(1-p.y)*sh/2];});
         s.bounds=[Math.min(...b.map(q=>q[0]))-2,Math.min(...b.map(q=>q[1]))-2,Math.max(...b.map(q=>q[0]))+2,Math.max(...b.map(q=>q[1]))+2];
        }catch{s.bounds=null;}
        show(0,matrix);displayVisible=true;
       }
      }else next=null;
     }
     if(!next){
      pose=null;misses++;streak=0;
      if(misses>=2||now-last>250){show(0,null);displayVisible=false;filtered=null;s.poseSignature=null;}
     }
    }catch(e){if(active()){pose=null;streak=0;filtered=null;show(0,null);displayVisible=false;console.warn('CineDeck tracking recovery',e);}}
    finally{running=false;if(active())schedule();}
   }
   s.stopLoop=()=>{try{if(s.videoFrame!==undefined)s.video.cancelVideoFrameCallback?.(s.videoFrame);if(s.trackRAF)cancelAnimationFrame(s.trackRAF);}catch{}};
   schedule();

  }
  system._startVideo=async function(){
   if(!active())return;
   const video=document.createElement('video');s.video=system.video=video;
   video.className='cine-camera cine-pending';video.autoplay=true;video.muted=true;video.defaultMuted=true;video.playsInline=true;
   video.setAttribute('autoplay','');video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.setAttribute('disablepictureinpicture','');
   video.style.position='absolute';video.style.zIndex='0';
   system.container.appendChild(video);let stream;
   try{
    // Bounded camera input and one GPU compositing pass; the actual capture
    // resolution is used for intrinsics, not the requested resolution.
    try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:960,max:1280},height:{ideal:720,max:960},frameRate:{ideal:30,max:30}}});}
    catch(e){if(e.name!=='OverconstrainedError')throw e;stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}});}
    if(!active()){stream.getTracks().forEach(t=>t.stop());video.remove();return;}
    s.stream=stream;video.srcObject=stream;
    for(const t of stream.getVideoTracks?.()||[])t.addEventListener('ended',()=>{if(active())onError(new Error('Fotocamera interrotta'));},{once:true});
    const metadata=once(video,'loadedmetadata',()=>video.videoWidth>0&&video.videoHeight>0);
    await Promise.all([metadata,video.play()]);await once(video,'loadeddata',()=>video.readyState>=2);
    if(!active())return;
    video.setAttribute('width',String(video.videoWidth));video.setAttribute('height',String(video.videoHeight));
    onVideo();await startTracker();
   }catch(e){if(active()){console.error('CineDeck camera/tracker startup',e);onError(e);}}
  };
 }
 window.CineDeckCamera={configure,stop,poseIsAligned,scoreFrames};
})();
