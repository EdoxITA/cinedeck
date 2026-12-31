// Start the AR session on opening the camera-focused app; user controls browser permission.
const scene=document.querySelector('a-scene'),target=document.querySelector('#target'),start=document.querySelector('#start'),stop=document.querySelector('#stop'),statusEl=document.querySelector('#status'),panel=document.querySelector('#panel'),aim=document.querySelector('#aim'),intro=document.querySelector('#intro'),hint=document.querySelector('#hint'),guide=document.querySelector('#guide');
const standalone=matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const mobile=ios||/Android|Mobile/.test(navigator.userAgent);
let mode='loading',loaded=false,timer=null,autoAttempted=false,installEvent=null,generation=0,resumeOnVisible=false;
const fallback=document.querySelector('#fallback');
const loadWatch=setTimeout(()=>{if(!loaded){state('error','Il motore AR non si e\u0300 avviato. Usa Safari su iPhone oppure apri l’anteprima.');}},12000);
const system=()=>scene.systems['mindar-image-system'];
function state(m,message){
 mode=m;panel.dataset.mode=m;statusEl.textContent=message;
 const live=m==='scanning'||m==='tracked',initializing=m==='starting'||m==='preparing';intro.hidden=live||m==='preparing';aim.classList.toggle('active',m==='scanning');
 start.disabled=m==='loading'||initializing||!loaded;start.textContent=m==='error'?'Riprova fotocamera':m==='starting'?'Avvio fotocamera…':'Attiva fotocamera';
 stop.hidden=!(live||initializing);
 if(fallback)fallback.hidden=m!=='error';
 hint.textContent=m==='tracked'?'F04 · 2001: A Space Odyssey · animazione attiva':m==='scanning'?'Punta verso la carta campione. Non serve il QR.':'Prima prova: carta 2001: A Space Odyssey (F04).';
}
function cleanup(){
 generation++;
 try{
  const s=system();if(!s)return;
  if(window.CineDeckCamera?.stop){window.CineDeckCamera.stop(s);}
  else if(s.video?.srcObject&&s.controller){s.stop();}
  else if(s.video){for(const tr of s.video.srcObject?.getTracks?.()||[])tr.stop();s.video.remove();}
 }catch(e){try{let v=system()?.video;for(const tr of v?.srcObject?.getTracks?.()||[])tr.stop();v?.remove();}catch{}}
}
function fail(message){
 clearTimeout(timer);cleanup();state('error',message||'Fotocamera non disponibile. Consenti l’accesso e riprova.');
}
function launch(){
 if(!loaded||mode==='starting'||mode==='preparing'||mode==='scanning'||mode==='tracked')return;
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){fail('Apri CineDeck in Safari o Chrome per usare la fotocamera.');return;}
 state('starting','Apertura della fotocamera…');
 const session=++generation;
 timer=setTimeout(()=>{if(mode==='starting'||mode==='preparing')fail('Avvio non completato. Tocca Riprova fotocamera.');},30000);
 try{
  const s=system();
  if(window.CineDeckCamera)window.CineDeckCamera.configure(s,{isCurrent:()=>generation===session,onVideo:()=>state('preparing','Fotocamera attiva · preparazione riconoscimento…'),onError:e=>fail(e.name==='NotAllowedError'?'Consenti l’accesso alla fotocamera e riprova.':'Non riesco ad avviare il riconoscimento. Riprova o apri l’anteprima.')});
  s.start();
 }catch(e){fail();}
}
function initialized(){
 if(loaded)return;clearTimeout(loadWatch);loaded=true;
 // Keep dense phone displays sharp without rendering a full 3x-DPR WebGL canvas.
 if(scene.renderer?.setPixelRatio){scene.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));scene.resize?.();}
 state('idle','Inquadra la carta con la fotocamera.');
 // Installed/mobile scanner starts directly; browser may require a permission/gesture.
 if((standalone||mobile)&&document.visibilityState==='visible'&&!autoAttempted){autoAttempted=true;launch();}
}
if(scene.hasLoaded)initialized();else scene.addEventListener('loaded',initialized,{once:true});
start.addEventListener('click',launch);
stop.addEventListener('click',()=>{clearTimeout(timer);cleanup();state('idle','Fotocamera chiusa. Riattivala quando vuoi.');});
scene.addEventListener('arError',()=>fail('Non riesco ad accedere alla fotocamera: controlla il permesso e riprova.'));
scene.addEventListener('arReady',()=>{if(mode!=='starting'&&mode!=='preparing')return;clearTimeout(timer);state('scanning','Inquadra la carta.');});
target.addEventListener('targetFound',()=>{try{if(!document.body?.dataset?.qa)localStorage.setItem('cinedeck-found-F04','1');}catch{};state('tracked','F04 · SCENA ATTIVA');});
target.addEventListener('targetLost',()=>{if(mode==='tracked'||mode==='scanning')state('scanning','Inquadra nuovamente la carta.');});
target.addEventListener('cinemaAlignment',e=>{if(mode==='tracked')statusEl.textContent=e.detail.aligned?'F04 · SCENA ATTIVA':'Riallineamento della carta…';});
target.addEventListener('cinemaAssetError',()=>fail('Impossibile caricare la grafica. Riprova o apri l’anteprima.'));
document.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='hidden'){resumeOnVisible=['starting','preparing','scanning','tracked'].includes(mode);if(resumeOnVisible){clearTimeout(timer);cleanup();state('idle','Fotocamera in pausa.');}}else if(resumeOnVisible){resumeOnVisible=false;launch();}});
window.addEventListener('pagehide',()=>{clearTimeout(timer);cleanup();if(loaded)state('idle','Fotocamera chiusa.');});
window.addEventListener('pageshow',e=>{if(e.persisted&&loaded&&(standalone||mobile))launch();});
document.querySelector('#guideBtn').addEventListener('click',()=>{guide.hidden=false;document.querySelector('#guideBtn').setAttribute('aria-expanded','true');});
document.querySelector('#guideClose').addEventListener('click',()=>{guide.hidden=true;document.querySelector('#guideBtn').setAttribute('aria-expanded','false');});
const install=document.querySelector('#install'),installBtn=document.querySelector('#installBtn'),iosHint=document.querySelector('#iosHint');
if(!standalone&&ios){install.hidden=false;iosHint.hidden=false;}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;if(!standalone){install.hidden=false;installBtn.hidden=false;}});
installBtn.addEventListener('click',async()=>{if(!installEvent)return;const e=installEvent;installEvent=null;try{await e.prompt();}finally{installBtn.hidden=true;}});
window.addEventListener('appinstalled',()=>{install.hidden=true;});
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});}
