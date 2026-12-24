import {PDFDocument, type PDFPage, type PDFFont, rgb} from 'pdf-lib';
import {embedTurkishPdfFonts} from './pdfFonts';
import {enumerateNumberedInstances, formatProductDims} from './partNumbering';
import type {AssemblyProject} from './types';

const PAGE: [number, number] = [841.89, 595.28];
const INK = rgb(0.11, 0.12, 0.11);
const MUTED = rgb(0.42, 0.41, 0.38);
const LINE = rgb(0.9, 0.88, 0.84);
const ACCENT = rgb(0.84, 0.58, 0.29);
const GREEN = rgb(0.11, 0.16, 0.14);

export interface BookletImages {
  coverAssembled: Blob;
  exploded: Blob;
  steps: Blob[];
}

async function embedPng(pdf: PDFDocument, blob: Blob) {
  return pdf.embedPng(await blob.arrayBuffer());
}

function footer(page: PDFPage, font: PDFFont, code: string, pageNum: number, total: number) {
  page.drawLine({start: {x: 40, y: 36}, end: {x: PAGE[0] - 40, y: 36}, thickness: 0.6, color: LINE});
  page.drawText(code, {x: 40, y: 20, size: 8, font, color: MUTED});
  page.drawText(`${pageNum} / ${total}`, {
    x: PAGE[0] / 2 - 18,
    y: 20,
    size: 8,
    font,
    color: MUTED,
  });
  page.drawText('TALAŞ · Montaj', {x: PAGE[0] - 120, y: 20, size: 8, font, color: MUTED});
}

function stepBadge(page: PDFPage, bold: PDFFont, x: number, y: number, n: number) {
  page.drawCircle({x, y, size: 16, color: INK});
  const t = String(n);
  page.drawText(t, {x: x - (t.length > 1 ? 7 : 4), y: y - 5, size: 12, font: bold, color: rgb(1, 1, 1)});
}

function drawPartsStrip(
  page: PDFPage,
  font: PDFFont,
  bold: PDFFont,
  project: AssemblyProject,
  partCodes: string[],
  x: number,
  y: number
) {
  page.drawText('Bu adımda', {x, y, size: 9, font: bold, color: MUTED});
  let yy = y - 16;
  const listed = project.source.parts.filter((p) => partCodes.includes(p.kod));
  for (const p of listed) {
    page.drawRectangle({x, y: yy - 12, width: 200, height: 26, borderColor: LINE, borderWidth: 0.8, color: rgb(0.99, 0.98, 0.96)});
    page.drawText(`${p.kod}`, {x: x + 8, y: yy, size: 11, font: bold, color: INK});
    page.drawText(`${p.adet}×  ${p.boy}×${p.en}×${p.kalinlik} mm`, {x: x + 44, y: yy - 1, size: 8, font, color: MUTED});
    yy -= 32;
  }
}

