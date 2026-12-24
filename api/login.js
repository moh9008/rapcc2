import {json,body,fail,safeEq,makeSession,setCookie,csrfToken,ensureDb} from './_server.js';
export default async function handler(req,res){try{
 if(req.method!=='POST')return json(res,405,{error:'طريقة غير مدعومة.'});
 const b=await body(req);const u=process.env.APP_USERNAME||'',p=process.env.APP_PASSWORD||'';
 if(!u||!p||!process.env.SESSION_SECRET)return json(res,500,{error:'إعدادات الدخول غير مكتملة في Vercel.'});
 if(!(safeEq(b.username,u)&&safeEq(b.password,p)))return json(res,401,{error:'اسم المستخدم أو كلمة المرور غير صحيحة.'});
 await ensureDb();const tok=makeSession(u);setCookie(res,tok);
 req.headers.cookie='rapcc_session='+encodeURIComponent(tok);
 json(res,200,{ok:true,csrf:csrfToken(req)});
}catch(e){fail(res,e);}}
