/* Cinema Deck F04 — six-second silent, two-plane motion comic.
 * Preserves the halftone illustration: no mesh deformation, no generated film clip.
 */
window.CinemaEffect=(function(){
 const W=630,H=880,F=[130,82,480,628],period=6000,fw=F[2],fh=F[3];
 const image=new Image(),titleMask=new Image(),actorHD=new Image(),plateHD=new Image();image.src='./card-digital-hd.png';titleMask.src='./title-mask.png';actorHD.src='./actor-hd.png';plateHD.src='./plate-hd.png';
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const source=make(fw,fh),foreground=make(fw,fh),plate=make(fw,fh),repair=make(fw,fh),glint=make(W,H),effect=make(fw,fh);
 const sourceCtx=source.getContext('2d',{willReadFrequently:true}),fg=foreground.getContext('2d'),bg=plate.getContext('2d'),mc=repair.getContext('2d',{willReadFrequently:true}),gctx=glint.getContext('2d'),ec=effect.getContext('2d');
 const clamp=x=>Math.max(0,Math.min(1,x));const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 // The actual astronaut contour traced against the supplied 480 × 628 bitmap.
 const contour='M122 126 L134 123 L141 131 L135 149 L125 164 L133 170 Q140 176 142 184 L155 200 Q166 206 180 208 L211 208 L211 202 Q218 196 220 190 Q218 177 223 165 Q231 153 243 151 Q259 150 270 160 Q280 172 280 187 L276 207 L267 212 Q280 222 285 235 L293 262 L299 293 L299 356 L297 366 L304 373 L307 384 L292 389 L275 385 L274 375 L273 342 L268 359 L266 379 Q264 403 259 429 L254 455 L252 491 L248 514 L241 522 L243 532 L251 544 L254 563 Q253 576 240 581 L215 581 L209 571 L209 545 L212 529 L211 517 L204 505 L204 479 L201 455 L195 430 L192 409 Q179 387 184 370 L182 345 L185 322 L185 257 L179 246 Q157 235 146 228 Q126 216 117 200 L109 184 L114 167 L119 158 L117 147 Z';
 let prepared=false,maskPath=null;
 function ready(){return [image,titleMask,actorHD,plateHD].every(i=>i.complete&&i.naturalWidth);}
 function prep(){if(prepared)return;maskPath=new Path2D(contour);fg.drawImage(actorHD,0,0,fw,fh);bg.drawImage(plateHD,0,0,fw,fh);prepared=true;}
 const lamps=[ [239,144,9,.00],[238,107,14,.17],[238,35,25,.45], [139,295,9,.04],[113,299,12,.18],[81,306,17,.32],[35,316,28,.50],[336,296,9,.04],[365,301,13,.18],[398,306,17,.32],[445,319,28,.50],[148,389,12,.11],[129,419,15,.24],[95,462,22,.39],[35,534,34,.55],[330,388,12,.11],[353,419,16,.24],[385,460,23,.39],[443,534,34,.55],[87,169,16,.35],[28,126,33,.52],[351,194,16,.30],[388,171,24,.46],[453,125,34,.58] ];
 function light(c,x,y,r,a){if(a<=.005)return;let g=c.createRadialGradient(x,y,0,x,y,r*2.15);g.addColorStop(0,'rgba(250,246,255,'+a+')');g.addColorStop(.24,'rgba(167,217,255,'+(a*.75)+')');g.addColorStop(.55,'rgba(149,97,253,'+(a*.40)+')');g.addColorStop(1,'rgba(120,74,225,0)');c.fillStyle=g;c.fillRect(x-r*2.2,y-r*2.2,r*4.4,r*4.4);}
 function lampPass(c,p,e,scale,dx,dy){c.save();c.globalCompositeOperation='screen';for(const [x,y,r,d] of lamps){let q=(p-.07-d)/.22, pulse=q>0&&q<1?Math.sin(Math.PI*q)**2:0;let q2=(p-.39-d*.63)/.16,p2=q2>0&&q2<1?Math.sin(Math.PI*q2)**2:0;let a=Math.min(.92,pulse*.8+p2*.44)*e;light(c,x*scale+dx,y*scale+dy,r*scale,a);}c.restore();}
 function lettering(c,p){gctx.clearRect(0,0,W,H);gctx.globalCompositeOperation='source-over';for(const [off,intensity] of [[.16,.34]]){const q=(p-off)/.35;if(q<=0||q>=1)continue;let x=-100+(W+200)*q;let g=gctx.createLinearGradient(x-72,0,x+72,45);g.addColorStop(0,'rgba(221,199,255,0)');g.addColorStop(.37,'rgba(177,154,255,.12)');g.addColorStop(.5,'rgba(255,244,218,'+intensity+')');g.addColorStop(.57,'rgba(195,237,255,.18)');g.addColorStop(1,'rgba(221,199,255,0)');gctx.fillStyle=g;gctx.fillRect(0,0,W,H);}gctx.globalCompositeOperation='destination-in';gctx.drawImage(titleMask,0,0,W,H);gctx.globalCompositeOperation='source-over';c.save();c.beginPath();c.rect(130,0,500,78);c.clip();c.drawImage(glint,0,0);c.restore();}
 function frame(ctx,ms,enabled=true){
  ctx.clearRect(0,0,W,H);if(!image.complete||!image.naturalWidth)return;ctx.drawImage(image,0,0,W,H);if(!enabled||!ready()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;prep();const p=((ms%period)+period)%period/period,e=.18+.82*Math.sin(Math.PI*p)**2;
  ec.clearRect(0,0,fw,fh);
  // Camera pushes through the tunnel on a separate plane from the actor.
  const s=1+.13*e;const bx=(fw-fw*s)*.50,by=(fh-fh*s)*.43;
  ec.drawImage(plate,bx,by,fw*s,fh*s);lampPass(ec,p,e,s,bx,by);
  // Actor floats on a rigid layer (the shape and printed dots are never stretched).
  const ax=7*Math.sin(2*Math.PI*p)*e,ay=-21*e+3*Math.sin(4*Math.PI*p)*e,as=1+.075*e,ang=.042*Math.sin(2*Math.PI*p)*e;
  ec.save();ec.translate(237+ax,355+ay);ec.rotate(ang);ec.scale(as,as);ec.translate(-237,-355);ec.shadowColor='rgba(29,12,53,'+(.30*e)+')';ec.shadowBlur=6*e;ec.shadowOffsetY=8*e;ec.drawImage(foreground,0,0);ec.shadowBlur=0;ec.shadowColor='transparent';ec.restore();
  // Brief sweep on the actual subject, clipped to their silhouette and synchronized with the lighting.
  const gp=(p-.31)/.36;if(gp>0&&gp<1){ec.save();ec.translate(237+ax,355+ay);ec.rotate(ang);ec.scale(as,as);ec.translate(-237,-355);ec.clip(maskPath);let yy=125+470*gp,g=ec.createLinearGradient(0,yy-43,0,yy+43);g.addColorStop(0,'rgba(224,220,255,0)');g.addColorStop(.5,'rgba(217,243,255,'+(.54*Math.sin(Math.PI*gp))+')');g.addColorStop(1,'rgba(224,220,255,0)');ec.globalCompositeOperation='screen';ec.fillStyle=g;ec.fillRect(0,0,fw,fh);ec.restore();}
  // Keep the two-plane motion alive at the loop seam; only the image window and title receive light.
  ctx.save();ctx.globalAlpha=smooth(e*6);ctx.drawImage(effect,F[0],F[1]);ctx.restore();lettering(ctx,p);
 }
 return {frame,ready,W,H,period};
})();