export async function buildIkeaStyleBookletPdf(
  project: AssemblyProject,
  images: BookletImages
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const {regular: font, bold} = await embedTurkishPdfFonts(pdf);
  const numbered = enumerateNumberedInstances(project);

  const stepPages = project.steps.filter((s) => s.index > 0).length;
  const totalPages = 4 + stepPages;

  let pageNum = 1;

  const cover = pdf.addPage(PAGE);
  cover.drawRectangle({x: 0, y: 0, width: PAGE[0], height: PAGE[1], color: rgb(0.99, 0.98, 0.96)});
  const coverImg = await embedPng(pdf, images.coverAssembled);
  const cScale = Math.min((PAGE[0] - 80) / coverImg.width, (PAGE[1] - 120) / coverImg.height);
  const cW = coverImg.width * cScale;
  const cH = coverImg.height * cScale;
  cover.drawImage(coverImg, {x: (PAGE[0] - cW) / 2, y: 80, width: cW, height: cH});
  cover.drawRectangle({x: 40, y: PAGE[1] - 130, width: 360, height: 88, color: rgb(1, 1, 1), borderColor: LINE, borderWidth: 1});
  cover.drawText(project.furnitureCode, {x: 52, y: PAGE[1] - 68, size: 11, font: bold, color: ACCENT});
  cover.drawText(project.name, {x: 52, y: PAGE[1] - 92, size: 20, font: bold, color: GREEN});
  cover.drawText(formatProductDims(project), {x: 52, y: PAGE[1] - 112, size: 10, font, color: MUTED});
  cover.drawText(project.source.wood, {x: 52, y: PAGE[1] - 126, size: 9, font, color: MUTED});
  footer(cover, font, project.furnitureCode, pageNum++, totalPages);

  const partsPage = pdf.addPage(PAGE);
  partsPage.drawText('Parçalar ve numaralar', {x: 40, y: PAGE[1] - 48, size: 18, font: bold, color: INK});
  partsPage.drawText(
    'Patlatılmış görünümdeki numaralar montaj adımlarıyla aynıdır.',
    {x: 40, y: PAGE[1] - 68, size: 9, font, color: MUTED}
  );
  const exImg = await embedPng(pdf, images.exploded);
  const exScale = Math.min(420 / exImg.width, 380 / exImg.height);
  partsPage.drawImage(exImg, {
    x: 40,
    y: 72,
    width: exImg.width * exScale,
    height: exImg.height * exScale,
  });
  let ty = PAGE[1] - 100;
  const colX = 480;
  partsPage.drawText('Liste', {x: colX, y: ty, size: 11, font: bold, color: INK});
  ty -= 18;
  for (const {instance: inst, number: num} of numbered) {
    if (ty < 70) break;
    partsPage.drawCircle({x: colX + 6, y: ty + 4, size: 8, color: INK});
    partsPage.drawText(String(num), {x: colX + (num > 9 ? 2 : 4), y: ty, size: 7, font: bold, color: rgb(1, 1, 1)});
    const line = `${inst.partCode}  ${inst.label}`;
    partsPage.drawText(line, {x: colX + 20, y: ty + 1, size: 8, font, color: INK});
    partsPage.drawText(
      `${Math.round(inst.size.x)}×${Math.round(inst.size.y)}×${Math.round(inst.size.z)} mm`,
      {x: colX + 20, y: ty - 10, size: 7, font, color: MUTED}
    );
    ty -= 26;
  }
  footer(partsPage, font, project.furnitureCode, pageNum++, totalPages);

  const hwPage = pdf.addPage(PAGE);
  hwPage.drawText('Bağlantı elemanları ve araçlar', {x: 40, y: PAGE[1] - 48, size: 18, font: bold, color: INK});
  let hy = PAGE[1] - 88;
  project.hardware.forEach((h) => {
    hwPage.drawText(`• ${h}`, {x: 48, y: hy, size: 10, font, color: INK});
    hy -= 16;
  });
  hy -= 12;
  hwPage.drawText('Önerilen araçlar', {x: 40, y: hy, size: 12, font: bold, color: INK});
  hy -= 18;
  project.tools.forEach((t) => {
    hwPage.drawText(`• ${t}`, {x: 48, y: hy, size: 10, font, color: INK});
    hy -= 14;
  });
  if (project.safety) {
    hwPage.drawRectangle({x: 40, y: 120, width: PAGE[0] - 80, height: 72, color: rgb(1, 0.97, 0.92), borderColor: ACCENT, borderWidth: 1});
    hwPage.drawText('Güvenlik', {x: 52, y: 168, size: 10, font: bold, color: INK});
    hwPage.drawText(project.safety.slice(0, 220), {x: 52, y: 148, size: 9, font, color: MUTED});
  }
  if (!project.validation.ok) {
    hwPage.drawText('Doğrulama: eksik veya kontrol edilmemiş üretim verisi mevcut.', {
      x: 40,
      y: 96,
      size: 8,
      font: bold,
      color: rgb(0.65, 0.2, 0.1),
    });
  }
  footer(hwPage, font, project.furnitureCode, pageNum++, totalPages);

  const intro = pdf.addPage(PAGE);
  intro.drawText('Montaja başlamadan', {x: 40, y: PAGE[1] - 48, size: 18, font: bold, color: INK});
  const tips = [
    'Düz, temiz bir zemin ve yeterli aydınlatma kullanın.',
    'Parça numaralarını patlatılmış görünümle eşleştirin.',
    'Her adımı tamamladıktan sonra sonraki adıma geçin.',
    'Kuru prova önerilen adımlarda tutkalsız deneyin.',
  ];
  let iy = PAGE[1] - 86;
  tips.forEach((t) => {
    intro.drawText(`• ${t}`, {x: 48, y: iy, size: 10, font, color: INK});
    iy -= 18;
  });
  footer(intro, font, project.furnitureCode, pageNum++, totalPages);

  for (let i = 0; i < project.steps.length; i++) {
    const step = project.steps[i];
    if (step.index === 0) continue;
    const imgBlob = images.steps[i];
    if (!imgBlob) continue;

    const page = pdf.addPage(PAGE);
    const stepN = step.index;
    stepBadge(page, bold, 52, PAGE[1] - 52, stepN);
    page.drawText(`ADIM ${String(stepN).padStart(2, '0')}`, {x: 76, y: PAGE[1] - 58, size: 10, font: bold, color: MUTED});
    page.drawText(step.title, {x: 76, y: PAGE[1] - 78, size: 16, font: bold, color: INK});
    const summary = step.summary.length > 380 ? `${step.summary.slice(0, 377)}...` : step.summary;
    page.drawText(summary, {x: 76, y: PAGE[1] - 98, size: 9, font, color: MUTED});

    const codes = [
      ...new Set(
        project.instances
          .filter((inst) => step.highlightPartIds.includes(inst.id) || step.partIds.includes(inst.id))
          .map((inst) => inst.partCode)
      ),
    ];
    if (codes.length) drawPartsStrip(page, font, bold, project, codes, 520, PAGE[1] - 140);

    const sImg = await embedPng(pdf, imgBlob);
    const areaW = 460;
    const areaH = 400;
    const sScale = Math.min(areaW / sImg.width, areaH / sImg.height);
    page.drawImage(sImg, {
      x: 40,
      y: 64,
      width: sImg.width * sScale,
      height: sImg.height * sScale,
    });
    page.drawRectangle({x: 39, y: 63, width: sImg.width * sScale + 2, height: sImg.height * sScale + 2, borderColor: LINE, borderWidth: 0.8});
    footer(page, font, project.furnitureCode, pageNum++, totalPages);
  }

  return pdf.save();
}