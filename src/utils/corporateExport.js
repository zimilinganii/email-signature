import { escapeHtml as esc } from './generateSignatureHtml';
import { isValidEmail, isValidUrl } from './validateProfile';

export const corporateImageSource = profile => profile.mode === 'business' ? profile.logoUrl : profile.photoUrl;
const httpsImage = value => typeof value === 'string' && value.startsWith('https://') && isValidUrl(value);
const clean = value => String(value ?? '').trim();
const line = 'font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:#242424;';
const link = (url, label) => `<a href="${esc(url)}" style="${line}color:#185a86;text-decoration:underline;">${esc(label)}</a>`;

export function prepareCorporateExport(profile, { includeHostedImage = false, embeddedImage = null } = {}) {
  const name = clean(profile.fullName);
  const email = clean(profile.email);
  const phone = clean(profile.phone);
  const site = clean(profile.website);
  const identity = [profile.role, profile.company].map(clean).filter(Boolean).join(' | ');
  const location = profile.mode === 'business' ? clean(profile.businessLocation) : '';
  const tagline = clean(profile.tagline);
  const links = (profile.links || []).filter(l => l.enabled && clean(l.url) && isValidUrl(clean(l.url)));
  const rows = [];
  const plain = [];
  const add = (text, html = esc(text), extra = '') => {
    if (!text) return;
    plain.push(text);
    rows.push(`<tr><td style="${line}padding:1px 0;${extra}">${html}</td></tr>`);
  };
  add(name, esc(name), 'font-size:17px;line-height:23px;font-weight:bold;');
  add(identity);
  add(location);
  if (email && isValidEmail(email)) add(email, link(`mailto:${email}`, email));
  if (phone) {
    const dial = phone.replace(/[^+0-9]/g, '');
    add(phone, dial ? link(`tel:${dial}`, phone) : esc(phone));
  }
  if (site && isValidUrl(site)) add(site, link(site, site));
  add(tagline);
  for (const item of links) {
    const url = clean(item.url);
    const label = clean(item.label) || url;
    add(`${label}: ${url}`, link(url, label));
  }
  const accent = /^#[0-9a-f]{6}$/i.test(profile.accent) ? profile.accent : '#265f47';
  const source = corporateImageSource(profile);
  const src = embeddedImage ? `cid:${embeddedImage.cid}` : includeHostedImage && httpsImage(source) ? source : '';
  const dim = Math.max(48, Math.min(100, Math.round(Number(profile.mode === 'business' ? profile.logoSize : profile.photoSize) || 80)));
  // Hosted images are optional; the identity and every link are separate real text.
  const image = src ? `<tr><td style="padding:0 0 8px;"><img src="${esc(src)}" alt="${esc(profile.mode === 'business' ? (clean(profile.company) || 'Company logo') : (name || 'Portrait'))}" width="${dim}"${embeddedImage?.height ? ` height="${Math.round(dim * embeddedImage.height / embeddedImage.width)}"` : ''} style="display:block;border:0;width:${dim}px;height:auto;" /></td></tr>` : '';
  const html = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-left:3px solid ${accent};font-family:Arial,Helvetica,sans-serif;color:#242424;"><tr><td style="padding:2px 0 2px 12px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0">${image}${rows.join('')}</table></td></tr></table>`;
  return { html, plain: plain.join('\n') };
}

const MAX_IMAGE_BYTES = 1024 * 1024;
const supportedTypes = ['image/png', 'image/jpeg'];
const mimeBase64 = value => {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary).match(/.{1,76}/g)?.join('\r\n') || '';
};

// Read the user's chosen image only when they explicitly request the EML download.
export async function readCorporateInlineImage(source) {
  if (!httpsImage(source) && !/^data:image\/(png|jpeg);base64,/i.test(source || '')) {
    throw new Error('Choose a JPG or PNG logo/portrait first.');
  }
  let response;
  try {
    response = await fetch(source, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
  } catch {
    throw new Error('Could not read the image. Try a locally uploaded JPG/PNG or use the image-free signature.');
  }
  if (!response.ok) throw new Error('The image could not be downloaded.');
  const type = (response.headers.get('content-type') || '').split(';')[0].toLowerCase();
  if (!supportedTypes.includes(type)) throw new Error('Inline export supports PNG and JPEG images only.');
  if (Number(response.headers.get('content-length')) > MAX_IMAGE_BYTES) throw new Error('The image is too large (1 MB maximum).');
  const blob = await response.blob();
  if (!blob.size || blob.size > MAX_IMAGE_BYTES) throw new Error('The image must be non-empty and at most 1 MB.');
  const bitmap = await createImageBitmap(blob);
  try {
    return { type, bytes: new Uint8Array(await blob.arrayBuffer()), width: bitmap.width, height: bitmap.height };
  } finally { bitmap.close(); }
}

// A portable MIME draft; not a reusable signature installer and never sends mail.
export function createCorporateMessage(profile, image, id = crypto.randomUUID()) {
  if (!image || !supportedTypes.includes(image.type) || !image.bytes?.length || image.bytes.length > MAX_IMAGE_BYTES ||
      !Number.isFinite(image.width) || image.width <= 0 || !Number.isFinite(image.height) || image.height <= 0 ||
      !/^[a-z0-9-]+$/i.test(id)) throw new Error('A valid PNG/JPEG and safe message ID are required.');
  const cid = `logo-${id}@signature.local`;
  const related = `related-${id}`, alternative = `alternative-${id}`;
  const {html, plain} = prepareCorporateExport(profile, { embeddedImage: {...image, cid} });
  const filename = image.type === 'image/png' ? 'signature.png' : 'signature.jpg';
  return [
    'MIME-Version: 1.0', 'Subject: Email signature test', 'X-Unsent: 1',
    `Content-Type: multipart/alternative; boundary="${alternative}"`, '',
    `--${alternative}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', mimeBase64(plain),
    `--${alternative}`, `Content-Type: multipart/related; type="text/html"; boundary="${related}"`, '',
    `--${related}`, 'Content-Type: text/html; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    mimeBase64(`<!doctype html><html><head><meta charset="utf-8"></head><body>${html}</body></html>`),
    `--${related}`, `Content-Type: ${image.type}; name="${filename}"`, 'Content-Transfer-Encoding: base64',
    `Content-ID: <${cid}>`, `Content-Disposition: inline; filename="${filename}"`, '', mimeBase64(image.bytes),
    `--${related}--`, `--${alternative}--`, ''
  ].join('\r\n');
}
