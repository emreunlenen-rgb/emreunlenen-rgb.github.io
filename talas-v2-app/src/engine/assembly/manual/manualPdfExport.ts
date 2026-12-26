import {PDFDocument, rgb} from 'pdf-lib';
import {embedTurkishPdfFonts} from '../pdfFonts';
import {renderIsometricSvg} from './manualIsoSvg';
import {HARDWARE_META, renderTalasManualHtml} from './talasManualEngine';
import type {EngineOptions, TalasManualInput} from './manualTypes';

const PAGE: [number, number] = [595.28, 841.89];
const RENDER_OPTS: Required<EngineOptions> = {style: 'ikea_line', calloutSize: 'xl', orientation: 'portrait'};

async function svgToPngBytes(svg: string, pixelW = 1240, pixelH = 860): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = pixelW;
    canvas.height = pixelH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas yok'));
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml;charset=utf-8'}));
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, pixelW, pixelH);
      ctx.drawImage(img, 0, 0, pixelW, pixelH);
      URL.revokeObjectURL(url);
      canvas.toBlob(async (b) => {
        if (!b) reject(new Error('PNG dönüşümü başarısız'));
        else resolve(new Uint8Array(await b.arrayBuffer()));
      }, 'image/png', 0.92);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG yüklenemedi'));
    };
    img.src = url;
  });
}

