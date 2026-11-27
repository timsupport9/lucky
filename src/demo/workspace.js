/* Demo implementation of the ExpertHub ecosystem workspace API. */
const { demo, nextId, currentDemoUser } = require('./_base');
const roles = {
  public:['learner','expert','admin','institution'],
  learner:['learner','admin'], expert:['expert','admin'],
  admin:['admin'], institution:['institution','admin']
};
const domains = new Set(Object.keys(roles));
function clean(body={}) {
  const title=String(body.title||'').trim().slice(0,220);
  if(!title) return {error:'A title is required'};
  const amount=body.amount===''||body.amount==null?null:Number(body.amount);
  if(amount!==null&&(!Number.isFinite(amount)||amount<0)) return {error:'Amount must be a valid non-negative number'};
  const due=body.due_date?String(body.due_date).slice(0,10):null;
  if(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due)) return {error:'Due date must use YYYY-MM-DD'};
  return {title,description:String(body.description||'').slice(0,10000),status:String(body.status||'open').slice(0,40),
    due_date:due,amount,currency:String(body.currency||'KES').toUpperCase().slice(0,3),
    payload:body.payload&&typeof body.payload==='object'?body.payload:{}};
}
function can(user,domain){return user&&(user.role==='admin'||(roles[domain]||[]).includes(user.role));}
function visible(r,u){return u.role==='admin'||r.owner_id===u.id||(u.role==='institution'&&r.institution_id&&r.institution_id===u.institution_id);}
module.exports=async function workspaceDemo(req,res,p){
  const user=currentDemoUser(req), method=req.method;
  let m;
  if((m=p.match(/^\/workspace\/([a-z]+)(?:\/(\d+))?$/))){
    const domain=m[1], id=m[2]?Number(m[2]):null;
    if(!domains.has(domain)) return res.status(404).json({error:'Unknown workspace domain'}),true;
    if(!user) return res.status(401).json({error:'Authentication required'}),true;
    if(!can(user,domain)) return res.status(403).json({error:'Forbidden'}),true;
    if(method==='GET'&&!id){
      let rows=demo.workspaceRecords.filter(r=>r.domain===domain&&visible(r,user));
      if(req.query.feature) rows=rows.filter(r=>r.feature===String(req.query.feature));
      if(req.query.q){const q=String(req.query.q).toLowerCase();rows=rows.filter(r=>(r.title+' '+r.description).toLowerCase().includes(q));}
      rows.sort((a,b)=>new Date(b.updated_at)-new Date(a.updated_at));
      const page=Math.max(1,Number(req.query.page||1)),limit=Math.min(100,Math.max(1,Number(req.query.limit||30)));
      return res.json({items:rows.slice((page-1)*limit,page*limit),total:rows.length,page,limit}),true;
    }
    if(method==='POST'&&!id){
      const feature=String(req.body.feature||'').trim().slice(0,100);
      if(!feature) return res.status(400).json({error:'Feature is required'}),true;
      const d=clean(req.body);if(d.error)return res.status(400).json({error:d.error}),true;
      const r={id:nextId('workspaceRecords'),domain,feature,owner_id:user.id,institution_id:user.institution_id||null,...d,created_at:new Date(),updated_at:new Date()};
      demo.workspaceRecords.push(r);demo.workspaceAudit.push({id:nextId('workspaceAudit'),actor_id:user.id,record_id:r.id,domain,action:'create',created_at:new Date()});
      return res.status(201).json({ok:true,id:r.id}),true;
    }
    const record=id&&demo.workspaceRecords.find(r=>r.id===id&&r.domain===domain);
    if(id&&!record)return res.status(404).json({error:'Record not found'}),true;
    if(id&&!visible(record,user))return res.status(403).json({error:'Forbidden'}),true;
    if(method==='PUT'&&id){
      const d=clean(req.body);if(d.error)return res.status(400).json({error:d.error}),true;
      Object.assign(record,d,{updated_at:new Date()});
      demo.workspaceAudit.push({id:nextId('workspaceAudit'),actor_id:user.id,record_id:id,domain,action:'update',created_at:new Date()});
      return res.json({ok:true}),true;
    }
    if(method==='DELETE'&&id){
      demo.workspaceRecords=demo.workspaceRecords.filter(r=>r!==record);
      demo.workspaceAudit.push({id:nextId('workspaceAudit'),actor_id:user.id,record_id:id,domain,action:'delete',created_at:new Date()});
      return res.json({ok:true}),true;
    }
  }
  return false;
};
