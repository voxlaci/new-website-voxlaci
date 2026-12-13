import { validate } from '../../../_shared/stella-2027.js';
import { FROM, VOXLACI_EMAIL, sendEmail } from '../../../_shared/stella.js';

const FORM = '/eventos/stella/application-2027/';
const messages = {
  fields:['Check required fields, consent and participant totals.','Verifique os campos obrigatórios, o consentimento e o total de participantes.'],
  selection:['Choose at least one Choir Day and check your tour preferences.','Escolha pelo menos um Choir Day e verifique as opções de visitas.'],
  dates:['Check your dates, number of nights and Choir Days. For a stay outside the listed windows, request individual review.','Verifique datas, noites e Choir Days. Para estadias fora dos períodos, peça avaliação individual.'],
  captcha:['Please complete the security check and try again.','Complete a verificação de segurança e tente novamente.'],
  service:['Applications are temporarily unavailable. Please contact info@voxlaci.com.','As candidaturas estão temporariamente indisponíveis. Contacte info@voxlaci.com.'],
  success:['Thank you for your interest. We received your application. The team will review it and send a personalised proposal.','Obrigado pelo interesse. Recebemos a sua candidatura. A equipa irá analisá-la e enviar uma proposta personalizada.']
};
function respond(kind, pt, status) {
  const message = messages[kind][pt ? 1 : 0];
  return new Response(`<!doctype html><html lang="${pt?'pt':'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/eventos/stella/stella-2027.css"><title>STELLA 2027</title><main><h1>STELLA 2027</h1><p>${message}</p><p><a href="${kind==='success'?'/eventos/stella/':FORM}">${pt?'Voltar':'Return'}</a></p></main></html>`, {status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
export async function onRequestPost({request,env}) {
  if (+request.headers.get('Content-Length') > 40000) return respond('fields',false,413);
  let data;
  try {
    const encoded = await request.text();
    if (encoded.length > 40000 || !request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) return respond('fields',false,400);
    data = new URLSearchParams(encoded);
  } catch { return respond('fields',false,400); }
  const pt = data.get('language') === 'pt';
  if (!env.DB || !env.RESEND_API_KEY || !env.TURNSTILE_SECRET_KEY) return respond('service',pt,503);
  if (data.get('middle_name')) return respond('success',pt,200);
  let app;
  try { app = validate(data); } catch (error) { return respond(Object.hasOwn(messages,error.message) ? error.message : 'fields',pt,400); }
  try {
    const token = data.get('cf-turnstile-response') || '';
    if (!token || token.length > 2048) return respond('captcha',pt,400);
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token})});
    const result = await check.json();
    if (!result.success || !['voxlaci.com','www.voxlaci.com'].includes(result.hostname)) return respond('captcha',pt,400);
  } catch { return respond('service',pt,503); }
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare('INSERT INTO stella_2027_applications (id, payload) VALUES (?,?)').bind(id,JSON.stringify(app)).run();
  } catch { return respond('service',pt,503); }
  const delivered = await Promise.allSettled([
    sendEmail(env.RESEND_API_KEY,{from:FROM,to:[app.email],subject:pt?'Candidatura recebida · STELLA 2027':'Application received · STELLA 2027',text:messages.success[pt?1:0]}),
    sendEmail(env.RESEND_API_KEY,{from:FROM,to:[VOXLACI_EMAIL],subject:'STELLA 2027 · Nova candidatura / New application',text:'Consulte a candidatura no painel privado: https://voxlaci.com/eventos/stella/admin/2027/ · Ref. '+id})
  ]);
  try {
    await env.DB.prepare('UPDATE stella_2027_applications SET applicant_notified=?, team_notified=? WHERE id=?').bind(...delivered.map(item=>Number(item.status==='fulfilled')),id).run();
  } catch { /* The submission is already safely stored. */ }
  return respond('success',pt,200);
}
