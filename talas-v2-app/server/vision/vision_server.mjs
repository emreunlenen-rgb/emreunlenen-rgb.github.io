// TALAŞ · Paket 01 · Sağlayıcı Bağımsız Yerel Görsel Analiz Proxy Sunucusu
// Node.js 18+ yerleşik modülleriyle (sıfır dış paket) çalışır.
// GÜVENLİK: API anahtarlarını ve ham kullanıcı görsel baytlarını ASLA loglamaz.

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_PROVIDERS = new Set(['gemini', 'openai', 'anthropic', 'custom']);
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const UNSAFE_PATTERN = /<\s*script\b|javascript\s*:|on[a-z]+\s*=|\beval\s*\(|\bnew\s+Function\s*\(/i;

const DEFAULT_MODELS = {
 gemini: 'gemini-2.5-flash',
 openai: 'gpt-4o-mini',
 anthropic: 'claude-3-5-sonnet-latest',
 custom: 'custom-vision'
};

// Yerel .env dosyasını (varsa) yalnızca eksik ortam değişkenleri için okur; anahtar loglamaz.
export function loadLocalEnvFile(envPath = path.join(__dirname, '.env')){
 try{
  if(!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for(const line of raw.split(/\r?\n/)){
   const trimmed = line.trim();
   if(!trimmed || trimmed.startsWith('#')) continue;
   const eqIdx = trimmed.indexOf('=');
   if(eqIdx <= 0) continue;
   const key = trimmed.slice(0, eqIdx).trim();
   let val = trimmed.slice(eqIdx + 1).trim();
   if((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))){
    val = val.slice(1, -1);
   }
   if(!(key in process.env) || process.env[key] === ''){
    process.env[key] = val;
   }
  }
 }catch(_){
  // .env okunamazsa sessizce ortam değişkenleriyle devam edilir
 }
}

export function getConfig(env = process.env){
 const provider = String(env.TALAS_VISION_PROVIDER || '').trim().toLowerCase();
 const apiKey = String(env.TALAS_VISION_API_KEY || '').trim();
 const model = String(env.TALAS_VISION_MODEL || '').trim() || DEFAULT_MODELS[provider] || '';
 const customEndpoint = String(env.TALAS_VISION_ENDPOINT || '').trim();
 const host = String(env.TALAS_VISION_HOST || '127.0.0.1').trim() || '127.0.0.1';
 const port = Math.max(1, Math.min(65535, Number(env.TALAS_VISION_PORT) || 8787));
 const maxBytes = Math.max(1024, Number(env.TALAS_VISION_MAX_BYTES) || 4194304);
 const timeoutMs = Math.max(1000, Number(env.TALAS_VISION_TIMEOUT_MS) || 20000);
 const maxCostUsd = Number.isFinite(Number(env.TALAS_VISION_MAX_COST_USD)) ? Math.max(0, Number(env.TALAS_VISION_MAX_COST_USD)) : 0.05;
 const estimatedCostUsd = Number.isFinite(Number(env.TALAS_VISION_ESTIMATED_COST_PER_CALL_USD)) ? Math.max(0, Number(env.TALAS_VISION_ESTIMATED_COST_PER_CALL_USD)) : 0.01;
 const allowedOrigin = String(env.TALAS_VISION_ALLOWED_ORIGIN || '*').trim() || '*';
 return {
  provider,
  apiKey,
  model,
  customEndpoint,
  host,
  port,
  maxBytes,
  timeoutMs,
  maxCostUsd,
  estimatedCostUsd,
  allowedOrigin
 };
}

// Anahtar, yetkilendirme başlığı veya görsel bayt içeriğini loglardan tamamen temizler
export function redactLog(meta){
 const out = {};
 const sensitive = /key|secret|token|auth|image|base64|dataurl|body|payload|buffer/i;
 for(const [k, v] of Object.entries(meta || {})){
  if(sensitive.test(k)){
   out[k] = '[REDACTED]';
  }else if(typeof v === 'string' && v.length > 160){
   out[k] = v.slice(0, 160) + '…';
  }else{
   out[k] = v;
  }
 }
 return out;
}

function safeLog(event, meta){
 const line = JSON.stringify(Object.assign({ ts: new Date().toISOString(), event }, redactLog(meta)));
 process.stdout.write(line + '\n');
}

export function checkMagicBytes(buf, mimeType){
 if(!Buffer.isBuffer(buf) || buf.length < 12) return false;
 if(mimeType === 'image/jpeg'){
  return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
 }
 if(mimeType === 'image/png'){
  return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
         buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
 }
 if(mimeType === 'image/webp'){
  return buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
 }
 return false;
}

export function decodeDataUrlOrBase64(body){
 if(!body || typeof body !== 'object') return { ok: false, code: 'INVALID_BODY', error: 'JSON gövdesi gerekli.' };
 let mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
 let b64 = '';
 if(typeof body.imageDataUrl === 'string' && body.imageDataUrl.startsWith('data:')){
  const m = /^data:([a-z0-9/+.-]+);base64,([a-z0-9+/=\s]+)$/i.exec(body.imageDataUrl.trim());
  if(!m) return { ok: false, code: 'INVALID_IMAGE_DATA', error: 'Geçersiz data URL biçimi.' };
  const urlMime = m[1].toLowerCase();
  if(mimeType && mimeType !== urlMime){
   return { ok: false, code: 'MIME_MISMATCH', error: 'Bildirilen MIME türü ile data URL başlığı uyuşmuyor.' };
  }
  mimeType = urlMime;
  b64 = m[2].replace(/\s+/g, '');
 }else if(typeof body.imageBase64 === 'string'){
  b64 = body.imageBase64.replace(/\s+/g, '');
 }else{
  return { ok: false, code: 'MISSING_IMAGE', error: 'Görsel verisi bulunamadı.' };
 }

 if(!ALLOWED_MIME_TYPES.has(mimeType)){
  return { ok: false, code: 'UNSUPPORTED_MIME', error: 'Yalnız JPEG, PNG ve WebP görselleri kabul edilir.' };
 }
 if(!b64 || b64.length % 4 === 1 || !/^[A-Za-z0-9+/]+=*$/.test(b64)){
  return { ok: false, code: 'INVALID_BASE64', error: 'Base64 görsel verisi bozuk.' };
 }
 const buffer = Buffer.from(b64, 'base64');
 if(buffer.length === 0){
  return { ok: false, code: 'EMPTY_IMAGE', error: 'Boş görsel verisi.' };
 }
 if(!checkMagicBytes(buffer, mimeType)){
  return { ok: false, code: 'MIME_MAGIC_MISMATCH', error: 'Dosya bayt başlığı bildirilen MIME türüyle eşleşmiyor.' };
 }
 const contentHash = crypto.createHash('sha256').update(buffer).digest('hex');
 return { ok: true, mimeType, base64: b64, buffer, contentHash };
}

function clampBbox(bbox){
 if(!Array.isArray(bbox) || bbox.length !== 4) return [0, 0, 1, 1];
 const x = Math.max(0, Math.min(1, Number(bbox[0]) || 0));
 const y = Math.max(0, Math.min(1, Number(bbox[1]) || 0));
 const w = Math.max(0, Math.min(1 - x, Number(bbox[2]) || 0));
 const h = Math.max(0, Math.min(1 - y, Number(bbox[3]) || 0));
 return [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(w.toFixed(4)), Number(h.toFixed(4))];
}

function checkSafeString(val, maxLen = 400){
 if(typeof val !== 'string') return { ok: false, error: 'Metin bekleniyor.' };
 if(UNSAFE_PATTERN.test(val)) return { ok: false, error: 'Güvensiz metin içeriği reddedildi.' };
 const cleaned = val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
 return { ok: true, value: cleaned };
}

function hasForbiddenKeys(obj, depth = 0){
 if(!obj || typeof obj !== 'object' || depth > 8) return false;
 for(const k of Object.keys(obj)){
  if(FORBIDDEN_KEYS.has(k)) return true;
  if(hasForbiddenKeys(obj[k], depth + 1)) return true;
 }
 return false;
}

export function validateProviderOutput(raw, provider, modelVersion){
 let parsed = raw;
 if(typeof raw === 'string'){
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try{
   parsed = JSON.parse(cleaned);
  }catch(_){
   return { ok: false, errors: ['Model yanıtı geçerli JSON değil.'] };
  }
 }
 if(!parsed || typeof parsed !== 'object' || Array.isArray(parsed)){
  return { ok: false, errors: ['Model yanıtı JSON nesnesi olmalıdır.'] };
 }
 if(hasForbiddenKeys(parsed)){
  return { ok: false, errors: ['Yanıt yasaklı anahtar içeriyor.'] };
 }

 const errors = [];
 const famCheck = checkSafeString(parsed.furnitureFamily, 80);
 if(!famCheck.ok || !famCheck.value) errors.push('furnitureFamily geçersiz.');

 if(!Array.isArray(parsed.partCandidates) || parsed.partCandidates.length > 80){
  errors.push('partCandidates geçerli bir dizi olmalıdır.');
 }
 if(!Array.isArray(parsed.orientations) || parsed.orientations.length > 30){
  errors.push('orientations geçerli bir dizi olmalıdır.');
 }
 if(!Array.isArray(parsed.materialCandidates) || parsed.materialCandidates.length > 30){
  errors.push('materialCandidates geçerli bir dizi olmalıdır.');
 }
 if(!Array.isArray(parsed.uncertainJoints) || parsed.uncertainJoints.length > 50){
  errors.push('uncertainJoints geçerli bir dizi olmalıdır.');
 }
 if(!Array.isArray(parsed.missingQuestions) || parsed.missingQuestions.length > 50){
  errors.push('missingQuestions geçerli bir dizi olmalıdır.');
 }
 if(!Array.isArray(parsed.evidence) || parsed.evidence.length > 80){
  errors.push('evidence geçerli bir dizi olmalıdır.');
 }
 if(errors.length) return { ok: false, errors };

 const partCandidates = [];
 for(let i = 0; i < parsed.partCandidates.length; i++){
  const p = parsed.partCandidates[i];
  if(!p || typeof p !== 'object'){ errors.push('partCandidates[' + i + '] nesne değil.'); continue; }
  const nm = checkSafeString(p.name, 120);
  if(!nm.ok || !nm.value){ errors.push('partCandidates[' + i + '].name geçersiz.'); continue; }
  const note = p.note ? checkSafeString(String(p.note), 240) : { ok: true, value: '' };
  if(!note.ok){ errors.push('partCandidates[' + i + '].note güvensiz.'); continue; }
  partCandidates.push({
   id: typeof p.id === 'string' && p.id.trim() ? p.id.trim().slice(0, 32) : ('P' + String(i + 1).padStart(2, '0')),
   name: nm.value,
   quantity: Number.isFinite(Number(p.quantity)) && Number(p.quantity) >= 1 ? Math.min(200, Math.round(Number(p.quantity))) : 1,
   orientation: typeof p.orientation === 'string' ? p.orientation.trim().slice(0, 40) : 'belirsiz',
   confidence: typeof p.confidence === 'number' && Number.isFinite(p.confidence) ? Math.max(0, Math.min(1, p.confidence)) : null,
   bbox: clampBbox(p.bbox),
   note: note.value
  });
 }

 const orientations = [];
 for(let i = 0; i < parsed.orientations.length; i++){
  const o = parsed.orientations[i];
  const rawView = typeof o === 'string' ? o : (o && typeof o.view === 'string' ? o.view : '');
  const vCheck = checkSafeString(rawView, 80);
  if(!vCheck.ok || !vCheck.value){ errors.push('orientations[' + i + '] geçersiz.'); continue; }
  orientations.push({
   view: vCheck.value,
   confidence: o && typeof o === 'object' && typeof o.confidence === 'number' ? Math.max(0, Math.min(1, o.confidence)) : null
  });
 }

 const materialCandidates = [];
 for(let i = 0; i < parsed.materialCandidates.length; i++){
  const m = parsed.materialCandidates[i];
  const rawName = typeof m === 'string' ? m : (m && typeof m.name === 'string' ? m.name : '');
  const nCheck = checkSafeString(rawName, 100);
  if(!nCheck.ok || !nCheck.value){ errors.push('materialCandidates[' + i + '] geçersiz.'); continue; }
  const noteCheck = m && typeof m === 'object' && m.note ? checkSafeString(String(m.note), 200) : { ok: true, value: '' };
  if(!noteCheck.ok){ errors.push('materialCandidates[' + i + '].note güvensiz.'); continue; }
  materialCandidates.push({
   name: nCheck.value,
   confidence: m && typeof m === 'object' && typeof m.confidence === 'number' ? Math.max(0, Math.min(1, m.confidence)) : null,
   note: noteCheck.value
  });
 }

 const uncertainJoints = [];
 for(let i = 0; i < parsed.uncertainJoints.length; i++){
  const j = parsed.uncertainJoints[i];
  if(!j || typeof j !== 'object'){ errors.push('uncertainJoints[' + i + '] nesne değil.'); continue; }
  const tCheck = checkSafeString(j.type || 'bilinmiyor', 80);
  const rCheck = checkSafeString(j.reason || 'Görselde gizli bağlantı doğrulanamadı.', 240);
  if(!tCheck.ok || !rCheck.ok){ errors.push('uncertainJoints[' + i + '] güvensiz.'); continue; }
  uncertainJoints.push({
   id: typeof j.id === 'string' && j.id.trim() ? j.id.trim().slice(0, 32) : ('j-ai-' + (i + 1)),
   type: tCheck.value || 'bilinmiyor',
   parts: Array.isArray(j.parts) ? j.parts.filter(x => typeof x === 'string').slice(0, 12) : [],
   reason: rCheck.value,
   verified: false
  });
 }

 const missingQuestions = [];
 for(let i = 0; i < parsed.missingQuestions.length; i++){
  const q = parsed.missingQuestions[i];
  if(!q || typeof q !== 'object'){ errors.push('missingQuestions[' + i + '] nesne değil.'); continue; }
  const fCheck = checkSafeString(q.field || ('soru_' + (i + 1)), 64);
  const qCheck = checkSafeString(q.question || '', 260);
  if(!fCheck.ok || !qCheck.ok || !qCheck.value){ errors.push('missingQuestions[' + i + '] geçersiz.'); continue; }
  missingQuestions.push({
   id: typeof q.id === 'string' && q.id.trim() ? q.id.trim().slice(0, 32) : ('q-ai-' + (i + 1)),
   field: fCheck.value,
   question: qCheck.value,
   unit: typeof q.unit === 'string' ? q.unit.trim().slice(0, 16) : 'mm',
   required: q.required !== false
  });
 }

 const evidence = [];
 for(let i = 0; i < parsed.evidence.length; i++){
  const ev = parsed.evidence[i];
  if(!ev || typeof ev !== 'object'){ errors.push('evidence[' + i + '] nesne değil.'); continue; }
  const tCheck = checkSafeString(ev.rawText || '', 360);
  if(!tCheck.ok || !tCheck.value){ errors.push('evidence[' + i + '].rawText geçersiz.'); continue; }
  evidence.push({
   id: typeof ev.id === 'string' && ev.id.trim() ? ev.id.trim().slice(0, 32) : ('ev-ai-' + (i + 1)),
   kind: 'gorsel_ai',
   page: 1,
   bbox: clampBbox(ev.bbox),
   rawText: tCheck.value,
   provider,
   modelVersion,
   confidence: typeof ev.confidence === 'number' && Number.isFinite(ev.confidence) ? Math.max(0, Math.min(1, ev.confidence)) : null,
   demo: false
  });
 }

 const labeledCandidates = [];
 if(Array.isArray(parsed.labeledCandidates)){
  for(let i = 0; i < Math.min(parsed.labeledCandidates.length, 30); i++){
   const lc = parsed.labeledCandidates[i];
   if(!lc || typeof lc !== 'object') continue;
   const idCheck = checkSafeString(lc.id || ('aday_' + (i + 1)), 48);
   const lblCheck = checkSafeString(lc.label || '', 120);
   if(!idCheck.ok || !lblCheck.ok || !lblCheck.value){ errors.push('labeledCandidates[' + i + '] geçersiz.'); continue; }
   const val = lc.valueMm !== undefined && lc.valueMm !== null && Number.isFinite(Number(lc.valueMm)) ? Number(lc.valueMm) : null;
   labeledCandidates.push({
    id: idCheck.value,
    label: lblCheck.value,
    valueMm: val,
    originalUnit: typeof lc.originalUnit === 'string' ? lc.originalUnit.trim().slice(0, 16) : 'mm',
    independentlyVerified: Boolean(lc.independentlyVerified === true && evidence.some(ev => /cetvel|ölçek|mm|cm|\d+/i.test(ev.rawText)))
   });
  }
 }

 if(errors.length) return { ok: false, errors };

 return {
  ok: true,
  data: {
   furnitureFamily: famCheck.value,
   scaleKnown: Boolean(parsed.scaleKnown === true && evidence.some(e => /cetvel|ölçek|mm|cm/i.test(e.rawText))),
   partCandidates,
   orientations,
   materialCandidates,
   uncertainJoints,
   missingQuestions,
   labeledCandidates,
   evidence,
   provider,
   modelVersion,
   demo: false
  }
 };
}

export function sanitizeApprovedMeasurements(list){
 if(!Array.isArray(list)) return [];
 const ALLOWED_UNITS = new Set(['mm', 'cm', 'm', 'in']);
 const out = [];
 for(let i = 0; i < Math.min(list.length, 24); i++){
  const m = list[i];
  if(!m || typeof m !== 'object') continue;
  const field = typeof m.field === 'string' ? m.field.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 48) : '';
  const val = Number(m.valueMm);
  const unit = typeof m.unit === 'string' && ALLOWED_UNITS.has(m.unit.trim().toLowerCase()) ? m.unit.trim().toLowerCase() : 'mm';
  if(!field || !Number.isFinite(val) || val <= 0 || val > 20000) continue;
  out.push({ field, valueMm: Number(val.toFixed(2)), unit });
 }
 return out;
}

const SYSTEM_PROMPT = [
 'You are a woodworking and furniture geometry inspection assistant.',
 'Analyze ONLY the provided image pixels. Do NOT guess absolute millimeter dimensions if no physical ruler or explicit written dimension is visible.',
 'If user-supplied numeric measurements are included, NEVER echo them as visually verified unless a written dimension or physical scale in the pixels independently confirms them.',
 'Return ONLY strict valid JSON (no markdown, no explanation) matching this exact structure:',
 '{',
 '  "furnitureFamily": "raf|kutu|cerceve|cekmece|masa|tezgah|kitaplik|dolap|sandalye|sehpa|serbest|belirsiz",',
 '  "scaleKnown": false,',
 '  "partCandidates": [{ "id": "P01", "name": "string", "quantity": 1, "orientation": "dikey|yatay|egik|belirsiz", "confidence": 0.7, "bbox": [0.1,0.1,0.4,0.4], "note": "string" }],',
 '  "orientations": [{ "view": "on_perspektif|yan|ust|izometrik", "confidence": 0.8 }],',
 '  "materialCandidates": [{ "name": "string", "confidence": 0.5, "note": "string" }],',
 '  "uncertainJoints": [{ "id": "j-1", "type": "bilinmiyor|kavela|gecme|vida", "parts": ["P01","P02"], "reason": "string", "verified": false }],',
 '  "missingQuestions": [{ "id": "q-1", "field": "dis_en", "question": "string", "unit": "mm", "required": true }],',
 '  "labeledCandidates": [{ "id": "dis_en", "label": "Dış genişlik", "valueMm": 800, "originalUnit": "mm", "independentlyVerified": false }],',
 '  "evidence": [{ "id": "ev-1", "bbox": [0.1,0.1,0.8,0.8], "rawText": "string", "confidence": 0.7 }]',
 '}'
].join('\n');

function buildPromptText(approvedMeasurements){
 if(!Array.isArray(approvedMeasurements) || !approvedMeasurements.length) return SYSTEM_PROMPT;
 const lines = approvedMeasurements.map(m => '- ' + m.field + ': ' + m.valueMm + ' ' + m.unit);
 return SYSTEM_PROMPT + '\n\nUser-approved numeric measurements (for consistency check only, NOT visual proof):\n' + lines.join('\n');
}

export function buildProviderRequest(cfg, decoded, approvedMeasurements = []){
 const { provider, apiKey, model, customEndpoint } = cfg;
 const promptText = buildPromptText(approvedMeasurements);
 if(provider === 'gemini'){
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  return {
   url,
   headers: {
    'Content-Type': 'application/json',
    'x-goog-api-key': apiKey
   },
   body: JSON.stringify({
    contents: [{
     role: 'user',
     parts: [
      { text: promptText },
      { inline_data: { mime_type: decoded.mimeType, data: decoded.base64 } }
     ]
    }],
    generationConfig: {
     temperature: 0.1,
     responseMimeType: 'application/json'
    }
   }),
   extractText: (json) => json && json.candidates && json.candidates[0] && json.candidates[0].content &&
    Array.isArray(json.candidates[0].content.parts)
    ? json.candidates[0].content.parts.map(p => p.text || '').join('\n')
    : null
  };
 }

 if(provider === 'openai'){
  return {
   url: 'https://api.openai.com/v1/chat/completions',
   headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + apiKey
   },
   body: JSON.stringify({
    model,
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [{
     role: 'user',
     content: [
      { type: 'text', text: promptText },
      { type: 'image_url', image_url: { url: 'data:' + decoded.mimeType + ';base64,' + decoded.base64 } }
     ]
    }]
   }),
   extractText: (json) => json && json.choices && json.choices[0] && json.choices[0].message
    ? json.choices[0].message.content
    : null
  };
 }

 if(provider === 'anthropic'){
  return {
   url: 'https://api.anthropic.com/v1/messages',
   headers: {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01'
   },
   body: JSON.stringify({
    model,
    max_tokens: 1800,
    temperature: 0.1,
    messages: [{
     role: 'user',
     content: [
      {
       type: 'image',
       source: { type: 'base64', media_type: decoded.mimeType, data: decoded.base64 }
      },
      { type: 'text', text: promptText }
     ]
    }]
   }),
   extractText: (json) => json && Array.isArray(json.content)
    ? json.content.filter(b => b && b.type === 'text').map(b => b.text || '').join('\n')
    : null
  };
 }

 if(provider === 'custom'){
  if(!customEndpoint) return null;
  const headers = { 'Content-Type': 'application/json' };
  if(apiKey) headers['Authorization'] = 'Bearer ' + apiKey;
  return {
   url: customEndpoint,
   headers,
   body: JSON.stringify({
    model,
    mimeType: decoded.mimeType,
    imageBase64: decoded.base64,
    contentHash: decoded.contentHash,
    prompt: promptText
   }),
   extractText: (json) => (typeof json === 'string' ? json : (json && json.output ? json.output : json))
  };
 }

 return null;
}

