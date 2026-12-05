/* BWD preview, round 2: menu sheet, reveals, hero slides, counters, tabs, map on click, lightbox. No libraries, no scroll listeners that move layout. */
(function(){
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
    window.addEventListener('scroll',function(){if(!tk){tk=true;requestAnimationFrame(upd);}},{passive:true});upd();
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


  /* mixstack: scroll-scrubbed, rAF-throttled, no layout reads in the loop */
  var stacks=d.querySelectorAll('.bw-mixstack');
  if(stacks.length&&!reduce&&!bound.mix){
    bound.mix=1;
    stacks.forEach(function(el){
      var L=el.querySelector('.bw-ms-l'), R=el.querySelector('.bw-ms-r'), P=el.querySelector('.bw-ms-p');
      if(!L||!R||!P)return;
      var y0=0,y1=1,tk=false,wc=false;
      function cache(){
        var top=0,n=el;
        while(n){top+=n.offsetTop;n=n.offsetParent;}
        var h=el.offsetHeight, vh=window.innerHeight;
        y0=top-vh*0.85; y1=top+h-vh*0.25;
        if(y1<=y0)y1=y0+1;
      }
      function apply(){
        tk=false;
        var y=window.pageYOffset||html.scrollTop||0;
        var p=(y-y0)/(y1-y0);
        if(p<0)p=0;else if(p>1)p=1;
        p=p*p*(3-2*p);
        var inv=1-p;
        L.style.opacity=p; L.style.transform='translate('+(22*inv)+'%, '+(4*inv)+'%) rotate('+(8*inv)+'deg) scale('+(0.88+0.12*p)+')';
        R.style.opacity=p; R.style.transform='translate('+(-22*inv)+'%, '+(8*inv)+'%) rotate('+(-8*inv)+'deg) scale('+(0.88+0.12*p)+')';
        P.style.transform='scale('+(0.94+0.06*p)+')';
        if(p>0&&p<1){if(!wc){wc=true;L.style.willChange=R.style.willChange=P.style.willChange='transform,opacity';}}
        else if(wc){wc=false;L.style.willChange=R.style.willChange=P.style.willChange='auto';}
      }
      cache();
      window.addEventListener('scroll',function(){if(!tk){tk=true;requestAnimationFrame(apply);}},{passive:true});
      window.addEventListener('resize',function(){cache();apply();},{passive:true});
      if('IntersectionObserver' in window){
        new IntersectionObserver(function(){cache();},{rootMargin:'200px 0px'}).observe(el);
      }
      if(typeof L.decode==='function'){L.decode().catch(function(){});R.decode().catch(function(){});P.decode().catch(function(){});}
      apply();
    });
  }

  /* counters */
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
  /* ingredients stepper: native page scroll everywhere else. Capture only while the
     sticky stage is pinned, plus the one gesture that would carry into it, so a
     swipe from the hero never jumps here. One gesture = one point, eased on rAF. */
  var track=d.querySelector('.bw-ingtrack');
  if(track&&!reduce&&!bound.ingLock){
    bound.ingLock=1;
    bound.ing=1;
    if(track.parentNode){
      var neo=track.cloneNode(true);
      track.parentNode.replaceChild(neo,track);
      track=neo;
    }
    track.setAttribute('data-bwd-ing','1');
    var items=track.querySelectorAll('.bw-ingitem'),dots=track.querySelectorAll('.bw-ingdots span');
    var n=items.length||4,curI=-1,top0=0,th=0,dests=[];
    var lastSettledI=0,lastY=0,animating=false,ignoreUntil=0,rafId=0;
    var tActive=false,tStartY=0,tLastY=0,tLastT=0,tPinned0=false,tCaptured=false,tmBound=false;
    track.style.setProperty('--ing-n', n);
    if(!track.querySelector('.bw-ingsnap')){
      for(var s=0;s<=n;s++){
        var a=d.createElement('div');
        a.className='bw-ingsnap'+(s===n?' bw-ingsnap-end':'');
        a.setAttribute('aria-hidden','true');
        a.style.setProperty('--s', String(s));
        track.appendChild(a);
      }
    }
    function yNow(){return window.pageYOffset||html.scrollTop||0;}
    function destOf(el){return Math.round(el.getBoundingClientRect().top+yNow());}
    function cacheIng(){
      var snaps=track.querySelectorAll('.bw-ingsnap');
      top0=destOf(track);th=track.offsetHeight;
      dests=[];
      for(var i=0;i<snaps.length;i++) dests.push(destOf(snaps[i]));
      if(dests.length<n+1){
        var span=Math.max(1,th-(window.innerHeight||0));
        dests=[];
        for(var i=0;i<=n;i++) dests.push(Math.round(top0+(i/n)*span));
      }
    }
    function setI(i){
      if(i<0)i=0;if(i>n-1)i=n-1;
      if(i===curI)return;
      curI=i;
      for(var k=0;k<n;k++){
        items[k].classList.toggle('on',k===i);
        if(dots[k])dots[k].classList.toggle('on',k===i);
      }
    }
    function isPinned(y){return dests.length && y>=dests[0]-2 && y<dests[n]-2;}
    function busy(){return animating||performance.now()<ignoreUntil;}
    function setScroll(y){
      html.scrollTop=y;
      if(window.scrollTo)window.scrollTo(0,y);
    }
    function easeOut(t){return 1-Math.pow(1-t,3);}
    function animateTo(targetY,stepI,tail){
      if(rafId)cancelAnimationFrame(rafId);
      var from=yNow(),dur=650,t0=performance.now();
      var pb=html.style.scrollBehavior,bb=body.style.scrollBehavior;
      html.style.scrollBehavior='auto';
      body.style.scrollBehavior='auto';
      animating=true;
      ignoreUntil=1e12;
      if(stepI!=null&&stepI>=0&&stepI<n){setI(stepI);lastSettledI=stepI;}
      function finish(){
        rafId=0;
        animating=false;
        lastY=targetY;
        html.style.scrollBehavior=pb;
        body.style.scrollBehavior=bb;
        var unpinned=targetY<dests[0]-2||targetY>=dests[n]-2;
        ignoreUntil=unpinned?0:performance.now()+(tail||220);
      }
      function tick(now){
        var t=Math.min(1,(now-t0)/dur);
        setScroll(from+(targetY-from)*easeOut(t));
        if(t<1){rafId=requestAnimationFrame(tick);return;}
        setScroll(targetY);
        finish();
      }
      rafId=requestAnimationFrame(tick);
    }
    function wheelDelta(e){
      var d=e.deltaY;
      if(e.deltaMode===1)d*=16;
      if(e.deltaMode===2)d*=(window.innerHeight||800);
      return d;
    }
    function onWheel(e){
      if(html.hasAttribute('data-nosnap')||!dests.length)return;
      var dy=wheelDelta(e);
      var dir=dy>0?1:(dy<0?-1:0);
      if(!dir)return;
      var y=yNow();
      var pin=isPinned(y);
      var enterDown=!pin&&dir>0&&y<dests[0]-2&&(y+Math.abs(dy))>=dests[0]-2;
      var enterUp=!pin&&dir<0&&y>=dests[n]-2&&(y-Math.abs(dy))<dests[n]-2;
      if(!pin&&!enterDown&&!enterUp)return;
      if(e.cancelable){e.preventDefault();if(e.stopPropagation)e.stopPropagation();}
      if(busy())return;
      if(enterDown){animateTo(dests[0],0);return;}
      if(enterUp){animateTo(dests[n-1],n-1);return;}
      if(dir>0&&lastSettledI>=n-1){animateTo(dests[n],n-1,200);return;}
      if(dir<0&&lastSettledI<=0){animateTo(Math.max(0,dests[0]-32),0,200);return;}
      var ni=lastSettledI+dir;
      animateTo(dests[ni],ni);
    }
    function onTMove(e){
      if(!tActive||html.hasAttribute('data-nosnap'))return;
      if(!e.touches||!e.touches.length)return;
      tLastY=e.touches[0].clientY;
      tLastT=performance.now();
      if(tCaptured||animating){
        if(e.cancelable){e.preventDefault();if(e.stopPropagation)e.stopPropagation();}
        return;
      }
      var y=yNow();
      if(isPinned(y)||(!tPinned0&&y>=dests[0]-2)){
        tCaptured=true;
        if(e.cancelable){e.preventDefault();if(e.stopPropagation)e.stopPropagation();}
        if(y>dests[0]+8&&lastY<dests[0]-2)setScroll(dests[0]);
      }
    }
    function bindTM(){
      if(tmBound)return;
      tmBound=true;
      window.addEventListener('touchmove',onTMove,{passive:false,capture:true});
    }
    function unbindTM(){
      if(!tmBound)return;
      tmBound=false;
      window.removeEventListener('touchmove',onTMove,{capture:true});
    }
    function onTStart(e){
      if(html.hasAttribute('data-nosnap')||!e.touches||!e.touches.length||!dests.length){tActive=false;tCaptured=false;unbindTM();return;}
      var y=yNow();
      tPinned0=isPinned(y);
      tCaptured=tPinned0||animating;
      tActive=true;
      tStartY=e.touches[0].clientY;
      tLastY=tStartY;
      tLastT=performance.now();
      if(tCaptured||tPinned0)bindTM();
      else unbindTM();
    }
    function onTEnd(e){
      if(!tActive||html.hasAttribute('data-nosnap')){tActive=false;tCaptured=false;unbindTM();return;}
      tActive=false;
      var cy=(e.changedTouches&&e.changedTouches[0])?e.changedTouches[0].clientY:tLastY;
      var dy=tStartY-cy;
      var now=performance.now();
      unbindTM();
      if(animating)return;
      if(tCaptured||isPinned(yNow())){
        if(busy())return;
        var dir=dy>28?1:(dy<-28?-1:0);
        if(!dir)return;
        if(!tPinned0){
          if(dir>0)animateTo(dests[0],0,280);
          else animateTo(dests[n-1],n-1,280);
          return;
        }
        if(dir>0&&lastSettledI>=n-1){animateTo(dests[n],n-1,280);return;}
        if(dir<0&&lastSettledI<=0){animateTo(Math.max(0,dests[0]-32),0,280);return;}
        animateTo(dests[lastSettledI+dir],lastSettledI+dir,280);
        return;
      }
      if(busy()||!dests.length)return;
      var y=yNow();
      var v=(tStartY-cy)/Math.max(16,now-(tLastT||now));
      var coast=y+v*420;
      if(y<dests[0]-2&&coast>=dests[0]-2)animateTo(dests[0],0,280);
      else if(y>=dests[n]-2&&coast<dests[n]-2)animateTo(dests[n-1],n-1,280);
    }
    function syncFromY(y){
      lastY=y;
      if(!dests.length)return;
      if(y<dests[0]-2){lastSettledI=0;setI(0);return;}
      var i=0;
      for(var k=0;k<n;k++) if(y>=dests[k]-2) i=k;
      if(i>n-1)i=n-1;
      lastSettledI=i;
      setI(i);
    }
    function onScroll(){
      if(animating||!dests.length){if(!animating)lastY=yNow();return;}
      if(html.hasAttribute('data-nosnap')){syncFromY(yNow());return;}
      var y=yNow();
      if(performance.now()<ignoreUntil){lastY=y;return;}
      if(lastY<dests[0]-2&&y>=dests[0]-2)animateTo(dests[0],0,280);
      else if(lastY>dests[n]-2&&y<=dests[n]-2)animateTo(dests[n-1],n-1,280);
      lastY=y;
    }
    window.addEventListener('wheel',onWheel,{passive:false,capture:true});
    window.addEventListener('touchstart',onTStart,{passive:true,capture:true});
    window.addEventListener('touchend',onTEnd,{passive:true,capture:true});
    window.addEventListener('touchcancel',onTEnd,{passive:true,capture:true});
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',function(){cacheIng();},{passive:true});
    if('ResizeObserver' in window)try{new ResizeObserver(function(){cacheIng();}).observe(track);}catch(e){}
    cacheIng();
    lastY=yNow();
    if(isPinned(lastY)){lastSettledI=0;for(var k=0;k<n;k++) if(lastY>=dests[k]-2) lastSettledI=k; if(lastSettledI>n-1)lastSettledI=n-1;setI(lastSettledI);}
    else{var on0=0;for(var k=0;k<n;k++) if(items[k].classList.contains('on')) on0=k;curI=-1;setI(on0);lastSettledI=on0;}
  }
  /* === BWD_ING_END === */

  /* product strip: slow loop right to left; pauses on hover, touch, drag and keyboard focus; swipe or drag any time; resumes after release.
     Reduced motion (or no JS): a plain swipeable row. The list is duplicated once, so the loop is seamless. */
  d.querySelectorAll('[data-strip]').forEach(function(s){
    if(reduce)return;
    var list=s.querySelector('.bw-strip-list');if(!list)return;
    var n=list.children.length;list.insertAdjacentHTML('beforeend',list.innerHTML);
    for(var i=n;i<2*n;i++){var it=list.children[i];it.setAttribute('aria-hidden','true');var a=it.querySelector('a');if(a)a.tabIndex=-1;}
    var half=0,pos=0,last=0,speed=36,hover=false,touch=false,drag=false,focus=false,inView=true,quiet=0,set=0,moved=0,sx=0,s0=0;
    function measure(){half=list.children[n].offsetLeft-list.children[0].offsetLeft;}
    measure();pos=2;set=2;s.scrollLeft=2;window.addEventListener('resize',measure,{passive:true});
    if('IntersectionObserver' in window)new IntersectionObserver(function(en){inView=en[0].isIntersecting;},{threshold:0}).observe(s);
    function now(){return performance.now();}
    s.addEventListener('scroll',function(){
      if(half&&s.scrollLeft>=half)s.scrollLeft-=half;else if(half&&s.scrollLeft<=0)s.scrollLeft+=half;
      if(Math.abs(s.scrollLeft-set)>1.5){quiet=now();pos=s.scrollLeft;}
    },{passive:true});
    s.addEventListener('mouseenter',function(){hover=true;});s.addEventListener('mouseleave',function(){hover=false;drag=false;s.classList.remove('drag');});
    s.addEventListener('touchstart',function(){touch=true;},{passive:true});
    ['touchend','touchcancel'].forEach(function(ev){s.addEventListener(ev,function(){touch=false;quiet=now();},{passive:true});});
    s.addEventListener('focusin',function(e){focus=!!(e.target.matches&&e.target.matches(':focus-visible'));});s.addEventListener('focusout',function(){focus=false;quiet=now();});
    s.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse'||e.button)return;drag=true;moved=0;sx=e.clientX;s0=s.scrollLeft;s.classList.add('drag');});
    window.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-sx;moved=Math.max(moved,Math.abs(dx));s.scrollLeft=s0-dx;});
    window.addEventListener('pointerup',function(){if(!drag)return;drag=false;s.classList.remove('drag');quiet=now();});
    s.addEventListener('click',function(e){if(moved>5){e.preventDefault();e.stopPropagation();moved=0;}},true);
    s.addEventListener('dragstart',function(e){e.preventDefault();});
    s.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){s.scrollLeft+=(e.key==='ArrowRight'?1:-1)*240;e.preventDefault();}});
    function tick(t){
      var dt=Math.min(64,t-(last||t))/1000;last=t;
      if(inView&&!hover&&!touch&&!drag&&!focus&&now()-quiet>1200&&half){pos+=speed*dt;if(pos>=half)pos-=half;set=pos;s.scrollLeft=pos;}
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
})();
