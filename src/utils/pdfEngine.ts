import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export interface PdfMetadataInfo {
  pageCount: number;
  widthPt: number;
  heightPt: number;
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string;
  modificationDate: string;
}

export interface PagePlanItem {
  id: string;
  sourceIndex: number; // 0-based page index in source PDF
  rotation: number; // 0, 90, 180, 270
  thumbnail?: string;
}

export interface ImageInputItem {
  id: string;
  name: string;
  dataUrl: string;
  caption?: string;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.88, 0.11, 0.28];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime = 'application/pdf'): void {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  const blob = new Blob([buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadTextFile(text: string, filename: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function parsePageRanges(input: string, maxPages: number): number[] {
  const cleaned = input.trim();
  if (!cleaned) return Array.from({ length: maxPages }, (_, i) => i);
  const set = new Set<number>();
  const parts = cleaned.split(/[,\s;]+/);
  for (const part of parts) {
    if (!part) continue;
    if (part.includes('-')) {
      const [aStr, bStr] = part.split('-');
      const a = Math.max(1, parseInt(aStr, 10));
      const b = Math.min(maxPages, parseInt(bStr, 10));
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        const start = Math.min(a, b);
        const end = Math.max(a, b);
        for (let p = start; p <= end; p++) set.add(p - 1);
      }
    } else {
      const n = parseInt(part, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= maxPages) set.add(n - 1);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

export async function inspectPdfBytes(bytes: Uint8Array): Promise<PdfMetadataInfo> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const first = doc.getPageCount() > 0 ? doc.getPage(0).getSize() : { width: 595, height: 842 };
  const creation = doc.getCreationDate();
  const mod = doc.getModificationDate();
  return {
    pageCount: doc.getPageCount(),
    widthPt: Math.round(first.width),
    heightPt: Math.round(first.height),
    title: doc.getTitle() || '',
    author: doc.getAuthor() || '',
    subject: doc.getSubject() || '',
    keywords: doc.getKeywords() || '',
    creator: doc.getCreator() || '',
    producer: doc.getProducer() || '',
    creationDate: creation ? creation.toISOString().slice(0, 10) : '',
    modificationDate: mod ? mod.toISOString().slice(0, 10) : '',
  };
}

export async function renderPdfThumbnails(
  bytes: Uint8Array,
  maxPages = 60,
  scale = 0.45
): Promise<string[]> {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;
  const total = Math.min(pdf.numPages, maxPages);
  const thumbs: string[] = [];

  for (let i = 1; i <= total; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      thumbs.push(canvas.toDataURL('image/jpeg', 0.8));
    }
  }
  await loadingTask.destroy();
  return thumbs;
}

export async function renderPdfAllPages(
  bytes: Uint8Array,
  format: 'png' | 'jpeg' | 'webp' = 'png',
  scale = 2,
  quality = 0.92
): Promise<{ pageNumber: number; dataUrl: string; width: number; height: number; byteSize: number }[]> {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;
  const results: { pageNumber: number; dataUrl: string; width: number; height: number; byteSize: number }[] = [];
  const mime = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (format === 'jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const dataUrl = canvas.toDataURL(mime, quality);
      const byteSize = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
      results.push({ pageNumber: i, dataUrl, width: canvas.width, height: canvas.height, byteSize });
    }
  }
  await loadingTask.destroy();
  return results;
}

export async function extractPdfText(
  bytes: Uint8Array
): Promise<{ pages: { pageNumber: number; text: string }[]; fullText: string; wordCount: number }> {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;
  const pages: { pageNumber: number; text: string }[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    pages.push({ pageNumber: i, text: strings.join(' ').replace(/\s+/g, ' ').trim() });
  }
  await loadingTask.destroy();
  const fullText = pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`).join('\n\n');
  const wordCount = fullText.split(/\s+/).filter(Boolean).length;
  return { pages, fullText, wordCount };
}

export async function mergePdfs(fileByteList: Uint8Array[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const bytes of fileByteList) {
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await out.copyPages(src, src.getPageIndices());
    copied.forEach((p) => out.addPage(p));
  }
  return out.save();
}

export async function extractPdfPages(bytes: Uint8Array, indices: number[]): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const valid = indices.filter((i) => i >= 0 && i < src.getPageCount());
  const copied = await out.copyPages(src, valid.length ? valid : src.getPageIndices());
  copied.forEach((p) => out.addPage(p));
  return out.save();
}

export async function organizePdf(bytes: Uint8Array, plan: PagePlanItem[]): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  for (const item of plan) {
    if (item.sourceIndex < 0 || item.sourceIndex >= src.getPageCount()) continue;
    const [copied] = await out.copyPages(src, [item.sourceIndex]);
    const currentRot = copied.getRotation().angle;
    copied.setRotation(degrees((currentRot + item.rotation) % 360));
    out.addPage(copied);
  }
  return out.save();
}

async function normalizeImageToBytes(dataUrl: string): Promise<{ bytes: Uint8Array; kind: 'png' | 'jpg' }> {
  if (dataUrl.startsWith('data:image/png')) {
    const res = await fetch(dataUrl);
    return { bytes: new Uint8Array(await res.arrayBuffer()), kind: 'png' };
  }
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    const res = await fetch(dataUrl);
    return { bytes: new Uint8Array(await res.arrayBuffer()), kind: 'jpg' };
  }
  // Convert webp / remote / svg via offscreen canvas to JPEG
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width || 1200;
      canvas.height = img.naturalHeight || img.height || 800;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas unavailable'));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(async (blob) => {
        if (!blob) return reject(new Error('Failed to encode image'));
        resolve({ bytes: new Uint8Array(await blob.arrayBuffer()), kind: 'jpg' });
      }, 'image/jpeg', 0.92);
    };
    img.onerror = () => reject(new Error('Unable to load image for PDF'));
    img.src = dataUrl;
  });
}

export async function imagesToPdf(
  items: ImageInputItem[],
  opts: {
    pageSize: 'A4' | 'Letter' | 'Square' | 'Fit';
    orientation: 'portrait' | 'landscape';
    marginPt: number;
    includeCaptions: boolean;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  for (const item of items) {
    const { bytes, kind } = await normalizeImageToBytes(item.dataUrl);
    const embedded = kind === 'png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);

    let pw = 595.28, ph = 841.89;
    if (opts.pageSize === 'Letter') { pw = 612; ph = 792; }
    else if (opts.pageSize === 'Square') { pw = 612; ph = 612; }
    else if (opts.pageSize === 'Fit') { pw = embedded.width + opts.marginPt * 2; ph = embedded.height + opts.marginPt * 2 + (opts.includeCaptions && item.caption ? 26 : 0); }

    if (opts.pageSize !== 'Fit' && opts.pageSize !== 'Square' && opts.orientation === 'landscape') {
      const tmp = pw;
      pw = ph;
      ph = tmp;
    }

    const page = doc.addPage([pw, ph]);
    const captionRoom = opts.includeCaptions && item.caption ? 28 : 0;
    const availW = Math.max(20, pw - opts.marginPt * 2);
    const availH = Math.max(20, ph - opts.marginPt * 2 - captionRoom);
    const scale = Math.min(availW / embedded.width, availH / embedded.height);
    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;
    const x = (pw - drawW) / 2;
    const y = opts.marginPt + captionRoom + (availH - drawH) / 2;

    page.drawImage(embedded, { x, y, width: drawW, height: drawH });

    if (opts.includeCaptions && item.caption) {
      const safeCap = item.caption.replace(/[^\x20-\x7E]/g, '').slice(0, 90);
      if (safeCap) {
        const tw = font.widthOfTextAtSize(safeCap, 11);
        page.drawText(safeCap, {
          x: Math.max(opts.marginPt, (pw - tw) / 2),
          y: opts.marginPt + 8,
          size: 11,
          font,
          color: rgb(0.25, 0.28, 0.34),
        });
      }
    }
  }
  return doc.save();
}

export async function watermarkPdf(
  bytes: Uint8Array,
  opts: {
    text: string;
    colorHex: string;
    opacity: number;
    fontSize: number;
    angle: number;
    position: 'center' | 'top' | 'bottom' | 'tile';
    pageRange: string;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const [r, g, b] = hexToRgbNorm(opts.colorHex);
  const safeText = opts.text.replace(/[^\x20-\x7E]/g, '').trim() || 'WATERMARK';
  const indices = parsePageRanges(opts.pageRange, doc.getPageCount());

  for (const idx of indices) {
    const page = doc.getPage(idx);
    const { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(safeText, opts.fontSize);

    if (opts.position === 'tile') {
      for (let y = 80; y < height; y += 190) {
        for (let x = 40; x < width; x += Math.max(160, tw + 80)) {
          page.drawText(safeText, {
            x,
            y,
            size: Math.max(14, opts.fontSize * 0.6),
            font,
            color: rgb(r, g, b),
            opacity: opts.opacity,
            rotate: degrees(opts.angle),
          });
        }
      }
    } else {
      const x = (width - tw * Math.cos((opts.angle * Math.PI) / 180)) / 2;
      const y = opts.position === 'top' ? height - 80 : opts.position === 'bottom' ? 60 : height / 2;
      page.drawText(safeText, {
        x: Math.max(20, x),
        y,
        size: opts.fontSize,
        font,
        color: rgb(r, g, b),
        opacity: opts.opacity,
        rotate: degrees(opts.angle),
      });
    }
  }
  return doc.save();
}

export async function addPageNumbersPdf(
  bytes: Uint8Array,
  opts: {
    format: 'num' | 'page_of' | 'slash';
    position: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right' | 'top-left';
    headerText?: string;
    footerText?: string;
    fontSize: number;
    colorHex: string;
    startNumber: number;
    skipFirst: boolean;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const [r, g, b] = hexToRgbNorm(opts.colorHex);
  const total = doc.getPageCount();

  for (let i = 0; i < total; i++) {
    if (opts.skipFirst && i === 0) continue;
    const page = doc.getPage(i);
    const { width, height } = page.getSize();
    const n = opts.startNumber + i;
    const label = opts.format === 'page_of' ? `Page ${n} of ${opts.startNumber + total - 1}` : opts.format === 'slash' ? `${n} / ${opts.startNumber + total - 1}` : `${n}`;
    const tw = font.widthOfTextAtSize(label, opts.fontSize);

    const isTop = opts.position.startsWith('top');
    const y = isTop ? height - 28 : 20;
    const x = opts.position.endsWith('left') ? 28 : opts.position.endsWith('right') ? width - tw - 28 : (width - tw) / 2;

    page.drawText(label, { x, y, size: opts.fontSize, font, color: rgb(r, g, b) });

    if (opts.headerText?.trim()) {
      const h = opts.headerText.replace(/[^\x20-\x7E]/g, '').slice(0, 80);
      if (h) page.drawText(h, { x: 28, y: height - 28, size: Math.max(8, opts.fontSize - 1), font, color: rgb(0.45, 0.48, 0.55) });
    }
    if (opts.footerText?.trim()) {
      const f = opts.footerText.replace(/[^\x20-\x7E]/g, '').slice(0, 80);
      if (f) page.drawText(f, { x: 28, y: 20, size: Math.max(8, opts.fontSize - 1), font, color: rgb(0.45, 0.48, 0.55) });
    }
  }
  return doc.save();
}

export async function textToPdf(opts: {
  title: string;
  subtitle: string;
  body: string;
  pageSize: 'A4' | 'Letter';
  fontSize: number;
  accentHex: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [r, g, b] = hexToRgbNorm(opts.accentHex);

  const pw = opts.pageSize === 'Letter' ? 612 : 595.28;
  const ph = opts.pageSize === 'Letter' ? 792 : 841.89;
  const margin = 52;
  const maxWidth = pw - margin * 2;
  const lineHeight = opts.fontSize * 1.5;

  const sanitize = (s: string) => s.replace(/[^\x20-\x7E\n]/g, ' ');
  const wrapParagraph = (para: string, f: typeof font, size: number) => {
    const words = para.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (f.widthOfTextAtSize(next, size) > maxWidth) {
        if (cur) lines.push(cur);
        cur = w;
      } else cur = next;
    }
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  };

  let page = doc.addPage([pw, ph]);
  let y = ph - margin;

  // Accent top bar
  page.drawRectangle({ x: 0, y: ph - 10, width: pw, height: 10, color: rgb(r, g, b) });

  if (opts.title.trim()) {
    const titleSafe = sanitize(opts.title.trim());
    page.drawText(titleSafe, { x: margin, y: y - 16, size: 22, font: bold, color: rgb(0.08, 0.1, 0.15) });
    y -= 36;
  }
  if (opts.subtitle.trim()) {
    const subSafe = sanitize(opts.subtitle.trim());
    page.drawText(subSafe, { x: margin, y: y - 6, size: 11, font, color: rgb(0.4, 0.44, 0.52) });
    y -= 28;
  }
  page.drawLine({ start: { x: margin, y }, end: { x: pw - margin, y }, thickness: 1, color: rgb(0.85, 0.87, 0.9) });
  y -= 24;

  const paragraphs = sanitize(opts.body).split('\n');
  for (const para of paragraphs) {
    const lines = wrapParagraph(para, font, opts.fontSize);
    for (const line of lines) {
      if (y < margin + lineHeight) {
        page = doc.addPage([pw, ph]);
        y = ph - margin;
      }
      if (line) {
        page.drawText(line, { x: margin, y, size: opts.fontSize, font, color: rgb(0.15, 0.18, 0.24) });
      }
      y -= lineHeight;
    }
    y -= 4;
  }

  return doc.save();
}

export async function updatePdfMetadata(
  bytes: Uint8Array,
  meta: { title: string; author: string; subject: string; keywords: string; creator: string }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.setTitle(meta.title);
  doc.setAuthor(meta.author);
  doc.setSubject(meta.subject);
  doc.setKeywords(meta.keywords.split(',').map((k) => k.trim()).filter(Boolean));
  doc.setCreator(meta.creator || 'Memory Vault PDF Studio');
  doc.setModificationDate(new Date());
  return doc.save();
}

export async function stampSignatureOnPdf(
  bytes: Uint8Array,
  sigDataUrl: string,
  opts: { pageNumber: number; posXPercent: number; posYPercent: number; widthPt: number }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const idx = Math.min(doc.getPageCount() - 1, Math.max(0, opts.pageNumber - 1));
  const page = doc.getPage(idx);
  const { width, height } = page.getSize();

  const { bytes: sigBytes, kind } = await normalizeImageToBytes(sigDataUrl);
  const embedded = kind === 'png' ? await doc.embedPng(sigBytes) : await doc.embedJpg(sigBytes);
  const drawW = opts.widthPt;
  const drawH = (embedded.height / embedded.width) * drawW;

  const x = Math.max(0, Math.min(width - drawW, (opts.posXPercent / 100) * (width - drawW)));
  const y = Math.max(0, Math.min(height - drawH, ((100 - opts.posYPercent) / 100) * (height - drawH)));

  page.drawImage(embedded, { x, y, width: drawW, height: drawH });
  return doc.save();
}

export async function compressPdf(
  bytes: Uint8Array,
  mode: 'lossless' | 'balanced' | 'compact'
): Promise<Uint8Array> {
  if (mode === 'lossless') {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    return doc.save({ useObjectStreams: true });
  }
  const scale = mode === 'balanced' ? 1.5 : 1.05;
  const quality = mode === 'balanced' ? 0.72 : 0.48;
  const pages = await renderPdfAllPages(bytes, 'jpeg', scale, quality);
  const doc = await PDFDocument.create();
  for (const pg of pages) {
    const res = await fetch(pg.dataUrl);
    const imgBytes = new Uint8Array(await res.arrayBuffer());
    const embedded = await doc.embedJpg(imgBytes);
    const page = doc.addPage([pg.width / scale, pg.height / scale]);
    page.drawImage(embedded, { x: 0, y: 0, width: pg.width / scale, height: pg.height / scale });
  }
  return doc.save({ useObjectStreams: true });
}
