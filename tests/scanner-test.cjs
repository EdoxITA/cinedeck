
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync('scanner.js','utf8');
function page(installed,mobile){
 const e={};function el(name){let h={};return {name,hidden:false,disabled:false,dataset:{},classList:{toggle(){},add(){},remove(){}},addEventListener(k,f){(h[k]??=[]).push(f)},fire(k,x={}){for(const f of h[k]||[])f(x)},setAttribute(){}}}
 for(const name of ['a-scene','#target','#start','#stop','#status','#panel','#aim','#intro','#hint','#guide','#guideBtn','#guideClose','#install','#installBtn','#iosHint'])e[name]=el(name);
 let starts=0,stops=0;const sys={start(){starts++},stop(){stops++},video:null,controller:null};e['a-scene'].systems={'mindar-image-system':sys};e['a-scene'].hasLoaded=true;const w=el('window');w.isSecureContext=true;
 const ctx={document:{querySelector:n=>e[n],visibilityState:'visible'},navigator:{userAgent:mobile?'iPhone':'Desktop',platform:'',maxTouchPoints:0,standalone:installed,mediaDevices:{getUserMedia(){}},serviceWorker:{register:()=>Promise.resolve()}},matchMedia:()=>({matches:installed}),window:w,setTimeout:()=>1,clearTimeout(){},console};vm.runInNewContext(script,ctx);
 return {e,starts:()=>starts,stops:()=>stops,w};
}
const p=page(true,true);assert.equal(p.starts(),1);assert.equal(p.e['#panel'].dataset.mode,'starting');p.e['a-scene'].fire('arReady');assert.equal(p.e['#panel'].dataset.mode,'scanning');p.e['#target'].fire('targetFound');assert.equal(p.e['#panel'].dataset.mode,'tracked');assert.equal(p.starts(),1);p.e['#target'].fire('targetLost');assert.equal(p.e['#panel'].dataset.mode,'scanning');p.e['#target'].fire('targetFound');assert.equal(p.starts(),1);p.e['a-scene'].fire('arError');assert.equal(p.e['#panel'].dataset.mode,'error');assert.equal(p.e['#start'].disabled,false);p.e['#start'].fire('click');assert.equal(p.starts(),2);
const d=page(false,false);assert.equal(d.starts(),0);d.e['#start'].fire('click');assert.equal(d.starts(),1);
const mobile=page(false,true);assert.equal(mobile.starts(),1);assert.equal(mobile.e['#iosHint'].hidden,false);
const mf=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));assert.equal(mf.start_url,'./');assert.equal(mf.display,'standalone');for(const i of mf.icons)assert.ok(fs.existsSync(''+i.src));
assert.ok(fs.readFileSync('index.html','utf8').includes('href="./ar.html"'));assert.ok(fs.readFileSync('index.html','utf8').includes('href="./collection.html"'));assert.ok(!fs.readFileSync('ar.html','utf8').includes('effect.js'));assert.ok(fs.readFileSync('preview.html','utf8').includes('href="./ar.html"'));
console.log('PASS: automatic mobile/standalone entry, permission error retry, targetFound/lost without reloading, desktop manual entry, manifest and icons, both root and QR route.');


const base='https://owner.github.io/cinema-deck-ar/';for(const src of [...mf.icons.map(x=>x.src),mf.start_url,mf.scope,'./targets.mind','./ar-component.js','./sw.js'])assert.ok(new URL(src,base).href.startsWith(base));console.log('PASS: subpath-compatible app asset and manifest URLs.');
