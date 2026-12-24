import {json,setCookie} from './_server.js';
export default async function handler(req,res){setCookie(res,'',0);json(res,200,{ok:true});}
