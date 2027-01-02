import { FROM, VOXLACI_EMAIL, sendEmail } from "../../../_shared/stella.js";

const page = "/eventos/janeiras/";
const modes = { residency: "Residência Coral / Choir Residency (29–31 January 2027)", choir_day: "Choir Day (30–31 January 2027)", both: "Residência Coral / Choir Residency (29–31 January 2027) + Choir Day (30–31 January 2027)" };

function reply(status, message) {
  return new Response(`<!doctype html><html lang="pt"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Festival das Janeiras 2027</title><link rel="stylesheet" href="/subpage.css"><main class="section"><h1>Festival das Janeiras 2027</h1><p>${message}</p><a href="${page}#candidatura">Voltar / Back</a></main></html>`, {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function onRequestPost({ request, env }) {
  const invalid = "Verifique os campos obrigatórios, os dias do Choir Day e o mínimo de 20 coristas. / Check required fields, Choir Day dates and the minimum of 20 singers.";
  const unavailable = "Não foi possível receber a candidatura. Contacte info@voxlaci.com. / Application could not be received. Contact info@voxlaci.com.";
  const success = "Candidatura recebida. A organização entrará em contacto. / Application received. The team will contact you.";
  if (!request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded")) return reply(400, invalid);
  if (Number(request.headers.get("Content-Length")) > 16000) return reply(413, invalid);
  const body = await request.text();
  if (body.length > 16000) return reply(413, invalid);
  const data = new URLSearchParams(body);
  if (data.get("middle_name")) return reply(200, success);
  const read = (key) => (data.get(key) || "").trim();
  const mode = read("mode");
  const choirDay = read("choir_day");
  const extraNight = read("extra_night");
  const hasDay = mode === "choir_day" || mode === "both";
  const hasResidency = mode === "residency" || mode === "both";
  const days = { "2027-01-30": "30 January 2027", "2027-01-31": "31 January 2027", both: "30 and 31 January 2027" };
  const nights = { without_dinner: "31 January–1 February 2027, without dinner", with_dinner: "31 January–1 February 2027, with dinner" };
  if ((hasDay && !Object.hasOwn(days, choirDay)) || (!hasDay && choirDay)
      || (extraNight && (!hasResidency || !Object.hasOwn(nights, extraNight)))) return reply(400, invalid);
  const choir = read("choir");
  const country = read("country");
  const city = read("city");
  const conductor = read("conductor");
  const contact = read("contact");
  const email = read("email");
  const telephone = read("telephone");
  const singers = read("singers");
  const repertoire = read("repertoire");
  const recording = read("recording");
  const accommodation = read("accommodation");
  const singleSingers = read("single_singers");
  const notes = read("notes");
  if (!Object.hasOwn(modes, mode) || ![choir, country, city, conductor, contact, telephone].every(v => v && v.length <= 160)
      || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || !/^\d{2,5}$/.test(singers) || Number(singers) < 20 || read("consent") !== "yes"
      || !["", "shared", "single", "mixed"].includes(accommodation)
      || (singleSingers && (!hasResidency || accommodation !== "mixed" || !/^\d{1,5}$/.test(singleSingers) || Number(singleSingers) < 1 || Number(singleSingers) >= Number(singers)))
      || repertoire.length > 1200 || recording.length > 500 || notes.length > 1800) return reply(400, invalid);
  if (!env.RESEND_API_KEY || !env.TURNSTILE_SECRET_KEY) return reply(503, unavailable);
  const token = read("cf-turnstile-response");
  const captcha = "Complete a verificação de segurança. / Complete the security check.";
  if (!token || token.length > 2048) return reply(400, captcha);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
    });
    const result = await response.json();
    if (!result.success || !["voxlaci.com", "www.voxlaci.com"].includes(result.hostname)
        || result.action !== "janeiras-2028") return reply(400, captcha);
    await sendEmail(env.RESEND_API_KEY, {
      from: FROM, to: [VOXLACI_EMAIL], reply_to: email, subject: "Janeiras 2027 · Nova candidatura / New application",
      text: [
        `Modalidade / Option: ${modes[mode]}`, `Coro / Choir: ${choir}`, `Cidade e país / City and country: ${city}, ${country}`,
        `Maestro / Conductor: ${conductor}`, `Contacto / Contact: ${contact}`, `Email: ${email}`, `Telefone / Phone: ${telephone}`,
        `Coristas / Singers: ${singers}`, `Choir Day: ${days[choirDay] || "—"}`, `Noite extra / Extra night: ${nights[extraNight] || "—"}`, `Alojamento / Accommodation: ${accommodation || "—"}`,
        ...(singleSingers ? [`Coristas em quarto individual / Singers in single rooms: ${singleSingers}`] : []),
        `Repertório / Repertoire: ${repertoire || "—"}`, `Gravação / Recording: ${recording || "—"}`, `Notas / Notes: ${notes || "—"}`,
      ].join("\n"),
    });
  } catch { return reply(503, unavailable); }
  try {
    await sendEmail(env.RESEND_API_KEY, {
      from: FROM, to: [email], reply_to: VOXLACI_EMAIL, subject: "Janeiras 2027 · Candidatura recebida / Application received",
      text: `${success}\n\nChoir Day: ${days[choirDay] || "—"}\nNoite extra / Extra night: ${nights[extraNight] || "—"}\n\nA candidatura não constitui uma reserva confirmada. / The application is not a confirmed booking.`,
    });
  } catch { /* The team has already received the application. */ }
  return reply(200, success);
}
