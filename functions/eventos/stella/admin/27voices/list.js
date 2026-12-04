import {verifyVoicesAccess} from '../../../../_shared/voices27-access.js';
import {json} from '../../../../_shared/voices27.js';
export async function onRequestGet({request,env}){const diagnostic=[];if(!(await verifyVoicesAccess(request,stage=>diagnostic.push(stage))))return json({ok:false,error:'unauthorized',diagnostic},401);const {results}=await env.DB.prepare('SELECT * FROM voices27_applications ORDER BY nationality,created_at').all();return json({ok:true,applications:results})}

