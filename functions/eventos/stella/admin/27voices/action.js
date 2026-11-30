import {json,isAdmin,sanitize,esc,sendEmail,FROM,VOXLACI_EMAIL,shell,applicationTable} from '../../../../_shared/voices27.js';
export async function onRequestPost({request,env}){
 if(!isAdmin(request))return json({ok:false,error:'unauthorized'},401);
 let b;try{b=await request.json()}catch{return json({ok:false,error:'invalid'},400)}
 const ids=(Array.isArray(b.ids)?b.ids:[b.id]).map(Number).filter(Boolean);if(!ids.length)return json({ok:false,error:'missing_ids'},400);
 const marks=ids.map(()=>'?').join(',');
 if(b.action==='delete'){await env.DB.prepare(`DELETE FROM voices27_applications WHERE id IN (${marks})`).bind(...ids).run();return json({ok:true})}
 if(b.action==='status'){
  const status=['received','reserve','not_selected','selected'].includes(b.status)?b.status:'received';
  if(status==='selected'){
   const row=await env.DB.prepare('SELECT nationality FROM voices27_applications WHERE id=?').bind(ids[0]).first();
   const other=await env.DB.prepare('SELECT id FROM voices27_applications WHERE nationality=? AND selected=1 AND id<>?').bind(row.nationality,ids[0]).first();if(other)return json({ok:false,error:'country_already_selected'},409);
  }
  await env.DB.prepare(`UPDATE voices27_applications SET status=?,selected=?,updated_at=datetime('now') WHERE id IN (${marks})`).bind(status,status==='selected'?1:0,...ids).run();return json({ok:true});
 }
 if(b.action==='email'){
  if(!env.RESEND_API_KEY)return json({ok:false,error:'email_not_configured'},500);
  const subject=sanitize(b.subject,200),message=sanitize(b.message,5000);if(!subject||!message)return json({ok:false,error:'missing_message'},400);
  const {results}=await env.DB.prepare(`SELECT * FROM voices27_applications WHERE id IN (${marks})`).bind(...ids).all();
  const sent=await Promise.allSettled(results.map(a=>sendEmail(env.RESEND_API_KEY,{from:FROM,to:[a.email],reply_to:VOXLACI_EMAIL,subject,html:shell(subject,`<p>${esc(message).replace(/\n/g,'<br>')}</p>${applicationTable(a,a.language)}`)})));
  return json({ok:true,sent:sent.filter(x=>x.status==='fulfilled').length,failed:sent.filter(x=>x.status==='rejected').length});
 }
 return json({ok:false,error:'unknown_action'},400);
}