function sendJson(res, statusCode, payload, allowedOrigin){
 const text = JSON.stringify(payload);
 res.writeHead(statusCode, {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': allowedOrigin || '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store'
 });
 res.end(text);
}

function readJsonBody(req, maxEnvelopeBytes){
 return new Promise((resolve, reject) => {
  const chunks = [];
  let total = 0;
  let overflow = false;
  req.on('data', chunk => {
   total += chunk.length;
   if(total > maxEnvelopeBytes){
    overflow = true;
    req.destroy();
    return;
   }
   chunks.push(chunk);
  });
  req.on('end', () => {
   if(overflow) return reject({ statusCode: 413, code: 'FILE_TOO_LARGE', error: 'İstek boyutu sınırı aşıldı.' });
   const text = Buffer.concat(chunks).toString('utf8');
   try{
    resolve(JSON.parse(text));
   }catch(_){
    reject({ statusCode: 400, code: 'CORRUPT_JSON', error: 'İstek gövdesi geçerli JSON değil.' });
   }
  });
  req.on('error', () => {
   if(overflow) return reject({ statusCode: 413, code: 'FILE_TOO_LARGE', error: 'İstek boyutu sınırı aşıldı.' });
   reject({ statusCode: 400, code: 'READ_ERROR', error: 'İstek okunamadı.' });
  });
 });
}

