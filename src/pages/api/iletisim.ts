import type { APIRoute } from 'astro';
import { load } from 'cheerio';
import cities from '../../data/cities.json';

export const prerender = false;

const maxRequestSize = 16_384;
const contactPath = '/iletisim/';
const contactFormId = '3';
const unavailable = 'Form şu anda kullanılamıyor. Bize info@biogurme.com.tr adresinden ulaşabilirsiniz.';

async function readParameters(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let length = 0;
  let body = '';
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    length += part.value.byteLength;
    if (length > maxRequestSize) {
      await reader.cancel();
      return;
    }
    body += decoder.decode(part.value, { stream: true });
  }
  return new URLSearchParams(body + decoder.decode());
}

function validate(parameters: URLSearchParams) {
  const get = (field: string) => parameters.get(`contact_form_${field}`)?.trim() ?? '';
  const name = get('fullname');
  const phone = get('phonenumber');
  const email = get('email');
  const city = get('city');
  const message = get('message');
  const consent = get('conditions');
  if (!name || name.length > 120 || !/^\d{10}$/.test(phone) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !cities.includes(city) || !message || message.length > 2000 || consent !== 'on') return;
  return new URLSearchParams({
    contact_form_fullname: name, contact_form_phonenumber: phone, contact_form_email: email,
    contact_form_city: city, contact_form_message: message, contact_form_conditions: consent,
  });
}

export const POST: APIRoute = async ({ request }) => {
  const json = request.headers.get('accept')?.includes('application/json');
  const reply = (message: string, status: number) => {
    const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
    if (json) return Response.json({ message }, { status, headers });
    return new Response(`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>İletişim | Bio Gurme</title><main><h1>İletişim</h1><p>${message}</p><p><a href="${contactPath}">İletişim sayfasına dön</a></p></main></html>`, {
      status, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' },
    });
  };

  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite === 'cross-site' || (origin && !fetchSite && origin !== new URL(request.url).origin)) return reply('Bu gönderime izin verilmiyor.', 403);
  if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return reply('Bu form biçimi desteklenmiyor.', 415);
  const parameters = await readParameters(request);
  if (!parameters) return reply('Form içeriği çok uzun.', 413);
  const fields = validate(parameters);
  if (!fields) return reply('Lütfen tüm alanları kontrol edin. Telefon numaranızı başında +90 olmadan 10 haneli girin.', 422);

  const upstream = process.env.CONTACT_WORDPRESS_ORIGIN;
  if (!upstream) return reply(unavailable, 503);

  try {
    const formUrl = new URL(contactPath, upstream);
    formUrl.searchParams.set('_form', Date.now().toString());
    const formResponse = await fetch(formUrl, {
      redirect: 'error', headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(8000),
    });
    if (!formResponse.ok) return reply(unavailable, 502);
    const $ = load(await formResponse.text());
    const form = $(`form[data-form_id="${contactFormId}"]`);
    const nonceField = `_fluentform_${contactFormId}_fluentformnonce`;
    for (const field of ['__fluent_form_embded_post_id', nonceField, '_wp_http_referer']) {
      const value = form.find(`input[name="${field}"]`).attr('value');
      if (!value) return reply(unavailable, 502);
      fields.set(field, value);
    }

    const response = await fetch(new URL('/wp-admin/admin-ajax.php', upstream), {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        Origin: formUrl.origin,
        Referer: new URL(contactPath, upstream).href,
      },
      body: new URLSearchParams({ action: 'fluentform_submit', form_id: contactFormId, data: fields.toString() }),
    });
    const result: { success?: boolean; data?: { result?: object } } = await response.json();
    if (!response.ok || result.success !== true || !result.data?.result) return reply('Mesaj gönderilemedi. Bilgilerinizi kontrol edin veya bize e-posta ile ulaşın.', 502);
  } catch {
    return reply('Gönderim sonucu doğrulanamadı. Bize info@biogurme.com.tr adresinden ulaşabilirsiniz.', 502);
  }
  return reply('Mesajınız alındı. Teşekkür ederiz.', 200);
};
