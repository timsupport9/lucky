/* ExpertHub Ecosystem Centres — additive workspace UI.
 * Uses the existing apiCall/auth state; does not replace any dashboard module.
 */
(function(){
 'use strict';
 if(window.ExpertHubEcosystem) return;
 const catalog={
  public:[
   ['Expert directory','Discover professionals by skill, country, language and availability.'],
   ['Course marketplace','Compare courses, previews, syllabuses and learning outcomes.'],
   ['Event discovery','Find professional and learning events.'],
   ['Resource library','Browse learning and professional resources.'],
   ['Institution directory','Explore verified institutional profiles.'],
   ['Opportunity marketplace','Discover jobs, internships, scholarships, grants and partnerships.'],
   ['Project marketplace','Find projects, tenders and collaboration opportunities.'],
   ['Knowledge centre','Organise guides, articles and public knowledge resources.'],
   ['Trust and safety','Report concerns and track platform trust policies.'],
   ['Public enquiries','Record enquiries and escalation requests.']
  ],
  learner:[
   ['Learning pathways','Plan courses, prerequisites and competency milestones.'],
   ['Study planner','Create study schedules, tasks and examination plans.'],
   ['Digital notebook','Keep structured notes and research references.'],
   ['Flashcards and revision','Track revision decks and practice activities.'],
   ['Question bank','Organise practice questions and topic-level revision.'],
   ['Examinations','Track examination plans and assessment attempts.'],
   ['Assignments','Track submissions, deadlines and feedback.'],
   ['Career profile','Maintain career interests and development plans.'],
   ['CV and portfolio','Organise CV versions, projects and portfolio evidence.'],
   ['Internship tracker','Track internship applications and follow-ups.'],
   ['Scholarship tracker','Track scholarship opportunities and applications.'],
   ['Personal goals','Set measurable personal growth goals.'],
   ['Habit tracker','Record habits and weekly progress.'],
   ['Reflection journal','Keep private reflection and learning entries.'],
   ['Study groups','Coordinate peer study sessions and group work.'],
   ['Community discussions','Record discussion topics and follow-up actions.'],
   ['Digital asset library','Organise personal learning files and resources.'],
   ['Subscriptions','Track learning subscriptions and renewals.'],
   ['Gift vouchers','Record voucher and coupon administration.'],
   ['Research workspace','Organise research questions, sources and milestones.'],
   ['AI learning assistant','Save learning prompts and AI-assisted study plans.']
  ],
  expert:[
   ['Business profile','Maintain business identity, services and professional positioning.'],
   ['Service catalogue','Manage service definitions and delivery terms.'],
   ['Service packages','Organise tiered offers and deliverables.'],
   ['Custom quotations','Prepare and track client quotations.'],
   ['Proposals','Track proposals, versions and client decisions.'],
   ['Contracts','Track service agreements, renewal dates and signatures.'],
   ['Invoices','Maintain invoice references, due dates and payment status.'],
   ['Client pipeline','Track prospective and active client relationships.'],
   ['Lead management','Record leads, sources and qualification status.'],
   ['Follow-up manager','Schedule client follow-ups and next actions.'],
   ['Business expenses','Record operating expenses and supporting notes.'],
   ['Tax records','Organise tax documents and reporting periods.'],
   ['Document centre','Track business documents and expiry dates.'],
   ['Team management','Record collaborators, roles and responsibilities.'],
   ['Consultation preparation','Prepare questionnaires, client files and session notes.'],
   ['Consultation summaries','Record post-session summaries and follow-up actions.'],
   ['Action plans','Track agreed client actions and due dates.'],
   ['Attendance','Record attendance and no-show follow-up.'],
   ['Availability schedules','Maintain availability rules and working patterns.'],
   ['Time off','Record holidays, leave and blocked dates.'],
   ['Calendar integrations','Track calendar connections and sync status.'],
   ['Waitlists','Manage waitlisted clients and preferred slots.'],
   ['Curriculum builder','Plan course modules, lessons and learning outcomes.'],
   ['Lesson sequencing','Organise lesson order and prerequisites.'],
   ['Question banks','Manage questions and assessment categories.'],
   ['Assignment grading','Track grading queues and feedback.'],
   ['Live classes','Organise live class sessions and attendance.'],
   ['Course versions','Track course revisions and release notes.'],
   ['Publishing approvals','Track course review and publishing decisions.'],
   ['Student reports','Prepare learner progress and performance reports.'],
   ['Revenue reports','Track revenue reporting periods and reconciliation.'],
   ['Professional development','Plan continuing professional development.'],
   ['Skills assessments','Track professional skills evidence and gaps.'],
   ['Certifications','Maintain certification records and renewal dates.'],
   ['Mentorship','Organise mentorship relationships and milestones.'],
   ['Peer collaboration','Track professional collaborations and shared work.'],
   ['Marketing campaigns','Plan campaigns, audiences and outcomes.']
  ],
  admin:[
   ['Platform operations','Track operational tasks and platform service ownership.'],
   ['User management','Record user administration cases and decisions.'],
   ['Expert verification','Track evidence review and verification decisions.'],
   ['Institution verification','Track institutional due diligence.'],
   ['Financial reconciliation','Record reconciliation exceptions and resolution.'],
   ['Refund management','Track refund review cases and decisions.'],
   ['Fraud monitoring','Record suspicious activity for investigation.'],
   ['Security centre','Track security findings and remediation.'],
   ['Audit centre','Record audit actions and evidence references.'],
   ['Incident centre','Track incidents, severity, owners and resolution.'],
   ['Feature management','Manage feature rollout and release approvals.'],
   ['Data governance','Track data retention, access and deletion requests.'],
   ['Backup centre','Track backup runs and restoration tests.'],
   ['API management','Manage API client and integration records.'],
   ['Workflow approvals','Track approvals and workflow steps.'],
   ['Compliance centre','Track policy obligations and compliance evidence.'],
   ['Marketing campaigns','Plan platform campaigns and performance reviews.'],
   ['Business intelligence','Record analysis requests and reporting actions.'],
   ['Moderation queue','Track content and conduct moderation cases.'],
   ['Trust and safety','Manage user safety reports and escalations.'],
   ['Integration monitoring','Track provider availability and integration incidents.']
  ],
  institution:[
   ['Admissions','Track applicant records and admission decisions.'],
   ['Alumni management','Maintain alumni engagement and follow-ups.'],
   ['Parent portal','Record parent communication and engagement cases.'],
   ['Accreditation','Track accreditation standards, evidence and renewal.'],
   ['Institutional research','Organise institutional research projects.'],
   ['Resource planning','Plan facilities, equipment and learning resources.'],
   ['Programme management','Manage programmes, delivery periods and outcomes.'],
   ['Cohort management','Track cohorts, enrolment and progression.'],
   ['Trainee management','Manage trainee records and lifecycle actions.'],
   ['Instructor management','Coordinate instructors and teaching assignments.'],
   ['Training budgets','Track programme budgets and expenditure.'],
   ['Skills gap analysis','Record skills gaps and development interventions.'],
   ['Succession planning','Track key roles and succession readiness.'],
   ['Wellness programmes','Plan wellness activities and referrals.'],
   ['Compliance records','Track institutional compliance evidence.'],
   ['Institutional reports','Organise report requests and submissions.'],
   ['Campus management','Track campus operations and resources.'],
   ['Institution branding','Manage branding requests and assets.'],
   ['SSO configuration','Track single sign-on configuration changes.'],
   ['Institution API keys','Maintain API credential inventory (never store secret values here).'],
   ['Institution webhooks','Track webhook endpoints and delivery health.']
  ]
 };
 const roleLabel={learner:'Learner',expert:'Expert',admin:'Admin',institution:'Institution'};
 const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const state={domain:'',feature:'',items:[],editing:null,search:'',busy:false};
 function role(){return (typeof currentUserRole!=='undefined'&&currentUserRole)||window.currentUserRole||(typeof currentUser!=='undefined'&&currentUser?.role)||window.currentUser?.role||'';}
 function availableDomains(){const r=role();return r==='admin'?['public','learner','expert','institution','admin']:r==='institution'?['public','institution']:r==='expert'?['public','expert']:r==='learner'?['public','learner']:[];}
 function api(path,method='GET',body){if(typeof window.apiCall!=='function')throw new Error('ExpertHub API client is not ready');return window.apiCall('/api/workspace'+path,method,body);}
 function mount(){
  if(document.getElementById('eh-ecosystem-launcher'))return;
  const btn=document.createElement('button');btn.id='eh-ecosystem-launcher';btn.type='button';btn.className='eh-eco-launcher';btn.innerHTML='<i class="fa-solid fa-layer-group" aria-hidden="true"></i><span>Workspace</span>';
  btn.addEventListener('click',open);document.body.appendChild(btn);
 }
 function open(){
  if(!role()){if(typeof window.showToast==='function')window.showToast('Please sign in to access your workspace.','info');return;}
  let panel=document.getElementById('eh-ecosystem-panel');
  if(!panel){panel=document.createElement('section');panel.id='eh-ecosystem-panel';panel.className='eh-eco-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','ExpertHub workspace');document.body.appendChild(panel);}
  const domains=availableDomains();state.domain=domains.includes(state.domain)?state.domain:domains[0];state.feature='';state.editing=null;state.search='';
  render();panel.classList.add('is-open');document.body.classList.add('eh-eco-open');
 }
 function close(){const p=document.getElementById('eh-ecosystem-panel');if(p)p.classList.remove('is-open');document.body.classList.remove('eh-eco-open');}
 function render(){
  const p=document.getElementById('eh-ecosystem-panel');if(!p)return;
  const domains=availableDomains(),features=catalog[state.domain]||[];
  const feature=features.find(x=>x[0]===state.feature);
  p.innerHTML=`<header class="eh-eco-head"><div><small>EXPERTHUB ECOSYSTEM</small><h2>Workspace centres</h2><p>${esc((typeof currentUser!=='undefined'&&currentUser?.name)||window.currentUser?.name||'Account')} · ${esc(roleLabel[role()]||role())}</p></div><button type="button" data-action="close" aria-label="Close workspace">×</button></header>
  <div class="eh-eco-body"><nav class="eh-eco-domains" aria-label="Workspace domains">${domains.map(d=>`<button type="button" data-domain="${d}" class="${state.domain===d?'active':''}">${esc(roleLabel[d]||d)} centres</button>`).join('')}</nav>
  <div class="eh-eco-content"><div class="eh-eco-intro"><h3>${esc(roleLabel[state.domain]||state.domain)} workspace</h3><p>Operational records are saved to your ExpertHub account. Existing booking, course, wallet and payment workflows remain in their dedicated modules.</p></div>
  <div class="eh-eco-grid">${features.map(([name,desc])=>`<button type="button" class="eh-eco-feature ${state.feature===name?'selected':''}" data-feature="${esc(name)}"><strong>${esc(name)}</strong><span>${esc(desc)}</span></button>`).join('')}</div>
  ${feature?`<section class="eh-eco-records"><div class="eh-eco-record-head"><div><h3>${esc(feature[0])}</h3><p>${esc(feature[1])}</p></div><button type="button" class="eh-eco-primary" data-action="new">＋ New record</button></div>
  <div class="eh-eco-search"><input type="search" id="eh-eco-search" placeholder="Search records…" value="${esc(state.search)}"><button type="button" data-action="search">Search</button></div>
  <div id="eh-eco-list" class="eh-eco-list"><p class="eh-eco-muted">Loading records…</p></div>
  <div id="eh-eco-form-wrap"></div></section>`:''}</div></div>`;
  p.querySelector('[data-action="close"]').addEventListener('click',close);
  p.querySelectorAll('[data-domain]').forEach(b=>b.addEventListener('click',()=>{state.domain=b.dataset.domain;state.feature='';state.items=[];render();}));
  p.querySelectorAll('[data-feature]').forEach(b=>b.addEventListener('click',()=>{state.feature=b.dataset.feature;state.editing=null;state.search='';render();load();}));
  const search=p.querySelector('[data-action="search"]');if(search)search.addEventListener('click',()=>{state.search=p.querySelector('#eh-eco-search').value;load();});
  const newBtn=p.querySelector('[data-action="new"]');if(newBtn)newBtn.addEventListener('click',()=>showForm());
  if(feature)load();
 }
 async function load(){
  const list=document.getElementById('eh-eco-list');if(!list)return;list.innerHTML='<p class="eh-eco-muted">Loading…</p>';
  try{
   const qs=new URLSearchParams({feature:state.feature, q:state.search,limit:'50'});
   const data=await api('/'+encodeURIComponent(state.domain)+'?'+qs.toString());
   state.items=data.items||[];list.innerHTML=state.items.length?state.items.map(item=>`<article class="eh-eco-record"><div><strong>${esc(item.title)}</strong><p>${esc(item.description||'')}</p><small>${esc(item.status||'open')}${item.due_date?' · Due '+esc(String(item.due_date).slice(0,10)):''}${item.amount!=null?' · '+esc(item.currency||'KES')+' '+esc(item.amount):''}</small></div><div class="eh-eco-record-actions"><button type="button" data-edit="${item.id}">Edit</button><button type="button" data-delete="${item.id}">Delete</button></div></article>`).join(''):'<p class="eh-eco-muted">No records yet. Create the first record for this centre.</p>';
   list.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>showForm(state.items.find(x=>String(x.id)===b.dataset.edit))));
   list.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',()=>removeRecord(b.dataset.delete)));
  }catch(e){list.innerHTML=`<p class="eh-eco-error">${esc(e.message||'Could not load records.')}</p><button type="button" data-action="retry">Retry</button>`;list.querySelector('[data-action="retry"]').addEventListener('click',load);}
 }
 function showForm(item=null){
  state.editing=item||null;const wrap=document.getElementById('eh-eco-form-wrap');if(!wrap)return;
  wrap.innerHTML=`<form class="eh-eco-form" id="eh-eco-form"><h4>${item?'Update':'Create'} ${esc(state.feature)}</h4>
  <label>Title<input name="title" required maxlength="220" value="${esc(item?.title||'')}"></label>
  <label>Description<textarea name="description" rows="3" maxlength="10000">${esc(item?.description||'')}</textarea></label>
  <div class="eh-eco-form-row"><label>Status<select name="status">${['open','in_progress','pending','approved','rejected','completed','on_hold','archived'].map(v=>`<option value="${v}" ${item?.status===v?'selected':''}>${v.replace('_',' ')}</option>`).join('')}</select></label><label>Due date<input type="date" name="due_date" value="${esc(item?.due_date?String(item.due_date).slice(0,10):'')}"></label></div>
  <div class="eh-eco-form-row"><label>Amount (optional)<input type="number" min="0" step="0.01" name="amount" value="${item?.amount??''}"></label><label>Currency<select name="currency">${['KES','USD','EUR','GBP','UGX','TZS','NGN','ZAR','GHS'].map(v=>`<option ${((item?.currency||'KES')===v)?'selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="eh-eco-form-actions"><button type="button" data-action="cancel-form">Cancel</button><button class="eh-eco-primary" type="submit">Save record</button></div></form>`;
  wrap.querySelector('[data-action="cancel-form"]').addEventListener('click',()=>wrap.innerHTML='');
  wrap.querySelector('form').addEventListener('submit',saveRecord);
 }
 async function saveRecord(ev){
  ev.preventDefault();const form=ev.currentTarget,fd=new FormData(form),body=Object.fromEntries(fd.entries());
  body.feature=state.feature;if(body.amount==='')body.amount=null;
  const submit=form.querySelector('[type="submit"]');submit.disabled=true;submit.textContent='Saving…';
  try{if(state.editing)await api('/'+state.domain+'/'+state.editing.id,'PUT',body);else await api('/'+state.domain,'POST',body);
   state.editing=null;document.getElementById('eh-eco-form-wrap').innerHTML='';await load();if(typeof window.showToast==='function')window.showToast('Workspace record saved.','success');
  }catch(e){if(typeof window.showToast==='function')window.showToast(e.message||'Could not save record.','error');submit.disabled=false;submit.textContent='Save record';}
 }
 async function removeRecord(id){
  if(!window.confirm('Delete this workspace record?'))return;
  try{await api('/'+state.domain+'/'+id,'DELETE');await load();if(typeof window.showToast==='function')window.showToast('Record deleted.','success');}
  catch(e){if(typeof window.showToast==='function')window.showToast(e.message||'Could not delete record.','error');}
 }
 function init(){
  const observer=new MutationObserver(()=>{if(role())mount();else{const b=document.getElementById('eh-ecosystem-launcher');if(b)b.remove();close();}});
  const root=document.getElementById('app-root');if(root)observer.observe(root,{childList:true,subtree:true});
  if(role())mount();
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  window.addEventListener('storage',e=>{if(e.key==='token'&&!e.newValue){const b=document.getElementById('eh-ecosystem-launcher');if(b)b.remove();close();}});
 }
 window.ExpertHubEcosystem={catalog,open,close,mount,load};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();