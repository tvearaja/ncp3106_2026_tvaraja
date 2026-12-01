import {config,isSupabaseConfigured,loadPublicDrains,loadThresholds} from './supabase.js';

const $ = (s) => document.querySelector(s);
const stateNames = {normal:'Normal',warning:'Warning',high_risk:'High risk',critical:'Critical',offline:'Offline'};
const stateIcons = {normal:'bi-check-circle',warning:'bi-exclamation-circle',high_risk:'bi-water',critical:'bi-exclamation-triangle-fill',offline:'bi-wifi-off'};
let currentDrains = [], criticalSignature = '', liveData = false, currentRainfall = 0;
let thresholds;
// Spread evenly over all four pipes so no two drain labels overlap (Pipe D used to hold 5 crowded markers).
const markerPositions = [[350,110],[350,420],[700,110],[700,280],[880,280],[170,280],[520,280],[1060,280],[350,500],[700,470],[350,195],[700,195],[350,350],[700,375],[260,280],[970,280]];

function timeLabel(date) { return new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'}).format(date); }
function escapeHtml(value='') { return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function reading(value){return value===null||value===undefined||!Number.isFinite(Number(value))?'--':Number(value).toFixed(0);}
function setSidebarStatus(name,value,note,state){const valueNode=$(`#sidebar${name}Value`),noteNode=$(`#sidebar${name}Note`);if(valueNode)valueNode.textContent=value;if(noteNode)noteNode.textContent=note;document.querySelectorAll(`#sidebar${name}Dot,#sidebar${name}DotDetail`).forEach(dot=>dot.dataset.state=state);}
function initWorkspaceControls(){
  const detail=$('#consoleDetail'),main=$('#top');
  document.querySelectorAll('[data-console-tab]').forEach(button=>button.addEventListener('click',()=>{const tab=button.dataset.consoleTab;document.querySelectorAll('[data-console-tab]').forEach(item=>item.classList.toggle('active',item===button));document.querySelectorAll('[data-console-pane]').forEach(pane=>pane.classList.toggle('active',pane.dataset.consolePane===tab));$('#consoleDetailTitle').textContent=tab==='system'?'System status':tab==='drains'?'Drain status':'Emergency contacts';detail.hidden=false;}));
  $('#closeConsoleDetail').addEventListener('click',()=>detail.hidden=true);detail.addEventListener('click',event=>{if(event.target===detail)detail.hidden=true;});
  $('#closeConsole').addEventListener('click',()=>{main.classList.add('console-collapsed');$('#reopenConsole').hidden=false;detail.hidden=true;});$('#reopenConsole').addEventListener('click',()=>{main.classList.remove('console-collapsed');$('#reopenConsole').hidden=true;});
  $('#closeNotices').addEventListener('click',()=>{$('#alerts-section').classList.add('is-dismissed');$('#reopenNotices').hidden=false;});$('#reopenNotices').addEventListener('click',()=>{$('#alerts-section').classList.remove('is-dismissed');$('#reopenNotices').hidden=true;});
  $('#closeWeather').addEventListener('click',()=>{$('#weatherWidget').classList.add('is-dismissed');$('#reopenWeather').hidden=false;});$('#reopenWeather').addEventListener('click',()=>{$('#weatherWidget').classList.remove('is-dismissed');$('#reopenWeather').hidden=true;});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')detail.hidden=true;});
  // Keep the 2D drawing below the floating map header so the header never covers pipe ends (White space).
  const mapHeader=document.querySelector('.hero-map-card>.card-header'),drainMap=$('#drainMap');
  if(mapHeader&&drainMap&&'ResizeObserver' in window){const fit=()=>{const overlay=getComputedStyle(mapHeader).position==='absolute';drainMap.style.setProperty('--map-header-h',overlay?`${mapHeader.offsetTop+mapHeader.offsetHeight+6}px`:'0px');};new ResizeObserver(fit).observe(mapHeader);new ResizeObserver(fit).observe(drainMap);fit();}
}
function initTheme() {
  const saved = localStorage.getItem('flowguard-theme') || 'light'; document.documentElement.dataset.bsTheme = saved;
  $('#themeToggle').innerHTML = saved === 'dark' ? '<i class="bi bi-sun"></i> Light mode' : '<i class="bi bi-moon-stars"></i> Dark mode';
  $('#themeToggle').addEventListener('click',()=>{const next=document.documentElement.dataset.bsTheme==='dark'?'light':'dark';document.documentElement.dataset.bsTheme=next;localStorage.setItem('flowguard-theme',next);$('#themeToggle').innerHTML=next==='dark'?'<i class="bi bi-sun"></i> Light mode':'<i class="bi bi-moon-stars"></i> Dark mode';});
}
function initMap() {
  $('#drainTabList').addEventListener('click',event=>{const row=event.target.closest('[data-console-drain-id]');if(!row)return;const drain=currentDrains.find(item=>String(item.id)===row.dataset.consoleDrainId);if(drain){$('#consoleDetail').hidden=true;showDrainDetails(drain);focusDrain(drain);}});
  $('#drainMap').addEventListener('click',event=>{const marker=event.target.closest('[data-drain-id]');if(marker){const drain=currentDrains.find(item=>item.id===marker.dataset.drainId);if(drain)showDrainDetails(drain);}});
  $('#drainMap').addEventListener('keydown',event=>{const marker=event.target.closest('[data-drain-id]');if(marker&&(event.key==='Enter'||event.key===' ')){event.preventDefault();const drain=currentDrains.find(item=>item.id===marker.dataset.drainId);if(drain)showDrainDetails(drain);}});
  document.addEventListener('flowguard:drain-selected',event=>{const drain=currentDrains.find(item=>String(item.id)===String(event.detail?.id));if(drain)showDrainDetails(drain);});
  window.flowguardDashboardReady=true;
}
function showDrainDetails(drain){$('#drainDetailsTitle').textContent=`${drain.drain_code} · ${drain.location}`;$('#drainDetailsBody').innerHTML=`<dl class="profile-details"><div><dt>Status</dt><dd>${stateNames[drain.status]}</dd></div><div><dt>Water level</dt><dd>${reading(drain.water_level)}%</dd></div><div><dt>Flow rate</dt><dd>${reading(drain.flow_rate)}%</dd></div><div><dt>Debris</dt><dd>${escapeHtml(drain.debris_status||'unknown')}</dd></div><div><dt>Last reading</dt><dd>${drain.last_reading?new Date(drain.last_reading).toLocaleString():'Unavailable'}</dd></div></dl>`;bootstrap.Modal.getOrCreateInstance($('#drainDetailsModal')).show();}
function focusDrain(drain){const marker=$(`[data-drain-id="${CSS.escape(String(drain.id))}"]`);if(marker){marker.classList.add('drain-marker-focus');setTimeout(()=>marker.classList.remove('drain-marker-focus'),2200);const view=$('#pipeSvgFallback');if(view&&view.scrollWidth>view.clientWidth+4){const m=marker.getBoundingClientRect(),v=view.getBoundingClientRect();view.scrollTo({left:view.scrollLeft+m.left+m.width/2-v.left-v.width/2,behavior:'smooth'});}}window.flowguardPipe3D?.focusDrain(drain.id);}
// On narrow phones the 2D schematic scrolls sideways; start it centred on the network.
function centerPipeSchematic(){const view=$('#pipeSvgFallback');if(view&&!view.dataset.centered&&view.scrollWidth>view.clientWidth+4){view.scrollLeft=(view.scrollWidth-view.clientWidth)/2;view.dataset.centered='1';}}
function renderStatusCards(drains) {
  const counts={normal:0,warning:0,high_risk:0,critical:0,offline:0}; drains.forEach(d=>counts[d.status]=(counts[d.status]||0)+1);
  const cards=[['normal','Normal','bi-check-lg'],['warning','Warning','bi-exclamation'],['high_risk','High risk','bi-water'],['critical','Critical','bi-exclamation-triangle'],['offline','Offline','bi-wifi-off']];
  $('#statusCards').innerHTML=cards.map(([key,label,icon])=>`<div class="col"><div class="summary-card state-${key.replace('_','-')}"><span class="summary-icon"><i class="bi ${icon}"></i></span><div><strong>${counts[key]||0}</strong><small>${label}</small></div></div></div>`).join('');
  $('#drainTotal').textContent=drains.length;
  for(const key of ['normal','critical','offline']){const node=$(`#drain${key[0].toUpperCase()+key.slice(1)}Count`);if(node)node.textContent=counts[key]||0;}const warningCount=$('#drainWarningCount');if(warningCount)warningCount.textContent=(counts.warning||0)+(counts.high_risk||0);
  const drainList=$('#drainTabList');if(drainList)drainList.innerHTML=drains.map(d=>`<button type="button" class="drain-console-row" data-console-drain-id="${escapeHtml(d.id)}"><span class="status-light" data-state="${escapeHtml(d.status==='high_risk'?'critical':d.status)}"></span><span><strong>${escapeHtml(d.drain_code)} · ${escapeHtml(stateNames[d.status]||'Unknown')}</strong><small>${escapeHtml(d.location||'Location unavailable')}</small></span><em>Water ${reading(d.water_level)}%<br>Flow ${reading(d.flow_rate)}%</em></button>`).join('')||'<p class="text-secondary small">No drain readings available.</p>';
  const heroTotal=$('#drainTotalHero'); if(heroTotal)heroTotal.textContent=drains.length;
  const critical=drains.filter(d=>d.status==='critical').length, high=drains.some(d=>['critical','high_risk'].includes(d.status)), abnormal=drains.some(d=>d.status==='warning');
  
  $('#footerDataStatus').textContent=liveData?'Live Supabase data':'Sample data'; $('#demoNotice').classList.toggle('d-none',liveData);
  let risk='LOW',desc='No critical conditions reported.',width='18%',color='#4eaa6a';
  const heavyRain=currentRainfall>=(thresholds?.weatherHeavyRainMm??5);
  if(critical){risk='CRITICAL';desc='Critical drainage condition detected.';width='100%';color='#d34552'} else if(heavyRain&&high){risk='HIGH';desc='Elevated rainfall and abnormal drain readings need closer monitoring.';width='76%';color='#ed8a39'} else if(high){risk='HIGH';desc='Water or flow conditions need attention.';width='76%';color='#ed8a39'} else if(abnormal){risk='MODERATE';desc='Some abnormal readings need attention.';width='48%';color='#e3bd4d'}
  const systemState=risk==='CRITICAL'||risk==='HIGH'?'critical':risk==='MODERATE'?'warning':'normal';
  const attention=critical?'critical':high?'critical':abnormal||counts.offline?'warning':'normal';
  setSidebarStatus('System',`${risk[0]}${risk.slice(1).toLowerCase()}`,desc,systemState);
  const networkDot=$('#sidebarNetworkDotDetail');if(networkDot)networkDot.dataset.state=liveData?'normal':'warning';$('#networkStatusValue').textContent=liveData?'Connected':'DEMO MODE';$('#networkStatusNote').textContent=liveData?'Live monitoring feed connected':'Showing sample monitoring data';
  setSidebarStatus('Server',liveData?'Online':'Demo mode',liveData?'Monitoring service responded':'Sample readings are active',liveData?'normal':'warning');
  setSidebarStatus('Database',isSupabaseConfigured?(liveData?'Connected':'Unavailable'):'Not configured',isSupabaseConfigured?(liveData?'Supabase is responding':'Check the Supabase connection'):'Set the Supabase URL and public key',isSupabaseConfigured?(liveData?'normal':'critical'):'warning');
  setSidebarStatus('Drain',`${counts.normal||0} normal / ${drains.length} total`,`${counts.critical||0} critical · ${counts.offline||0} offline`,attention);
  $('#riskLabel').textContent=`${risk[0]}${risk.slice(1).toLowerCase()} monitoring`;$('#riskDescription').textContent=desc;$('#riskMeterFill').style.width=width;$('#riskMeterFill').style.background=color;
  const heroRisk=$('#heroRiskState'); if(heroRisk)heroRisk.textContent=`${risk[0]}${risk.slice(1).toLowerCase()} monitoring`;
  $('#riskContext').querySelector('small').textContent=critical?'Critical drain reading detected; check affected locations.':heavyRain&&high?'Elevated rainfall plus abnormal drain readings: higher monitoring attention.':high?'Drain conditions require closer attention.':abnormal?'At least one abnormal reading; continue monitoring.':'No critical drain readings reported.';
  renderRiskBanner(risk,drains);
  renderAlerts(drains);
}
// One banner that always shows the overall level (Clear hierarchy, Von Restorff, color meaning: green/yellow/orange/red).
let riskBannerSignature='';
function renderRiskBanner(level,drains){
  const banner=$('#riskBanner');if(!banner)return;
  const of=status=>drains.filter(d=>d.status===status);
  const affected=level==='CRITICAL'?of('critical'):level==='HIGH'?[...of('critical'),...of('high_risk')]:level==='MODERATE'?of('warning'):[];
  const offline=of('offline').length;
  const names=affected.slice(0,2).map(d=>`${d.drain_code} ${d.location||''}`.trim()).join(', ')+(affected.length>2?` +${affected.length-2} more`:'');
  const count=n=>`${n} drain${n===1?'':'s'}`;
  const detail=level==='UNAVAILABLE'?'Latest drain readings could not be loaded. Check the connection.':level==='CRITICAL'?`${count(affected.length)} critical: ${names}`:level==='HIGH'?`${count(affected.length)} at high risk: ${names}`:level==='MODERATE'?`${count(affected.length)} need${affected.length===1?'s':''} attention: ${names}`:'All reporting drains are within normal levels';
  const text=detail+(offline&&level!=='UNAVAILABLE'?` · ${offline} offline`:'');
  const labels={LOW:'Low risk',MODERATE:'Moderate',HIGH:'High risk',CRITICAL:'Critical',UNAVAILABLE:'Unavailable'};
  const icons={LOW:'bi-check-circle-fill',MODERATE:'bi-exclamation-circle-fill',HIGH:'bi-exclamation-triangle-fill',CRITICAL:'bi-exclamation-octagon-fill',UNAVAILABLE:'bi-wifi-off'};
  const signature=[level,text,liveData].join('|');if(signature===riskBannerSignature)return;riskBannerSignature=signature;
  banner.dataset.level=level.toLowerCase();
  banner.querySelector('.risk-banner-icon').innerHTML=`<i class="bi ${icons[level]||'bi-activity'}"></i>`;
  $('#riskBannerLevel').textContent=labels[level]||level;
  $('#riskBannerDetail').textContent=text;
  $('#riskBannerDemo').hidden=liveData||level==='UNAVAILABLE';
  const action=$('#riskBannerAction');action.hidden=!affected.length;
  action.querySelector('span').textContent=affected.length>1?'View affected drains':'View on map';
  action.onclick=()=>{if(matchMedia('(max-width: 991.98px)').matches)$('#map-section').scrollIntoView({behavior:'smooth',block:'start'});focusDrain(affected[0]);};
}
async function renderAlerts(drains) {
  const notices=drains.filter(d=>['critical','high_risk','warning','offline'].includes(d.status)).sort((a,b)=>['critical','high_risk','warning','offline'].indexOf(a.status)-['critical','high_risk','warning','offline'].indexOf(b.status));
  let publicAlerts=[];
  if(isSupabaseConfigured){try{const client=await (await import('./supabase.js')).getSupabase();const {data,error}=await client.from('alerts').select('id,alert_type,message,created_at,drain_id').eq('is_public',true).in('status',['active','acknowledged']).order('created_at',{ascending:false}).limit(6);if(error)throw error;publicAlerts=data||[];}catch(error){console.warn('Public alerts are temporarily unavailable',error);}}
  // The badge counts exactly what the list shows, with a colored breakdown (Consistency, Miller's Law).
  const total=notices.length+publicAlerts.length,byStatus={};notices.forEach(d=>byStatus[d.status]=(byStatus[d.status]||0)+1);
  const badge=$('#alertCount');badge.textContent=`${total} notice${total===1?'':'s'}`;badge.dataset.level=byStatus.critical?'critical':byStatus.high_risk?'high':total?'warning':'none';
  const chips=[['critical','critical'],['high_risk','high risk'],['warning','warning'],['offline','offline']].filter(([key])=>byStatus[key]).map(([key,label])=>`<span class="alert-chip ${key}">${byStatus[key]} ${label}</span>`);
  if(publicAlerts.length)chips.push(`<span class="alert-chip public">${publicAlerts.length} public alert${publicAlerts.length===1?'':'s'}</span>`);
  const breakdown=$('#alertBreakdown');if(breakdown)breakdown.innerHTML=chips.join('');
  const reopenCount=$('#noticeReopenCount');if(reopenCount)reopenCount.textContent=total>9?'9+':String(total);
  const sensorMarkup=notices.map(d=>`<div class="list-group-item"><div class="alert-item ${d.status==='warning'?'warning':''}"><span class="alert-symbol"><i class="bi ${stateIcons[d.status]}"></i></span><div><strong>${escapeHtml(d.drain_code)} · ${stateNames[d.status]}</strong><small>${escapeHtml(d.location||'Location unavailable')} · ${d.last_reading?timeLabel(new Date(d.last_reading)):'No timestamp'}</small><p>${d.status==='offline'?'No recent reading received.':`Water ${reading(d.water_level)}% · Flow ${reading(d.flow_rate)}%`}</p></div></div></div>`).join('');
  // Logged-out visitors cannot read the drains table, so drain codes come from the public drain list already loaded.
  const storedMarkup=publicAlerts.map(a=>`<div class="list-group-item"><div class="alert-item"><span class="alert-symbol"><i class="bi bi-megaphone-fill"></i></span><div><strong>${escapeHtml(a.alert_type)}</strong><small>${escapeHtml(drains.find(d=>String(d.id)===String(a.drain_id))?.drain_code||'Public alert')} · ${timeLabel(new Date(a.created_at))}</small><p>${escapeHtml(a.message)}</p></div></div></div>`).join('');
  $('#alertList').innerHTML=sensorMarkup+storedMarkup||'<div class="empty-alerts"><i class="bi bi-check-circle me-1"></i>No active public drain alerts.</div>';
}
function renderMap(drains) {
  const layer=$('#drainMarkers');layer.innerHTML=drains.map((d,index)=>{const [x,y]=markerPositions[index%markerPositions.length],label=`${d.drain_code} · ${stateNames[d.status]} · Water ${reading(d.water_level)}% · Flow ${reading(d.flow_rate)}%`;return `<g class="pipe-drain-marker status-${d.status.replace('_','-')}" data-drain-id="${escapeHtml(d.id)}" role="button" tabindex="0" aria-label="${escapeHtml(label)}" transform="translate(${x} ${y})"><circle class="marker-halo" r="20"/><circle class="marker-core" r="11"/><text class="marker-code" x="17" y="5">${escapeHtml(d.drain_code)}</text></g>`;}).join('');
  window.flowguardPipe3D?.setDrains(drains);
  centerPipeSchematic();
}
function buildCriticalContacts(){return `<div class="critical-contacts"><strong>Emergency contacts</strong>${[...document.querySelectorAll('.console-contact-link')].map(link=>{const name=link.querySelector('strong')?.textContent||'Local response';const number=link.querySelector('b')?.textContent||'Not set';const href=link.getAttribute('href');return `<a ${href?`href="${escapeHtml(href)}"`:''}><span>${escapeHtml(name)}</span><b>${escapeHtml(number)}</b></a>`}).join('')}</div>`;}
function showCriticalAlert(drains) {
  const critical=drains.filter(d=>d.status==='critical');if(!critical.length){criticalSignature='';return;}
  const signature=critical.map(d=>d.id).sort().join('|');if(signature===criticalSignature)return;criticalSignature=signature;
  const demo=!liveData,all=critical.length===drains.length;
  $('#criticalKicker').textContent=demo?'DEMO DATA · CRITICAL READING':all?'SYSTEM-WIDE CRITICAL CONDITION':'CRITICAL DRAIN ALERT';
  $('#criticalTitle').innerHTML=demo?'Demo data reports a critical drain':'<span class="ev-sub">Unsafe conditions</span><span class="ev-main">Evacuate immediately</span>';
  const street=s=>(window.flowguardStreet?window.flowguardStreet(s||''):String(s||'')),streetLabel=d=>{const code=street(d.drain_code),loc=street(d.location);return loc.toLowerCase().startsWith(code.toLowerCase())?loc:`${code} · ${loc}`;};
  const row=critical.map(d=>`<div class="critical-drain-row"><strong>${escapeHtml(streetLabel(d))}</strong><small>Water ${reading(d.water_level)}% · Flow ${reading(d.flow_rate)}% · Debris ${escapeHtml(d.debris_status||'unknown')}</small></div>`).join('');
  $('#criticalModal .safety-copy').innerHTML=demo?'<i class="bi bi-info-circle-fill me-1"></i>Sample data cannot confirm real-world safety. Check local conditions and authorities.':'<i class="bi bi-exclamation-triangle-fill me-1"></i>Do not stay in the affected area. Evacuate immediately and follow local authority guidance.';
  $('#criticalBody').innerHTML=demo?`<p>This is sample data, not a live safety report. The demonstration network includes ${critical.length} critical drain${critical.length===1?'':'s'}.</p>${row}${buildCriticalContacts()}`:`<p><strong>Do not remain in the affected area. Evacuate immediately to safer, higher ground and follow local authority instructions.</strong></p>${row}${buildCriticalContacts()}`;
  $('#viewCriticalMap').innerHTML=`<i class="bi bi-geo-alt me-1"></i>${critical.length>1?'View affected areas':'View on map'}`;$('#viewCriticalMap').onclick=()=>{bootstrap.Modal.getOrCreateInstance($('#criticalModal')).hide();if(matchMedia('(max-width: 991.98px)').matches)$('#map-section').scrollIntoView({behavior:'smooth',block:'start'});focusDrain(critical[0]);};
  bootstrap.Modal.getOrCreateInstance($('#criticalModal')).show();
}
async function refreshDrains() {
  $('#refreshIcon').classList.add('spin');$('#dataError').classList.add('d-none');
  try{thresholds ||= await loadThresholds();const result=await loadPublicDrains(thresholds);liveData=result.live;currentDrains=result.drains;window.flowguardDrains=currentDrains;renderStatusCards(currentDrains);renderMap(currentDrains);$('#lastUpdate').textContent=timeLabel(new Date());showCriticalAlert(currentDrains);}
  catch(error){console.error('FlowGuard monitoring fetch failed',error);$('#dataError')?.classList.remove('d-none');$('#networkStatusValue').textContent='Unavailable';$('#networkStatusNote').textContent='Latest readings could not be retrieved';const networkDot=$('#sidebarNetworkDotDetail');if(networkDot)networkDot.dataset.state='critical';setSidebarStatus('System','Unavailable','Monitoring data could not be loaded','critical');setSidebarStatus('Server','Unavailable','Could not reach monitoring service','critical');setSidebarStatus('Database',isSupabaseConfigured?'Unavailable':'Not configured',isSupabaseConfigured?'Check the Supabase connection':'Set the Supabase URL and public key',isSupabaseConfigured?'critical':'warning');const footer=$('#footerDataStatus');if(footer)footer.textContent='Unavailable';liveData=false;renderRiskBanner('UNAVAILABLE',[]);}
  finally{$('#refreshIcon').classList.remove('spin');}
}
const weatherDescriptions={0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',45:'Foggy',48:'Rime fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',71:'Light snow',80:'Rain showers',81:'Rain showers',82:'Heavy showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm with hail'};
function describeWeather(code){return weatherDescriptions[code]||'Current conditions';}
async function loadWeather(){
  const lat=Number(config.weatherLatitude??14.5995),lon=Number(config.weatherLongitude??120.9842),location=config.weatherLocation||'Manila, Philippines';$('#weatherLocation').textContent=location;
  try{const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&hourly=precipitation_probability&daily=weather_code,temperature_2m_max,precipitation_probability_max&forecast_days=3&timezone=auto`;
    const response=await fetch(url);if(!response.ok)throw Error(`Weather API returned ${response.status}`);const data=await response.json(),current=data.current;currentRainfall=Number(current.rain??current.precipitation??0);
    $('#floatingWeatherLocation').textContent=location;$('#floatingTemperature').textContent=`${Math.round(current.temperature_2m)}°`;$('#floatingWeatherCondition').textContent=describeWeather(current.weather_code);$('#floatingRainfall').textContent=`${Number(current.rain??current.precipitation??0).toFixed(1)} mm`;$('#floatingWind').textContent=`${Math.round(current.wind_speed_10m)} km/h`;$('#floatingWeatherUpdated').textContent=`Updated ${timeLabel(new Date(current.time))} · Open-Meteo`;$('#temperature').textContent=`${Math.round(current.temperature_2m)}°`;$('#weatherCondition').textContent=describeWeather(current.weather_code);$('#rainfall').textContent=`${Number(current.rain??current.precipitation??0).toFixed(1)} mm`;$('#windSpeed').textContent=`${Math.round(current.wind_speed_10m)} km/h`;$('#weatherUpdated').textContent=`Updated ${timeLabel(new Date(current.time))} · Open-Meteo`;
    const days=data.daily;$('#forecastStrip').innerHTML=days.time.map((day,i)=>`<div class="forecast-day"><span>${i===0?'Today':i===1?'Tomorrow':new Intl.DateTimeFormat(undefined,{weekday:'short'}).format(new Date(`${day}T12:00:00`))}</span><i class="bi ${Number(days.precipitation_probability_max[i])>50?'bi-cloud-rain':'bi-cloud-sun'}"></i><strong>${Math.round(days.temperature_2m_max[i])}°</strong><small>Rain ${days.precipitation_probability_max[i]}%</small></div>`).join('');
    if(current.rain>=5){$('#riskContext').querySelector('small').textContent='Rain is elevated; compare with current drain readings.';}
  }catch(error){console.warn('FlowGuard weather unavailable',error);currentRainfall=0;$('#floatingTemperature').textContent='--°';$('#floatingWeatherCondition').textContent='Weather data temporarily unavailable';$('#floatingRainfall').textContent='-- mm';$('#floatingWind').textContent='-- km/h';$('#floatingWeatherUpdated').textContent='Weather data temporarily unavailable';$('#temperature').textContent='--°';$('#weatherCondition').textContent='Weather data temporarily unavailable.';$('#rainfall').textContent='-- mm';$('#windSpeed').textContent='-- km/h';$('#weatherUpdated').textContent='Weather data temporarily unavailable.';}
}
async function loadEmergencyContacts(){if(!isSupabaseConfigured)return;try{const {getSupabase}=await import('./supabase.js');const client=await getSupabase();const {data,error}=await client.from('system_settings').select('setting_name,setting_value').in('setting_name',['emergency_police','emergency_medical','emergency_fire','emergency_barangay']);if(error)throw error;const values=Object.fromEntries((data||[]).map(x=>[x.setting_name,x.setting_value]));const mapping={emergency_police:'Police',emergency_medical:'Medical',emergency_fire:'Fire & rescue',emergency_barangay:'Barangay Tanod'};for(const [key,label] of Object.entries(mapping)){const number=String(values[key]||'').trim(),phone=number.replace(/[^+\d]/g,'');document.querySelectorAll(`[data-emergency="${key}"]`).forEach(link=>{const display=link.querySelector('b');if(number){link.href=`tel:${phone}`;if(display)display.textContent=number;}else if(key==='emergency_barangay'){link.removeAttribute('href');if(display)display.textContent='Not set';}});const modalLink=[...document.querySelectorAll('.contact-list a')].find(a=>a.querySelector('strong')?.textContent===label||a.querySelector('strong')?.textContent===label.replace(' & rescue',''));if(modalLink){if(number){modalLink.href=`tel:${phone}`;modalLink.querySelector('b').textContent=number;}else if(key==='emergency_barangay'){modalLink.removeAttribute('href');modalLink.querySelector('b').textContent='Not set';}}}}catch(error){console.warn('Emergency contacts are using their default display values',error);}}
initTheme();initMap();initWorkspaceControls();loadWeather();loadEmergencyContacts();refreshDrains();setInterval(refreshDrains,15000);setInterval(loadWeather,10*60*1000);
