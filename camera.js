/* Safari-compatible camera bootstrap for MindAR 1.2.5. Keep the tracker and its
 * projection model, but control the video element, startup errors and sizing. */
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
 function configure(system,{isCurrent,onVideo,onError}){
  if(!system||typeof system._startAR!=='function')return;
  // Pass an absolute same-origin target URL; this is also safe in nested deployments.
  system.imageTargetSrc=new URL('./targets.mind',document.baseURI).href;
  if(!system._cineResize){
   system._cineResize=system._resize;
   system._resize=function(){
    if(!this.video?.isConnected||!this.controller||!this.video.videoWidth||!this.container?.clientWidth||!this.container.clientHeight)return;
    this._cineResize.call(this);this.video.classList.remove('cine-pending');
   };
  }
  system._startVideo=async function(){
   const video=document.createElement('video');this.video=video;
   video.className='cine-camera cine-pending';video.autoplay=true;video.muted=true;video.defaultMuted=true;video.playsInline=true;
   video.setAttribute('autoplay','');video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
   video.setAttribute('disablepictureinpicture','');video.style.position='absolute';video.style.zIndex='0';
   this.container.appendChild(video);let stream;
   try{
    // Bounded capture dimensions reduce WebGL/TensorFlow upload cost on mobile,
    // whilst retaining enough detail to read the complete printed card.
    try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:960,max:1280},height:{ideal:720,max:960},frameRate:{ideal:30,max:30}}});}
    catch(e){if(e.name!=='OverconstrainedError')throw e;stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}});}
    if(!isCurrent()){stream.getTracks().forEach(t=>t.stop());video.remove();return;}
    video.srcObject=stream;
    const metadata=once(video,'loadedmetadata',()=>video.videoWidth>0&&video.videoHeight>0);
    // Explicit play() is important in Safari after opening from another app.
    await Promise.all([metadata,video.play()]);
    await once(video,'loadeddata',()=>video.readyState>=2);
    if(!isCurrent())return;
    video.setAttribute('width',String(video.videoWidth));video.setAttribute('height',String(video.videoHeight));
    onVideo();
    // The upstream method is async; catch failures instead of leaving the UI hanging.
    await this._startAR();
   }catch(e){if(isCurrent()){console.error('CineDeck camera/tracker startup',e);onError(e);}}
  };
 }
 window.CineDeckCamera={configure};
})();
