/* Original canvas butterfly animation. No external images or libraries. */
(() => {
  'use strict';
  const canvas=document.getElementById('atmosphere');
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return;
  const effectsOn=()=>document.documentElement.dataset.motion!=='off';
  const palette=[
    {light:'#f7bdc9',mid:'#df7494',edge:'#69394f',mark:'#fff1da'},
    {light:'#ffe6a3',mid:'#d69445',edge:'#643c37',mark:'#fdf4d9'},
    {light:'#c8dbf6',mid:'#648ec6',edge:'#30405a',mark:'#e3f2fa'},
    {light:'#e0c9f4',mid:'#a77cc1',edge:'#594368',mark:'#fff4e8'},
    {light:'#fff6df',mid:'#e4bd8c',edge:'#8d6c67',mark:'#fffdf1'},
    {light:'#e6b0b1',mid:'#bd526e',edge:'#693147',mark:'#f8d6bf'}
  ];
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const TAU=2*Math.PI;
  let w=0,h=0,dpr=1,t=0,last=0,raf=0,ambient=[],burst=[],petals=[],lights=[],visible=true;
  let bounds={left:0,right:0,top:0,bottom:0,width:0,height:0};

  // Prepare detailed, individually patterned wings once. At runtime only
  // their projected width, pitch, tint and flight position change.
  function paintWing(c){
    const sprite=document.createElement('canvas');sprite.width=160;sprite.height=154;
    const g=sprite.getContext('2d');g.scale(2.8,2.8);g.translate(3,28);
    const wing=new Path2D();
    wing.moveTo(1,-1);wing.bezierCurveTo(8,-13,23,-26,43,-25);wing.bezierCurveTo(53,-25,57,-17,53,-8);
    wing.bezierCurveTo(50,.5,35,6,17,7);wing.bezierCurveTo(30,6,45,10,46,19);
    wing.bezierCurveTo(46,28,35,29,26,25);wing.bezierCurveTo(23,30,17,28,15,24);
    wing.bezierCurveTo(9,23,4,14,1,3);wing.closePath();
    const gradient=g.createLinearGradient(0,1,52,-19);gradient.addColorStop(0,c.edge);gradient.addColorStop(.12,c.mid);gradient.addColorStop(.57,c.light);gradient.addColorStop(.87,c.mid);gradient.addColorStop(1,c.edge);
    g.fillStyle=gradient;g.fill(wing);g.strokeStyle=c.edge;g.lineWidth=1.25;g.stroke(wing);
    g.save();g.clip(wing);
    // Fine branching wing veins.
    g.globalAlpha=.61;g.strokeStyle=c.edge;g.lineWidth=.5;
    const ends=[[43,-24],[54,-17],[53,-9],[47,-3],[38,3],[29,6],[45,17],[41,25],[26,25],[18,28],[11,20]];
    for(const [x,y] of ends){g.beginPath();g.moveTo(1,1);g.quadraticCurveTo(x*.43,y*.46-2,x,y);g.stroke();}
    // Softer inner wing markings and a tiny eye spot on the hindwing.
    g.globalAlpha=.5;g.fillStyle=c.mark;
    for(const [x,y,r] of [[21,-9,3.6],[31,-13,3.2],[39,-12,2.7],[35,17,3.3],[27,15,2.8],[17,11,1.7]]){g.beginPath();g.ellipse(x,y,r,r*.48,-.4,0,TAU);g.fill();}
    g.globalAlpha=.83;g.fillStyle=c.edge;g.beginPath();g.ellipse(32,20,3.6,2.7,.15,0,TAU);g.fill();
    g.fillStyle=c.mark;g.beginPath();g.ellipse(32,20,1.65,1.35,.15,0,TAU);g.fill();
    // Scalloped border spots. These remain visible even with small sprites.
    g.globalAlpha=.9;g.fillStyle=c.mark;
    for(const [x,y,r] of [[39,-22,1.35],[45,-21,1.3],[49,-18,1.15],[51,-12,1.1],[48,-6,1.2],[42,0,1.1],[44,18,1.1],[40,24,1.2],[25,26,1.2],[17,25,.9]]){
      g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
    }
    g.restore();return sprite;
  }
  const sprites=palette.map(paintWing);
  function petalSprite(){
    const s=document.createElement('canvas');s.width=76;s.height=60;const g=s.getContext('2d');g.translate(38,30);
    const gradient=g.createLinearGradient(-12,-13,13,18);gradient.addColorStop(0,'#fff0e0');gradient.addColorStop(.48,'#edabb9');gradient.addColorStop(1,'#bc6e8e');
    g.fillStyle=gradient;g.beginPath();g.moveTo(-24,-4);g.bezierCurveTo(-21,-26,3,-28,20,-11);g.bezierCurveTo(33,10,6,26,-24,-4);g.fill();g.strokeStyle='#c5809466';g.lineWidth=1;g.beginPath();g.moveTo(-24,-4);g.quadraticCurveTo(3,3,20,-11);g.stroke();return s;
  }
  const petalImage=petalSprite();
  // Cached soft-glow texture keeps the light particles inexpensive on phones.
  const glowSprite=document.createElement('canvas');glowSprite.width=64;glowSprite.height=64;
  const glowCtx=glowSprite.getContext('2d');
  const glowGradient=glowCtx.createRadialGradient(32,32,0,32,32,32);
  glowGradient.addColorStop(0,'rgba(255,246,205,1)');glowGradient.addColorStop(.18,'rgba(255,229,172,.6)');glowGradient.addColorStop(1,'rgba(255,225,166,0)');
  glowCtx.fillStyle=glowGradient;glowCtx.fillRect(0,0,64,64);
  function refreshBounds(){
    const r=document.getElementById('stage').getBoundingClientRect();
    bounds={left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
  }
  function spawnAmbient(i){
    const narrow=w<720;
    const side=i%2===0?-1:1,edge=side<0?bounds.left:bounds.right;
    const across = i%3===0;
    const baseX=narrow?(side<0?rnd(.08,.29)*w:rnd(.71,.92)*w):across?edge-side*bounds.width*rnd(.12,.30):edge+side*rnd(0,Math.max(55,(w-bounds.width)/2*.65));
    return {type:'ambient',side,baseX,baseY:rnd(.06,.94)*h,phase:rnd(0,TAU),phase2:rnd(0,TAU),phase3:rnd(0,TAU),speed:rnd(.20,.45),
      ampX:narrow?rnd(30,75):rnd(65,145),ampY:rnd(40,Math.min(150,h*.17)),size:narrow?rnd(18,32):rnd(21,43),wing:rnd(4.0,6.5),
      color:i%palette.length,alpha:rnd(.72,.96),x:baseX,y:rnd(0,h),angle:rnd(-1,1)};
  }
  function resize(){
    w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    refreshBounds();
    const count=Math.max(4,Math.min(50,Math.floor(Number(settings.butterflyCount)||24)));
    ambient=Array.from({length:w<720?Math.max(8,Math.floor(count*.85)):count},(_,i)=>spawnAmbient(i));
    burst=[];
    petals=Array.from({length:w<720?21:36},()=>({x:rnd(0,w),y:rnd(0,h),size:rnd(9,25),speed:rnd(13,35),phase:rnd(0,TAU),rot:rnd(0,TAU),sway:rnd(8,28),alpha:rnd(.40,.80)}));
    lights=Array.from({length:w<720?36:60},()=>({x:rnd(0,w),y:rnd(0,h),r:rnd(1,3.2),phase:rnd(0,TAU),speed:rnd(4,13),glow:rnd(.55,.93)}));
  }
  function drawButterfly(b,alpha,angle){
    if(alpha<=.01)return;
    const flap=Math.sin(t*b.wing*TAU+b.phase);
    const left=.13+.87*Math.abs(flap),right=.13+.87*Math.abs(Math.sin(t*b.wing*TAU+b.phase+.24));
    const pitch=.91+.09*Math.cos(t*3+b.phase);
    const size=b.size/52;
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(angle);ctx.scale(size,size*pitch);ctx.globalAlpha=alpha;
    const wing=sprites[b.color];
    // Draw each half separately so the silhouette continually opens and closes.
    ctx.save();ctx.scale(left,1);ctx.drawImage(wing,-3,-28,57.14,55);ctx.restore();
    ctx.save();ctx.scale(-right,1);ctx.drawImage(wing,-3,-28,57.14,55);ctx.restore();
    ctx.fillStyle=palette[b.color].edge;ctx.beginPath();ctx.ellipse(0,0,1.7,12,0,0,TAU);ctx.fill();
    ctx.fillStyle='#f4d5ba';ctx.beginPath();ctx.ellipse(0,-4,.6,5,0,0,TAU);ctx.fill();
    ctx.strokeStyle=palette[b.color].edge;ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,-9);ctx.quadraticCurveTo(-5,-19,-9,-18);ctx.moveTo(0,-9);ctx.quadraticCurveTo(5,-19,9,-18);ctx.stroke();
    ctx.restore();
  }
  function ambientFrame(b){
    const phase=t*b.speed+b.phase;
    b.x=b.baseX+b.ampX*Math.sin(phase)+Math.sin(t*.74+b.phase2)*12;
    b.y=b.baseY+b.ampY*Math.sin(phase*1.17+b.phase2)+Math.cos(t*1.31+b.phase3)*9;
    const dx=b.ampX*b.speed*Math.cos(phase)+Math.cos(t*.74+b.phase2)*9;
    const dy=b.ampY*b.speed*1.17*Math.cos(phase*1.17+b.phase2)-Math.sin(t*1.31+b.phase3)*12;
    // Slightly soften persistent butterflies over the central text area.
    const xFrac=(b.x-bounds.left)/Math.max(1,bounds.width);
    const center=xFrac>.20&&xFrac<.8&&b.y>h*.18&&b.y<h*.8;
    drawButterfly(b,b.alpha*(center?.62:1),Math.atan2(dy,dx)*.62+Math.PI/2);
  }
  function release(count,kind='transition'){
    if(!effectsOn())return;
    refreshBounds();
    const limit=w<720?80:105;
    const n=Math.max(0,Math.min(limit,Math.floor(Number(count)||0)));
    for(let i=0;i<n;i++){
      const opening=kind==='opening',heart=kind==='heart';
      const center=(bounds.left+bounds.right)/2;
      const baseX=center+rnd(-bounds.width*(opening?.32:.40),bounds.width*(opening?.32:.40));
      const baseY=h*(heart?.62:opening?rnd(.37,.78):rnd(.65,1.05));
      burst.push({x:baseX,y:baseY,baseX,baseY,phase:rnd(0,TAU),phase2:rnd(0,TAU),age:0,life:rnd(3.8,6.2),wait:rnd(0,opening?1.2:.8),
        dx:rnd(-80,80),dy:-rnd(75,155),size:rnd(w<720?20:19,w<720?36:43),wing:rnd(4,7),color:Math.floor(rnd(0,palette.length)),alpha:rnd(.80,.98)});
    }
    if(burst.length>120)burst.splice(0,burst.length-120);
  }
  window.gardenBurst=release;
  function frame(now){
    const dt=Math.min((now-last)/1000,.15);last=now;t+=dt;
    ctx.clearRect(0,0,w,h);
    for(const d of lights){
      d.y-=d.speed*dt;if(d.y<-6){d.y=h+6;d.x=rnd(0,w);}
      const twinkle=.22+.78*Math.pow(.5+.5*Math.sin(t*1.12+d.phase),2);
      const x=d.x+Math.sin(t*.42+d.phase)*13,y=d.y,alpha=twinkle*d.glow;
      ctx.globalAlpha=alpha;ctx.drawImage(glowSprite,x-d.r*5,y-d.r*5,d.r*10,d.r*10);ctx.globalAlpha=1;
      if(twinkle>.62){ctx.strokeStyle='rgba(255,250,220,'+alpha*.8+')';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x-d.r*2.5,y);ctx.lineTo(x+d.r*2.5,y);ctx.moveTo(x,y-d.r*3);ctx.lineTo(x,y+d.r*3);ctx.stroke();}
    }
    for(const p of petals){
      p.y+=p.speed*dt;p.x+=Math.sin(t*.52+p.phase)*p.sway*dt;p.rot+=dt*.34;
      if(p.y>h+25){p.y=-25;p.x=rnd(0,w);}if(p.x>w+30)p.x=-30;if(p.x<-30)p.x=w+30;
      ctx.save();ctx.globalAlpha=p.alpha;ctx.translate(p.x,p.y);ctx.rotate(p.rot+Math.sin(t*.7+p.phase)*.2);ctx.scale(1,.6+.4*Math.abs(Math.sin(t*.45+p.phase)));ctx.drawImage(petalImage,-p.size/2,-p.size*.39,p.size,p.size*.79);ctx.restore();
    }
    for(const b of ambient)ambientFrame(b);
    for(let i=burst.length-1;i>=0;i--){
      const b=burst[i];b.age+=dt;if(b.age<b.wait)continue;
      const age=b.age-b.wait;if(age>b.life){burst.splice(i,1);continue;}
      b.x=b.baseX+b.dx*age+Math.sin(age*2.1+b.phase)*24;
      b.y=b.baseY+b.dy*age+Math.cos(age*2.5+b.phase2)*17;
      const fadeIn=Math.min(1,age/.38),fadeOut=Math.min(1,(b.life-age)/1.3);
      drawButterfly(b,b.alpha*fadeIn*fadeOut,Math.atan2(b.dy+Math.sin(age*2.5)*20,b.dx+Math.cos(age*2.1)*30)+Math.PI/2);
    }
    document.documentElement.dataset.canvasReady='true';
    raf=requestAnimationFrame(frame);
  }
  function updateRunning(){
    cancelAnimationFrame(raf);ctx.clearRect(0,0,w,h);
    delete document.documentElement.dataset.canvasReady;
    if(effectsOn()&&!document.hidden){last=performance.now();raf=requestAnimationFrame(frame);}
  }
  resize();updateRunning();
  if(effectsOn())setTimeout(()=>release(Math.floor(settings.transitionButterflies*.7),'intro'),900);
  addEventListener('resize',resize,{passive:true});
  addEventListener('storymotionchange',updateRunning);
  document.addEventListener('visibilitychange',updateRunning);
})();
