/* Developer-only synthetic camera. Loads the released artwork and known poses;
 * never requests a real camera, microphone, or any private recording. */
(function(){
 const canvas=document.createElement('canvas');canvas.width=720;canvas.height=960;const ctx=canvas.getContext('2d');
 let frames=[],timer=null,stream=null,idx=0;
 const load=src=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});
 const draw=()=>{const t=stream?.getVideoTracks()[0];if(t?.readyState==='ended'){clearInterval(timer);return;}if(frames.length){ctx.drawImage(frames[idx],0,0);t?.requestFrame?.();}};
 const modeButton=document.getElementById('qaMode');const message=document.getElementById('qaLabel');
 const cleanup=()=>{clearInterval(timer);timer=null;try{for(const t of stream?.getTracks()||[])t.stop();}catch{}};
 navigator.mediaDevices.getUserMedia=async()=>{
  cleanup();
  const data=await(await fetch('./qa/motion.json')).json();
  frames=await Promise.all([...data.map(x=>load('./qa/'+x.name+'.jpg')),load('./qa/negative.jpg')]);
  idx=0;ctx.drawImage(frames[0],0,0);
  stream=canvas.captureStream(30);timer=setInterval(draw,33);message.textContent='SIMULAZIONE · FERMA';
  return stream;
 };
 modeButton.addEventListener('click',()=>{if(!frames.length)return;
  if(modeButton.dataset.mode==='still'){modeButton.dataset.mode='moving';message.textContent='SIMULAZIONE · MOVIMENTO';modeButton.textContent='Nascondi carta';let base=performance.now();clearInterval(timer);timer=setInterval(()=>{idx=Math.min(frames.length-2,Math.floor(((performance.now()-base)/450)%((frames.length-1)*2)));if(((performance.now()-base)/450)%((frames.length-1)*2)>=frames.length-1)idx=(frames.length-2)-Math.floor(((performance.now()-base)/450)%(frames.length-1));draw();},33);}
  else if(modeButton.dataset.mode==='moving'){modeButton.dataset.mode='lost';idx=frames.length-1;clearInterval(timer);timer=setInterval(draw,33);message.textContent='SIMULAZIONE · CARTA ASSENTE';modeButton.textContent='Mostra carta';}
  else {modeButton.dataset.mode='still';idx=0;message.textContent='SIMULAZIONE · FERMA';modeButton.textContent='Muovi carta';}
 });
 const note=document.createElement('output');note.id='qaMetrics';note.style.cssText='position:fixed;z-index:39;top:125px;left:8px;max-width:95%;background:#000c;color:white;font:11px/1.3 monospace;padding:4px;pointer-events:none';document.body.append(note);
 let found=0,lost=0,updates=0;const anchor=document.getElementById('target');anchor.addEventListener('targetFound',()=>found++);anchor.addEventListener('targetLost',()=>lost++);anchor.addEventListener('targetUpdate',()=>updates++);
 const metrics=setInterval(()=>{const c=anchor.components?.['cinema-effect'],scene=document.querySelector('a-scene'),now=performance.now();if(!c)return;const mesh=c.mesh,canvas=scene.canvas;note.textContent='Texture '+c.readyCount+'/5 · mesh '+(mesh.visible?'ON':'OFF')+' · target '+(anchor.object3D.visible?'ON':'OFF')+' · update '+updates+' · found/lost '+found+'/'+lost+' · age '+(c.lastPose===null?'—':Math.round(now-c.lastPose))+' ms · draw '+(scene.renderer?.info.render.calls??'—')+' · canvas '+(canvas?.width??'—')+'×'+(canvas?.height??'—')+ ' · guard '+(c.aligned?'OK':'WAIT')+' · score '+(scene.systems?.['mindar-image-system']?._cineSession?.motionScore?.toFixed(1)??'—')+' · phase '+(c.uniforms.phase.value.toFixed(2));},250);
 window.addEventListener('pagehide',()=>{clearInterval(metrics);cleanup();});
})();
