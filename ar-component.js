/* The AR renderer now composites precomputed high-resolution textures on the GPU.
 * The only per-frame update is a phase uniform; no dynamic CanvasTexture upload. */
(function(){
 const vert=`varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
 const frag=`
 precision highp float;
 varying vec2 vUV;
 uniform sampler2D plateMap,actorMap,lightMap,titleMap,ticketMap;
 uniform float phase,fade;
 const float PI=3.141592653589793;
 float pulse(float p,float off,float duration){float q=(p-off)/duration;return q>0.0&&q<1.0?pow(sin(PI*q),2.0):0.0;}
 vec2 texUV(vec2 p){return vec2(p.x/480.0,1.0-p.y/628.0);}
 float stripe(vec2 p,float t,float off,float strength){float q=(t-off)/0.35;if(q<=0.0||q>=1.0)return 0.0;float x=-100.0+830.0*q;float d=abs(p.x+0.2*p.y-x);return (1.0-smoothstep(0.0,64.0,d))*strength;}
 void main(){
  vec2 p=vec2(vUV.x*630.0,(1.0-vUV.y)*880.0);
  vec2 f=p-vec2(130.0,82.0);
  float e=0.18+0.82*pow(sin(PI*phase),2.0);
  if(f.x>=0.0&&f.x<=480.0&&f.y>=0.0&&f.y<=628.0){
    float s=1.0+0.13*e;
    vec2 bp=(f-vec2((480.0-480.0*s)*0.50,(628.0-628.0*s)*0.43))/s;
    vec3 bg=texture2D(plateMap,texUV(bp)).rgb;
    vec3 lamps=texture2D(lightMap,texUV(bp)).rgb;
    float glow=dot(lamps,vec3(pulse(phase,.07,.30),pulse(phase,.22,.33),pulse(phase,.43,.36)))*e*.78;
    bg=1.0-(1.0-bg)*(1.0-vec3(.72,.65,1.0)*clamp(glow,0.0,.9));
    float a=0.042*sin(2.0*PI*phase)*e,cs=cos(a),sn=sin(a);
    vec2 d=f-vec2(237.0+7.0*sin(2.0*PI*phase)*e,355.0-21.0*e+3.0*sin(4.0*PI*phase)*e);
    vec2 ap=vec2(cs*d.x+sn*d.y,-sn*d.x+cs*d.y)/(1.0+.075*e)+vec2(237.0,355.0);
    vec4 actor=texture2D(actorMap,texUV(ap));
    if(ap.x<0.0||ap.x>480.0||ap.y<0.0||ap.y>628.0)actor.a=0.0;
    float gp=(phase-.31)/.36;
    if(gp>0.0&&gp<1.0){
      float beam=(1.0-smoothstep(0.0,46.0,abs(ap.y-(125.0+470.0*gp))))*.43*sin(PI*gp);
      actor.rgb=1.0-(1.0-actor.rgb)*(1.0-vec3(.80,.91,1.0)*beam);
    }
    vec3 col=mix(bg,actor.rgb,actor.a);
    // A sub-pixel soft edge reduces small registration errors at the window boundary.
    float border=min(min(f.x,480.0-f.x),min(f.y,628.0-f.y));
    gl_FragColor=vec4(col,fade*smoothstep(0.0,1.5,border));
  } else {
    float a=texture2D(titleMap,vUV).a;
    float glint=max(stripe(p,phase,.13,.86),stripe(p,phase,.50,.57));
    vec3 ticket=texture2D(ticketMap,vUV).rgb;
    // Rank/row light sequentially as if each ticket display receives power.
    float seatPulse=.10+.72*pulse(phase,.03,.24)+.34*pulse(phase,.51,.26);
    float rowPulse=.10+.70*pulse(phase,.17,.27)+.31*pulse(phase,.66,.23);
    float rank=ticket.r*(p.y<180.0?seatPulse:rowPulse);
    // Warm-gold metadata ignition, followed by a moving reflection.
    float meta=ticket.g*(.06+.55*pulse(phase,.24,.25)+.40*pulse(phase,.55,.31));
    float sweepY=mod(phase*920.0+95.0,920.0);
    float traceY=min(abs(p.y-sweepY),920.0-abs(p.y-sweepY));
    float trace=ticket.b*(.09+.86*(1.0-smoothstep(0.0,65.0,traceY)));
    float title=a*glint;
    float alpha=max(max(title,rank),max(meta,trace));
    vec3 col=(vec3(.90,.92,1.0)*title+vec3(.67,.75,1.0)*rank+vec3(1.0,.90,.63)*meta+vec3(.70,.79,1.0)*trace)/max(.001,title+rank+meta+trace);
    gl_FragColor=vec4(col,alpha*fade);
  }
 }`;
 window.CinemaGPU={vertex:vert,fragment:frag};
 if(typeof AFRAME==='undefined')return;
 AFRAME.registerComponent('cinema-effect',{
  init(){
   const T=AFRAME.THREE, loader=new T.TextureLoader();
   this.active=false;this.origin=null;this.readyCount=0;this.failed=false;this.last=null;
   const renderer=this.el.sceneEl.renderer,anisotropy=Math.min(4,renderer?.capabilities?.getMaxAnisotropy?.()||1);
   const tex=(url)=>{const t=loader.load(url,()=>{this.readyCount++},undefined,()=>{this.failed=true;console.error('Cinema Deck asset missing: '+url)});t.magFilter=T.LinearFilter;t.minFilter=renderer?.capabilities?.isWebGL2?T.LinearMipmapLinearFilter:T.LinearFilter;t.generateMipmaps=!!renderer?.capabilities?.isWebGL2;t.anisotropy=anisotropy;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t;};
   this.uniforms={plateMap:{value:tex('./plate-hd.png')},actorMap:{value:tex('./actor-hd.png')},lightMap:{value:tex('./lights.png')},titleMap:{value:tex('./title-mask.png')},ticketMap:{value:tex('./ticket-mask.png')},phase:{value:0},fade:{value:0}};
   this.material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:this.uniforms,transparent:true,depthWrite:false,side:T.DoubleSide});
   this.mesh=new T.Mesh(new T.PlaneGeometry(1,88/63),this.material);this.mesh.position.z=.0004;this.mesh.visible=false;
   this.el.setObject3D('cinema-overlay',this.mesh);
   this.onFound=()=>{if(this.active)return;this.active=true;this.started=null;};
   this.onLost=()=>{this.active=false;this.mesh.visible=false;};
   this.el.addEventListener('targetFound',this.onFound);this.el.addEventListener('targetLost',this.onLost);
  },
  tick(t){
   if(!this.active||this.failed||this.readyCount<5)return;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   this.origin??=t;this.started??=t;this.mesh.visible=true;
   this.uniforms.phase.value=((t-this.origin)%6000)/6000;
   this.uniforms.fade.value=Math.min(1,(t-this.started)/140);
  },
  remove(){this.el.removeEventListener('targetFound',this.onFound);this.el.removeEventListener('targetLost',this.onLost);this.el.removeObject3D('cinema-overlay');this.mesh.geometry.dispose();this.material.dispose();for(const key of ['plateMap','actorMap','lightMap','titleMap','ticketMap'])this.uniforms[key].value.dispose();}
 });
})();
