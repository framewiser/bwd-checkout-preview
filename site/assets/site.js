/* BWD preview, round 2: menu sheet, reveals, hero slides, counters, tabs, map on click, lightbox. No libraries, no scroll listeners that move layout. */
(function(){
  var d=document, html=d.documentElement, body=d.body;
  html.classList.remove('no-js');html.classList.add('js');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* menu sheet */
  var sheet=d.getElementById('bwn-sheet'), openBtn=d.querySelector('[data-menu-open]'), lastFocus=null;
  function focusables(){return sheet.querySelectorAll('a[href],button:not([disabled])');}
  var lockY=0;
  function lock(){lockY=window.scrollY||html.scrollTop||0;html.classList.add('bw-locked');body.classList.add('bw-lock');body.style.top=(-lockY)+'px';}
  function unlock(){if(!html.classList.contains('bw-locked'))return;var sb=html.style.scrollBehavior;html.style.scrollBehavior='auto';html.classList.remove('bw-locked');body.classList.remove('bw-lock');body.style.top='';window.scrollTo(0,lockY);html.style.scrollBehavior=sb;}
  function openMenu(){if(sheet.classList.contains('is-open'))return;lastFocus=d.activeElement;lock();sheet.classList.add('is-open');sheet.setAttribute('aria-hidden','false');sheet.removeAttribute('inert');openBtn.setAttribute('aria-expanded','true');setTimeout(function(){sheet.focus({preventScroll:true});},60);}
  function closeMenu(){sheet.classList.remove('is-open');sheet.setAttribute('aria-hidden','true');sheet.setAttribute('inert','');openBtn.setAttribute('aria-expanded','false');unlock();lastFocus&&lastFocus.focus&&lastFocus.focus({preventScroll:true});}
  if(sheet&&openBtn){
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

  /* home hero: crossfade cones and subtitle */
  var sl=d.querySelector('[data-slides]');
  if(sl){
    var imgs=sl.querySelectorAll('.bw-slides img'), subs=d.querySelectorAll('.bw-sub span'), dots=d.querySelectorAll('.bw-dots button'), cur=0, timer=null;
    var disc=sl.querySelector('.bw-disc'), tones=['#004476','#398a13','#e08bc8'];
    function go(i){cur=(i+imgs.length)%imgs.length;
      imgs.forEach(function(x,k){x.classList.toggle('on',k===cur);});
      subs.forEach(function(x,k){x.classList.toggle('on',k===cur);x.setAttribute('aria-hidden',k===cur?'false':'true');});
      dots.forEach(function(x,k){x.setAttribute('aria-current',k===cur?'true':'false');});
      if(disc) disc.style.background=tones[cur]||tones[0];}
    function play(){if(reduce)return;stop();timer=setInterval(function(){go(cur+1);},4800);}
    function stop(){if(timer)clearInterval(timer);timer=null;}
    dots.forEach(function(b,k){b.addEventListener('click',function(){go(k);play();});});
    d.addEventListener('visibilitychange',function(){d.hidden?stop():play();});
    go(0);play();
  }


  /* mixstack: IO-armed entrance, no scroll layout reads, no view() timeline */
  var stacks=d.querySelectorAll('.bw-mixstack');
  if(stacks.length){
    stacks.forEach(function(el){
      if(reduce){el.classList.add('is-in');return;}
      el.classList.add('bw-armed');
      if(!('IntersectionObserver' in window)){el.classList.add('is-in');return;}
      var mio=new IntersectionObserver(function(es){es.forEach(function(en){if(!en.isIntersecting)return;en.target.classList.add('is-in');mio.unobserve(en.target);});},{threshold:.25,rootMargin:'0px 0px -8% 0px'});
      mio.observe(el);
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

  /* ingredients stepper: pinned with position:sticky, point changes with scroll progress (passive, no hijack) */
  var track=d.querySelector('.bw-ingtrack');
  if(track&&!reduce){
    var items=track.querySelectorAll('.bw-ingitem'),dots=track.querySelectorAll('.bw-ingdots span'),curI=0,tk2=false;
    function setI(i){if(i===curI)return;curI=i;for(var k=0;k<items.length;k++){items[k].classList.toggle('on',k===i);if(dots[k])dots[k].classList.toggle('on',k===i);}}
    function upd2(){tk2=false;var r=track.getBoundingClientRect(),span=r.height-window.innerHeight;if(span<=0){return;}var p=Math.min(.999,Math.max(0,-r.top/span));setI(Math.floor(p*items.length));}
    window.addEventListener('scroll',function(){if(!tk2){tk2=true;requestAnimationFrame(upd2);}},{passive:true});
    window.addEventListener('resize',upd2,{passive:true});upd2();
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
