import {json,body,fail,clean,ensureDb,db,getSettings,isoDate} from './_server.js';
export default async function handler(req,res){try{
 if(req.method!=='POST')return json(res,405,{error:'طريقة غير مدعومة.'});
 const b=await body(req);const code=clean(b.code,30).toUpperCase(),mobile=clean(b.mobile,20).replace(/[^0-9+]/g,'');
 await ensureDb();const sql=db();
 const rows=await sql`SELECT * FROM rapcc_registrations WHERE code=${code} AND mobile=${mobile}`;
 if(!rows.length)return json(res,404,{error:'لم يُعثر على تسجيل بهذا الرمز والجوال.'});
 const r=rows[0];
 if(r.status!=='approved')return json(res,200,{ready:false,message:r.status==='rejected'?'طلب التسجيل غير معتمد.':'طلبك قيد المراجعة.'});
 if(!r.attended)return json(res,200,{ready:false,message:'الشهادة تصدر بعد اعتماد الحضور الفعلي.'});
 const settings=await getSettings(sql);
 const days=await sql`SELECT day_date FROM rapcc_days WHERE day_date IS NOT NULL ORDER BY sort,id LIMIT 1`;
 if(b.download)await sql`UPDATE rapcc_registrations SET cert_downloads=cert_downloads+1 WHERE id=${r.id}`;
 json(res,200,{ready:true,name:r.name,code:r.code,scfhs:r.scfhs||'',cme_hours:settings.cme_hours,accreditation_number:settings.accreditation_number,conference_date:days.length?isoDate(days[0].day_date):'2027-01-19'});
}catch(e){fail(res,e);}}
