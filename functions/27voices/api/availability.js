import {COUNTRIES,LIMIT,json} from '../../_shared/voices27.js';
export async function onRequestGet({env}){
 if(!env.DB)return json({ok:false,error:'not_configured'},500);
 const {results}=await env.DB.prepare('SELECT nationality,COUNT(*) total FROM voices27_applications GROUP BY nationality').all();
 const counts=Object.fromEntries(results.map(r=>[r.nationality,r.total]));
 return json({ok:true,limit:LIMIT,countries:COUNTRIES.map(name=>({name,taken:counts[name]||0,available:Math.max(0,LIMIT-(counts[name]||0))}))});
}

