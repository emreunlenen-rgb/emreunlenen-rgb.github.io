#!/usr/bin/env node
/**
 * TALAŞ — Automated Image-to-3D Robot Script (Flow / Studio Photo → Photorealistic .GLB)
 *
 * Converts studio reference product photographs under:
 *   kilavuzlar/assets/images/{slug}.jpg (or .png)
 * into photorealistic PBR .glb models saved directly to:
 *   kilavuzlar/assets/models/{slug}.glb
 *
 * Once saved in kilavuzlar/assets/models/{slug}.glb, TALAŞ automatically loads the
 * photorealistic GLB inside Three.js with studio RoomEnvironment lighting & 3D pin calibration.
 *
 * Supported 3D AI Providers:
 *   1. Tripo3D v2.5 (Recommended for sharp industrial tools) -> env TRIPO_API_KEY
 *   2. Meshy-5 Image-to-3D                                   -> env MESHY_API_KEY
 *
 * Usage:
 *   TRIPO_API_KEY="tsk_..." node scripts/batch-image-to-3d.mjs --slug=bosch-gts-254
 *   TRIPO_API_KEY="tsk_..." node scripts/batch-image-to-3d.mjs --all
 *   MESHY_API_KEY="msy_..." node scripts/batch-image-to-3d.mjs --provider=meshy --slug=scheppach-hbs261
 */

import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const CATALOG_PATH = path.join(ROOT, 'kilavuzlar', 'catalog.json');
const IMAGES_DIR = path.join(ROOT, 'kilavuzlar', 'assets', 'images');
const SRC_IMAGES_DIR = path.join(ROOT, 'src', 'assets', 'images');
const MODELS_DIR = path.join(ROOT, 'kilavuzlar', 'assets', 'models');

fs.mkdirSync(MODELS_DIR, {recursive: true});

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const clean = arg.replace(/^--/, '');
    const [k, v] = clean.split('=');
    return [k, v ?? 'true'];
  })
);

const provider = (args.provider || (process.env.MESHY_API_KEY && !process.env.TRIPO_API_KEY ? 'meshy' : 'tripo')).toLowerCase();
const targetSlug = args.slug || null;
const runAll = args.all === 'true';

function findReferenceImage(slug) {
  const candidates = [
    path.join(IMAGES_DIR, `${slug}.jpg`),
    path.join(IMAGES_DIR, `${slug}.png`),
    path.join(IMAGES_DIR, `${slug}.webp`),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  // Fallback: check generated studio references in src/assets/images/
  if (fs.existsSync(SRC_IMAGES_DIR)) {
    const prefix = `ref_${slug.replace(/-/g, '_')}`;
    const match = fs.readdirSync(SRC_IMAGES_DIR).find((f) => f.startsWith(prefix));
    if (match) return path.join(SRC_IMAGES_DIR, match);
  }
  return null;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function generateViaTripo(slug, imagePath, outPath) {
  const apiKey = process.env.TRIPO_API_KEY;
  if (!apiKey) {
    throw new Error('TRIPO_API_KEY ortam değişkeni tanımlı değil. (https://platform.tripo3d.ai)');
  }

  // 1. Upload studio image
  const imgBuffer = fs.readFileSync(imagePath);
  const ext = path.extname(imagePath).toLowerCase().replace('.', '') || 'jpeg';
  const form = new FormData();
  form.append('file', new Blob([imgBuffer], {type: `image/${ext === 'jpg' ? 'jpeg' : ext}`}), path.basename(imagePath));

  const uploadRes = await fetch('https://api.tripo3d.ai/v2/openapi/upload', {
    method: 'POST',
    headers: {Authorization: `Bearer ${apiKey}`},
    body: form,
  });
  const uploadJson = await uploadRes.json();
  if (!uploadRes.ok || !uploadJson?.data?.image_token) {
    throw new Error(`Tripo upload failed: ${JSON.stringify(uploadJson)}`);
  }

  // 2. Start image_to_model task with PBR textures
  const taskRes = await fetch('https://api.tripo3d.ai/v2/openapi/task', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'image_to_model',
      model_version: 'v2.5-20250123',
      file: {type: ext === 'jpg' ? 'jpg' : ext, file_token: uploadJson.data.image_token},
      pbr: true,
      texture: true,
    }),
  });
  const taskJson = await taskRes.json();
  const taskId = taskJson?.data?.task_id;
  if (!taskRes.ok || !taskId) {
    throw new Error(`Tripo task creation failed: ${JSON.stringify(taskJson)}`);
  }

  console.log(`[Tripo3D] ${slug} üretiliyor (task_id=${taskId})...`);

  // 3. Poll until success
  for (let attempt = 0; attempt < 90; attempt++) {
    await sleep(4000);
    const pollRes = await fetch(`https://api.tripo3d.ai/v2/openapi/task/${taskId}`, {
      headers: {Authorization: `Bearer ${apiKey}`},
    });
    const pollJson = await pollRes.json();
    const status = pollJson?.data?.status;
    if (status === 'success') {
      const glbUrl = pollJson.data.output?.pbr_model || pollJson.data.output?.model;
      if (!glbUrl) throw new Error('Tripo çıktı GLB URL bulunamadı.');
      const glbRes = await fetch(glbUrl);
      const glbBuf = Buffer.from(await glbRes.arrayBuffer());
      fs.writeFileSync(outPath, glbBuf);
      console.log(`[OK] ${slug} -> ${outPath} (${(glbBuf.length / 1024 / 1024).toFixed(2)} MB)`);
      return;
    }
    if (status === 'failed' || status === 'cancelled') {
      throw new Error(`Tripo görevi başarısız oldu: ${JSON.stringify(pollJson.data)}`);
    }
  }
  throw new Error(`Tripo zaman aşımı: ${slug}`);
}

