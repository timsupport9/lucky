/* ExpertHub ecosystem workspace API: role-scoped records for new centres.
 * Existing domain APIs remain authoritative for bookings, wallet, learning progress and payments.
 * This workspace stores operational records (quotes, proposals, contracts, goals, tasks, etc.).
 */
const express = require('express');
const { auth, asyncH } = require('../lib/helpers');
const { poolOrThrow } = require('../lib/db');
const { currentDemoUser, demo, nextId } = require('../lib/demo-store');
const ctx = require('../context');

const router = express.Router();
const DOMAIN_ROLES = {
  public: ['learner','expert','admin','institution'],
  learner: ['learner','admin'],
  expert: ['expert','admin'],
  admin: ['admin'],
  institution: ['institution','admin']
};
const ALLOWED = new Set(Object.keys(DOMAIN_ROLES));
let schemaReady = false;
async function ensureSchema(pool) {
  if (schemaReady) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS eh_workspace_records (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    domain VARCHAR(32) NOT NULL,
    feature VARCHAR(100) NOT NULL,
    owner_id BIGINT NOT NULL,
    institution_id BIGINT NULL,
    title VARCHAR(220) NOT NULL,
    description TEXT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'open',
    due_date DATE NULL,
    amount DECIMAL(14,2) NULL,
    currency CHAR(3) NOT NULL DEFAULT 'KES',
    payload JSON NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_workspace_owner (owner_id, domain, feature),
    INDEX idx_workspace_institution (institution_id, domain),
    INDEX idx_workspace_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS eh_workspace_audit (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    actor_id BIGINT NOT NULL,
    record_id BIGINT NULL,
    domain VARCHAR(32) NOT NULL,
    action VARCHAR(24) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_workspace_audit_actor (actor_id, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  schemaReady = true;
}
function validateDomain(req, res, next) {
  if (!ALLOWED.has(req.params.domain)) return res.status(404).json({error:'Unknown workspace domain'});
  next();
}
function canAccess(user, domain) {
  return !!user && (user.role === 'admin' || (DOMAIN_ROLES[domain] || []).includes(user.role));
}
function clean(body={}) {
  const title = String(body.title || '').trim().slice(0,220);
  if (!title) return {error:'A title is required'};
  const amount = body.amount === '' || body.amount == null ? null : Number(body.amount);
  if (amount !== null && (!Number.isFinite(amount) || amount < 0)) return {error:'Amount must be a valid non-negative number'};
  const due = body.due_date ? String(body.due_date).slice(0,10) : null;
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) return {error:'Due date must use YYYY-MM-DD'};
  return {
    title, description:String(body.description||'').slice(0,10000),
    status:String(body.status||'open').slice(0,40),
    due_date:due, amount, currency:String(body.currency||'KES').toUpperCase().slice(0,3),
    payload: body.payload && typeof body.payload === 'object' ? body.payload : {}
  };
}
function demoUser(req) { return currentDemoUser(req); }
function owned(record,user) {
  return user.role === 'admin' || record.owner_id === user.id ||
    (user.role === 'institution' && record.institution_id && record.institution_id === user.institution_id);
}

/* Demo-mode handlers are called before this router. These routes serve MySQL mode. */
router.use('/:domain', validateDomain);
router.get('/:domain', auth(), asyncH(async (req,res) => {
  const user=req.user, domain=req.params.domain;
  if (!canAccess(user,domain)) return res.status(403).json({error:'Forbidden'});
  const pool=poolOrThrow(); await ensureSchema(pool);
  const feature=String(req.query.feature||'').slice(0,100);
  const q=String(req.query.q||'').slice(0,100);
  const page=Math.max(1,Number(req.query.page||1)), limit=Math.min(100,Math.max(1,Number(req.query.limit||30)));
  const where=['domain=?'], args=[domain];
  if(user.role!=='admin') {
    if(user.role==='institution') { where.push('(owner_id=? OR institution_id=?)'); args.push(user.id,user.institution_id||0); }
    else { where.push('owner_id=?'); args.push(user.id); }
  }
  if(feature){where.push('feature=?');args.push(feature);}
  if(q){where.push('(title LIKE ? OR description LIKE ?)');args.push(`%${q}%`,`%${q}%`);}
  const clause=where.join(' AND ');
  const [[count]]=await pool.query(`SELECT COUNT(*) total FROM eh_workspace_records WHERE ${clause}`,args);
  const [rows]=await pool.query(`SELECT * FROM eh_workspace_records WHERE ${clause} ORDER BY updated_at DESC LIMIT ? OFFSET ?`,[...args,limit,(page-1)*limit]);
  res.json({items:rows.map(r=>({...r,payload:typeof r.payload==='string'?JSON.parse(r.payload||'{}'):r.payload})),total:Number(count.total),page,limit});
}));
router.post('/:domain', auth(), asyncH(async(req,res)=>{
  const user=req.user, domain=req.params.domain;
  if(!canAccess(user,domain)) return res.status(403).json({error:'Forbidden'});
  const feature=String(req.body.feature||'').trim().slice(0,100);
  if(!feature) return res.status(400).json({error:'Feature is required'});
  const data=clean(req.body); if(data.error) return res.status(400).json({error:data.error});
  const pool=poolOrThrow(); await ensureSchema(pool);
  const [result]=await pool.query(`INSERT INTO eh_workspace_records
    (domain,feature,owner_id,institution_id,title,description,status,due_date,amount,currency,payload)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [domain,feature,user.id,user.institution_id||null,data.title,data.description,data.status,data.due_date,data.amount,data.currency,JSON.stringify(data.payload)]);
  await pool.query('INSERT INTO eh_workspace_audit(actor_id,record_id,domain,action) VALUES(?,?,?,?)',[user.id,result.insertId,domain,'create']);
  res.status(201).json({ok:true,id:result.insertId});
}));
router.put('/:domain/:id', auth(), asyncH(async(req,res)=>{
  const user=req.user, domain=req.params.domain, id=Number(req.params.id);
  if(!canAccess(user,domain)) return res.status(403).json({error:'Forbidden'});
  const pool=poolOrThrow(); await ensureSchema(pool);
  const [[record]]=await pool.query('SELECT * FROM eh_workspace_records WHERE id=? AND domain=?',[id,domain]);
  if(!record) return res.status(404).json({error:'Record not found'});
  if(user.role!=='admin' && record.owner_id!==user.id && !(user.role==='institution' && record.institution_id===user.institution_id)) return res.status(403).json({error:'Forbidden'});
  const data=clean(req.body); if(data.error) return res.status(400).json({error:data.error});
  await pool.query(`UPDATE eh_workspace_records SET title=?,description=?,status=?,due_date=?,amount=?,currency=?,payload=? WHERE id=?`,
    [data.title,data.description,data.status,data.due_date,data.amount,data.currency,JSON.stringify(data.payload),id]);
  await pool.query('INSERT INTO eh_workspace_audit(actor_id,record_id,domain,action) VALUES(?,?,?,?)',[user.id,id,domain,'update']);
  res.json({ok:true});
}));
router.delete('/:domain/:id', auth(), asyncH(async(req,res)=>{
  const user=req.user, domain=req.params.domain, id=Number(req.params.id);
  if(!canAccess(user,domain)) return res.status(403).json({error:'Forbidden'});
  const pool=poolOrThrow(); await ensureSchema(pool);
  const [[record]]=await pool.query('SELECT * FROM eh_workspace_records WHERE id=? AND domain=?',[id,domain]);
  if(!record) return res.status(404).json({error:'Record not found'});
  if(user.role!=='admin' && record.owner_id!==user.id && !(user.role==='institution' && record.institution_id===user.institution_id)) return res.status(403).json({error:'Forbidden'});
  await pool.query('DELETE FROM eh_workspace_records WHERE id=?',[id]);
  await pool.query('INSERT INTO eh_workspace_audit(actor_id,record_id,domain,action) VALUES(?,?,?,?)',[user.id,id,domain,'delete']);
  res.json({ok:true});
}));
module.exports=router;
