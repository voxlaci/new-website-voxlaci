import {COUNTRIES,LIMIT,FLAGS,json} from '../../_shared/voices27.js';
export async function onRequestGet({env}){
 if(!env.DB)return json({ok:false,error:'not_configured'},500);
 const {results}=await env.DB.prepare('SELECT nationality,COUNT(*) total FROM voices27_applications GROUP BY nationality').all();
 const counts=Object.fromEntries(results.map(r=>[r.nationality,r.total]));
 const total=results.reduce((n,r)=>n+r.total,0),represented=results.filter(r=>r.total>0).length;
 return json({ok:true,limit:LIMIT,total,represented,countries:COUNTRIES.map(name=>({name,flag:FLAGS[name],taken:counts[name]||0,available:Math.max(0,LIMIT-(counts[name]||0))}))});
}

