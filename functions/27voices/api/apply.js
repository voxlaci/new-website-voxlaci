import {COUNTRIES,LIMIT,json,sanitize,validEmail,validUrl,reference,applicationTable,shell,sendEmail,FROM,VOXLACI_EMAIL,ADMIN_PATH} from '../../_shared/voices27.js';
const rate=new Map();
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:'not_configured'},500);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown',now=Date.now(),hit=rate.get(ip);
 if(hit&&now-hit.at<3600000&&hit.n>=5)return json({ok:false,error:'rate_limit'},429);
 rate.set(ip,!hit||now-hit.at>=3600000?{at:now,n:1}:{at:hit.at,n:hit.n+1});
 let b;try{b=await request.json()}catch{return json({ok:false,error:'invalid_request'},400)}
 if(b.website)return json({ok:false,error:'spam'},400);
 const a={reference:reference(),nationality:sanitize(b.nationality,80),full_name:sanitize(b.full_name,180),artistic_name:sanitize(b.artistic_name,180),email:sanitize(b.email,254).toLowerCase(),phone:sanitize(b.phone,80),whatsapp:sanitize(b.whatsapp,80),city:sanitize(b.city,120),voice_type:sanitize(b.voice_type,60),choir:sanitize(b.choir,180),languages:sanitize(b.languages,300),biography:sanitize(b.biography,1800),motivation:sanitize(b.motivation,1800),video_url:sanitize(b.video_url,600),language:b.language==='pt'?'pt':'en'};
 if(!COUNTRIES.includes(a.nationality)||!a.full_name||!validEmail(a.email)||!a.phone||!a.city||!a.voice_type||!a.biography||!a.motivation||!validUrl(a.video_url)||b.consent!==true)return json({ok:false,error:'missing_or_invalid_fields'},400);
 const dup=await env.DB.prepare('SELECT reference FROM voices27_applications WHERE email=? AND nationality=? LIMIT 1').bind(a.email,a.nationality).first();
 if(dup)return json({ok:false,error:'duplicate',reference:dup.reference},409);
 const result=await env.DB.prepare(`INSERT INTO voices27_applications(reference,nationality,full_name,artistic_name,email,phone,whatsapp,city,voice_type,choir,languages,biography,motivation,video_url,language)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM voices27_applications WHERE nationality=?) < ?`).bind(a.reference,a.nationality,a.full_name,a.artistic_name,a.email,a.phone,a.whatsapp,a.city,a.voice_type,a.choir,a.languages,a.biography,a.motivation,a.video_url,a.language,a.nationality,LIMIT).run();
 if(!result.meta.changes)return json({ok:false,error:'country_full'},409);
 let candidate='not_configured',internal='not_configured';
 if(env.RESEND_API_KEY){
  const pt=a.language==='pt';
  const copy=shell(pt?'Candidatura recebida':'Application received',`<p>${pt?'Recebemos a sua candidatura. Esta é a cópia integral dos dados submetidos. A candidatura será analisada pela equipa de produção.':'We received your application. This is a complete copy of the information submitted. Your application will be reviewed by the production team.'}</p>${applicationTable(a,a.language)}`);
  const admin=shell('Nova candidatura',applicationTable(a,'pt')+`<p><a href="${new URL(ADMIN_PATH,request.url)}">Abrir painel privado</a></p>`);
  const sent=await Promise.allSettled([sendEmail(env.RESEND_API_KEY,{from:FROM,to:[a.email],reply_to:VOXLACI_EMAIL,subject:`27 VOICES — ${pt?'Candidatura recebida':'Application received'} (${a.reference})`,html:copy}),sendEmail(env.RESEND_API_KEY,{from:FROM,to:[VOXLACI_EMAIL],reply_to:a.email,subject:`27 VOICES — Nova candidatura | ${a.full_name}`,html:admin})]);
  candidate=sent[0].status==='fulfilled'?'sent':'failed';internal=sent[1].status==='fulfilled'?'sent':'failed';
 }
 await env.DB.prepare("UPDATE voices27_applications SET candidate_email_status=?,internal_email_status=?,updated_at=datetime('now') WHERE reference=?").bind(candidate,internal,a.reference).run();
 return json({ok:true,reference:a.reference,email_status:candidate},candidate==='sent'?200:202);
}

