import { sanitize, esc, sendEmail, FROM, VOXLACI_EMAIL } from './ramos-residency.js';
export { sanitize, esc, sendEmail, FROM, VOXLACI_EMAIL };

export const COUNTRIES = ['Austria','Belgium','Bulgaria','Croatia','Cyprus','Czechia','Denmark','Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy','Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal','Romania','Slovakia','Slovenia','Spain','Sweden'];
export const LIMIT = 3;
export const ADMIN_PATH = '/eventos/stella/admin/27voices/';

export function json(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store'}})}
export function isAdmin(request){return Boolean(request.headers.get('Cf-Access-Authenticated-User-Email'))}
export function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)}
export function validUrl(v){try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)}catch{return false}}
export function reference(){return `27V-${crypto.randomUUID().slice(0,8).toUpperCase()}`}
function row(k,v){return `<tr><td style="padding:8px 10px;background:#f3f1ed;font-weight:700;width:35%">${esc(k)}</td><td style="padding:8px 10px;border-bottom:1px solid #e8e2d7">${esc(v||'—')}</td></tr>`}
export function applicationTable(a,lang='en'){
 const labels=lang==='pt'?['Referência','Nome','Nome artístico','Nacionalidade','Cidade em Portugal','Email','Telefone','WhatsApp','Tipo de voz','Coro/ensemble','Idiomas','Biografia','Motivação','Vídeo']:['Reference','Name','Artistic name','Nationality','City in Portugal','Email','Phone','WhatsApp','Voice type','Choir/ensemble','Languages','Biography','Motivation','Video'];
 return `<table style="width:100%;border-collapse:collapse">${[['reference',a.reference],['full_name',a.full_name],['artistic_name',a.artistic_name],['nationality',a.nationality],['city',a.city],['email',a.email],['phone',a.phone],['whatsapp',a.whatsapp],['voice_type',a.voice_type],['choir',a.choir],['languages',a.languages],['biography',a.biography],['motivation',a.motivation],['video_url',a.video_url]].map((x,i)=>row(labels[i],x[1])).join('')}</table>`;
}
export function shell(title,body){return `<div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;color:#111"><h1>${esc(title)}</h1><p style="color:#9a782e">27 VOICES. ONE EUROPE.</p>${body}<p style="margin-top:28px"><b>VoxLaci</b><br><a href="mailto:info@voxlaci.com">info@voxlaci.com</a> · +351 925 075 186</p></div>`}

