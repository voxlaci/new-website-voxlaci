import { verifyVoicesAccess } from '../../../../_shared/voices27-access.js';
import { STATES, MANAGEMENT } from '../../../../_shared/stella-2027.js';
import { esc } from '../../../../_shared/stella.js';

const path = '/eventos/stella/admin/2027/';
const headers = {'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
const reply = (body,status=200,extra={}) => new Response(body,{status,headers:{...headers,...extra}});
const money = v => /^\d{1,8}(?:\.\d{1,2})?$/.test(v);
const balance = m => money(m.total_eur || '') && money(m.paid_eur || '') ? ((Math.round(+m.total_eur*100)-Math.round(+m.paid_eur*100))/100).toFixed(2) : '';
const cell = value => {
  let s = Array.isArray(value) ? value.join(' · ') : String(value ?? '');
  if (/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"','""') + '"';
};
export async function onRequest({request,env}) {
  if (!await verifyVoicesAccess(request)) return reply('Access denied',403);
  if (!env.DB) return reply('Database not configured',503);
  const url = new URL(request.url);
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin) return reply('Access denied',403);
    if (+request.headers.get('Content-Length') > 30000) return reply('Invalid request',413);
    const raw = await request.text();
    if (raw.length > 30000) return reply('Invalid request',413);
    const body = new URLSearchParams(raw);
    const id = body.get('id') || '';
    const status = body.get('status');
    if (!/^[0-9a-f-]{36}$/.test(id) || !STATES.includes(status)) return reply('Invalid request',400);
    const management = Object.fromEntries(MANAGEMENT.map(key=>[key,(body.get(key)||'').trim().slice(0,2000)]));
    if (['total_eur','paid_eur'].some(key=>management[key] && !money(management[key]))) return reply('Invalid amount',400);
    await env.DB.prepare('UPDATE stella_2027_applications SET status=?, management=? WHERE id=?').bind(status,JSON.stringify(management),id).run();
    return reply(null,303,{Location:path});
  }
  if (request.method !== 'GET') return reply('Method not allowed',405);
  const {results} = await env.DB.prepare('SELECT * FROM stella_2027_applications ORDER BY submitted_at DESC').all();
  const rows = results.map(row=>({...row,application:JSON.parse(row.payload), management:JSON.parse(row.management)}));
  if (url.searchParams.get('format') === 'csv') {
    const keys = [...new Set(rows.flatMap(r=>Object.keys(r.application)))];
    const csv = [
      ['Reference','Submitted','Status','Applicant notified','Team notified',...keys,...MANAGEMENT,'balance_eur'],
      ...rows.map(r=>[r.id,r.submitted_at,r.status,r.applicant_notified,r.team_notified,...keys.map(k=>r.application[k]),...MANAGEMENT.map(k=>r.management[k]),balance(r.management)])
    ].map(row=>row.map(cell).join(',')).join('\r\n');
    return reply('\uFEFF'+csv,200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="stella-2027-applications.csv"'});
  }
  const cards = rows.map(r=>`<section><h2>${esc(r.application.choir)} · ${esc(r.application.country)}</h2><p>${esc(r.submitted_at)} UTC · ${esc(r.status)} · ${esc(r.application.total)} participants</p><p>Applicant notified: ${r.applicant_notified?'yes':'no'} · Team notified: ${r.team_notified?'yes':'no'}</p><details><summary>Application details</summary><dl>${Object.entries(r.application).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(Array.isArray(v)?v.join(' · '):String(v))}</dd>`).join('')}</dl></details>
    <form method="post" action="${path}"><input type="hidden" name="id" value="${esc(r.id)}"><label>Status<select name="status">${STATES.map(s=>`<option${s===r.status?' selected':''}>${s}</option>`).join('')}</select></label><div class="grid">${MANAGEMENT.map(k=>`<label>${esc(k.replaceAll('_',' '))}<textarea name="${k}" maxlength="2000">${esc(r.management[k]||'')}</textarea></label>`).join('')}</div><p>Balance (EUR): ${esc(balance(r.management)||'—')}</p><button>Save</button></form></section>`).join('');
  return reply(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/eventos/stella/stella-2027.css"><title>STELLA 2027 · Private administration</title><main><h1>STELLA 2027 · Applications</h1><p>${rows.length} applications</p><a class="button" href="?format=csv">Download CSV</a>${cards}</main></html>`,200,{'Content-Type':'text/html; charset=utf-8'});
}
