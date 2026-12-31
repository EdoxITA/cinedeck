const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const sb={window:{}};vm.runInNewContext(fs.readFileSync('camera.js','utf8'),sb);const score=sb.window.CineDeckCamera.scoreFrames;
const w=96,h=128,a=Uint8Array.from({length:w*h},(_,i)=>50+((Math.floor(i/w/5)+Math.floor(i%w/7))%2)*140);
const lit=Uint8Array.from(a,x=>Math.round(x*.7+24)),moved=Uint8Array.from({length:a.length},(_,i)=>a[(i+7)%a.length]),flat=Uint8Array.from(a,()=>80);
assert.equal(score(a,a,null,w,h),0);assert.ok(score(a,lit,null,w,h)<3);assert.ok(score(a,moved,null,w,h)>20);assert.ok(score(a,flat,null,w,h)>20);
console.log('PASS: unchanged/illumination-only frames remain aligned; moved and missing card rejected.');
