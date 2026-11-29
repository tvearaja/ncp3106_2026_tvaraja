// Keeps signed-in staff recognised on the public dashboard: swaps Login/Register for a link back to the workspace.
import {getSupabase,isSupabaseConfigured} from './supabase.js';
(async()=>{
  if(!isSupabaseConfigured)return;
  try{
    const sb=await getSupabase();
    const {data:{session}}=await sb.auth.getSession();
    if(!session)return;
    const {data:profile}=await sb.from('profiles').select('full_name,status').eq('id',session.user.id).maybeSingle();
    if(!profile||profile.status!=='approved')return;
    const actions=document.querySelector('.nav-actions');
    if(!actions)return;
    actions.querySelectorAll('a[href="login.html"],a[href="register.html"]').forEach(a=>a.remove());
    const hi=document.createElement('span');
    hi.className='d-none d-md-inline';
    hi.style.cssText='margin-left:14px;padding-left:16px;border-left:1.5px solid rgba(37,52,58,.3);font-size:.98rem;color:var(--muted,#657077);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto';
    const nm=(profile.full_name||'').trim()||session.user.email;
    hi.innerHTML='Hi, <strong style="color:var(--heading,#25343a);font-family:\'Space Grotesk\',\'DM Sans\',sans-serif"></strong>';
    hi.querySelector('strong').textContent=nm;
    actions.style.flexShrink='0';
    const open=document.createElement('a');
    open.className='btn btn-primary btn-sm';
    open.href='portal.html';
    open.innerHTML='<i class="bi bi-speedometer2 me-1"></i>Workspace';
    actions.before(hi);actions.append(open);
    const bar=document.createElement('div');
    bar.setAttribute('role','status');
    bar.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2000;display:flex;align-items:center;gap:12px;padding:8px 10px 8px 16px;border:1.5px solid var(--border,#25343a);border-radius:999px;background:var(--surface,#fff);color:var(--text,#25343a);box-shadow:3px 3px 0 rgba(37,52,58,.25);font:600 .82rem "DM Sans",Arial,sans-serif;max-width:calc(100vw - 24px)';
    bar.innerHTML='<span><i class="bi bi-eye me-1"></i>Public view<span class="fg-long">: you are viewing the public dashboard and are still signed in.</span></span><a class="btn btn-primary btn-sm" href="portal.html" style="white-space:nowrap"><i class="bi bi-arrow-left me-1"></i>Return to workspace</a>';
    const st=document.createElement('style');
    st.textContent='@media(max-width:575px){.fg-public-bar{left:10px!important;right:10px!important;bottom:98px!important;transform:none!important;max-width:none!important;border-radius:14px!important;padding:6px 8px 6px 12px!important;font-size:.72rem!important;justify-content:space-between}.fg-public-bar .fg-long{display:none}.fg-public-bar .btn{font-size:.72rem}}';
    bar.className='fg-public-bar';
    document.head.append(st);
    document.body.append(bar);
  }catch{/* stay in guest mode */}
})();
