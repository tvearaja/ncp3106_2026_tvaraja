// Guest dashboard map: the same three-sensor map as the admin Control Center (Pipe A, Pipe B, Main pipe).
// Reads the public drain list that dashboard.js already loads (window.flowguardDrains). Nothing private is read.
const SENSOR_COLOR={normal:'#0f8f6c',warning:'#b99a22',high_risk:'#c8742a',critical:'#c23b48',offline:'#596769',none:'#3b4749'};
const SLOTS=[
  {code:'PIPE-B',label:"Women's Club Street",kind:'level',sensor:'Ultrasonic ToF'},
  {code:'PIPE-A',label:'Leyte Street',kind:'level',sensor:'Ultrasonic ToF'},
  {code:'PIPE-MAIN',label:'Mindanao Avenue',kind:'flow',sensor:'Flow sensor'},
  {code:'PIPE-MID',label:'Mindanao Mid',kind:'level',sensor:'Ultrasonic ToF'}];
const ORDER=['critical','high_risk','warning','offline','normal'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hasNum=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
const clamp=v=>Math.max(0,Math.min(100,Number(v)));
const ago=v=>{if(!v)return '';const m=Math.round((Date.now()-new Date(v).getTime())/60000);return m<1?'Just now':m<60?`${m} min ago`:`${Math.round(m/60)} h ago`;};
function info(slot,drains){
  const CODES=SLOTS.map(x=>x.code),up=v=>String(v||'').toUpperCase(),list=drains.filter(d=>up(d.drain_code)===slot.code||(slot.code!=='PIPE-MID'&&up(d.pipe_code)===slot.code&&!CODES.includes(up(d.drain_code)))),key=slot.kind==='flow'?'flow_rate':'water_level';
  const alive=list.filter(d=>d.status!=='offline'),vals=alive.map(d=>d[key]).filter(hasNum).map(Number);
  const value=vals.length?(slot.kind==='flow'?vals.reduce((a,b)=>a+b,0)/vals.length:Math.max(...vals)):null;
  const status=!list.length?'none':vals.length?(ORDER.find(s=>alive.some(d=>d.status===s))||'normal'):'offline';
  const seen=list.map(d=>d.last_reading).filter(Boolean).sort().pop()||null;
  return {slot,live:vals.length>0,value,status,seen};
}
const stateText=s=>s.status==='none'?'NOT SET UP':s.live?'LIVE':'OFFLINE';
const valText=s=>s.live&&hasNum(s.value)?Math.round(clamp(s.value))+'%':'--';
function sensor(s,x,y,cx,cy,surfaceY){
  const col=SENSOR_COLOR[s.status],isFlow=s.slot.kind==='flow',cw=214,ch=88;
  const beam=!isFlow&&s.live?`<line class="cc-beam" x1="0" y1="15" x2="0" y2="${Math.max(18,surfaceY-y)}"/>`:'';
  return `<g class="cc-sensor ${s.live?'is-live':'is-off'}" transform="translate(${x} ${y})">${beam}${isFlow?'':'<circle class="cc-pulse" r="22"/>'}
  <rect class="cc-housing" x="-24" y="-13" width="48" height="28" rx="7"/><rect class="cc-lens" x="-10" y="9" width="20" height="6" rx="3"/><circle class="cc-led" cx="14" cy="-4" r="4" style="fill:${col}"/>
  <path class="cc-wave" d="M-12 -4h4l2-6 4 12 3-9 2 3h5" fill="none"/>${isFlow?`<line class="cc-stem" x1="0" y1="16" x2="0" y2="${cy}"/>`:''}
  <g transform="translate(${cx} ${cy})"><rect class="cc-call" width="${cw}" height="${ch}" rx="10"/><rect class="cc-call-bar" width="6" height="${ch}" rx="3" style="fill:${col}"/>
  <text class="cc-t-eye" x="18" y="21">${esc(s.slot.label.toUpperCase())} · ${esc(s.slot.sensor.toUpperCase())}</text>
  <text class="cc-t-val" x="18" y="58">${valText(s)}</text><text class="cc-t-sub" x="${18+valText(s).length*17+8}" y="57">${isFlow?'flow rate':'of pipe height'}</text>
  <circle cx="21" cy="77" r="4.5" style="fill:${col}"/><text class="cc-t-state" x="31" y="81" style="fill:${col}">${stateText(s)}</text><text class="cc-t-sub" x="${stateText(s).length*8+40}" y="81">${esc(ago(s.seen))}</text></g></g>`;
}
function svg(drains){
  const [b,a,m,mid]=SLOTS.map(s=>info(s,drains)),segH=158,fill=(s,x,bottom)=>{const v=s.live?clamp(s.value):0,h=segH*v/100;return {y:bottom-6-h,svg:`<rect class="cc-water" x="${x+10}" y="${(bottom-6-h).toFixed(1)}" width="124" height="${h.toFixed(1)}" style="fill:${SENSOR_COLOR[s.status]}"/>${h>0?`<rect class="cc-surface" x="${x+10}" y="${(bottom-6-h).toFixed(1)}" width="124" height="3" style="fill:${SENSOR_COLOR[s.status]}"/>`:''}`};};
  const midV=mid.live?clamp(mid.value):0,midH=124*midV/100,midY=342-midH,midSvg=midH>0?`<rect class="cc-water" x="432" y="${midY.toFixed(1)}" width="186" height="${midH.toFixed(1)}" style="fill:${SENSOR_COLOR[mid.status]};opacity:.55"/><rect class="cc-surface" x="432" y="${midY.toFixed(1)}" width="186" height="3" style="fill:${SENSOR_COLOR[mid.status]}"/>`:'',fb=fill(b,628,208),fa=fill(a,278,522),flowV=m.live?clamp(m.value):0,dur=(3.2-2.4*flowV/100).toFixed(2),idle=!m.live;
  return `<svg class="cc-svg" viewBox="0 0 1200 560" role="img" aria-label="FlowGuard drainage network with four sensors" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <defs><pattern id="gmGrid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#2a2b26" stroke-width="1"/></pattern></defs>
  <rect width="1200" height="560" class="cc-bg"/><rect width="1200" height="560" fill="url(#gmGrid)"/>
  <rect class="cc-body" x="278" y="208" width="144" height="314"/><rect class="cc-body" x="628" y="38" width="144" height="314"/><rect class="cc-body" x="72" y="208" width="1056" height="144"/>
  <rect class="cc-chan" x="288" y="300" width="124" height="216"/><rect class="cc-chan" x="638" y="48" width="124" height="252"/><rect class="cc-chan" x="82" y="218" width="1036" height="124"/>
  ${fa.svg}${fb.svg}<rect class="cc-water" x="82" y="270" width="1036" height="72" style="fill:${SENSOR_COLOR[m.status]};opacity:${idle?.35:.8}"/>
  ${midSvg}<line class="cc-flow ${idle?'is-idle':''}" x1="90" y1="306" x2="1110" y2="306" style="animation-duration:${dur}s"/><path class="cc-arrow" d="M1070 242l22 0m-8-8l8 8-8 8"/>
  <text class="cc-label" x="268" y="474" text-anchor="end">LEYTE STREET</text><text class="cc-caption" x="268" y="494" text-anchor="end">BOTTOM LEFT</text>
  <text class="cc-label" x="618" y="70" text-anchor="end">WOMEN'S CLUB STREET</text><text class="cc-caption" x="618" y="90" text-anchor="end">TOP RIGHT</text>
  <text class="cc-caption" x="82" y="196">INLET</text><text class="cc-label" x="1120" y="196" text-anchor="end">MINDANAO AVENUE</text><text class="cc-caption" x="1120" y="378" text-anchor="end">OUTLET</text>
  ${sensor(b,700,123,40,-44,fb.y)}${sensor(a,350,437,40,-44,fa.y)}${sensor(m,900,306,-107,70,0)}${sensor(mid,525,236,-107,-131,midY)}</svg>`;
}
let last='';
function paint(){
  const box=document.getElementById('guestMap');if(!box)return;
  const drains=window.flowguardDrains||[],sig=JSON.stringify(drains.map(d=>[d.drain_code,d.pipe_code,d.water_level,d.flow_rate,d.status,d.last_reading]));
  if(sig===last)return;last=sig;box.innerHTML=svg(drains);
}
function start(){
  const map=document.getElementById('drainMap');if(!map)return;
  const box=document.createElement('div');box.id='guestMap';box.className='cc-map';map.appendChild(box);document.body.classList.add('guest-3pipe');
  paint();setInterval(paint,1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
