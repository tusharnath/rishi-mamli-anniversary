/* Slow, swipe-driven scene controller; editable copy is in content.js. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s),root=$('#scenes'),stage=$('#stage');
  const effectsOn=()=>document.documentElement.dataset.motion!=='off';
  const motionButton=$('#motion-toggle');
  function setMotion(on){
    document.documentElement.dataset.motion=on?'on':'off';
    motionButton.setAttribute('aria-pressed',String(on));
    motionButton.setAttribute('aria-label',on?'Motion on, tap to turn animations off':'Motion off, tap to turn animations on');
    $('#motion-label').textContent=on?'Motion on':'Motion off';
    window.dispatchEvent(new Event('storymotionchange'));
  }
  setMotion(settings.motionOn!==false);
  motionButton.onclick=()=>{if(!busy)setMotion(!effectsOn());};
  let current=0, busy=false, active, transitionId=0, timer=0, fadeTimer;
  let musicWanted=false;
  const audio=$('#music'), sound=$('#sound'), swipe=$('#swipe'), dots=$('#dots'), previous=$('#previous');
  const chapters=story.chapters;
  const css=document.documentElement.style;
  const normalized=(value,fallback,min,max)=>Math.max(min,Math.min(max,Number(value)||fallback));
  const duration=normalized(settings.transitionSeconds,6,.5,20);
  const opening=normalized(settings.openingSeconds,7,.5,24);
  css.setProperty('--fade',duration+'s');
  css.setProperty('--opening',opening+'s');
  css.setProperty('--drift',normalized(settings.backgroundSeconds,16,6,120)+'s');
  const make=(tag,cls,text)=>{
    const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
  };
  function ornament(){const n=make('div','flourish','♡');n.setAttribute('aria-hidden','true');return n;}
  function reveal(node,delay=0){node.classList.add('reveal');node.style.setProperty('--delay',delay+'ms');return node;}
  // Optional per-photo fields in content.js: fit: 'contain', position: '50% 45%'.
  function makePhoto(path,alt,options={}){
    const f=make('div',options.gallery?'gallery-photo':'photo-frame'),im=make('img');
    im.alt=alt||'A memory of Rishi and Mamli';
    im.decoding='async';
    if(options.fit)im.style.objectFit=options.fit;
    if(options.position)im.style.objectPosition=options.position;
    im.onerror=()=>{
      const pl=make('div','placeholder');
      pl.append(make('span','','♡'),make('small','',path.split('/').pop()));
      f.replaceChildren(pl);
    };
    f.append(im);im.src=path;
    return f;
  }
  function createScene(i){
    const c=chapters[i], p=make('article','scene '+(c.kind||'')+(c.photo?' photo-scene':''));
    p.dataset.index=i;p.setAttribute('aria-label',c.title);
    const box=make('div','scene-content');
    if(i===0){
      box.append(reveal(make('div','kicker',c.tag),80));
      const title=make('h1','cover-title');
      title.append(make('span','names-first',story.from||'Rishi'),make('span','amp','&'),make('span','names-last',story.to||'Mamli'));
      box.append(reveal(title,180),reveal(make('div','anniversary-date',story.date),270));
      if(c.photo)box.append(reveal(makePhoto(c.photo,'Rishi and Mamli together',c),360));
      box.append(reveal(ornament(),450),reveal(make('p','',c.text),520),reveal(make('div','date',c.note),670));
    }else if(c.kind==='gallery'){
      box.append(reveal(make('div','kicker',c.tag),0),reveal(make('h2','',c.title),120));
      const collage=make('div','photo-collage');
      collage.setAttribute('aria-label','Six memories together');
      for(const [j,path] of c.photos.entries()){
        const f=makePhoto(path,'Shared memory '+(j+1),{gallery:true});
        collage.append(f);
      }
      box.append(reveal(collage,260),reveal(ornament(),350),reveal(make('p','',c.text),430),reveal(make('div','note',c.note),580));
    }else{
      box.append(reveal(make('div','kicker',c.tag.replace(/^\d+\s*\/\s*/,'')),0));
      if(c.photo){
        box.append(reveal(makePhoto(c.photo,c.kind==='solo'?'A solo photograph of Mamli':c.note,c),130),reveal(make('div','photo-note',c.note),210));
      }
      box.append(reveal(make('h2','',c.title),c.photo?250:120),reveal(ornament(),260));
      if(c.kind==='letter'){
        const paper=make('div','letter-paper');paper.append(make('p','',c.text),make('div','note',c.note));box.append(reveal(paper,400));
      }else{
        box.append(reveal(make('p','',c.text),420));
        if(c.kind==='final'){
          const heart=make('button','primary','Open my heart ♡');heart.type='button';heart.setAttribute('aria-expanded','false');heart.setAttribute('aria-controls','heart-message');
          const secret=make('div','secret');secret.id='heart-message';secret.setAttribute('aria-hidden','true');
          const container=make('div');container.append(make('p','',c.secret));secret.append(container);
          heart.onclick=()=>{
            const isOpen=secret.classList.toggle('open');heart.textContent=isOpen?'My heart is yours ♡':'Open my heart ♡';heart.setAttribute('aria-expanded',String(isOpen));secret.setAttribute('aria-hidden',String(!isOpen));
            if(isOpen){window.gardenBurst?.(20,'heart');setTimeout(()=>{if(box.scrollHeight>box.clientHeight)box.scrollTo({top:box.scrollHeight,behavior:!effectsOn()?'instant':'smooth'});},800);}
          };
          box.append(reveal(heart,560),secret,reveal(make('div','note',c.note),720));
        }
      }
    }
    p.append(box);return p;
  }
  function controls(){
    previous.hidden=current===0;previous.disabled=busy;
    swipe.disabled=busy;motionButton.disabled=busy;
    const label=current===0?'Swipe up to open':current===chapters.length-1?'Read again':'Swipe up';
    $('#swipe-label').textContent=label;
    swipe.setAttribute('aria-label',label);
    swipe.classList.toggle('replay',current===chapters.length-1);
    [...dots.children].forEach((b,i)=>{b.disabled=busy;b.classList.toggle('current',i===current);b.setAttribute('aria-current',i===current?'page':'false');});
  }
  function play(){
    if(!audio.paused)return;
    clearInterval(fadeTimer);musicWanted=true;audio.volume=.03;
    audio.play().then(()=>{
      if(!musicWanted){audio.pause();return;}
      sound.setAttribute('aria-pressed','true');sound.setAttribute('aria-label','Pause music');
      const target=normalized(settings.musicVolume,.55,.01,1);
      fadeTimer=setInterval(()=>{audio.volume=Math.min(target,audio.volume+.022);if(audio.volume>=target||audio.paused)clearInterval(fadeTimer);},110);
    }).catch(()=>{musicWanted=false;sound.setAttribute('aria-pressed','false');sound.setAttribute('aria-label','Play music');});
  }
  sound.onclick=()=>{
    if(audio.paused){play();}else{musicWanted=false;clearInterval(fadeTimer);audio.pause();sound.setAttribute('aria-pressed','false');sound.setAttribute('aria-label','Play music');}
  };
  audio.addEventListener('error',()=>{sound.setAttribute('aria-label','Music unavailable; replace music/background.mp3');});
  function go(target,source='gesture'){
    if(busy||target===current||target<0||target>=chapters.length)return;
    const old=active,from=current,forward=target>from,first=from===0&&forward;
    if(first&&source!=='passive')play();
    const seconds=!effectsOn()?.25:(first?opening:duration),ms=seconds*1000;
    const incoming=createScene(target),id=++transitionId;
    busy=true;controls();
    incoming.classList.toggle('from-above',!forward);incoming.classList.toggle('opening',first);
    old.classList.toggle('opening',first);
    old.inert=true;old.setAttribute('aria-hidden','true');incoming.inert=true;incoming.setAttribute('aria-hidden','true');
    root.append(incoming);
    // Force initial offscreen position before starting hardware-accelerated transitions.
    incoming.getBoundingClientRect();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(id!==transitionId)return;incoming.classList.add('active');incoming.classList.remove('from-above');
      old.classList.remove('active');old.classList.add(forward?'depart-up':'depart-down');
    }));
    if(effectsOn())window.gardenBurst?.(first?settings.openingButterflies:settings.transitionButterflies,first?'opening':'transition');
    setTimeout(()=>{if(id===transitionId)incoming.classList.add('ready');},!effectsOn()?0:Math.round(ms*.32));
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(id!==transitionId)return;
      old.remove();incoming.inert=false;incoming.removeAttribute('aria-hidden');incoming.classList.add('ready');
      current=target;active=incoming;busy=false;controls();$('#announcement').textContent=chapters[target].title;
    },ms+120);
  }
  function advance(){go(current===chapters.length-1?0:current+1);}
  swipe.onclick=advance;previous.onclick=()=>go(current-1);
  chapters.forEach((c,i)=>{const d=make('button');d.type='button';d.setAttribute('aria-label',i===0?'Opening letter':'Chapter '+i+': '+c.title);d.title=c.title;d.onclick=()=>go(i);dots.append(d);});
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return;
    if(e.key==='ArrowDown'||e.key==='PageDown'||e.key==='ArrowRight'){e.preventDefault();advance();}
    else if(e.key==='ArrowUp'||e.key==='PageUp'||e.key==='ArrowLeft'){e.preventDefault();go(current-1);}
  });
  function scrollable(dir){
    const box=active?.querySelector('.scene-content');if(!box)return null;
    const max=box.scrollHeight-box.clientHeight;
    if(max>3&&((dir>0&&box.scrollTop<max-2)||(dir<0&&box.scrollTop>2)))return box;
    return null;
  }
  let wheel=0,wheelTime=0;
  document.addEventListener('wheel',e=>{
    if(Math.abs(e.deltaY)<Math.abs(e.deltaX))return;
    if(e.ctrlKey)return;
    e.preventDefault();if(busy){wheel=0;return;}
    const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    const box=scrollable(Math.sign(d));
    if(box){box.scrollTop+=d;wheel=0;return;}
    const now=performance.now();if(now-wheelTime>180||(wheel&&Math.sign(wheel)!==Math.sign(d)))wheel=0;
    wheelTime=now;wheel+=d;
    if(Math.abs(wheel)>48){const dir=Math.sign(wheel);wheel=0;if(dir>0)advance();else go(current-1);}
  },{passive:false});
  let gesture=null;
  stage.addEventListener('pointerdown',e=>{
    if(busy||e.target.closest('button')||(!e.isPrimary))return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,hadScroll:false};
    try{stage.setPointerCapture(e.pointerId);}catch{}
  });
  stage.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const d=gesture.lastY-e.clientY;gesture.lastY=e.clientY;
    if(Math.abs(gesture.x-e.clientX)>Math.abs(gesture.y-e.clientY)*1.4)return;
    const box=scrollable(Math.sign(d));if(box){box.scrollTop+=d;gesture.hadScroll=true;}
  });
  stage.addEventListener('pointerup',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const dy=gesture.y-e.clientY,dx=gesture.x-e.clientX;
    if(!gesture.hadScroll&&Math.abs(dy)>50&&Math.abs(dy)>Math.abs(dx)*1.15){if(dy>0)advance();else go(current-1);}
    gesture=null;
  });
  stage.addEventListener('pointercancel',()=>gesture=null);
  active=createScene(0);root.append(active);active.classList.add('active');
  requestAnimationFrame(()=>requestAnimationFrame(()=>active.classList.add('ready')));
  controls();
})();
