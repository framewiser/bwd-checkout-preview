/* BWD preview, round 2: menu sheet, reveals, hero slides, counters, tabs, map on click, lightbox. No libraries, no scroll listeners that move layout. */
(function(){
  /* === BWD config ==========================================================
     Kill switch: set BWD_ING to false (or add class "bwd-ing-plain" on <html>)
     to turn the ingredients stepper into a plain section instantly.
     Step height (--ing-step) and card fade (--ing-trans) live in CSS so they
     can be changed without touching this file. No scroll-snap, no scroll
     hijack, no scrollTo, no timers: the page scrolls natively.
     ======================================================================== */
  var BWD_ING=true;
  var d=document, html=d.documentElement, body=d.body;
  html.classList.remove('no-js');html.classList.add('js');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bound=window.__bwdBound||(window.__bwdBound={});

  /* menu sheet */
  var sheet=d.getElementById('bwn-sheet'), openBtn=d.querySelector('[data-menu-open]'), lastFocus=null;
  function focusables(){return sheet.querySelectorAll('a[href],button:not([disabled])');}
  var lockY=0;
  function lock(){lockY=window.scrollY||html.scrollTop||0;html.classList.add('bw-locked');body.classList.add('bw-lock');body.style.top=(-lockY)+'px';}
  function unlock(){if(!html.classList.contains('bw-locked'))return;var sb=html.style.scrollBehavior;html.style.scrollBehavior='auto';html.classList.remove('bw-locked');body.classList.remove('bw-lock');body.style.top='';window.scrollTo(0,lockY);html.style.scrollBehavior=sb;}
  function openMenu(){if(sheet.classList.contains('is-open'))return;lastFocus=d.activeElement;lock();sheet.classList.add('is-open');sheet.setAttribute('aria-hidden','false');sheet.removeAttribute('inert');openBtn.setAttribute('aria-expanded','true');setTimeout(function(){sheet.focus({preventScroll:true});},60);}
  function closeMenu(){sheet.classList.remove('is-open');sheet.setAttribute('aria-hidden','true');sheet.setAttribute('inert','');openBtn.setAttribute('aria-expanded','false');unlock();lastFocus&&lastFocus.focus&&lastFocus.focus({preventScroll:true});}
  if(sheet&&openBtn&&!bound.menu){
    bound.menu=1;
    sheet.setAttribute('inert','');sheet.setAttribute('tabindex','-1');
    openBtn.addEventListener('click',openMenu);
    /* no scroll, no bounce: block touch panning on the open sheet (taps still work) */
    sheet.addEventListener('touchmove',function(e){e.preventDefault();},{passive:false});
    sheet.addEventListener('wheel',function(e){e.preventDefault();},{passive:false});
    /* same state on every page and after back/forward: always start closed */
    window.addEventListener('pageshow',function(){if(sheet.classList.contains('is-open'))closeMenu();else unlock();});
    sheet.querySelectorAll('a[href]').forEach(function(a){a.addEventListener('click',function(){unlock();});});
    sheet.querySelectorAll('[data-menu-close]').forEach(function(b){b.addEventListener('click',closeMenu);});
    d.addEventListener('keydown',function(e){
      if(!sheet.classList.contains('is-open'))return;
      if(e.key==='Escape'){closeMenu();}
      if(e.key==='Tab'){var f=focusables(),first=f[0],last=f[f.length-1];
        if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus();}}
    });
    window.addEventListener('resize',function(){if(window.innerWidth>=1024&&sheet.classList.contains('is-open'))closeMenu();});
  }

  /* 3-waffle reveal fallback for browsers without scroll-driven animations (CSS handles the rest) */
  var art=d.querySelector('.bw-art .c-l')&&d.querySelector('.bw-art');
  if(art&&!reduce&&!(window.CSS&&CSS.supports&&CSS.supports('animation-timeline','scroll()'))){
    var L=art.querySelector('.c-l'),R=art.querySelector('.c-r'),M=art.querySelector('.c-mid'),tk=false;
    function lerp(a,b,t){return a+(b-a)*t;}
    function upd(){tk=false;var p=Math.min(1,Math.max(0,window.scrollY/400)),o=Math.min(1,p/0.15);
      L.style.transform='translateX('+lerp(-50,-98,p)+'%) scale('+lerp(.88,1,p)+') rotate('+lerp(0,-24,p)+'deg)';L.style.opacity=o;
      R.style.transform='translateX('+lerp(-50,-2,p)+'%) scale('+lerp(.88,1,p)+') rotate('+lerp(0,24,p)+'deg)';R.style.opacity=o;
      M.style.transform='translateX(-50%) scale('+lerp(1.04,1,p)+')';}
    function onArtScroll(){if(!tk){tk=true;requestAnimationFrame(upd);}}
    if('IntersectionObserver' in window){
      var artOn=false;
      new IntersectionObserver(function(es){
        if(es[0].isIntersecting){if(!artOn){artOn=true;window.addEventListener('scroll',onArtScroll,{passive:true});upd();}}
        else if(artOn){artOn=false;window.removeEventListener('scroll',onArtScroll);}
      },{rootMargin:'100px 0px'}).observe(art);
    } else {window.addEventListener('scroll',onArtScroll,{passive:true});upd();}
  }

  /* step illustrations: play only while on screen */
  var ills=d.querySelectorAll('.bw-ill');
  if(ills.length&&!reduce){
    if('IntersectionObserver' in window){
      var iio=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('play',e.isIntersecting);});},{threshold:.35});
      ills.forEach(function(el){iio.observe(el);});
    } else ills.forEach(function(el){el.classList.add('play');});
  }

  /* reveal on scroll */
  var rv=d.querySelectorAll('.rv,.bw-step');
  if('IntersectionObserver' in window&&!reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -6% 0px',threshold:.06});
    rv.forEach(function(el){io.observe(el);});
  } else rv.forEach(function(el){el.classList.add('in');});

  /* === BWD_HERO_START === */
  /* home hero: LayerSlider-like autoplay, first change ~5s after first paint (not window.load) */
  var sl=d.querySelector('[data-slides]');
  if(sl&&!bound.heroLS){
    bound.heroLS=1;
    var slides=sl.querySelectorAll('.bw-ls-slide'), cur=0, timer=null, first=true;
    function go(i){
      cur=(i+slides.length)%slides.length;
      slides.forEach(function(x,k){
        if(k===cur){
          if(!first){x.classList.remove('on');void x.offsetWidth;}
          x.classList.add('on');x.setAttribute('aria-hidden','false');
        }else{x.classList.remove('on');x.setAttribute('aria-hidden','true');}
      });
      first=false;
    }
    function preloadHero(){
      sl.querySelectorAll('img').forEach(function(im){
        try{im.loading='eager';}catch(e){}
        try{var n=new Image();n.src=im.currentSrc||im.getAttribute('src')||im.src;}catch(e){}
        if(typeof im.decode==='function')im.decode().catch(function(){});
      });
    }
    function stop(){if(timer){clearTimeout(timer);clearInterval(timer);}timer=null;}
    function paintTime(){
      var t=0;
      try{
        var ps=performance.getEntriesByType&&performance.getEntriesByType('paint');
        if(ps)for(var i=0;i<ps.length;i++)if(ps[i].startTime)t=Math.max(t,ps[i].startTime);
      }catch(e){}
      return t;
    }
    function play(){
      if(reduce)return;
      stop();
      function arm(){
        var wait=Math.max(0,5000-(performance.now()-paintTime()));
        timer=setTimeout(function(){
          go(cur+1);
          timer=setInterval(function(){go(cur+1);},5000);
        },wait);
      }
      if(paintTime())arm();
      else requestAnimationFrame(function(){requestAnimationFrame(arm);});
    }
    preloadHero();
    d.addEventListener('visibilitychange',function(){d.hidden?stop():play();});
    go(0);play();
  }
  /* === BWD_HERO_END === */


  /* === BWD_MIX_START === */
  /* mixstack: one-shot CSS entrance when the section is ~20% visible.
     No scroll listener, no per-frame transforms, no timers. */
  var stacks=d.querySelectorAll('.bw-mixstack');
  if(stacks.length&&!bound.mix){
    bound.mix=1;
    stacks.forEach(function(el){
      var imgs=el.querySelectorAll('img');
      var sec=el.closest('.bw-mixsec')||el;
      function clearWc(){for(var i=0;i<imgs.length;i++)imgs[i].style.willChange='auto';}
      function arm(){
        if(el.classList.contains('in'))return;
        if(reduce){el.classList.add('in');return;}
        for(var i=0;i<imgs.length;i++)imgs[i].style.willChange='transform, opacity';
        var left=imgs.length;
        function one(){if(--left<=0)clearWc();}
        for(var j=0;j<imgs.length;j++)imgs[j].addEventListener('transitionend',one,{once:true});
        el.classList.add('in');
      }
      if(reduce){arm();return;}
      if('IntersectionObserver' in window){
        var io=new IntersectionObserver(function(es){
          if(!es[0].isIntersecting)return;
          io.disconnect();
          arm();
        },{threshold:0.2});
        io.observe(sec);
      } else arm();
    });
  }
  /* === BWD_MIX_END === */

  /* counters */  /* counters */
  var nums=d.querySelectorAll('[data-count]');
  if(nums.length&&'IntersectionObserver' in window&&!reduce){
    var co=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;co.unobserve(e.target);
      var el=e.target,to=+el.getAttribute('data-count'),t0=null,dur=1400;
      function step(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/dur);p=1-Math.pow(1-p,3);el.textContent=Math.round(to*p);if(p<1)requestAnimationFrame(step);}
      el.textContent='0';requestAnimationFrame(step);});},{threshold:.4});
    nums.forEach(function(n){co.observe(n);});
  }

  /* sweet / savoury tabs */
  d.querySelectorAll('[role=tablist]').forEach(function(tl){
    var tabs=tl.querySelectorAll('[role=tab]');
    tabs.forEach(function(t,i){t.addEventListener('click',function(){
      tabs.forEach(function(x){x.setAttribute('aria-selected','false');x.tabIndex=-1;d.getElementById(x.getAttribute('aria-controls')).hidden=true;});
      t.setAttribute('aria-selected','true');t.tabIndex=0;var p=d.getElementById(t.getAttribute('aria-controls'));p.hidden=false;
      if(!reduce&&p.animate)p.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.22,.8,.24,1)'});});
      t.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){var n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];n.focus();n.click();}});
    });
  });

  /* map on click (no Google cookies until asked) */
  d.querySelectorAll('[data-map]').forEach(function(b){b.addEventListener('click',function(){
    var box=d.getElementById(b.getAttribute('aria-controls'));if(!box)return;
    if(!box.firstChild){var f=d.createElement('iframe');f.src='https://maps.google.com/maps?q='+encodeURIComponent(b.getAttribute('data-map'))+'&t=m&z=15&output=embed';f.loading='lazy';f.title=b.getAttribute('data-title')||'Map';f.referrerPolicy='no-referrer-when-downgrade';box.appendChild(f);}
    box.hidden=!box.hidden;b.setAttribute('aria-expanded',String(!box.hidden));
  });});

  /* gallery lightbox */
  var lb=d.getElementById('bw-lb');
  if(lb&&lb.showModal){
    var items=[].slice.call(d.querySelectorAll('.bw-gal button')), img=lb.querySelector('.bw-lb-img'), cap=lb.querySelector('.bw-lb-cap'), cnt=lb.querySelector('.bw-lb-count'), c=0;
    function show(i){c=(i+items.length)%items.length;var b=items[c];img.src=b.getAttribute('data-full');img.alt=b.querySelector('img').alt;cap.textContent=b.querySelector('img').alt;cnt.textContent=(c+1)+' / '+items.length;
      var n=new Image();n.src=items[(c+1)%items.length].getAttribute('data-full');}
    items.forEach(function(b,i){b.addEventListener('click',function(){show(i);lb.showModal();body.classList.add('bw-lock');});});
    lb.querySelector('.bw-lb-prev').addEventListener('click',function(){show(c-1);});
    lb.querySelector('.bw-lb-next').addEventListener('click',function(){show(c+1);});
    lb.querySelector('.bw-lb-close').addEventListener('click',function(){lb.close();});
    lb.addEventListener('close',function(){body.classList.remove('bw-lock');items[c]&&items[c].focus();});
    lb.addEventListener('keydown',function(e){if(e.key==='ArrowRight')show(c+1);if(e.key==='ArrowLeft')show(c-1);});
    lb.addEventListener('click',function(e){if(e.target===lb||e.target.classList.contains('bw-lb-stage'))lb.close();});
    var sx=null;lb.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;},{passive:true});
    lb.addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)show(c+(dx<0?1:-1));sx=null;});
  }

  /* === BWD_ING_START === */
  /* ingredients stepper: sticky stage in a tall track. No snap, no scroll
     control, no timers. The stage is never moved by JS (no top/transform/
     height writes on the pin, the track or their ancestors on scroll).
     Index comes from the track's top and a fixed px step measured once
     (toolbar-sized resizes of <150px are ignored) with 8% hysteresis
     and no backward step while scrolling down. */
  var track=d.querySelector('.bw-ingtrack');
  if(track&&!bound.ing){
    bound.ing=1;
    var items=track.querySelectorAll('.bw-ingitem'),dots=track.querySelectorAll('.bw-ingdots span');
    var pin=track.querySelector('.bw-ingpin');
    var n=items.length||4,curI=-1;
    track.style.setProperty('--ing-n', n);
    [].forEach.call(track.querySelectorAll('.bw-ingsnap'),function(el){el.parentNode.removeChild(el);});
    function setI(i){
      if(i<0)i=0;if(i>n-1)i=n-1;
      if(i===curI)return;
      curI=i;
      for(var k=0;k<n;k++){
        if(items[k])items[k].classList.toggle('on',k===i);
        if(dots[k])dots[k].classList.toggle('on',k===i);
      }
    }
    var stableVh=0,stableVw=0,stepPx=0,lastTop=0;
    function measureStable(force){
      var w=window.innerWidth,h=window.innerHeight,lvh=0;
      try{
        var probe=d.createElement('div');
        probe.style.cssText='position:absolute;left:0;top:0;width:0;height:100lvh;visibility:hidden;pointer-events:none';
        html.appendChild(probe);
        lvh=probe.offsetHeight;
        html.removeChild(probe);
      }catch(err){}
      var next=lvh||h;
      if(!force && stableVh && w===stableVw && Math.abs(next-stableVh)<150) return;
      stableVw=w;
      stableVh=next||h;
      var ratio=w>=900?0.75:0.80;
      stepPx=Math.round(ratio*stableVh);
      /* CSS vars on <html> at load / orientation only — never from the scroll handler */
      html.style.setProperty('--ing-vh', stableVh+'px');
      html.style.setProperty('--ing-step', stepPx+'px');
    }
    function readI(){
      var top=track.getBoundingClientRect().top;
      var sp=stepPx;
      if(!(sp>1)){setI(0);return;}
      if(top>sp*0.5){setI(0);lastTop=top;return;}
      var raw=-top/sp;
      var down=top<lastTop-0.5, up=top>lastTop+0.5;
      var next=curI<0?0:curI;
      if(down || (!up && curI<0)){
        while(next<n-1 && raw>=(next+1+0.08)) next++;
      } else if(up){
        while(next>0 && raw<=(next-0.08)) next--;
      }
      if(raw>=n-0.08) next=n-1;
      setI(next);
      lastTop=top;
    }
    if(!BWD_ING||reduce||html.classList.contains('bwd-ing-plain')){
      html.classList.add('bwd-ing-plain');
      html.classList.remove('bwd-ing-on');
      /* stacked cards, zero pinning: fade each card in once as it enters */
      setI(0);
      if('IntersectionObserver' in window){
        [].forEach.call(items,function(el){
          var io=new IntersectionObserver(function(es){
            if(!es[0].isIntersecting)return;
            io.disconnect();
            el.classList.add('in');
          },{threshold:0.2});
          io.observe(el);
        });
      } else {
        [].forEach.call(items,function(el){el.classList.add('in');});
      }
    } else {
      html.classList.add('bwd-ing-on');
      html.classList.remove('bwd-ing-plain');
      measureStable(true);
      setI(0);
      var ingTick=false,ingOn=false;
      function onIngScroll(){
        if(ingTick)return;
        ingTick=true;
        requestAnimationFrame(function(){ingTick=false;readI();});
      }
      function ingListen(on){
        if(on){if(!ingOn){ingOn=true;window.addEventListener('scroll',onIngScroll,{passive:true});}}
        else if(ingOn){ingOn=false;window.removeEventListener('scroll',onIngScroll);}
      }
      if('IntersectionObserver' in window){
        new IntersectionObserver(function(es){
          ingListen(es[0].isIntersecting);
          if(es[0].isIntersecting)readI();
        },{rootMargin:'200px 0px'}).observe(track);
      } else ingListen(true);
      window.addEventListener('resize',function(){measureStable(false);onIngScroll();},{passive:true});
      window.addEventListener('pageshow',function(){measureStable(false);onIngScroll();},{passive:true});
      readI();
    }
  }
  /* === BWD_ING_END === */

  /* === BWD_STRIP_START ===
     GPU CSS @keyframes translate3d marquee. No scrollLeft rAF (iOS integer
     scrollLeft was choppy) and no setInterval. bound.strip + this block
     stripped from the header so only the home bundle initialises it. */
  if(!bound.strip){
    bound.strip=1;
    if(!reduce) d.querySelectorAll('[data-strip]').forEach(function(s){
      var list=s.querySelector('.bw-strip-list');if(!list)return;
      var n0=list.children.length, already=list.getAttribute('data-looped')==='1';
      if(!already){
        list.insertAdjacentHTML('beforeend',list.innerHTML);
        for(var i=n0;i<2*n0;i++){var it=list.children[i];it.setAttribute('aria-hidden','true');var a=it.querySelector('a');if(a)a.tabIndex=-1;}
        list.setAttribute('data-looped','1');
      }
      var n=already?Math.floor(list.children.length/2):n0;
      var half=0,speed=36,hover=false,press=false,focus=false,moved=0,sx=0,off0=0,resumeT=0;
      function measure(){
        if(list.children[n]) half=list.children[n].offsetLeft-list.children[0].offsetLeft;
        if(half>0){list.style.setProperty('--strip-half',half+'px');list.style.setProperty('--strip-dur',(half/speed)+'s');}
      }
      function currentX(){
        var st=window.getComputedStyle(list).transform;
        if(!st||st==='none')return 0;
        var m=st.match(/matrix(?:3d)?\(([^)]+)\)/);if(!m)return 0;
        var p=m[1].split(',');return parseFloat(p.length>6?p[12]:p[4])||0;
      }
      function wrap(x){
        if(!(half>0))return x;
        var a=-x;a=((a%half)+half)%half;return -a;
      }
      function clearResume(){if(resumeT){clearTimeout(resumeT);resumeT=0;}}
      function pauseToDrag(){
        clearResume();
        var x=currentX();
        s.classList.add('is-paused');
        list.style.animationPlayState='paused';
        list.style.animation='none';
        list.style.transform='translate3d('+wrap(x)+'px,0,0)';
      }
      function resume(){
        clearResume();
        var x=wrap(currentX()),a=-x,dur=half/speed;
        s.classList.remove('is-paused','drag');
        list.style.animation='none';
        list.style.transform='translate3d('+x+'px,0,0)';
        void list.offsetWidth;
        if(half>0&&dur>0){
          list.style.animation='';
          list.style.animationDelay=(-(a/half)*dur)+'s';
          list.style.animationPlayState='';
          list.style.transform='';
        }
      }
      function scheduleResume(){
        clearResume();
        resumeT=setTimeout(function(){resumeT=0;if(!hover&&!press&&!focus)resume();},1000);
      }
      measure();
      window.addEventListener('resize',measure,{passive:true});
      s.classList.add('bw-strip-marquee');
      if('IntersectionObserver' in window){
        new IntersectionObserver(function(en){
          if(en[0].isIntersecting)s.classList.remove('is-off');
          else s.classList.add('is-off');
        },{rootMargin:'100px 0px'}).observe(s);
      }
      s.addEventListener('mouseenter',function(){hover=true;clearResume();s.classList.add('is-paused');list.style.animationPlayState='paused';});
      s.addEventListener('mouseleave',function(){hover=false;press=false;s.classList.remove('drag');scheduleResume();});
      s.addEventListener('pointerdown',function(e){
        if(e.button)return;
        press=true;moved=0;sx=e.clientX;pauseToDrag();off0=currentX();s.classList.add('drag');
        try{s.setPointerCapture(e.pointerId);}catch(err){}
      });
      s.addEventListener('pointermove',function(e){
        if(!press)return;
        var dx=e.clientX-sx;moved=Math.max(moved,Math.abs(dx));
        list.style.transform='translate3d('+wrap(off0+dx)+'px,0,0)';
      });
      function endPress(){if(!press)return;press=false;s.classList.remove('drag');scheduleResume();}
      s.addEventListener('pointerup',endPress);
      s.addEventListener('pointercancel',endPress);
      s.addEventListener('click',function(e){if(moved>5){e.preventDefault();e.stopPropagation();moved=0;}},true);
      s.addEventListener('dragstart',function(e){e.preventDefault();});
      s.addEventListener('focusin',function(e){focus=!!(e.target.matches&&e.target.matches(':focus-visible'));if(focus){clearResume();s.classList.add('is-paused');list.style.animationPlayState='paused';}});
      s.addEventListener('focusout',function(){focus=false;scheduleResume();});
      s.addEventListener('keydown',function(e){
        if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
        e.preventDefault();
        pauseToDrag();
        list.style.transform='translate3d('+wrap(currentX()+(e.key==='ArrowRight'?-1:1)*240)+'px,0,0)';
        scheduleResume();
      });
    });
  }
  /* === BWD_STRIP_END === */
})();
