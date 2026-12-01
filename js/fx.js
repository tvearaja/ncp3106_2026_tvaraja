/* FlowGuard water effects: droplets follow the mouse, buttons splash on click. Remove the <script src="js/fx.js"> line to turn off. */
(function(){
  if(window.__fgFx)return;window.__fgFx=true;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100000';
  document.body.appendChild(cv);
  var cx=cv.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),P=[],R=[],running=false,lx=-99,ly=-99;
  function size(){cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;cx.setTransform(dpr,0,0,dpr,0,0);}size();addEventListener('resize',size);
  function drop(x,y,vx,vy,r,life){P.push({x:x,y:y,vx:vx,vy:vy,r:r,life:life,max:life});go();}
  function go(){if(!running){running=true;requestAnimationFrame(tick);}}
  function tick(){
    cx.clearRect(0,0,innerWidth,innerHeight);
    for(var i=R.length-1;i>=0;i--){var o=R[i];o.t++;if(o.t<=0)continue;var k=o.t/o.max;if(k>=1){R.splice(i,1);continue;}
      cx.beginPath();cx.arc(o.x,o.y,o.r*k+4,0,6.2832);cx.lineWidth=2.2*(1-k)+.4;cx.strokeStyle='rgba(140,200,255,'+(.85*(1-k))+')';cx.stroke();
      cx.beginPath();cx.arc(o.x,o.y,(o.r*k+4)*.62,0,6.2832);cx.lineWidth=1.2*(1-k);cx.strokeStyle='rgba(255,255,255,'+(.6*(1-k))+')';cx.stroke();}
    for(var j=P.length-1;j>=0;j--){var p=P[j];p.life--;if(p.life<=0){P.splice(j,1);continue;}
      p.vy+=.16;p.x+=p.vx;p.y+=p.vy;p.vx*=.985;var a=Math.min(1,p.life/p.max*1.6),ang=Math.atan2(p.vy,p.vx)-1.5708;
      cx.save();cx.translate(p.x,p.y);cx.rotate(ang);cx.globalAlpha=a;
      var g=cx.createRadialGradient(-p.r*.3,-p.r*.2,p.r*.1,0,0,p.r*1.4);g.addColorStop(0,'rgba(220,240,255,.95)');g.addColorStop(.55,'rgba(110,180,255,.85)');g.addColorStop(1,'rgba(50,110,230,.75)');
      cx.fillStyle=g;cx.beginPath();cx.moveTo(0,-p.r*1.9);cx.bezierCurveTo(p.r*1.1,-p.r*.5,p.r*1.1,p.r,0,p.r);cx.bezierCurveTo(-p.r*1.1,p.r,-p.r*1.1,-p.r*.5,0,-p.r*1.9);cx.fill();
      cx.lineWidth=.7;cx.strokeStyle='rgba(255,255,255,.55)';cx.stroke();cx.restore();}
    if(P.length||R.length)requestAnimationFrame(tick);else{running=false;cx.clearRect(0,0,innerWidth,innerHeight);}
  }
  addEventListener('pointermove',function(e){
    if(e.pointerType==='touch')return;
    var dx=e.clientX-lx,dy=e.clientY-ly;if(dx*dx+dy*dy<22*22)return;lx=e.clientX;ly=e.clientY;
    drop(e.clientX+(Math.random()-.5)*6,e.clientY+(Math.random()-.5)*6,(Math.random()-.5)*.8,-.4+Math.random()*.6,2+Math.random()*2.6,38+Math.random()*16);
  },{passive:true});
  addEventListener('pointerdown',function(e){
    var t=e.target&&e.target.closest&&e.target.closest('button,.btn,a,[role=button],.admin-nav-link,.console-tab,input[type=submit],.tc');if(!t)return;
    var x=e.clientX,y=e.clientY;R.push({x:x,y:y,r:46,t:0,max:26});R.push({x:x,y:y,r:26,t:-5,max:22});
    for(var i=0;i<14;i++){var a=Math.PI*(1+Math.random()),s=2.2+Math.random()*3.4;drop(x,y,Math.cos(a)*s*1.1,Math.sin(a)*s-1.2,2+Math.random()*3.2,34+Math.random()*18);}
    go();
  },{passive:true});
})();
