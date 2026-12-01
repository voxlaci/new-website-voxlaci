import {json,isAdmin,sanitize,esc,sendEmail,FROM,VOXLACI_EMAIL,shell,applicationTable} from '../../../../_shared/voices27.js';
export async function onRequestPost({request,env}){
 if(!isAdmin(request))return json({ok:false,error:'unauthorized'},401);
 let b;try{b=await request.json()}catch{return json({ok:false,error:'invalid'},400)}
 const ids=(Array.isArray(b.ids)?b.ids:[b.id]).map(Number).filter(Boolean);if(!ids.length)return json({ok:false,error:'missing_ids'},400);
 const marks=ids.map(()=>'?').join(',');
 if(b.action==='delete'){await env.DB.prepare(`DELETE FROM voices27_applications WHERE id IN (${marks})`).bind(...ids).run();return json({ok:true})}
 if(b.action==='status'){
  const status=['received','reserve','not_selected','selected','confirmed','withdrawn'].includes(b.status)?b.status:'received';
  if(status==='selected'||status==='confirmed'){
   const row=await env.DB.prepare('SELECT nationality FROM voices27_applications WHERE id=?').bind(ids[0]).first();
   const other=await env.DB.prepare('SELECT id FROM voices27_applications WHERE nationality=? AND selected=1 AND id<>?').bind(row.nationality,ids[0]).first();if(other)return json({ok:false,error:'country_already_selected'},409);
  }
  await env.DB.prepare(`UPDATE voices27_applications SET status=?,selected=?,updated_at=datetime('now') WHERE id IN (${marks})`).bind(status,status==='selected'||status==='confirmed'?1:0,...ids).run();return json({ok:true});
 }
 if(b.action==='note'){await env.DB.prepare("UPDATE voices27_applications SET admin_note=?,updated_at=datetime('now') WHERE id=?").bind(sanitize(b.admin_note,3000),ids[0]).run();return json({ok:true})}
 if(b.action==='edit'){
  const fields=['full_name','nationality','age','city','email','phone','choral_experience','voice_type','musical_info','video_url'],sets=[],vals=[];
  for(const k of fields)if(Object.prototype.hasOwnProperty.call(b,k)){sets.push(`${k}=?`);vals.push(k==='age'?Number(b[k]):sanitize(b[k],k==='musical_info'?1800:254))}
  if(!sets.length)return json({ok:false,error:'no_changes'},400);vals.push(ids[0]);await env.DB.prepare(`UPDATE voices27_applications SET ${sets.join(',')},updated_at=datetime('now') WHERE id=?`).bind(...vals).run();return json({ok:true});
 }
 if(b.action==='email'){
  if(!env.RESEND_API_KEY)return json({ok:false,error:'email_not_configured'},500);
  const subject=sanitize(b.subject,200),message=sanitize(b.message,5000);if(!subject||!message)return json({ok:false,error:'missing_message'},400);
  const selectedMaterials=message.includes('IFNRGSIR418')||message.includes('Ts0XSyWpMnU')||message.includes('Jo_-KoBiBG0');
  const {results}=await env.DB.prepare(`SELECT * FROM voices27_applications WHERE id IN (${marks})${selectedMaterials?' AND selected=1':''}`).bind(...ids).all();
  if(selectedMaterials&&!results.length)return json({ok:false,error:'no_selected_recipients'},409);
  const actor=request.headers.get('Cf-Access-Authenticated-User-Email')||'admin';
  const sent=await Promise.allSettled(results.map(async a=>{const personal=message.replace(/\{\{name\}\}/g,a.full_name.split(/\s+/)[0]).replace(/\{\{country\}\}/g,a.nationality),htmlMessage=esc(personal).replace(/(https:\/\/[^\s<]+)/g,'<a href="$1">$1</a>').replace(/\n/g,'<br>');try{const out=await sendEmail(env.RESEND_API_KEY,{from:FROM,to:[a.email],reply_to:VOXLACI_EMAIL,subject,html:shell(subject,`<p>${htmlMessage}</p>${applicationTable(a,a.language)}`)});await env.DB.prepare('INSERT INTO voices27_email_log(application_id,recipient,subject,delivery_status,provider_id,sent_by) VALUES(?,?,?,?,?,?)').bind(a.id,a.email,subject,'sent',out.id||'',actor).run();return out}catch(e){await env.DB.prepare('INSERT INTO voices27_email_log(application_id,recipient,subject,delivery_status,error,sent_by) VALUES(?,?,?,?,?,?)').bind(a.id,a.email,subject,'failed',String(e).slice(0,1000),actor).run();throw e}}));
  return json({ok:true,sent:sent.filter(x=>x.status==='fulfilled').length,failed:sent.filter(x=>x.status==='rejected').length});
 }
 return json({ok:false,error:'unknown_action'},400);
}

