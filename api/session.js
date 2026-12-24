import {json,parseSession,csrfToken} from './_server.js';
export default async function handler(req,res){const s=parseSession(req);json(res,200,{authenticated:!!s,csrf:s?csrfToken(req):''});}
