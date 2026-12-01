// Phone menu: a hamburger button in the top bar opens the sidebar as a slide-out drawer (screens under 992px).
(function(){
  var bar=document.querySelector('nav.navbar');
  var drawer=document.querySelector('.admin-sidebar')||document.querySelector('#map-section>.row>div:first-child');
  if(!bar||!drawer)return;
  drawer.classList.add('mnav-drawer');
  var holder=bar.querySelector('.container-fluid')||bar;
  var btn=document.createElement('button');
  btn.type='button';btn.className='mnav-btn';btn.setAttribute('aria-label','Open menu');btn.setAttribute('aria-expanded','false');
  btn.innerHTML='<i class="bi bi-list"></i>';
  holder.insertBefore(btn,holder.firstChild);
  var ov=document.createElement('div');ov.className='mnav-overlay';document.body.appendChild(ov);
  function set(open){document.body.classList.toggle('menu-open',open);btn.setAttribute('aria-expanded',open?'true':'false');btn.innerHTML=open?'<i class="bi bi-x-lg"></i>':'<i class="bi bi-list"></i>';}
  btn.addEventListener('click',function(){set(!document.body.classList.contains('menu-open'));});
  ov.addEventListener('click',function(){set(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')set(false);});
  window.addEventListener('resize',function(){if(window.innerWidth>=992)set(false);});
  drawer.addEventListener('click',function(e){if(e.target.closest('a,button.admin-nav-link,button.console-tab'))setTimeout(function(){set(false);},80);});
})();
