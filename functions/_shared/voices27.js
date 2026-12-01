import { sanitize, esc, sendEmail, FROM, VOXLACI_EMAIL } from './ramos-residency.js';
export { sanitize, esc, sendEmail, FROM, VOXLACI_EMAIL };

export const COUNTRIES = ['Austria','Belgium','Bulgaria','Croatia','Cyprus','Czechia','Denmark','Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy','Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal','Romania','Slovakia','Slovenia','Spain','Sweden'];
export const LIMIT = 3;
export const ADMIN_PATH = '/eventos/stella/admin/27voices/';
export const FLAGS = {Austria:'🇦🇹',Belgium:'🇧🇪',Bulgaria:'🇧🇬',Croatia:'🇭🇷',Cyprus:'🇨🇾',Czechia:'🇨🇿',Denmark:'🇩🇰',Estonia:'🇪🇪',Finland:'🇫🇮',France:'🇫🇷',Germany:'🇩🇪',Greece:'🇬🇷',Hungary:'🇭🇺',Ireland:'🇮🇪',Italy:'🇮🇹',Latvia:'🇱🇻',Lithuania:'🇱🇹',Luxembourg:'🇱🇺',Malta:'🇲🇹',Netherlands:'🇳🇱',Poland:'🇵🇱',Portugal:'🇵🇹',Romania:'🇷🇴',Slovakia:'🇸🇰',Slovenia:'🇸🇮',Spain:'🇪🇸',Sweden:'🇸🇪'};

export function json(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store'}})}
export function isAdmin(request){return Boolean(request.headers.get('Cf-Access-Authenticated-User-Email'))}
export function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)}
export function validUrl(v){try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)}catch{return false}}
export function reference(){return `27V-${crypto.randomUUID().slice(0,8).toUpperCase()}`}
function row(k,v){return `<tr><td style="padding:8px 10px;background:#f3f1ed;font-weight:700;width:35%">${esc(k)}</td><td style="padding:8px 10px;border-bottom:1px solid #e8e2d7">${esc(v||'—')}</td></tr>`}
export function applicationTable(a,lang='en'){
 const pt=lang==='pt',yes=pt?'Confirmo':'Confirmed';
 const labels=pt?['Referência','Nome completo','Nacionalidade','Idade','Localidade em Portugal','E-mail','Telemóvel / WhatsApp','Experiência coral','Naipe vocal','Informação musical','Ligação do vídeo','Nacionalidade e residência','Disponibilidade para o ensaio','Disponibilidade para a cerimónia','Preparação do repertório','Seleção artística','Privacidade']:['Reference','Full name','Nationality','Age','Town or city in Portugal','Email','Mobile / WhatsApp','Choral experience','Voice part','Musical information','Video link','Nationality and residence','Rehearsal availability','Ceremony availability','Repertoire preparation','Artistic selection','Privacy'];
 const values=[a.reference,a.full_name,a.nationality,a.age,a.city,a.email,a.phone,a.choral_experience,a.voice_type,a.musical_info,a.video_url,yes,yes,yes,yes,yes,yes];
 return `<table style="width:100%;border-collapse:collapse">${values.map((v,i)=>row(labels[i],v)).join('')}</table>`;
}
export function shell(title,body){return `<div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;color:#111"><h1>${esc(title)}</h1><p style="color:#9a782e">27 VOICES. ONE EUROPE.</p>${body}<p style="margin-top:28px"><b>VoxLaci</b><br><a href="mailto:info@voxlaci.com">info@voxlaci.com</a> · +351 925 075 186</p></div>`}