export function createVisionServer(customCfg, fetchImpl = globalThis.fetch){
 const cfg = customCfg || getConfig();
 // Base64 %33 genişleme + küçük JSON üstveri payı
 const maxEnvelopeBytes = Math.ceil(cfg.maxBytes * 1.4) + 65536;

 return http.createServer(async (req, res) => {
  const startedAt = Date.now();
  const urlPath = (req.url || '/').split('?')[0];

  if(req.method === 'OPTIONS'){
   res.writeHead(204, {
    'Access-Control-Allow-Origin': cfg.allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600'
   });
   res.end();
   return;
  }

  if(req.method === 'GET' && urlPath === '/api/vision/health'){
   const configured = Boolean(ALLOWED_PROVIDERS.has(cfg.provider) && (cfg.apiKey || (cfg.provider === 'custom' && cfg.customEndpoint)));
   sendJson(res, 200, {
    ok: true,
    configured,
    provider: cfg.provider || 'unconfigured',
    modelVersion: cfg.model || 'unconfigured',
    maxBytes: cfg.maxBytes,
    timeoutMs: cfg.timeoutMs,
    maxCostUsd: cfg.maxCostUsd,
    estimatedCostUsd: cfg.estimatedCostUsd,
    demo: false
   }, cfg.allowedOrigin);
   return;
  }

  if(req.method !== 'POST' || urlPath !== '/api/vision/analyze'){
   sendJson(res, 404, { ok: false, code: 'NOT_FOUND', error: 'Uç nokta bulunamadı.', demo: false, liveApi: false }, cfg.allowedOrigin);
   return;
  }

  let body;
  try{
   body = await readJsonBody(req, maxEnvelopeBytes);
  }catch(err){
   safeLog('vision_request_rejected', { status: err.statusCode || 400, code: err.code });
   sendJson(res, err.statusCode || 400, {
    ok: false,
    code: err.code || 'BAD_REQUEST',
    error: err.error || 'Geçersiz istek.',
    demo: false,
    liveApi: false
   }, cfg.allowedOrigin);
   return;
  }

  if(body.userConsent !== true){
   safeLog('vision_consent_missing', { status: 400 });
   sendJson(res, 400, {
    ok: false,
    code: 'CONSENT_REQUIRED',
    error: 'Görselin dış API’ye gönderilmesi için açık kullanıcı onayı (userConsent: true) zorunludur.',
    demo: false,
    liveApi: false
   }, cfg.allowedOrigin);
   return;
  }

  const decoded = decodeDataUrlOrBase64(body);
  if(!decoded.ok){
   const st = decoded.code === 'UNSUPPORTED_MIME' || decoded.code === 'MIME_MAGIC_MISMATCH' ? 415 : 400;
   safeLog('vision_image_invalid', { status: st, code: decoded.code });
   sendJson(res, st, {
    ok: false,
    code: decoded.code,
    error: decoded.error,
    demo: false,
    liveApi: false
   }, cfg.allowedOrigin);
   return;
  }

  if(decoded.buffer.length > cfg.maxBytes){
   safeLog('vision_size_exceeded', { status: 413, bytes: decoded.buffer.length, maxBytes: cfg.maxBytes });
   sendJson(res, 413, {
    ok: false,
    code: 'FILE_TOO_LARGE',
    error: 'Görsel boyutu izin verilen üst sınırı (' + cfg.maxBytes + ' bayt) aşıyor.',
    demo: false,
    liveApi: false
   }, cfg.allowedOrigin);
   return;
  }

  const effectiveMaxCost = Number.isFinite(Number(body.maxCostUsd))
   ? Math.min(cfg.maxCostUsd, Math.max(0, Number(body.maxCostUsd)))
   : cfg.maxCostUsd;
  const estCost = Number.isFinite(Number(body.estimatedCostUsd))
   ? Math.max(cfg.estimatedCostUsd, Number(body.estimatedCostUsd))
   : cfg.estimatedCostUsd;

  if(estCost > effectiveMaxCost){
   safeLog('vision_cost_exceeded', { status: 402, estCost, effectiveMaxCost });
   sendJson(res, 402, {
    ok: false,
    code: 'COST_CEILING_EXCEEDED',
    error: 'Tahmini çağrı maliyeti belirlenen üst sınırı aşıyor.',
    demo: false,
    liveApi: false
   }, cfg.allowedOrigin);
   return;
  }

  if(!ALLOWED_PROVIDERS.has(cfg.provider) || (!cfg.apiKey && cfg.provider !== 'custom') || (cfg.provider === 'custom' && !cfg.customEndpoint)){
   safeLog('vision_unconfigured', { status: 501, provider: cfg.provider || 'none' });
   sendJson(res, 501, {
    ok: false,
    code: 'API_KEY_MISSING',
    error: 'Sunucuda geçerli görsel analiz sağlayıcısı veya API anahtarı yapılandırılmamış. Manuel işaretleme veya kayıtlı eğitim örnekleri kullanılabilir.',
    demo: false,
    liveApi: false
   }, cfg.allowedOrigin);
   return;
  }

  const approvedMeasurements = sanitizeApprovedMeasurements(body.approvedMeasurements);
  const reqSpec = buildProviderRequest(cfg, decoded, approvedMeasurements);
  if(!reqSpec){
   sendJson(res, 501, {
    ok: false,
    code: 'PROVIDER_UNSUPPORTED',
    error: 'Sağlayıcı yapılandırması eksik.',
    demo: false,
    liveApi: false
   }, cfg.allowedOrigin);
   return;
  }

  const ac = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
   timedOut = true;
   ac.abort();
  }, cfg.timeoutMs);

  const onClientClose = () => {
   if(!res.writableEnded) ac.abort();
  };
  req.on('close', onClientClose);

  try{
   const upstream = await fetchImpl(reqSpec.url, {
    method: 'POST',
    headers: reqSpec.headers,
    body: reqSpec.body,
    signal: ac.signal
   });
   clearTimeout(timer);
   req.off('close', onClientClose);

   if(upstream.status === 401 || upstream.status === 403){
    safeLog('vision_upstream_auth_failed', { status: upstream.status, provider: cfg.provider, hash: decoded.contentHash.slice(0, 12) });
    sendJson(res, 401, {
     ok: false,
     code: 'API_KEY_INVALID',
     error: 'Sağlayıcı kimlik doğrulaması başarısız oldu.',
     demo: false,
     liveApi: false
    }, cfg.allowedOrigin);
    return;
   }

   if(!upstream.ok){
    safeLog('vision_upstream_error', { status: upstream.status, provider: cfg.provider, hash: decoded.contentHash.slice(0, 12) });
    sendJson(res, 502, {
     ok: false,
     code: 'UPSTREAM_ERROR',
     error: 'Görsel analiz sağlayıcısı HTTP ' + upstream.status + ' döndürdü.',
     demo: false,
     liveApi: false
    }, cfg.allowedOrigin);
    return;
   }

   let upstreamJson;
   try{
    upstreamJson = await upstream.json();
   }catch(_){
    safeLog('vision_upstream_bad_json', { provider: cfg.provider, hash: decoded.contentHash.slice(0, 12) });
    sendJson(res, 502, {
     ok: false,
     code: 'CORRUPT_JSON',
     error: 'Sağlayıcı yanıtı geçerli JSON değil.',
     demo: false,
     liveApi: false
    }, cfg.allowedOrigin);
    return;
   }

   const extracted = reqSpec.extractText(upstreamJson);
   const validated = validateProviderOutput(extracted, cfg.provider, cfg.model);
   if(!validated.ok){
    safeLog('vision_schema_invalid', { provider: cfg.provider, hash: decoded.contentHash.slice(0, 12), errorCount: validated.errors.length });
    sendJson(res, 502, {
     ok: false,
     code: 'INVALID_MODEL_RESPONSE',
     error: 'Sağlayıcı çıktısı katı TALAŞ şemasından geçemedi.',
     validationErrors: validated.errors,
     demo: false,
     liveApi: false
    }, cfg.allowedOrigin);
    return;
   }

   safeLog('vision_analyze_ok', {
    provider: cfg.provider,
    model: cfg.model,
    hash: decoded.contentHash.slice(0, 12),
    ms: Date.now() - startedAt
   });

   sendJson(res, 200, Object.assign({
    ok: true,
    liveApi: true,
    contentHash: decoded.contentHash
   }, validated.data), cfg.allowedOrigin);
  }catch(err){
   clearTimeout(timer);
   req.off('close', onClientClose);
   if(timedOut){
    safeLog('vision_timeout', { provider: cfg.provider, hash: decoded.contentHash.slice(0, 12), timeoutMs: cfg.timeoutMs });
    sendJson(res, 504, {
     ok: false,
     code: 'TIMEOUT',
     error: 'Görsel analiz isteği zaman aşımına uğradı.',
     demo: false,
     liveApi: false
    }, cfg.allowedOrigin);
    return;
   }
   if(err && err.name === 'AbortError'){
    safeLog('vision_aborted', { provider: cfg.provider, hash: decoded.contentHash.slice(0, 12) });
    if(!res.writableEnded){
     sendJson(res, 499, { ok: false, code: 'ABORTED', error: 'İstek iptal edildi.', demo: false, liveApi: false }, cfg.allowedOrigin);
    }
    return;
   }
   safeLog('vision_network_error', { provider: cfg.provider, hash: decoded.contentHash.slice(0, 12) });
   sendJson(res, 502, {
    ok: false,
    code: 'NETWORK_ERROR',
    error: 'Görsel analiz sağlayıcısına erişilemedi.',
    demo: false,
    liveApi: false
   }, cfg.allowedOrigin);
  }
 });
}

// Doğrudan çalıştırıldığında sunucuyu başlat
const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if(isDirectRun){
 loadLocalEnvFile();
 const cfg = getConfig();
 const server = createVisionServer(cfg);
 server.listen(cfg.port, cfg.host, () => {
  safeLog('vision_server_started', {
   host: cfg.host,
   port: cfg.port,
   provider: cfg.provider || 'unconfigured',
   configured: Boolean(ALLOWED_PROVIDERS.has(cfg.provider) && (cfg.apiKey || (cfg.provider === 'custom' && cfg.customEndpoint)))
  });
 });
}
