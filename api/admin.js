
import {json,body,fail,clean,ensureDb,db,requireAdmin,publicData} from './_server.js';
const TABLES={tracks:'rapcc_tracks',speakers:'rapcc_speakers',committee:'rapcc_committee',days:'rapcc_days',sessions:'rapcc_sessions'};
export default async function handler(req,res){try{
 if(!requireAdmin(req,res))return;
 await ensureDb();const sql=db();
 if(req.method==='GET'){
   const regs=await sql`SELECT id,code,name,mobile,email,scfhs,status,attended,cert_downloads,created_at FROM rapcc_registrations ORDER BY id DESC`;
   return json(res,200,{registrations:regs,...await publicData()});
 }
 const b=await body(req);const a=b.action;
 if(a==='reg_status'){const st=['pending','approved','rejected'].includes(b.status)?b.status:null;if(!st)return json(res,400,{error:'حالة غير صحيحة.'});
   await sql`UPDATE rapcc_registrations SET status=${st} WHERE id=${Number(b.id)}`;}
 else if(a==='reg_attended'){await sql`UPDATE rapcc_registrations SET attended=${!!b.attended} WHERE id=${Number(b.id)}`;}
 else if(a==='reg_delete'){await sql`DELETE FROM rapcc_registrations WHERE id=${Number(b.id)}`;}
 else if(a==='settings'){
   for(const k of ['cme_hours','accreditation_number','stream_url']){
     const v=clean(b[k],500);
     if(k==='stream_url'&&v&&!/^https?:\/\//.test(v))return json(res,400,{error:'رابط البث غير صحيح.'});
     await sql`INSERT INTO rapcc_settings(k,v) VALUES(${k},${v}) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`;
   }}
 else if(a==='save'){
   const kind=b.kind;if(!TABLES[kind])return json(res,400,{error:'قسم غير صحيح.'});
   const id=Number(b.id)||0;
   if(kind==='tracks'){const t=clean(b.title,200),d=clean(b.description,600);if(!t)return json(res,400,{error:'أدخل عنوان المحور.'});
     if(id)await sql`UPDATE rapcc_tracks SET title=${t},description=${d} WHERE id=${id}`;else await sql`INSERT INTO rapcc_tracks(title,description,sort) VALUES(${t},${d},(SELECT COALESCE(MAX(sort),-1)+1 FROM rapcc_tracks))`;}
   else if(kind==='speakers'||kind==='committee'){
     const n=clean(b.name,160),r=clean(b.role,120),p=typeof b.photo==='string'&&b.photo.startsWith('data:image/')?b.photo.slice(0,1500000):'';
     if(!n)return json(res,400,{error:'أدخل الاسم.'});
     if(kind==='speakers'){if(id){if(p)await sql`UPDATE rapcc_speakers SET name=${n},role=${r},photo=${p} WHERE id=${id}`;else await sql`UPDATE rapcc_speakers SET name=${n},role=${r} WHERE id=${id}`;}
       else await sql`INSERT INTO rapcc_speakers(name,role,photo,sort) VALUES(${n},${r},${p},(SELECT COALESCE(MAX(sort),-1)+1 FROM rapcc_speakers))`;}
     else{if(id){if(p)await sql`UPDATE rapcc_committee SET name=${n},role=${r},photo=${p} WHERE id=${id}`;else await sql`UPDATE rapcc_committee SET name=${n},role=${r} WHERE id=${id}`;}
       else await sql`INSERT INTO rapcc_committee(name,role,photo,sort) VALUES(${n},${r},${p},(SELECT COALESCE(MAX(sort),-1)+1 FROM rapcc_committee))`;}
   }
   else if(kind==='days'){const t=clean(b.title,120),d=/^\d{4}-\d{2}-\d{2}$/.test(b.day_date||'')?b.day_date:null;if(!t)return json(res,400,{error:'أدخل عنوان اليوم.'});
     if(id)await sql`UPDATE rapcc_days SET title=${t},day_date=${d} WHERE id=${id}`;else await sql`INSERT INTO rapcc_days(title,day_date,sort) VALUES(${t},${d},(SELECT COALESCE(MAX(sort),-1)+1 FROM rapcc_days))`;}
   else if(kind==='sessions'){const t=clean(b.title,250),tm=clean(b.time,60),sp=clean(b.speaker,160),nt=clean(b.note,300),day=Number(b.day_id);
     if(!t||!day)return json(res,400,{error:'أدخل عنوان الجلسة واليوم.'});
     if(id)await sql`UPDATE rapcc_sessions SET title=${t},time=${tm},speaker=${sp},note=${nt},day_id=${day} WHERE id=${id}`;
     else await sql`INSERT INTO rapcc_sessions(day_id,title,time,speaker,note,sort) VALUES(${day},${t},${tm},${sp},${nt},(SELECT COALESCE(MAX(sort),-1)+1 FROM rapcc_sessions WHERE day_id=${day}))`;}
 }
 else if(a==='delete'){
   const kind=b.kind,id=Number(b.id);
   if(kind==='tracks')await sql`DELETE FROM rapcc_tracks WHERE id=${id}`;
   else if(kind==='speakers')await sql`DELETE FROM rapcc_speakers WHERE id=${id}`;
   else if(kind==='committee')await sql`DELETE FROM rapcc_committee WHERE id=${id}`;
   else if(kind==='days')await sql`DELETE FROM rapcc_days WHERE id=${id}`;
   else if(kind==='sessions')await sql`DELETE FROM rapcc_sessions WHERE id=${id}`;
   else return json(res,400,{error:'قسم غير صحيح.'});
 }
 else if(a==='move'){
   const kind=b.kind,id=Number(b.id),dir=b.dir==='up'?-1:1;
   let rows;
   if(kind==='sessions')rows=await sql`SELECT id,sort FROM rapcc_sessions WHERE day_id=(SELECT day_id FROM rapcc_sessions WHERE id=${id}) ORDER BY sort,id`;
   else if(kind==='tracks')rows=await sql`SELECT id,sort FROM rapcc_tracks ORDER BY sort,id`;
   else if(kind==='speakers')rows=await sql`SELECT id,sort FROM rapcc_speakers ORDER BY sort,id`;
   else if(kind==='committee')rows=await sql`SELECT id,sort FROM rapcc_committee ORDER BY sort,id`;
   else if(kind==='days')rows=await sql`SELECT id,sort FROM rapcc_days ORDER BY sort,id`;
   else return json(res,400,{error:'قسم غير صحيح.'});
   const i=rows.findIndex(r=>r.id===id),j=i+dir;
   if(i>=0&&j>=0&&j<rows.length){
     // normalize sorts then swap positions
     const order=rows.map(r=>r.id);[order[i],order[j]]=[order[j],order[i]];
     for(let k=0;k<order.length;k++){
       if(kind==='tracks')await sql`UPDATE rapcc_tracks SET sort=${k} WHERE id=${order[k]}`;
       else if(kind==='speakers')await sql`UPDATE rapcc_speakers SET sort=${k} WHERE id=${order[k]}`;
       else if(kind==='committee')await sql`UPDATE rapcc_committee SET sort=${k} WHERE id=${order[k]}`;
       else if(kind==='days')await sql`UPDATE rapcc_days SET sort=${k} WHERE id=${order[k]}`;
       else await sql`UPDATE rapcc_sessions SET sort=${k} WHERE id=${order[k]}`;
     }
   }
 }
 else return json(res,400,{error:'إجراء غير معروف.'});
 const regs=await sql`SELECT id,code,name,mobile,email,scfhs,status,attended,cert_downloads,created_at FROM rapcc_registrations ORDER BY id DESC`;
 json(res,200,{ok:true,registrations:regs,...await publicData()});
}catch(e){fail(res,e);}}
