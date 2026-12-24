import {json,body,fail,clean,ensureDb,db} from './_server.js';
import crypto from 'node:crypto';
export default async function handler(req,res){try{
 if(req.method!=='POST')return json(res,405,{error:'طريقة غير مدعومة.'});
 const b=await body(req);
 const name=clean(b.name,120),mobile=clean(b.mobile,20).replace(/[^0-9+]/g,''),email=clean(b.email,160).toLowerCase(),scfhs=clean(b.scfhs,30);
 if(name.length<3)return json(res,400,{error:'أدخل الاسم الكامل.'});
 if(!/^(\+?966|0)?5\d{8}$/.test(mobile))return json(res,400,{error:'أدخل رقم جوال سعودي صحيح.'});
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return json(res,400,{error:'أدخل بريدًا إلكترونيًا صحيحًا.'});
 if(scfhs&&!/^[A-Za-z0-9-]{4,30}$/.test(scfhs))return json(res,400,{error:'رقم تسجيل الهيئة غير صحيح.'});
 await ensureDb();const sql=db();
 const dup=await sql`SELECT id FROM rapcc_registrations WHERE mobile=${mobile} OR email=${email}`;
 if(dup.length)return json(res,409,{error:'يوجد تسجيل سابق بهذا الجوال أو البريد. تواصل مع المنظمين عند الحاجة.'});
 for(let i=0;i<5;i++){
   const code='RAPCC2-'+crypto.randomBytes(3).toString('hex').toUpperCase();
   try{await sql`INSERT INTO rapcc_registrations(code,name,mobile,email,scfhs) VALUES(${code},${name},${mobile},${email},${scfhs})`;
     return json(res,201,{ok:true,code});}catch(e){if(!String(e.message).includes('code'))throw e;}
 }
 json(res,500,{error:'تعذر إنشاء رمز التسجيل، حاول مرة أخرى.'});
}catch(e){fail(res,e);}}
