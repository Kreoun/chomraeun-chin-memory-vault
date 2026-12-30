import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  CopyPlus,
  Download,
  FileImage,
  FileMinus,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Hash,
  Image as ImageIcon,
  Info,
  Layers,
  Loader2,
  PenTool,
  RotateCcw,
  RotateCw,
  Scissors,
  Stamp,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { Photo } from '../../types';
import {
  addPageNumbersPdf,
  compressPdf,
  downloadBytes,
  downloadTextFile,
  extractPdfPages,
  extractPdfText,
  formatFileSize,
  ImageInputItem,
  imagesToPdf,
  inspectPdfBytes,
  mergePdfs,
  organizePdf,
  PagePlanItem,
  parsePageRanges,
  PdfMetadataInfo,
  renderPdfAllPages,
  renderPdfThumbnails,
  stampSignatureOnPdf,
  textToPdf,
  updatePdfMetadata,
  watermarkPdf,
} from '../../utils/pdfEngine';
import { triggerConfettiBurst } from '../../utils/confetti';
import { Language, TRANSLATIONS } from '../../utils/translations';
import { SignaturePad } from './SignaturePad';

export type PdfToolId =
  | 'merge'
  | 'split'
  | 'organize'
  | 'images_to_pdf'
  | 'pdf_to_images'
  | 'watermark'
  | 'numbers'
  | 'text_to_pdf'
  | 'extract_text'
  | 'metadata'
  | 'sign'
  | 'compress';

interface PdfStudioViewProps {
  photos: Photo[];
  language: Language;
  onBackToGallery: () => void;
}

interface LoadedPdfFile {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
  size: number;
}

const PDF_TOOLS: {
  id: PdfToolId;
  label: string;
  desc: string;
  accent: string;
  gradient: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'merge', label: 'Merge', desc: 'Combine multiple PDFs', accent: '#f43f5e', gradient: 'from-rose-500 to-orange-500', icon: FilePlus2 },
  { id: 'split', label: 'Split / Extract', desc: 'Pick pages or ranges', accent: '#f59e0b', gradient: 'from-amber-500 to-rose-500', icon: Scissors },
  { id: 'organize', label: 'Organize', desc: 'Reorder, rotate & delete', accent: '#8b5cf6', gradient: 'from-violet-500 to-indigo-500', icon: Layers },
  { id: 'images_to_pdf', label: 'Images → PDF', desc: 'Photos & Vault albums', accent: '#ec4899', gradient: 'from-pink-500 to-violet-500', icon: ImageIcon },
  { id: 'pdf_to_images', label: 'PDF → Images', desc: 'Export PNG / JPG / WebP', accent: '#0ea5e9', gradient: 'from-sky-500 to-cyan-500', icon: FileImage },
  { id: 'watermark', label: 'Watermark', desc: 'Text & tiled stamps', accent: '#06b6d4', gradient: 'from-cyan-500 to-blue-500', icon: Stamp },
  { id: 'numbers', label: 'Page Numbers', desc: 'Headers & footers', accent: '#10b981', gradient: 'from-emerald-500 to-teal-500', icon: Hash },
  { id: 'text_to_pdf', label: 'Text → PDF', desc: 'Write clean documents', accent: '#6366f1', gradient: 'from-indigo-500 to-sky-500', icon: FileText },
  { id: 'extract_text', label: 'Extract Text', desc: 'Read & copy all text', accent: '#14b8a6', gradient: 'from-teal-500 to-emerald-500', icon: FileSpreadsheet },
  { id: 'metadata', label: 'Metadata', desc: 'Inspect & edit info', accent: '#475569', gradient: 'from-slate-600 to-indigo-600', icon: Info },
  { id: 'sign', label: 'Sign PDF', desc: 'Draw & stamp signature', accent: '#be123c', gradient: 'from-rose-600 to-pink-600', icon: PenTool },
  { id: 'compress', label: 'Compress', desc: 'Shrink PDF file size', accent: '#f97316', gradient: 'from-orange-500 to-amber-500', icon: Zap },
];

