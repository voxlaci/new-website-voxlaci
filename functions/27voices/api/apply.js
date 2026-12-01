import {COUNTRIES,LIMIT,json,sanitize,validEmail,reference,applicationTable,shell,sendEmail,FROM,VOXLACI_EMAIL,ADMIN_PATH,esc} from '../../_shared/voices27.js';
const rate=new Map();
export async function onRequestPost({request,env}){
 if(!env.DB)return json({ok:false,error:'not_configured'},500);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown',now=Date.now(),hit=rate.get(ip);
 if(hit&&now-hit.at<3600000&&hit.n>=5)return json({ok:false,error:'rate_limit'},429);
 rate.set(ip,!hit||now-hit.at>=3600000?{at:now,n:1}:{at:hit.at,n:hit.n+1});
 let b;try{b=await request.json()}catch{return json({ok:false,error:'invalid_request'},400)}
 if(b.website)return json({ok:false,error:'spam'},400);
  const a={reference:reference(),nationality:sanitize(b.nationality,80),full_name:sanitize(b.full_name,180),email:sanitize(b.email,254).toLowerCase(),phone:sanitize(b.phone,80),city:sanitize(b.city,120),age:Number.parseInt(b.age,10),choral_experience:sanitize(b.choral_experience,80),voice_type:sanitize(b.voice_type,60),musical_info:sanitize(b.musical_info,1800),video_url:sanitize(b.video_url,1000),language:b.language==='pt'?'pt':'en'};
 const confirmations=['confirmation_nationality_residence','confirmation_rehearsal','confirmation_ceremony','confirmation_repertoire','confirmation_selection','confirmation_privacy'];
 let validVideo=false;try{const u=new URL(a.video_url);validVideo=['http:','https:'].includes(u.protocol)}catch{}
 if(!COUNTRIES.includes(a.nationality)||!a.full_name||!validEmail(a.email)||!a.phone||!a.city||!Number.isInteger(a.age)||a.age<1||a.age>120||!['No experience','Less than 1 year','1–5 years','More than 5 years','Professional singer'].includes(a.choral_experience)||!['Soprano','Contralto','Tenor','Baritone','Bass'].includes(a.voice_type)||!a.musical_info||!validVideo||confirmations.some(k=>b[k]!==true))return json({ok:false,error:'missing_or_invalid_fields'},400);
 const dup=await env.DB.prepare('SELECT reference FROM voices27_applications WHERE email=? LIMIT 1').bind(a.email).first();
 if(dup)return json({ok:false,error:'duplicate',reference:dup.reference},409);
 const result=await env.DB.prepare(`INSERT INTO voices27_applications(reference,nationality,full_name,email,phone,city,age,choral_experience,voice_type,musical_info,biography,motivation,video_url,language,confirmation_nationality_residence,confirmation_rehearsal,confirmation_ceremony,confirmation_repertoire,confirmation_selection,confirmation_privacy)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,1,1,1,1,1 WHERE (SELECT COUNT(*) FROM voices27_applications WHERE nationality=?) < ?`).bind(a.reference,a.nationality,a.full_name,a.email,a.phone,a.city,a.age,a.choral_experience,a.voice_type,a.musical_info,a.musical_info,'27 Voices. One Europe.',a.video_url,a.language,a.nationality,LIMIT).run();
 if(!result.meta.changes)return json({ok:false,error:'country_full'},409);
 let candidate='not_configured',internal='not_configured';
 if(env.RESEND_API_KEY){
  const pt=a.language==='pt',first=a.full_name.split(/\s+/)[0];
  const dates=pt?`<h3>DOIS MOMENTOS OBRIGATÓRIOS</h3><p><b>8 de dezembro de 2026 · 19h00–21h30</b><br>Ensaio obrigatório no Auditório da Torre d’Águilha, São Domingos de Rana, Cascais.</p><p><b>9 de dezembro de 2026 · 16h30–21h00</b><br>Presença obrigatória no Estoril, Cascais. O local exato será indicado diretamente aos participantes selecionados.</p><h3>REPERTÓRIO</h3><p><a href="https://www.youtube.com/watch?v=IFNRGSIR418">Grândola, Vila Morena — José Afonso · Cuca Roseta</a><br><a href="https://www.youtube.com/watch?v=Ts0XSyWpMnU">Imagine — John Lennon</a><br><a href="https://www.youtube.com/watch?v=Jo_-KoBiBG0">Hino à Alegria — Ludwig van Beethoven</a></p>`:`<h3>TWO MANDATORY MOMENTS</h3><p><b>8 December 2026 · 19:00–21:30</b><br>Mandatory rehearsal at Torre d’Águilha Auditorium, São Domingos de Rana, Cascais.</p><p><b>9 December 2026 · 16:30–21:00</b><br>Mandatory attendance in Estoril, Cascais. The exact venue will be shared directly with selected participants.</p><h3>REPERTOIRE</h3><p><a href="https://www.youtube.com/watch?v=IFNRGSIR418">Grândola, Vila Morena — José Afonso · Cuca Roseta</a><br><a href="https://www.youtube.com/watch?v=Ts0XSyWpMnU">Imagine — John Lennon</a><br><a href="https://www.youtube.com/watch?v=Jo_-KoBiBG0">Ode to Joy — Ludwig van Beethoven</a></p>`;
  const copy=shell(pt?'Candidatura recebida | 27 Vozes. Uma Europa.':'Application received | 27 Voices. One Europe.',`<p>${pt?`Olá, <b>${esc(first)}</b>! Muito obrigado pela tua candidatura para representar <b>${esc(a.nationality)}</b>. Recebemos com sucesso a tua candidatura.`:`Dear <b>${esc(first)}</b>, thank you for applying to represent <b>${esc(a.nationality)}</b>. Your application has been successfully received.`}</p><h3>${pt?'DADOS DA TUA CANDIDATURA':'YOUR APPLICATION'}</h3>${applicationTable(a,a.language)}${dates}<p>${pt?'A candidatura será analisada pela equipa artística do VoxLaci. A candidatura não garante a seleção. Caso sejas selecionado, receberás antecipadamente os materiais necessários.':'Your application will be reviewed by the VoxLaci artistic team. Submitting does not guarantee selection. If selected, you will receive the preparation materials in advance.'}</p><p>Myguel Santos e Castro<br>${pt?'Diretor Artístico':'Artistic Director'} — VoxLaci</p>`);
  const admin=shell('Nova candidatura',applicationTable(a,'pt')+`<p><a href="${new URL(ADMIN_PATH,request.url)}">Abrir painel privado</a></p>`);
  const sent=await Promise.allSettled([sendEmail(env.RESEND_API_KEY,{from:FROM,to:[a.email],reply_to:VOXLACI_EMAIL,subject:pt?'Candidatura recebida | 27 Vozes. Uma Europa.':'Application received | 27 Voices. One Europe.',html:copy}),sendEmail(env.RESEND_API_KEY,{from:FROM,to:[VOXLACI_EMAIL],reply_to:a.email,subject:`27 VOICES — Nova candidatura | ${a.full_name}`,html:admin})]);
  candidate=sent[0].status==='fulfilled'?'sent':'failed';internal=sent[1].status==='fulfilled'?'sent':'failed';
 }
 await env.DB.prepare("UPDATE voices27_applications SET candidate_email_status=?,internal_email_status=?,updated_at=datetime('now') WHERE reference=?").bind(candidate,internal,a.reference).run();
 const saved=await env.DB.prepare('SELECT id FROM voices27_applications WHERE reference=?').bind(a.reference).first();
 await env.DB.batch([
  env.DB.prepare('INSERT INTO voices27_email_log(application_id,recipient,subject,delivery_status,sent_by) VALUES(?,?,?,?,?)').bind(saved.id,a.email,a.language==='pt'?'Candidatura recebida | 27 Vozes. Uma Europa.':'Application received | 27 Voices. One Europe.',candidate,'automatic'),
  env.DB.prepare('INSERT INTO voices27_email_log(application_id,recipient,subject,delivery_status,sent_by) VALUES(?,?,?,?,?)').bind(saved.id,VOXLACI_EMAIL,`27 VOICES — Nova candidatura | ${a.full_name}`,internal,'automatic')
 ]);
 return json({ok:true,reference:a.reference,email_status:candidate},candidate==='sent'?200:202);
}

