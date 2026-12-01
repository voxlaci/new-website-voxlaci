import {json,isAdmin} from '../../../../_shared/voices27.js';
export async function onRequestGet({request,env}){if(!isAdmin(request))return json({ok:false,error:'unauthorized'},401);const {results}=await env.DB.prepare('SELECT * FROM voices27_email_log ORDER BY created_at DESC LIMIT 300').all();return json({ok:true,emails:results})}