export async function buildTalasManualPdf(manual: TalasManualInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const {regular: font, bold} = await embedTurkishPdfFonts(pdf);
  const ink = rgb(0.1, 0.1, 0.1);
  const muted = rgb(0.45, 0.45, 0.45);

  const designExtra = manual.guideKind === 'tasarim' && manual.designBullets?.length ? 1 : 0;
  const total = 4 + designExtra + manual.steps.length;
  let n = 1;
  const docLabel = manual.guideKind === 'tasarim' ? 'Tasarım' : 'Montaj';

  const footer = (page: ReturnType<PDFDocument['addPage']>) => {
    page.drawText(`${manual.sku} · ${manual.name}`, {x: 40, y: 28, size: 8, font, color: muted});
    page.drawText(`TALAŞ ${docLabel} · ${n} / ${total}`, {x: PAGE[0] / 2 - 48, y: 28, size: 8, font, color: muted});
    n++;
  };

  const cover = pdf.addPage(PAGE);
  cover.drawText(manual.sku, {x: 40, y: PAGE[1] - 56, size: 11, font: bold, color: ink});
  cover.drawText(manual.name, {x: 40, y: PAGE[1] - 88, size: 22, font: bold, color: ink});
  const kindLine =
    manual.guideKind === 'tasarim' ? 'Tasarım ve üretim kılavuzu' : 'Montaj kılavuzu';
  cover.drawText(`${manual.widthMm}×${manual.depthMm}×${manual.heightMm} mm · ${manual.material}`, {
    x: 40,
    y: PAGE[1] - 108,
    size: 10,
    font,
    color: muted,
  });
  cover.drawText(kindLine, {x: 40, y: PAGE[1] - 124, size: 9, font: bold, color: ink});
  const coverSvg = renderIsometricSvg(manual, 'cover', RENDER_OPTS);
  const coverPng = await svgToPngBytes(coverSvg);
  const coverImg = await pdf.embedPng(coverPng);
  const cScale = Math.min(480 / coverImg.width, 320 / coverImg.height);
  cover.drawImage(coverImg, {x: 48, y: 200, width: coverImg.width * cScale, height: coverImg.height * cScale});
  footer(cover);

  const toolsPage = pdf.addPage(PAGE);
  toolsPage.drawText('Montaja başlamadan', {x: 40, y: PAGE[1] - 48, size: 16, font: bold, color: ink});
  let ty = PAGE[1] - 78;
  manual.prepChecklist.slice(0, 6).forEach((line) => {
    toolsPage.drawText(`• ${line}`, {x: 48, y: ty, size: 10, font, color: ink});
    ty -= 16;
  });
  ty -= 8;
  toolsPage.drawText(manual.safetyWarning.slice(0, 240), {x: 40, y: ty, size: 9, font, color: muted});
  footer(toolsPage);

  if (designExtra) {
    const designPage = pdf.addPage(PAGE);
    designPage.drawText('Tasarım özeti', {x: 40, y: PAGE[1] - 48, size: 16, font: bold, color: ink});
    let dy = PAGE[1] - 78;
    (manual.designBullets ?? []).slice(0, 8).forEach((line) => {
      designPage.drawText(`• ${line.slice(0, 96)}`, {x: 48, y: dy, size: 10, font, color: ink});
      dy -= 16;
    });
    if (manual.subtitle) {
      dy -= 8;
      designPage.drawText(manual.subtitle.slice(0, 120), {x: 40, y: dy, size: 9, font, color: muted});
    }
    footer(designPage);
  }

  const partsPage = pdf.addPage(PAGE);
  partsPage.drawText('Parçalar — patlatılmış görünüm', {x: 40, y: PAGE[1] - 48, size: 16, font: bold, color: ink});
  const exSvg = renderIsometricSvg(manual, 'exploded', RENDER_OPTS);
  const exPng = await svgToPngBytes(exSvg);
  const exImg = await pdf.embedPng(exPng);
  const exScale = Math.min(500 / exImg.width, 340 / exImg.height);
  partsPage.drawImage(exImg, {x: 40, y: 320, width: exImg.width * exScale, height: exImg.height * exScale});
  let py = 290;
  manual.parts.forEach((p) => {
    if (py < 60) return;
    partsPage.drawText(`${p.id}. ${p.code}  ${p.name}  ${p.lengthMm}×${p.widthMm}×${p.thicknessMm} mm`, {
      x: 44,
      y: py,
      size: 8.5,
      font,
      color: ink,
    });
    py -= 12;
  });
  footer(partsPage);

  const hwPage = pdf.addPage(PAGE);
  hwPage.drawText('Bağlantı elemanları', {x: 40, y: PAGE[1] - 48, size: 16, font: bold, color: ink});
  let hy = PAGE[1] - 78;
  manual.hardware.forEach((h) => {
    const meta = HARDWARE_META[h.id];
    const line = meta
      ? `• ${h.qty}× ${meta.name} · ${meta.spec}`
      : `• ${h.qty}× ${h.id}`;
    hwPage.drawText(line.slice(0, 92), {x: 48, y: hy, size: 10, font, color: ink});
    hy -= 14;
  });
  footer(hwPage);

  for (const step of manual.steps) {
    const page = pdf.addPage(PAGE);
    page.drawCircle({x: 52, y: PAGE[1] - 56, size: 14, color: ink});
    page.drawText(String(step.stepNumber), {x: step.stepNumber > 9 ? 44 : 47, y: PAGE[1] - 60, size: 12, font: bold, color: rgb(1, 1, 1)});
    page.drawText(step.title, {x: 76, y: PAGE[1] - 52, size: 14, font: bold, color: ink});
    page.drawText(step.instruction.slice(0, 220), {x: 76, y: PAGE[1] - 72, size: 9, font, color: muted});
    const stepSvg = renderIsometricSvg(manual, 'step', RENDER_OPTS, step);
    const stepPng = await svgToPngBytes(stepSvg);
    const stepImg = await pdf.embedPng(stepPng);
    const sScale = Math.min(520 / stepImg.width, 420 / stepImg.height);
    page.drawImage(stepImg, {x: 36, y: 140, width: stepImg.width * sScale, height: stepImg.height * sScale});
    footer(page);
  }

  return pdf.save();
}

export function buildTalasManualHtmlFile(manual: TalasManualInput): string {
  return renderTalasManualHtml(manual, RENDER_OPTS);
}