export const PdfStudioView: React.FC<PdfStudioViewProps> = ({
  photos,
  language,
  onBackToGallery,
}) => {
  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const [activeTool, setActiveTool] = useState<PdfToolId>('merge');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Merge queue
  const [mergeFiles, setMergeFiles] = useState<LoadedPdfFile[]>([]);

  // Single active PDF for split/organize/watermark/numbers/extract/metadata/sign/compress/pdf_to_images
  const [singleFile, setSingleFile] = useState<LoadedPdfFile | null>(null);
  const [metaInfo, setMetaInfo] = useState<PdfMetadataInfo | null>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [pagePlan, setPagePlan] = useState<PagePlanItem[]>([]);

  // Split state
  const [rangeText, setRangeText] = useState('1');
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set([0]));

  // Images -> PDF
  const [imageItems, setImageItems] = useState<ImageInputItem[]>([]);
  const [imgPageSize, setImgPageSize] = useState<'A4' | 'Letter' | 'Square' | 'Fit'>('A4');
  const [imgOrient, setImgOrient] = useState<'portrait' | 'landscape'>('portrait');
  const [imgMargin, setImgMargin] = useState(24);
  const [imgCaptions, setImgCaptions] = useState(true);

  // PDF -> Images
  const [exportFmt, setExportFmt] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [exportScale, setExportScale] = useState(2);
  const [renderedImages, setRenderedImages] = useState<{ pageNumber: number; dataUrl: string; width: number; height: number; byteSize: number }[]>([]);

  // Watermark
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmColor, setWmColor] = useState('#e11d48');
  const [wmOpacity, setWmOpacity] = useState(0.28);
  const [wmSize, setWmSize] = useState(46);
  const [wmAngle, setWmAngle] = useState(-35);
  const [wmPos, setWmPos] = useState<'center' | 'top' | 'bottom' | 'tile'>('center');
  const [wmRange, setWmRange] = useState('');

  // Page numbers
  const [numFmt, setNumFmt] = useState<'num' | 'page_of' | 'slash'>('page_of');
  const [numPos, setNumPos] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right' | 'top-left'>('bottom-center');
  const [numHeader, setNumHeader] = useState('');
  const [numFooter, setNumFooter] = useState('');
  const [numSize, setNumSize] = useState(10);
  const [numColor, setNumColor] = useState('#334155');
  const [numStart, setNumStart] = useState(1);
  const [numSkipFirst, setNumSkipFirst] = useState(false);

  // Text -> PDF
  const [docTitle, setDocTitle] = useState('Family Notes & Milestones');
  const [docSubtitle, setDocSubtitle] = useState('CHOMRAEUN-CHIN Memory Vault Document');
  const [docBody, setDocBody] = useState('Write or paste your letter, wedding vow, checklist, invoice, or story here.\n\nThis document exports cleanly into a crisp multi-page PDF ready to share or print.');
  const [docSize, setDocSize] = useState<'A4' | 'Letter'>('A4');
  const [docFontSize, setDocFontSize] = useState(12);
  const [docAccent, setDocAccent] = useState('#e11d48');

  // Extract text
  const [extracted, setExtracted] = useState<{ pages: { pageNumber: number; text: string }[]; fullText: string; wordCount: number } | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  // Metadata edit
  const [editMeta, setEditMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '' });

  // Signature
  const [sigDataUrl, setSigDataUrl] = useState('');
  const [sigPage, setSigPage] = useState(1);
  const [sigX, setSigX] = useState(72);
  const [sigY, setSigY] = useState(84);
  const [sigWidth, setSigWidth] = useState(150);

  // Compress
  const [compressMode, setCompressMode] = useState<'lossless' | 'balanced' | 'compact'>('balanced');
  const [compressStats, setCompressStats] = useState<{ before: number; after: number } | null>(null);

  const activeToolDef = PDF_TOOLS.find((item) => item.id === activeTool) || PDF_TOOLS[0];

  const notify = (type: 'ok' | 'err', msg: string) => {
    setStatus({ type, msg });
    if (type === 'ok') triggerConfettiBurst({ variant: 'like' });
  };

  // Load single PDF bytes and build metadata + thumbnails
  const loadSinglePdf = async (file: File) => {
    setBusy(true);
    setStatus(null);
    setExtracted(null);
    setRenderedImages([]);
    setCompressStats(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const info = await inspectPdfBytes(bytes);
      const loaded: LoadedPdfFile = {
        id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        bytes,
        pageCount: info.pageCount,
        size: bytes.byteLength,
      };
      setSingleFile(loaded);
      setMetaInfo(info);
      setEditMeta({
        title: info.title,
        author: info.author,
        subject: info.subject,
        keywords: info.keywords,
        creator: info.creator || 'Memory Vault PDF Studio',
      });
      setRangeText(`1-${info.pageCount}`);
      setSelectedPages(new Set(Array.from({ length: info.pageCount }, (_, i) => i)));
      setSigPage(1);

      const rendered = await renderPdfThumbnails(bytes, 48, 0.42);
      setThumbs(rendered);
      setPagePlan(
        Array.from({ length: info.pageCount }, (_, i) => ({
          id: `pg-${i}-${Date.now()}`,
          sourceIndex: i,
          rotation: 0,
          thumbnail: rendered[i],
        }))
      );
    } catch (err) {
      notify('err', `Could not read PDF: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleIncomingPdfFiles = async (fileList: FileList | File[]) => {
    const pdfs = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (pdfs.length === 0) {
      notify('err', 'Please select valid .pdf file(s).');
      return;
    }
    if (activeTool === 'merge') {
      setBusy(true);
      setStatus(null);
      try {
        const added: LoadedPdfFile[] = [];
        for (const f of pdfs) {
          const bytes = new Uint8Array(await f.arrayBuffer());
          const info = await inspectPdfBytes(bytes);
          added.push({
            id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: f.name,
            bytes,
            pageCount: info.pageCount,
            size: bytes.byteLength,
          });
        }
        setMergeFiles((prev) => [...prev, ...added]);
      } catch (err) {
        notify('err', `Failed to load PDF: ${(err as Error).message}`);
      } finally {
        setBusy(false);
      }
    } else {
      await loadSinglePdf(pdfs[0]);
    }
  };

  const handleIncomingImages = async (fileList: FileList | File[]) => {
    const imgs = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return;
    const loaded: ImageInputItem[] = [];
    for (const file of imgs) {
      const dataUrl = await new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.readAsDataURL(file);
      });
      loaded.push({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        dataUrl,
        caption: file.name.replace(/\.[^.]+$/, ''),
      });
    }
    setImageItems((prev) => [...prev, ...loaded]);
  };

  const handleAddVaultPhotos = () => {
    const picks = photos.slice(0, 8).map((p) => ({
      id: `vault-${p.id}-${Date.now()}`,
      name: p.title,
      dataUrl: p.url,
      caption: p.title,
    }));
    if (!picks.length) {
      notify('err', 'No photos found in your Memory Vault yet.');
      return;
    }
    setImageItems((prev) => [...prev, ...picks]);
  };

  // Sync range text when clicking thumbnails in Split mode
  useEffect(() => {
    if (activeTool === 'split' && singleFile) {
      const arr = Array.from<number>(selectedPages).sort((a, b) => a - b).map((i) => i + 1);
      if (arr.length > 0 && arr.length <= singleFile.pageCount) {
        setRangeText(arr.join(', '));
      }
    }
  }, [selectedPages, activeTool, singleFile]);

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setStatus(null);
    try {
      await fn();
    } catch (err) {
      notify('err', (err as Error).message || 'Operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const next = idx + dir;
    if (next < 0 || next >= arr.length) return arr;
    const copy = [...arr];
    [copy[idx], copy[next]] = [copy[next], copy[idx]];
    return copy;
  };

  const needsSinglePdf = ['split', 'organize', 'pdf_to_images', 'watermark', 'numbers', 'extract_text', 'metadata', 'sign', 'compress'].includes(activeTool);

  return (
    <div id="pdf-studio-view" className="space-y-6 pt-2">
      {/* Studio Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        <div
          className="absolute inset-0 pointer-events-none opacity-15 dark:opacity-20"
          style={{
            background:
              'radial-gradient(circle at 10% 15%, #f43f5e, transparent 42%), radial-gradient(circle at 88% 18%, #6366f1, transparent 40%), radial-gradient(circle at 52% 95%, #10b981, transparent 45%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold">12 PDF tools</span>
              <span aria-hidden="true">·</span>
              <span>Private browser-side processing</span>
              <span aria-hidden="true">·</span>
              <span>No uploads to external servers</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {t.pdfStudio.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.pdfStudio.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToGallery}
            className="self-start lg:self-auto px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {t.pdfStudio.backToGallery}
          </button>
        </div>
      </div>

      {/* 12-Tool Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {PDF_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              id={`pdf-tool-${tool.id}`}
              type="button"
              onClick={() => {
                setActiveTool(tool.id);
                setStatus(null);
              }}
              className={`relative text-left p-3.5 rounded-2xl border transition-all overflow-hidden cursor-pointer ${
                isActive
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div
                className={`absolute top-0 inset-x-0 h-1 ${isActive ? 'opacity-100' : 'opacity-70'}`}
                style={{ backgroundColor: tool.accent }}
              />
              <div className="flex items-center gap-2 pt-0.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-xs font-semibold truncate">{tool.label}</span>
              </div>
              <div className={`mt-1 text-[11px] truncate ${isActive ? 'opacity-80' : 'text-slate-500 dark:text-slate-400'}`}>
                {tool.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Status Toast Banner */}
      {status && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-sm font-medium ${
            status.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {status.type === 'ok' ? <Check className="w-4 h-4 shrink-0" /> : <FileMinus className="w-4 h-4 shrink-0" />}
            <span>{status.msg}</span>
          </div>
          <button type="button" onClick={() => setStatus(null)} className="text-xs underline cursor-pointer">
            Dismiss
          </button>
        </motion.div>
      )}

      {/* Active Workspace Surface */}
      <motion.section
        key={activeTool}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg"
      >
        <div className={`h-1.5 w-full bg-gradient-to-r ${activeToolDef.gradient}`} />

        <div className="p-5 sm:p-6 space-y-6">
          {/* Shared PDF Dropzone for Merge & Single PDF Tools */}
          {(activeTool === 'merge' || needsSinglePdf) && (
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleIncomingPdfFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all cursor-pointer ${
                isDragging
                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-400 dark:hover:border-slate-500'
              }`}
            >
              <Upload className="w-7 h-7 mx-auto mb-2" style={{ color: activeToolDef.accent }} />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {t.pdfStudio.dropTitle}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t.pdfStudio.dropSub}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple={activeTool === 'merge'}
                onChange={(e) => {
                  if (e.target.files) handleIncomingPdfFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>
          )}

          {/* Active Single File Info Bar */}
          {needsSinglePdf && singleFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {singleFile.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {singleFile.pageCount} {t.pdfStudio.pagesLabel} · {formatFileSize(singleFile.size)}
                  {metaInfo ? ` · ${metaInfo.widthPt}×${metaInfo.heightPt} pt` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSingleFile(null);
                  setMetaInfo(null);
                  setThumbs([]);
                  setPagePlan([]);
                  setRenderedImages([]);
                  setExtracted(null);
                  setCompressStats(null);
                }}
                className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                {t.pdfStudio.clearFiles}
              </button>
            </div>
          )}

          {/* ========= 1. MERGE ========= */}
          {activeTool === 'merge' && (
            <div className="space-y-4">
              {mergeFiles.length > 0 && (
                <div className="space-y-2">
                  {mergeFiles.map((f, idx) => (
                    <div key={f.id} className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                      <div className="min-w-0 flex items-center gap-3">
                        <span className="font-mono text-xs tabular-nums text-slate-500">{idx + 1}.</span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{f.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{f.pageCount} pages · {formatFileSize(f.size)}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => setMergeFiles((p) => moveItem(p, idx, -1))} disabled={idx === 0} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setMergeFiles((p) => moveItem(p, idx, 1))} disabled={idx === mergeFiles.length - 1} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setMergeFiles((p) => p.filter((x) => x.id !== f.id))} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busy || mergeFiles.length < 2}
                  onClick={() => runAction(async () => {
                    const out = await mergePdfs(mergeFiles.map((f) => f.bytes));
                    downloadBytes(out, `merged-${Date.now()}.pdf`);
                    notify('ok', `Merged ${mergeFiles.length} PDFs (${formatFileSize(out.byteLength)}).`);
                  })}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 text-white text-sm font-semibold shadow-md disabled:opacity-40 cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>Merge & Download PDF</span>
                </button>
                {mergeFiles.length > 0 && (
                  <button type="button" onClick={() => setMergeFiles([])} className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer">
                    {t.pdfStudio.clearFiles}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ========= 2. SPLIT / EXTRACT ========= */}
          {activeTool === 'split' && singleFile && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1 space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Pages or ranges (e.g. 1-3, 5, 7)
                  </label>
                  <input
                    type="text"
                    value={rangeText}
                    onChange={(e) => {
                      setRangeText(e.target.value);
                      setSelectedPages(new Set(parsePageRanges(e.target.value, singleFile.pageCount)));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(async () => {
                    const indices = parsePageRanges(rangeText, singleFile.pageCount);
                    const out = await extractPdfPages(singleFile.bytes, indices);
                    downloadBytes(out, `extracted-${singleFile.name}`);
                    notify('ok', `Extracted ${indices.length} page(s) (${formatFileSize(out.byteLength)}).`);
                  })}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-white text-sm font-semibold shadow-md cursor-pointer whitespace-nowrap"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
                  <span>Extract Selected PDF</span>
                </button>
              </div>

              {thumbs.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {thumbs.map((src, idx) => {
                    const active = selectedPages.has(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedPages((prev) => {
                            const next = new Set(prev);
                            if (next.has(idx)) next.delete(idx);
                            else next.add(idx);
                            return next;
                          });
                        }}
                        className={`relative rounded-xl overflow-hidden border-2 p-1 bg-white dark:bg-slate-800 cursor-pointer transition-all ${
                          active ? 'border-amber-500 shadow-md' : 'border-slate-200 dark:border-slate-700 opacity-55'
                        }`}
                      >
                        <img src={src} alt={`Page ${idx + 1}`} className="w-full h-auto rounded-lg" />
                        <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          Page {idx + 1}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========= 3. ORGANIZE ========= */}
          {activeTool === 'organize' && singleFile && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {pagePlan.map((item, idx) => (
                  <div key={item.id} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2 space-y-2">
                    <div className="aspect-[3/4] rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden p-1">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={`Page ${item.sourceIndex + 1}`}
                          className="max-w-full max-h-full object-contain transition-transform duration-200"
                          style={{ transform: `rotate(${item.rotation}deg)` }}
                        />
                      ) : (
                        <span className="text-xs font-mono text-slate-400">#{item.sourceIndex + 1}</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 px-1">
                      <span>P{item.sourceIndex + 1}</span>
                      <span>{item.rotation}°</span>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <button type="button" onClick={() => setPagePlan((p) => moveItem(p, idx, -1))} disabled={idx === 0} className="p-1 rounded-lg bg-white dark:bg-slate-700 disabled:opacity-30 cursor-pointer" title="Move left"><ArrowLeft className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setPagePlan((p) => p.map((x) => x.id === item.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x))} className="p-1 rounded-lg bg-white dark:bg-slate-700 cursor-pointer" title="Rotate right"><RotateCw className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setPagePlan((p) => p.map((x) => x.id === item.id ? { ...x, rotation: (x.rotation + 270) % 360 } : x))} className="p-1 rounded-lg bg-white dark:bg-slate-700 cursor-pointer" title="Rotate left"><RotateCcw className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setPagePlan((p) => [...p.slice(0, idx + 1), { ...item, id: `dup-${Date.now()}-${Math.random()}` }, ...p.slice(idx + 1)])} className="p-1 rounded-lg bg-white dark:bg-slate-700 cursor-pointer" title="Duplicate"><CopyPlus className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setPagePlan((p) => moveItem(p, idx, 1))} disabled={idx === pagePlan.length - 1} className="p-1 rounded-lg bg-white dark:bg-slate-700 disabled:opacity-30 cursor-pointer" title="Move right"><ArrowRight className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setPagePlan((p) => p.filter((x) => x.id !== item.id))} className="p-1 rounded-lg text-rose-500 bg-white dark:bg-slate-700 cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={busy || pagePlan.length === 0}
                onClick={() => runAction(async () => {
                  const out = await organizePdf(singleFile.bytes, pagePlan);
                  downloadBytes(out, `organized-${singleFile.name}`);
                  notify('ok', `Saved organized PDF with ${pagePlan.length} page(s).`);
                })}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 text-white text-sm font-semibold shadow-md disabled:opacity-40 cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Save Organized PDF</span>
              </button>
            </div>
          )}

          {/* ========= 4. IMAGES -> PDF ========= */}
          {activeTool === 'images_to_pdf' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Images</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddVaultPhotos}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-pink-300 dark:border-pink-800 bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300 text-xs font-semibold cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Import from Memory Vault</span>
                </button>
                <input ref={imgInputRef} type="file" accept="image/*" multiple onChange={(e) => { if (e.target.files) handleIncomingImages(e.target.files); e.target.value = ''; }} className="hidden" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Page Size</span>
                  <select value={imgPageSize} onChange={(e) => setImgPageSize(e.target.value as 'A4' | 'Letter' | 'Square' | 'Fit')} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <option value="A4">A4</option>
                    <option value="Letter">Letter</option>
                    <option value="Square">Square</option>
                    <option value="Fit">Fit to Image</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Orientation</span>
                  <select value={imgOrient} onChange={(e) => setImgOrient(e.target.value as 'portrait' | 'landscape')} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Margin ({imgMargin} pt)</span>
                  <input type="range" min={0} max={72} value={imgMargin} onChange={(e) => setImgMargin(Number(e.target.value))} className="w-full mt-2 accent-pink-500" />
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 pt-5 cursor-pointer">
                  <input type="checkbox" checked={imgCaptions} onChange={(e) => setImgCaptions(e.target.checked)} className="rounded" />
                  <span>Include captions</span>
                </label>
              </div>

              {imageItems.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {imageItems.map((img, idx) => (
                    <div key={img.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-1.5 bg-slate-50 dark:bg-slate-800/60 space-y-1.5">
                      <img src={img.dataUrl} alt={img.name} referrerPolicy="no-referrer" className="w-full h-24 object-cover rounded-lg" />
                      <div className="flex items-center justify-between">
                        <button type="button" onClick={() => setImageItems((p) => moveItem(p, idx, -1))} disabled={idx === 0} className="p-1 disabled:opacity-30 cursor-pointer"><ArrowLeft className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => setImageItems((p) => moveItem(p, idx, 1))} disabled={idx === imageItems.length - 1} className="p-1 disabled:opacity-30 cursor-pointer"><ArrowRight className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => setImageItems((p) => p.filter((x) => x.id !== img.id))} className="p-1 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={busy || imageItems.length === 0}
                onClick={() => runAction(async () => {
                  const out = await imagesToPdf(imageItems, { pageSize: imgPageSize, orientation: imgOrient, marginPt: imgMargin, includeCaptions: imgCaptions });
                  downloadBytes(out, `images-${Date.now()}.pdf`);
                  notify('ok', `Built PDF with ${imageItems.length} image(s) (${formatFileSize(out.byteLength)}).`);
                })}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-500 text-white text-sm font-semibold shadow-md disabled:opacity-40 cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Convert {imageItems.length || ''} Images to PDF</span>
              </button>
            </div>
          )}

          {/* ========= 5. PDF -> IMAGES ========= */}
          {activeTool === 'pdf_to_images' && singleFile && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Format</span>
                  <select value={exportFmt} onChange={(e) => setExportFmt(e.target.value as 'png' | 'jpeg' | 'webp')} className="block px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <option value="png">PNG (Sharp)</option>
                    <option value="jpeg">JPG (Compact)</option>
                    <option value="webp">WebP (Modern)</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Quality Scale</span>
                  <select value={exportScale} onChange={(e) => setExportScale(Number(e.target.value))} className="block px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <option value={1}>1× (Fast Preview)</option>
                    <option value={2}>2× (Crisp HD)</option>
                    <option value={3}>3× (Print Ultra)</option>
                  </select>
                </label>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(async () => {
                    const out = await renderPdfAllPages(singleFile.bytes, exportFmt, exportScale, 0.92);
                    setRenderedImages(out);
                    notify('ok', `Rendered ${out.length} ${exportFmt.toUpperCase()} image(s).`);
                  })}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 text-white text-sm font-semibold shadow-md cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileImage className="w-4 h-4" />}
                  <span>Render Pages</span>
                </button>
              </div>

              {renderedImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {renderedImages.map((img) => (
                    <div key={img.pageNumber} className="rounded-2xl border border-slate-200 dark:border-slate-700 p-2 bg-slate-50 dark:bg-slate-800/60 space-y-2">
                      <img src={img.dataUrl} alt={`Page ${img.pageNumber}`} className="w-full h-auto rounded-lg" />
                      <div className="flex items-center justify-between text-xs px-1">
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">P{img.pageNumber} · {formatFileSize(img.byteSize)}</span>
                        <a
                          href={img.dataUrl}
                          download={`${singleFile.name.replace(/\.pdf$/i, '')}-p${img.pageNumber}.${exportFmt}`}
                          className="font-semibold text-sky-600 dark:text-sky-400 hover:underline"
                        >
                          Save
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========= 6. WATERMARK ========= */}
          {activeTool === 'watermark' && singleFile && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1 text-xs sm:col-span-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Watermark text</span>
                  <input type="text" value={wmText} onChange={(e) => setWmText(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Color</span>
                  <input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Opacity ({Math.round(wmOpacity * 100)}%)</span>
                  <input type="range" min={0.08} max={0.9} step={0.02} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full accent-cyan-500" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Size ({wmSize} pt)</span>
                  <input type="range" min={16} max={96} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="w-full accent-cyan-500" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Angle ({wmAngle}°)</span>
                  <input type="range" min={-90} max={90} value={wmAngle} onChange={(e) => setWmAngle(Number(e.target.value))} className="w-full accent-cyan-500" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Layout</span>
                  <select value={wmPos} onChange={(e) => setWmPos(e.target.value as 'center' | 'top' | 'bottom' | 'tile')} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <option value="center">Centered</option>
                    <option value="tile">Tiled Pattern</option>
                    <option value="top">Top Banner</option>
                    <option value="bottom">Bottom Banner</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs sm:col-span-2">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Pages (blank = all, e.g. 1-3)</span>
                  <input type="text" value={wmRange} onChange={(e) => setWmRange(e.target.value)} placeholder="All pages" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono text-slate-900 dark:text-white" />
                </label>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(async () => {
                  const out = await watermarkPdf(singleFile.bytes, { text: wmText, colorHex: wmColor, opacity: wmOpacity, fontSize: wmSize, angle: wmAngle, position: wmPos, pageRange: wmRange });
                  downloadBytes(out, `watermarked-${singleFile.name}`);
                  notify('ok', 'Applied watermark and downloaded PDF.');
                })}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white text-sm font-semibold shadow-md cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Stamp className="w-4 h-4" />}
                <span>Apply Watermark & Download</span>
              </button>
            </div>
          )}

          {/* ========= 7. PAGE NUMBERS ========= */}
          {activeTool === 'numbers' && singleFile && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Number Format</span>
                  <select value={numFmt} onChange={(e) => setNumFmt(e.target.value as 'num' | 'page_of' | 'slash')} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <option value="page_of">Page 1 of N</option>
                    <option value="slash">1 / N</option>
                    <option value="num">1</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Position</span>
                  <select value={numPos} onChange={(e) => setNumPos(e.target.value as typeof numPos)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <option value="bottom-center">Bottom Center</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-center">Top Center</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Color</span>
                  <input type="color" value={numColor} onChange={(e) => setNumColor(e.target.value)} className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Header Text (optional)</span>
                  <input type="text" value={numHeader} onChange={(e) => setNumHeader(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Footer Text (optional)</span>
                  <input type="text" value={numFooter} onChange={(e) => setNumFooter(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white" />
                </label>
                <div className="flex items-center gap-4 pt-5 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={numSkipFirst} onChange={(e) => setNumSkipFirst(e.target.checked)} />
                    <span>Skip cover</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span>Start:</span>
                    <input type="number" min={1} value={numStart} onChange={(e) => setNumStart(Math.max(1, Number(e.target.value)))} className="w-14 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums" />
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span>Pt:</span>
                    <input type="number" min={7} max={24} value={numSize} onChange={(e) => setNumSize(Math.max(7, Number(e.target.value)))} className="w-14 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums" />
                  </label>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(async () => {
                  const out = await addPageNumbersPdf(singleFile.bytes, { format: numFmt, position: numPos, headerText: numHeader, footerText: numFooter, fontSize: numSize, colorHex: numColor, startNumber: numStart, skipFirst: numSkipFirst });
                  downloadBytes(out, `numbered-${singleFile.name}`);
                  notify('ok', 'Added page numbers and downloaded PDF.');
                })}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-semibold shadow-md cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Hash className="w-4 h-4" />}
                <span>Stamp Page Numbers & Download</span>
              </button>
            </div>
          )}

          {/* ========= 8. TEXT -> PDF ========= */}
          {activeTool === 'text_to_pdf' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Document Title</span>
                  <input type="text" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white" />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Subtitle</span>
                  <input type="text" value={docSubtitle} onChange={(e) => setDocSubtitle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white" />
                </label>
              </div>
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Content</span>
                <textarea rows={8} value={docBody} onChange={(e) => setDocBody(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white leading-relaxed" />
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <select value={docSize} onChange={(e) => setDocSize(e.target.value as 'A4' | 'Letter')} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white">
                  <option value="A4">A4 Page</option>
                  <option value="Letter">US Letter</option>
                </select>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>Font: {docFontSize}pt</span>
                  <input type="range" min={9} max={20} value={docFontSize} onChange={(e) => setDocFontSize(Number(e.target.value))} className="accent-indigo-500" />
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>Accent:</span>
                  <input type="color" value={docAccent} onChange={(e) => setDocAccent(e.target.value)} className="w-8 h-8 rounded-lg cursor-pointer" />
                </label>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(async () => {
                    const out = await textToPdf({ title: docTitle, subtitle: docSubtitle, body: docBody, pageSize: docSize, fontSize: docFontSize, accentHex: docAccent });
                    downloadBytes(out, `${docTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'document'}.pdf`);
                    notify('ok', `Created document PDF (${formatFileSize(out.byteLength)}).`);
                  })}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-sky-500 text-white text-sm font-semibold shadow-md cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>Export Document PDF</span>
                </button>
              </div>
            </div>
          )}

          {/* ========= 9. EXTRACT TEXT ========= */}
          {activeTool === 'extract_text' && singleFile && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(async () => {
                    const out = await extractPdfText(singleFile.bytes);
                    setExtracted(out);
                    notify('ok', `Extracted ${out.wordCount.toLocaleString()} words across ${out.pages.length} page(s).`);
                  })}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white text-sm font-semibold shadow-md cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
                  <span>Extract All Text</span>
                </button>
                {extracted && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(extracted.fullText);
                        setCopiedText(true);
                        setTimeout(() => setCopiedText(false), 1800);
                      }}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      {copiedText ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedText ? 'Copied' : 'Copy Text'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTextFile(extracted.fullText, `${singleFile.name.replace(/\.pdf$/i, '')}.txt`)}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download .TXT</span>
                    </button>
                  </>
                )}
              </div>

              {extracted && (
                <textarea
                  readOnly
                  rows={12}
                  value={extracted.fullText}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-mono text-xs text-slate-800 dark:text-slate-100 leading-relaxed"
                />
              )}
            </div>
          )}

          {/* ========= 10. METADATA ========= */}
          {activeTool === 'metadata' && singleFile && metaInfo && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['title', 'author', 'subject', 'keywords', 'creator'] as const).map((field) => (
                  <label key={field} className="space-y-1 text-xs">
                    <span className="font-semibold capitalize text-slate-700 dark:text-slate-200">{field}</span>
                    <input
                      type="text"
                      value={editMeta[field]}
                      onChange={(e) => setEditMeta((prev) => ({ ...prev, [field]: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(async () => {
                  const out = await updatePdfMetadata(singleFile.bytes, editMeta);
                  downloadBytes(out, `updated-${singleFile.name}`);
                  notify('ok', 'Saved updated PDF metadata.');
                })}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-slate-700 to-indigo-600 text-white text-sm font-semibold shadow-md cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Save Metadata & Download PDF</span>
              </button>
            </div>
          )}

          {/* ========= 11. SIGN PDF ========= */}
          {activeTool === 'sign' && singleFile && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-4">
                <SignaturePad value={sigDataUrl} onChange={setSigDataUrl} />
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Page (1–{singleFile.pageCount})</span>
                    <input type="number" min={1} max={singleFile.pageCount} value={sigPage} onChange={(e) => setSigPage(Math.min(singleFile.pageCount, Math.max(1, Number(e.target.value))))} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums" />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Width ({sigWidth} pt)</span>
                    <input type="range" min={60} max={280} value={sigWidth} onChange={(e) => setSigWidth(Number(e.target.value))} className="w-full accent-rose-600" />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Horizontal ({sigX}%)</span>
                    <input type="range" min={0} max={100} value={sigX} onChange={(e) => setSigX(Number(e.target.value))} className="w-full accent-rose-600" />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Vertical ({sigY}%)</span>
                    <input type="range" min={0} max={100} value={sigY} onChange={(e) => setSigY(Number(e.target.value))} className="w-full accent-rose-600" />
                  </label>
                </div>
                <button
                  type="button"
                  disabled={busy || !sigDataUrl}
                  onClick={() => runAction(async () => {
                    const out = await stampSignatureOnPdf(singleFile.bytes, sigDataUrl, { pageNumber: sigPage, posXPercent: sigX, posYPercent: sigY, widthPt: sigWidth });
                    downloadBytes(out, `signed-${singleFile.name}`);
                    notify('ok', `Signed page ${sigPage} and downloaded PDF.`);
                  })}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white text-sm font-semibold shadow-md disabled:opacity-40 cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenTool className="w-4 h-4" />}
                  <span>Stamp Signature & Download</span>
                </button>
              </div>
              <div className="lg:col-span-6">
                {thumbs[sigPage - 1] && (
                  <div className="relative max-w-sm mx-auto rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-white shadow-md">
                    <img src={thumbs[sigPage - 1]} alt={`Page ${sigPage} preview`} className="w-full h-auto block" />
                    {sigDataUrl && (
                      <img
                        src={sigDataUrl}
                        alt="Signature placement preview"
                        className="absolute pointer-events-none"
                        style={{
                          left: `${Math.min(72, sigX * 0.72)}%`,
                          top: `${Math.min(82, sigY * 0.82)}%`,
                          width: `${Math.min(50, sigWidth / 4)}%`,
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========= 12. COMPRESS ========= */}
          {activeTool === 'compress' && singleFile && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'lossless', title: 'Lossless Clean', desc: 'Keep crisp text & vector quality' },
                  { id: 'balanced', title: 'Balanced', desc: 'Great for sharing & email (1.5× JPG)' },
                  { id: 'compact', title: 'Compact Max', desc: 'Smallest file size for scanned PDFs' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCompressMode(opt.id as typeof compressMode)}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      compressMode === opt.id
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60'
                    }`}
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">{opt.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(async () => {
                    const out = await compressPdf(singleFile.bytes, compressMode);
                    setCompressStats({ before: singleFile.size, after: out.byteLength });
                    downloadBytes(out, `compressed-${singleFile.name}`);
                    const pct = Math.round((1 - out.byteLength / Math.max(1, singleFile.size)) * 100);
                    notify('ok', `Downloaded optimized PDF (${pct >= 0 ? `${pct}% smaller` : 're-packed'}).`);
                  })}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-semibold shadow-md cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                  <span>Optimize & Download PDF</span>
                </button>
                {compressStats && (
                  <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatFileSize(compressStats.before)} → {formatFileSize(compressStats.after)}
                  </div>
                )}
              </div>
            </div>
          )}

          {needsSinglePdf && !singleFile && !busy && (
            <p className="text-xs text-center text-slate-500 dark:text-slate-400 py-2">
              {t.pdfStudio.noFileHint}
            </p>
          )}
        </div>
      </motion.section>
    </div>
  );
};
