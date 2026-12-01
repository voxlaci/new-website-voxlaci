import {json} from '../../_shared/voices27.js';
export async function onRequestGet({env}){if(!env.DB)return json({ok:false,error:'not_configured'},500);const {results}=await env.DB.prepare("SELECT key,value_en,value_pt FROM voices27_settings WHERE key IN ('application_deadline')").all();return json({ok:true,settings:Object.fromEntries(results.map(r=>[r.key,{en:r.value_en,pt:r.value_pt}]))})}

