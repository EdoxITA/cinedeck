const canvas=document.querySelector('#frame'),cx=canvas.getContext('2d'),out=document.querySelector('#results'),button=document.querySelector('#run');
const log=s=>{out.textContent+='\n'+s;};
const W=720,H=960;
const load=src=>new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});
const project=(matrix,world,local)=>{
 const mv=new AFRAME.THREE.Matrix4().fromArray(world), pr=new AFRAME.THREE.Matrix4().fromArray(matrix);
 return local.map(p=>{const q=new AFRAME.THREE.Vector3(...p).applyMatrix4(mv).applyMatrix4(pr);return [(q.x+1)*W/2,(1-q.y)*H/2];});
};
const timeout=(p,ms)=>Promise.race([p,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Timeout del motore di riconoscimento')),ms))]);
button.onclick=async()=>{
 button.disabled=true;out.textContent='Inizializzazione…';let controller;
 try{
  const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');if(!gl)throw Error('WebGL non disponibile su questo browser');
  const db=gl.getExtension('WEBGL_debug_renderer_info');log('GPU: '+(db?gl.getParameter(db.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)));
  const cases=await(await fetch('cases.json')).json();controller=new MINDAR.IMAGE.Controller({inputWidth:W,inputHeight:H,warmupTolerance:4,missTolerance:5,filterMinCF:.001,filterBeta:750});
  const data=await timeout(controller.addImageTargets('../targets.mind'),20000);const [tw,th]=data.dimensions[0]; const projection=controller.getProjectionMatrix();
  const local=[[0,th,0],[tw,th,0],[tw,0,0],[0,0,0]];let pass=0,maxErr=0,total=0;
  for(const test of [...cases,{name:'negative'}]){
   let img=await load(test.name+'.jpg');cx.drawImage(img,0,0);const t=performance.now();const feature=await timeout(controller.detect(canvas),20000);const match=await timeout(controller.match(feature.featurePoints,0),20000),ms=Math.round(performance.now()-t);
   if(!test.corners){log('Negative: '+(match.modelViewTransform?'FAIL (false positive)':'PASS'));continue;}
   if(!match.modelViewTransform){log(test.name+': FAIL (no match) · '+ms+' ms');continue;}
   const projected=project(projection,controller.getWorldMatrix(match.modelViewTransform,0),local);
   const errors=projected.map((q,i)=>Math.hypot(q[0]-test.corners[i][0],q[1]-test.corners[i][1]));
   const err=errors.reduce((a,b)=>a+b)/4,max=Math.max(...errors);const good=max<=12;pass+=good;maxErr=Math.max(maxErr,max);total+=err;
   cx.strokeStyle=good?'#8cffb0':'red';cx.lineWidth=3;cx.beginPath();projected.forEach((v,i)=>i?cx.lineTo(...v):cx.moveTo(...v));cx.closePath();cx.stroke();
   log(test.name+': '+(good?'PASS':'FAIL')+' · mean '+err.toFixed(1)+' px · max '+max.toFixed(1)+' px · '+ms+' ms');
  }
  log('Esito: '+pass+'/'+cases.length+' · massimo '+maxErr.toFixed(1)+' px · test sintetico, non fotocamera reale');
 }catch(e){log('ERRORE: '+e.message);console.error(e);}finally{controller?.dispose();button.disabled=false;}
};
const motionButton=document.querySelector('#motion');
const polyCoverage=(outer,inner)=>{
 let worst=0;
 const signed=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const direction=Math.sign(signed(outer[0],outer[1],outer[2]))||1;
 for(let j=0;j<4;j++){const a=outer[j],b=outer[(j+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1]);for(const p of inner)worst=Math.max(worst,-direction*signed(a,b,p)/len);}
 return worst;
};
async function motionRun(sequence,beta,miss){
 let controller,pose=null,latestValid=false,idx=0,start=0,lastGood=0;
 const data=await new Promise(async(resolve,reject)=>{
  try{
   controller=new MINDAR.IMAGE.Controller({inputWidth:W,inputHeight:H,warmupTolerance:4,missTolerance:miss,filterMinCF:.001,filterBeta:beta,onUpdate:e=>{
    if(e.type==='updateMatrix'){pose=e.worldMatrix;latestValid=!!controller.trackingStates[0]?.isTracking;}
    if(e.type!=='processDone')return;
    if(latestValid&&pose)lastGood=performance.now();
    const item=sequence[idx],truth=item.corners;if(idx%10===0)log('  '+idx+'/'+sequence.length+' frame · '+item.kind);
    dataRows.push({kind:item.kind,pose:!!pose,valid:latestValid,stale:!latestValid&&!!pose,corners:truth,world:pose,time:performance.now(),sinceGood:performance.now()-lastGood});
    idx++;if(idx>=sequence.length){controller.stopProcessVideo();resolve({rows:dataRows,dimensions:controller.markerDimensions[0],projection:controller.getProjectionMatrix(),duration:performance.now()-start});return;}
    cx.drawImage(sequence[idx].image,0,0);
   }});
   const bytes=await(await fetch('../targets.mind')).arrayBuffer();controller.addImageTargetsFromBuffer(bytes);
   cx.drawImage(sequence[0].image,0,0);controller.dummyRun(canvas);start=performance.now();
   controller.processVideo(canvas);
  }catch(e){reject(e);}
 });
 controller.dispose();return data;
}
// Each processing turn advances exactly one known camera pose. The same real tracker
// and temporal filter as the app are exercised, including loss and recovery.
let dataRows=[];
motionButton.onclick=async()=>{
 motionButton.disabled=button.disabled=true;out.textContent='Caricamento movimento…';
 try{
  const motion=await(await fetch('motion.json')).json();await Promise.all(motion.map(async t=>{t.image=await load(t.name+'.jpg');}));
  const negative=await load('negative.jpg');const sequence=[...Array.from({length:10},()=>({...motion[0],kind:'warmup'})),...motion.slice(1).map(t=>({...t,kind:'move'})),...Array.from({length:9},()=>({...motion.at(-1),kind:'hold'})),...Array.from({length:10},()=>({image:negative,kind:'lost'})),...Array.from({length:12},()=>({...motion[0],kind:'return'}))];
  for(const [beta,miss] of [[750,5],[1500,2]]){
   dataRows=[];const r=await timeout(motionRun(sequence,beta,miss),160000),[tw,th]=r.dimensions;
   const expanded=scale=>[[-scale/2,scale/2],[scale/2,scale/2],[scale/2,-scale/2],[-scale/2,-scale/2]].map(([x,y])=>[tw*(.5+x),th*(.5+y),0]);
   const moving=r.rows.filter(x=>x.kind==='move'),visible=moving.filter(x=>x.pose),valid=visible.filter(x=>x.valid);
   const maxOutside=scale=>Math.max(0,...valid.map(x=>polyCoverage(project(r.projection,x.world,expanded(scale)),x.corners)));
   const average=valid.reduce((sum,x)=>sum+polyCoverage(project(r.projection,x.world,expanded(1.05)),x.corners),0)/Math.max(1,valid.length);
   const lost=r.rows.filter(x=>x.kind==='lost'),ret=r.rows.filter(x=>x.kind==='return'),warm=r.rows.filter(x=>x.kind==='warmup');
   log('Beta '+beta+' / miss '+miss+' · '+Math.round(r.duration/r.rows.length)+' ms/frame');
   log('  avvio '+(warm.findIndex(x=>x.pose)+1)+' frame · movimento valido '+valid.length+'/'+moving.length+' · bordi scoperti (105%): max '+maxOutside(1.05).toFixed(1)+' px, media '+average.toFixed(1)+' px');
   log('  bordi scoperti (108%): max '+maxOutside(1.08).toFixed(1)+' px · perdita: '+lost.filter(x=>x.pose).length+' frame con posa residua · riaggancio: '+(ret.findIndex(x=>x.pose)+1)+' frame');
  }
  log('Test concluso. Tempi misurati sul dispositivo corrente, non stima delle prestazioni iPhone.');
 }catch(e){log('ERRORE: '+e.message);console.error(e);}finally{motionButton.disabled=button.disabled=false;}
};
