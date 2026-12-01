// FlowGuard opening animation. Plays once per browser session on the first FlowGuard page opened; "Skip" closes it.
(function(){
  try{if(sessionStorage.getItem('fg-intro-seen'))return;sessionStorage.setItem('fg-intro-seen','1');}catch(e){}
  const el=document.createElement('div');el.id='fgIntro';
  let drops='';
  for(let i=0;i<26;i++){
    const a=Math.random()*Math.PI*2,r=110+Math.random()*190,size=4+Math.random()*10;
    const kind=Math.random()<.65?'d':'c';
    drops+=`<span class="fi-drop ${kind}" style="width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;--dx:${(Math.cos(a)*r*1.5).toFixed(0)}px;--dy:${(Math.sin(a)*r).toFixed(0)}px;animation-delay:${(1.9+Math.random()*1.2).toFixed(2)}s"></span>`;
  }
  el.innerHTML=`${drops}<div class="fi-stage"><div class="fi-logowrap"><div class="fi-ring"></div><img class="fi-logo" src="assets/flowguard-logo-nobg.png" alt="FlowGuard"></div><div class="fi-tag">Drainage monitoring for safer streets</div><div class="fi-bar"><i></i></div><div class="fi-state">Loading dashboard</div></div><button class="fi-skip" type="button">Skip</button>`;
  document.body.appendChild(el);
  const state=el.querySelector('.fi-state');
  const close=()=>{el.classList.add('out');setTimeout(()=>el.remove(),900);};
  el.querySelector('.fi-skip').onclick=close;
  setTimeout(()=>{state.textContent='Ready';},4500);
  setTimeout(close,5300);
})();
