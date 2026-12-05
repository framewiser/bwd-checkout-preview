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

  /* ingredients stepper: sticky pin + document-scoped snap (stop:always on step anchors)
     and a one-step-per-gesture lock. A scroll that would land past the next anchor is
     clamped back, so zoom, DPR or a huge delta cannot skip a step. */
  var track=d.querySelector('.bw-ingtrack');
  if(track&&!reduce&&!bound.ingLock){
    bound.ingLock=1;
    bound.ing=1;
    var items=track.querySelectorAll('.bw-ingitem'),dots=track.querySelectorAll('.bw-ingdots span'),curI=0,tk2=false,top0=0,th=0,dests=[],coolUntil=0,tActive=false,tStartY=0,tStartI=0,tLocked=false;
    var n=items.length||4;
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
    html.classList.add('bwd-ing-snap');
    function yNow(){return window.pageYOffset||html.scrollTop||0;}
    function padTop(){var p=parseFloat(getComputedStyle(html).scrollPaddingTop);return isFinite(p)?p:0;}
    function destOf(el){var m=parseFloat(getComputedStyle(el).scrollMarginTop);if(!isFinite(m))m=0;return Math.round(el.getBoundingClientRect().top+yNow()-padTop()-m);}
    var destKey='';
    function cacheIng(){
      var snaps=track.querySelectorAll('.bw-ingsnap');
      top0=destOf(track);th=track.offsetHeight;
      dests=[];
      for(var i=0;i<snaps.length;i++) dests.push(destOf(snaps[i]));
      if(dests.length<n+1){
        var span=Math.max(1,th-window.innerHeight);
        dests=[];
        for(var i=0;i<=n;i++) dests.push(Math.round(top0+(i/n)*span));
      }
      var key=dests.join(',');
      if(key!==destKey){
        destKey=key;
        holdDest=null;movingTo=null;
        lastSettledI=stepAt(yNow());
        lastY=yNow();
      }
    }
    function setI(i){if(i<0)i=0;if(i>n-1)i=n-1;curI=i;for(var k=0;k<n;k++){items[k].classList.toggle('on',k===i);if(dots[k])dots[k].classList.toggle('on',k===i);}}
    function stepAt(y){
      if(!dests.length)return 0;
      if(y<dests[0]-2)return 0;
      var i=0;
      for(var k=0;k<n;k++) if(y>=dests[k]-2) i=k;
      return i;
    }
    function armPx(){var vh=window.innerHeight||800;return Math.max(3*vh,2400);}
    function pinnedAt(y){
      if(!dests.length)return false;
      return y>=dests[0]-4 && y<dests[n]-4;
    }
    function inArm(y){
      if(!dests.length)return false;
      return y>=dests[0]-armPx() && y<dests[n]+Math.max(window.innerHeight||0,100);
    }
    var movingTo=null, moveTimer=null, lastSettledI=0, lastY=0, holdDest=null, holdI=null, holdDir=0;
    function instantTo(y){
      var pb=html.style.scrollBehavior, ps=html.style.scrollSnapType;
      html.style.scrollBehavior='auto';
      html.style.scrollSnapType='none';
      window.scrollTo({top:y,behavior:'instant'});
      html.style.scrollBehavior=pb;
      html.style.scrollSnapType=ps;
    }
    function firstDestAbove(y){for(var i=0;i<=n;i++) if(dests[i]>y+2) return i;return n;}
    function firstDestBelow(y){for(var i=n;i>=0;i--) if(dests[i]<y-2) return i;return 0;}
    function clampNow(){
      if(!dests.length)return;
      if(html.hasAttribute('data-nosnap')){lastY=yNow();lastSettledI=stepAt(lastY);holdDest=null;movingTo=null;return;}
      var y=yNow();
      if(holdDest!=null){
        if(holdDir>0 && y>holdDest+1){instantTo(holdDest);y=holdDest;}
        else if(holdDir<0 && y<holdDest-1){instantTo(holdDest);y=holdDest;}
        if(Math.abs(y-holdDest)<=3){
          lastSettledI=(holdI==null)?stepAt(y):Math.max(0,Math.min(n-1,holdI));
          setI(lastSettledI);
          holdDest=null;
          movingTo=null;
        }
        lastY=y;
        return;
      }
      var armed=y>=dests[0]-armPx() || lastY>=dests[0]-armPx() || pinnedAt(y);
      if(!armed){lastY=y;lastSettledI=stepAt(y);return;}
      if(y>lastY+1){
        var ni=firstDestAbove(lastY);
        if(y>dests[ni]+1){
          holdDir=1;holdI=Math.min(ni,n-1);holdDest=dests[ni];
          setI(holdI);instantTo(holdDest);y=holdDest;lastSettledI=holdI;
          holdDest=null;movingTo=null;
        }
      }else if(y<lastY-1){
        if(lastY<=dests[0]+8 && y<dests[0]){lastY=y;lastSettledI=0;return;}
        var pi=firstDestBelow(lastY);
        if(y<dests[pi]-1){
          holdDir=-1;holdI=Math.max(pi,0);holdDest=dests[pi];
          setI(holdI);instantTo(holdDest);y=holdDest;lastSettledI=holdI;
          holdDest=null;movingTo=null;
        }
      }
      lastY=y;
      lastSettledI=stepAt(y);
    }
    function upd2(){tk2=false;var i=(holdDest!=null||movingTo!=null)?curI:stepAt(yNow());setI(i);requestAnimationFrame(function(){setI((holdDest!=null||movingTo!=null)?curI:stepAt(yNow()));});}
    function goStep(i,behavior){
      cacheIng();
      if(i<0){holdDest=null;movingTo=null;instantTo(Math.max(0,(dests[0]||top0)-32));lastSettledI=0;lastY=yNow();return;}
      if(i>=n){
        holdDir=1;holdI=n-1;holdDest=dests[n]||(top0+th-window.innerHeight);
        setI(n-1);movingTo=null;instantTo(holdDest);lastSettledI=n-1;lastY=yNow();
        setTimeout(function(){if(holdDest!=null && Math.abs(yNow()-holdDest)<=4)holdDest=null;},400);
        return;
      }
      var dir=i>=lastSettledI?1:-1;
      setI(i);
      holdI=i;holdDir=dir;holdDest=dests[i];
      coolUntil=performance.now()+600;
      movingTo=dests[i];
      if(moveTimer)clearTimeout(moveTimer);
      moveTimer=setTimeout(function(){movingTo=null;if(holdDest!=null&&Math.abs(yNow()-holdDest)<=4){lastSettledI=i;holdDest=null;}},800);
      if(behavior==='instant'||behavior==='auto'){instantTo(dests[i]);lastSettledI=i;lastY=dests[i];}
      else{
        var pb=html.style.scrollBehavior;
        html.style.scrollBehavior='auto';
        window.scrollTo({top:dests[i],behavior:behavior||'smooth'});
        html.style.scrollBehavior=pb;
      }
    }
    var gestureUsed=false, lastGesture=0;
    function pinRect(){var pin=track.querySelector('.bw-ingpin');return pin?pin.getBoundingClientRect():null;}
    function pinStuck(){var r=pinRect();return !!r && r.top<=16 && r.bottom>16;}
    function pinApproaching(){var r=pinRect();return !!r && r.top>4 && r.top<armPx();}
    function sameGesture(){
      var now=performance.now();
      if(holdDest!=null||movingTo!=null)return true;
      if(now<coolUntil)return true;
      if(gestureUsed && now-lastGesture<220)return true;
      return false;
    }
    function markGesture(){gestureUsed=true;lastGesture=performance.now();}
    function wheelDelta(e){
      var d=e.deltaY;
      if(e.deltaMode===1)d*=16;
      if(e.deltaMode===2)d*=(window.innerHeight||800);
      return d;
    }
    window.addEventListener('scroll',function(){
      clampNow();
      if(movingTo!=null && Math.abs(yNow()-movingTo)<3)movingTo=null;
      if(!tk2){tk2=true;requestAnimationFrame(upd2);}
    },{passive:true,capture:true});
    window.addEventListener('resize',function(){cacheIng();upd2();},{passive:true});
    d.querySelectorAll('img').forEach(function(im){if(!im.complete)im.addEventListener('load',function(){cacheIng();},{once:true,passive:true});});
    if('ResizeObserver' in window)try{new ResizeObserver(function(){cacheIng();}).observe(track);}catch(e){}
    window.addEventListener('wheel',function(e){
      if(html.hasAttribute('data-nosnap'))return;
      cacheIng();
      var dy=wheelDelta(e);
      var dir=dy>0?1:(dy<0?-1:0);
      if(!dir||Math.abs(dy)<1)return;
      var y=yNow();
      var inZone=inArm(y)||pinnedAt(y)||pinStuck()||pinApproaching();
      if(!inZone && dir>0 && dests.length && y<dests[0] && (y+Math.abs(dy))>=dests[0]-armPx()) inZone=true;
      if(!inZone)return;
      if(dir<0 && lastSettledI===0 && y<=dests[0]+8 && !pinApproaching())return;
      if(dir>0 && lastSettledI>=n-1 && y>=dests[n-1]-2){
        if(y>=dests[n]-4)return;
        if(e.cancelable){e.preventDefault();e.stopPropagation();}
        if(sameGesture()){if(holdDest!=null)instantTo(holdDest);return;}
        markGesture();
        goStep(n);
        return;
      }
      if(e.cancelable){e.preventDefault();e.stopPropagation();}
      var now=performance.now();
      var continuing=holdDest!=null||movingTo!=null||(gestureUsed&&(now<coolUntil||now-lastGesture<220));
      lastGesture=now;
      if(continuing){
        if(holdDest!=null)instantTo(holdDest);
        else clampNow();
        return;
      }
      markGesture();
      if(y<dests[0]-2)goStep(0);
      else goStep(lastSettledI+dir);
    },{passive:false,capture:true});
    window.addEventListener('touchstart',function(e){
      if(html.hasAttribute('data-nosnap')||!e.touches||!e.touches.length){tActive=false;tLocked=false;return;}
      cacheIng();
      var y=yNow();
      tActive=inArm(y)||pinnedAt(y)||pinStuck()||pinApproaching();
      tLocked=false;
      tStartY=e.touches[0].clientY;
      tStartI=y<dests[0]-2?-1:lastSettledI;
    },{passive:true,capture:true});
    window.addEventListener('touchmove',function(e){
      if(!tActive||html.hasAttribute('data-nosnap'))return;
      if(!e.touches||!e.touches.length)return;
      var dy=tStartY-e.touches[0].clientY;
      if(tStartI<=0 && dy<0 && yNow()<=dests[0]+8 && !pinApproaching()){tActive=false;return;}
      if(tStartI>=n-1 && dy>0 && (yNow()>=dests[n-1]-2)){tActive=false;return;}
      if(Math.abs(dy)<8 && !tLocked)return;
      tLocked=true;
      if(e.cancelable){e.preventDefault();e.stopPropagation();}
    },{passive:false,capture:true});
    window.addEventListener('touchend',function(e){
      if(!tActive||html.hasAttribute('data-nosnap')){tActive=false;tLocked=false;return;}
      tActive=false;
      var cy=(e.changedTouches&&e.changedTouches[0])?e.changedTouches[0].clientY:tStartY;
      var dy=tStartY-cy;
      if(!tLocked && Math.abs(dy)<40){tLocked=false;return;}
      tLocked=false;
      if(sameGesture()){if(holdDest!=null)instantTo(holdDest);else if(tStartI>=0)goStep(tStartI,'instant');return;}
      if(Math.abs(dy)<40){if(tStartI>=0)goStep(tStartI);return;}
      markGesture();
      if(tStartI<0 && dy>0)goStep(0);
      else goStep((tStartI<0?0:tStartI)+(dy>0?1:-1));
    },{passive:true,capture:true});
    cacheIng();lastY=yNow();lastSettledI=stepAt(lastY);upd2();
  }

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
