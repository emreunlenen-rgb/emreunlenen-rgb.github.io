import fontkit from '@pdf-lib/fontkit';
import {PDFDocument, StandardFonts} from 'pdf-lib';
import type {PDFFont} from 'pdf-lib';

function fontFileUrl(fileName: string): string {
  const path = `fonts/${fileName}`;
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL(path, document.baseURI).href;
  }
  const base = import.meta.env.BASE_URL || './';
  const root = base.endsWith('/') ? base : `${base}/`;
  return `${root}${path}`;
}

export async function embedTurkishPdfFonts(
  pdf: PDFDocument
): Promise<{regular: PDFFont; bold: PDFFont}> {
  pdf.registerFontkit(fontkit);
  try {
    const [regRes, boldRes] = await Promise.all([
      fetch(fontFileUrl('NotoSans-Regular.ttf')),
      fetch(fontFileUrl('NotoSans-Bold.ttf')),
    ]);
    if (!regRes.ok || !boldRes.ok) throw new Error('Font dosyası bulunamadı');
    const regular = await pdf.embedFont(await regRes.arrayBuffer(), {subset: true});
    const bold = await pdf.embedFont(await boldRes.arrayBuffer(), {subset: true});
    return {regular, bold};
  } catch {
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    return {regular, bold};
  }
}