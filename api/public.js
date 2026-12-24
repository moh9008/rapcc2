import {json,publicData,fail} from './_server.js';
export default async function handler(req,res){try{json(res,200,await publicData());}catch(e){fail(res,e);}}
