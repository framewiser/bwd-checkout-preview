/* BWD preview: menu sheet, reveal on scroll, anchors, gallery lightbox, sweet/savoury tabs, sticky CTA, map on click. No libraries. */
(function(){
  var d=document, html=d.documentElement, body=d.body;
  html.classList.add('js');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- mobile menu sheet ---- */
  var sheet=d.getElementById('bwn-sheet'), openBtn=d.querySelector('[data-menu-open]'), lastFocus=null;
  function focusables(){return sheet.querySelectorAll('a[href],button:not([disabled])');}
  function openMenu(){lastFocus=d.activeElement;sheet.classList.add('is-open');sheet.setAttribute('aria-hidden','false');openBtn.setAttribute('aria-expanded','true');body.classList.add('bw-lock');setTimeout(function(){var c=sheet.querySelector('[data-menu-close]');c&&c.focus();},50);}
  function closeMenu(){sheet.classList.remove('is-open');sheet.setAttribute('aria-hidden','true');openBtn.setAttribute('aria-expanded','false');body.classList.remove('bw-lock');lastFocus&&lastFocus.focus&&lastFocus.focus();}
  if(sheet&&openBtn){
    openBtn.addEventListener('click',openMenu);
    sheet.querySelectorAll('[data-menu-close]').forEach(function(b){b.addEventListener('click',closeMenu);});
    sheet.querySelectorAll('.bwn-nav a').forEach(function(a){a.addEventListener('click',function(){if(a.getAttribute('href').charAt(0)==='#')closeMenu();});});
    d.addEventListener('keydown',function(e){
      if(!sheet.classList.contains('is-open'))return;
      if(e.key==='Escape'){closeMenu();}
      if(e.key==='Tab'){var f=focusables(),first=f[0],last=f[f.length-1];
        if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus();}}
    });
    window.addEventListener('resize',function(){if(window.innerWidth>=1024&&sheet.classList.contains('is-open'))closeMenu();});
  }

  /* ---- compact header on scroll ---- */
  var hdr=d.querySelector('.bwn'), ticking=false;
  function onScroll(){ticking=false;var y=window.scrollY;hdr&&hdr.classList.toggle('is-compact',y>40);
    var st=d.querySelector('.bw-sticky');if(st){var hero=d.querySelector('.bw-hero');var end=d.getElementById('acheter');
      var show=hero&&y>hero.offsetHeight*0.8;if(end){var r=end.getBoundingClientRect();if(r.top<window.innerHeight&&r.bottom>0)show=false;}
      st.classList.toggle('show',!!show);body.classList.toggle('bw-has-sticky',!!show);}}
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(onScroll);}},{passive:true});onScroll();

  /* ---- reveal on scroll ---- */
  var rv=d.querySelectorAll('.rv,.bw-step');
  if('IntersectionObserver' in window&&!reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:.08});
    rv.forEach(function(el){io.observe(el);});
  } else rv.forEach(function(el){el.classList.add('in');});

  /* ---- section anchors: highlight current ---- */
  var links=d.querySelectorAll('.bw-anchors a');
  if(links.length&&'IntersectionObserver' in window){
    var map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a;});
    var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.classList.remove('is-on');});var a=map[e.target.id];if(a){a.classList.add('is-on');a.scrollIntoView({block:'nearest',inline:'center',behavior:reduce?'auto':'smooth'});}}});},{rootMargin:'-45% 0px -50% 0px'});
    Object.keys(map).forEach(function(id){var s=d.getElementById(id);s&&so.observe(s);});
  }

  /* ---- sweet / savoury tabs ---- */
  d.querySelectorAll('[role=tablist]').forEach(function(tl){
    var tabs=tl.querySelectorAll('[role=tab]');
    tabs.forEach(function(t,i){t.addEventListener('click',function(){
      tabs.forEach(function(x){x.setAttribute('aria-selected','false');x.tabIndex=-1;d.getElementById(x.getAttribute('aria-controls')).hidden=true;});
      t.setAttribute('aria-selected','true');t.tabIndex=0;d.getElementById(t.getAttribute('aria-controls')).hidden=false;});
      t.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){var n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];n.focus();n.click();}});
    });
  });

  /* ---- map on click (no Google cookies until asked) ---- */
  d.querySelectorAll('[data-map]').forEach(function(b){b.addEventListener('click',function(){
    var box=d.getElementById(b.getAttribute('aria-controls'));if(!box)return;
    if(!box.firstChild){var f=d.createElement('iframe');f.src='https://maps.google.com/maps?q='+encodeURIComponent(b.getAttribute('data-map'))+'&t=m&z=15&output=embed';f.loading='lazy';f.title=b.getAttribute('data-title')||'Map';f.referrerPolicy='no-referrer-when-downgrade';box.appendChild(f);}
    box.hidden=!box.hidden;b.setAttribute('aria-expanded',String(!box.hidden));
  });});

  /* ---- gallery lightbox ---- */
  var lb=d.getElementById('bw-lb');
  if(lb&&lb.showModal){
    var items=[].slice.call(d.querySelectorAll('.bw-gal button')), img=lb.querySelector('.bw-lb-img'), cap=lb.querySelector('.bw-lb-cap'), cnt=lb.querySelector('.bw-lb-count'), cur=0;
    function show(i){cur=(i+items.length)%items.length;var b=items[cur];img.src=b.getAttribute('data-full');img.alt=b.querySelector('img').alt;cap.textContent=b.querySelector('img').alt;cnt.textContent=(cur+1)+' / '+items.length;
      var n=new Image();n.src=items[(cur+1)%items.length].getAttribute('data-full');}
    items.forEach(function(b,i){b.addEventListener('click',function(){show(i);lb.showModal();body.classList.add('bw-lock');});});
    lb.querySelector('.bw-lb-prev').addEventListener('click',function(){show(cur-1);});
    lb.querySelector('.bw-lb-next').addEventListener('click',function(){show(cur+1);});
    lb.querySelector('.bw-lb-close').addEventListener('click',function(){lb.close();});
    lb.addEventListener('close',function(){body.classList.remove('bw-lock');items[cur]&&items[cur].focus();});
    lb.addEventListener('keydown',function(e){if(e.key==='ArrowRight')show(cur+1);if(e.key==='ArrowLeft')show(cur-1);});
    lb.addEventListener('click',function(e){if(e.target===lb||e.target.classList.contains('bw-lb-stage'))lb.close();});
    var sx=null;lb.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;},{passive:true});
    lb.addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)show(cur+(dx<0?1:-1));sx=null;});
  }
})();