async function generateViaMeshy(slug, imagePath, outPath) {
  const apiKey = process.env.MESHY_API_KEY;
  if (!apiKey) {
    throw new Error('MESHY_API_KEY ortam değişkeni tanımlı değil. (https://www.meshy.ai)');
  }

  const ext = path.extname(imagePath).toLowerCase().replace('.', '') || 'jpeg';
  const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
  const dataUri = `data:${mime};base64,${fs.readFileSync(imagePath).toString('base64')}`;

  const createRes = await fetch('https://api.meshy.ai/openapi/v1/image-to-3d', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      image_url: dataUri,
      enable_pbr: true,
      should_remesh: true,
      should_texture: true,
    }),
  });
  const createJson = await createRes.json();
  const taskId = createJson?.result;
  if (!createRes.ok || !taskId) {
    throw new Error(`Meshy task creation failed: ${JSON.stringify(createJson)}`);
  }

  console.log(`[Meshy] ${slug} üretiliyor (task_id=${taskId})...`);

  for (let attempt = 0; attempt < 90; attempt++) {
    await sleep(5000);
    const pollRes = await fetch(`https://api.meshy.ai/openapi/v1/image-to-3d/${taskId}`, {
      headers: {Authorization: `Bearer ${apiKey}`},
    });
    const pollJson = await pollRes.json();
    if (pollJson.status === 'SUCCEEDED' && pollJson.model_urls?.glb) {
      const glbRes = await fetch(pollJson.model_urls.glb);
      const glbBuf = Buffer.from(await glbRes.arrayBuffer());
      fs.writeFileSync(outPath, glbBuf);
      console.log(`[OK] ${slug} -> ${outPath} (${(glbBuf.length / 1024 / 1024).toFixed(2)} MB)`);
      return;
    }
    if (pollJson.status === 'FAILED' || pollJson.status === 'EXPIRED') {
      throw new Error(`Meshy görevi başarısız oldu: ${JSON.stringify(pollJson)}`);
    }
  }
  throw new Error(`Meshy zaman aşımı: ${slug}`);
}

async function main() {
  if (!targetSlug && !runAll) {
    console.log('Kullanım:');
    console.log('  TRIPO_API_KEY="..." node scripts/batch-image-to-3d.mjs --slug=bosch-gts-254');
    console.log('  MESHY_API_KEY="..." node scripts/batch-image-to-3d.mjs --provider=meshy --slug=scheppach-hbs261');
    console.log('  TRIPO_API_KEY="..." node scripts/batch-image-to-3d.mjs --all');
    process.exit(0);
  }

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8'));
  const allProducts = catalog.categories.flatMap((c) => c.types.flatMap((t) => t.products));
  const queue = targetSlug ? allProducts.filter((p) => p.slug === targetSlug) : allProducts;

  if (queue.length === 0) {
    console.error(`Cihaz bulunamadı: ${targetSlug}`);
    process.exit(1);
  }

  for (const product of queue) {
    const outPath = path.join(MODELS_DIR, `${product.slug}.glb`);
    if (fs.existsSync(outPath) && !args.force) {
      console.log(`[ATLA] ${product.slug}.glb zaten mevcut (--force ile üzerine yazabilirsiniz).`);
      continue;
    }
    const imgPath = findReferenceImage(product.slug);
    if (!imgPath) {
      console.warn(
        `[BEKLİYOR] ${product.slug} için referans görsel yok. Lütfen ${path.join(
          'kilavuzlar/assets/images',
          `${product.slug}.jpg`
        )} konumuna Google Flow / üretici görselini ekleyin.`
      );
      continue;
    }

    if (provider === 'meshy') {
      await generateViaMeshy(product.slug, imgPath, outPath);
    } else {
      await generateViaTripo(product.slug, imgPath, outPath);
    }
  }
}

main().catch((err) => {
  console.error('[HATA]', err.message);
  process.exit(1);
});
