const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync('camera.js','utf8');
async function run({abort=false,broken=false}={}){
 let current=true,created=null,stopped=0,ready=0,failed=null,request=null,disposed=0,hidden=0,shown=0,marker=null,callback=null;
 const stream={getTracks:()=>[{stop(){stopped++}}]};
 const video={className:'',classList:{remove(k){video.className=video.className.replace(k,'')}},style:{},videoWidth:960,videoHeight:720,readyState:2,isConnected:true,setAttribute(){},addEventListener(){},removeEventListener(){},play(){return Promise.resolve()},pause(){},remove(){this.isConnected=false},requestVideoFrameCallback(fn){callback=fn;return 7},cancelVideoFrameCallback(){callback=null}};
 const anchor={targetIndex:0,el:{setupMarker(dim){marker=dim},updateWorldMatrix(matrix){if(matrix)shown++;else hidden++}}};
 let inst,miss=false,now=200;
 class C {constructor(opts){inst=this;}addImageTargetsFromBuffer(){return {dimensions:[[630,880]]};}dummyRun(){if(broken)throw Error('test failure');}dispose(){disposed++;}async track(){return {worldCoords:miss?[]:[1,2,3,4],screenCoords:[]}}async trackUpdate(){return miss?null:[1]}async detect(){return {featurePoints:[1]}}async match(){return{modelViewTransform:miss?null:[1]}}getWorldMatrix(){return new Array(16).fill(1);}}
 class Vector3{distanceTo(){return 0}lerp(){}copy(){}}class Quaternion{angleTo(){return 0}slerp(){}}class Matrix4{fromArray(){return this}decompose(){}compose(){return this}toArray(){return new Array(16).fill(1)}}
 const listeners=new Map();
 const system={el:{emit(n){if(n==='arReady')ready++},addEventListener(){},removeEventListener(){}},anchorEntities:[anchor],container:{clientWidth:400,clientHeight:750,appendChild(v){created=v}},controller:null,_resize(){this.video.style.width='1000px'},maxTrack:1,warmupTolerance:4,missTolerance:2};
 const window={MINDAR:{IMAGE:{Controller:C}},addEventListener(n,f){listeners.set(n,f)},removeEventListener(n){listeners.delete(n)}};
 const sandbox={AFRAME:{THREE:{Matrix4,Vector3,Quaternion}},window,document:{baseURI:'https://example.test/cinedeck/',createElement:()=>video},navigator:{mediaDevices:{async getUserMedia(opts){request=opts;if(abort)current=false;return stream}}},URL,setTimeout,clearTimeout,AbortController,performance:{now:()=>now},requestAnimationFrame:f=>{return 1},cancelAnimationFrame(){},fetch:async(url)=>{assert.equal(String(url),'https://example.test/cinedeck/targets.mind');return {ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}},console:{error(){},warn(){}}};
 vm.runInNewContext(script,sandbox);window.CineDeckCamera.configure(system,{isCurrent:()=>current,onVideo:()=>{},onError:e=>failed=e});
 await system._startVideo();assert.equal(created,video);assert.equal(video.muted,true);assert.equal(video.defaultMuted,true);assert.equal(video.playsInline,true);assert.equal(request.video.width.max,1280);
 if(abort){assert.equal(stopped,1);assert.equal(ready,0);return;}
 if(broken){assert.ok(failed);window.CineDeckCamera.stop(system);assert.equal(stopped,1);assert.equal(disposed,1);return;}
 assert.equal(ready,1);assert.equal(failed,null);assert.ok(!video.className.includes('cine-pending'));assert.equal(String(marker),"630,880");assert.ok(callback);
 const frame=async()=>{now+=50;let f=callback;callback=null;await f();};
 await frame();assert.equal(shown,0);await frame();assert.equal(shown,1);miss=true;await frame();assert.equal(shown,1);await frame();assert.equal(hidden,1);
 miss=false;await frame();await frame();assert.equal(shown,2);
 window.CineDeckCamera.stop(system);assert.equal(stopped,1);assert.equal(disposed,1);assert.equal(listeners.size,0);assert.equal(callback,null);
}
(async()=>{await run();await run({abort:true});await run({broken:true});console.log('PASS: inline video, calibrated resize, target load, fresh matching and recovery, loss/reacquisition, cleanup and cancellation.');})().catch(e=>{console.error(e);process.exit(1)});
