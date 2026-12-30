import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  Check,
  Download,
  Heart,
  Image as ImageIcon,
  Layers,
  Layout,
  Loader2,
  MapPin,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Photo, PhotoCategory, SiteCustomization } from '../types';
import { Language } from '../utils/translations';
import {
  CHAPTER_META,
  DEFAULT_STORY_MILESTONES,
  StoryMilestone,
  WEDDING_DATE_ISO,
} from '../data/milestones';
import { triggerConfettiBurst } from '../utils/confetti';

interface ExportPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  allPhotos: Photo[];
  initialSelectedPhotos?: Photo[];
  customization: SiteCustomization;
  language?: Language;
}

export type PdfLayoutMode = '1-per-page' | '2-per-page' | '4-per-page';
export type CoverThemeId = 'rose' | 'gold' | 'minimal' | 'midnight';
type PhotoSourceFilter = 'all' | 'favorites' | PhotoCategory;

interface CoverThemeSpec {
  id: CoverThemeId;
  label: string;
  labelKm: string;
  swatch: string;
  pageBg: string;
  pageText: string;
  subText: string;
  borderColor: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  footerRule: string;
}

const COVER_THEMES: CoverThemeSpec[] = [
  {
    id: 'rose',
    label: 'Romantic Rose',
    labelKm: 'ផ្កាកុលាបរ៉ូមែនទិក',
    swatch: 'linear-gradient(135deg, #f43f5e, #fb7185)',
    pageBg: '#fff8f9',
    pageText: '#1e1b24',
    subText: '#be123c',
    borderColor: 'rgba(244, 63, 94, 0.28)',
    accentColor: '#e11d48',
    badgeBg: 'linear-gradient(135deg, #f43f5e, #ec4899)',
    badgeText: '#ffffff',
    footerRule: 'rgba(244, 63, 94, 0.2)',
  },
  {
    id: 'gold',
    label: 'Heirloom Gold',
    labelKm: 'មាសប្រណិត',
    swatch: 'linear-gradient(135deg, #d97706, #f59e0b)',
    pageBg: '#fffdf7',
    pageText: '#1c1917',
    subText: '#92400e',
    borderColor: 'rgba(217, 119, 6, 0.35)',
    accentColor: '#b45309',
    badgeBg: 'linear-gradient(135deg, #d97706, #f59e0b)',
    badgeText: '#ffffff',
    footerRule: 'rgba(217, 119, 6, 0.24)',
  },
  {
    id: 'minimal',
    label: 'Editorial White',
    labelKm: 'សាមញ្ញស្អាត',
    swatch: 'linear-gradient(135deg, #0f172a, #475569)',
    pageBg: '#ffffff',
    pageText: '#0f172a',
    subText: '#475569',
    borderColor: 'rgba(15, 23, 42, 0.16)',
    accentColor: '#0f172a',
    badgeBg: '#0f172a',
    badgeText: '#ffffff',
    footerRule: 'rgba(15, 23, 42, 0.12)',
  },
  {
    id: 'midnight',
    label: 'Midnight Velvet',
    labelKm: 'រាត្រីដ៏ជ្រាលជ្រៅ',
    swatch: 'linear-gradient(135deg, #0f172a, #4f46e5)',
    pageBg: '#0f172a',
    pageText: '#f8fafc',
    subText: '#a5b4fc',
    borderColor: 'rgba(165, 180, 252, 0.3)',
    accentColor: '#818cf8',
    badgeBg: 'linear-gradient(135deg, #6366f1, #ec4899)',
    badgeText: '#ffffff',
    footerRule: 'rgba(148, 163, 184, 0.22)',
  },
];

const CUSTOM_MILESTONES_STORAGE_KEY = 'chomraeun_chin_milestones_v1';

const COPY = {
  en: {
    modalTitle: 'Keepsake Photo Book Builder',
    modalSubtitle: 'Design a printable A4 story book of Chomraeun & Chin’s treasured memories.',
    tabDesign: 'Design',
    tabPhotos: 'Photos',
    bookDetails: 'Book Details',
    bookTitle: 'Book Title',
    bookSubtitle: 'Subtitle',
    authorLabel: 'Prepared By',
    dedicationLabel: 'Dedication Note',
    dedicationPlaceholder: 'A heartfelt message for our family to read years from now...',
    coverTheme: 'Cover Style',
    layoutLabel: 'Page Layout',
    onePerPage: '1 Photo / Page (Storybook)',
    twoPerPage: '2 Photos / Page (Duo)',
    fourPerPage: '4 Photos / Page (Gallery)',
    includeOptions: 'Book Chapters & Captions',
    incStoryPage: 'Include Our Love Story Milestones Page',
    incTitle: 'Photo Titles',
    incDesc: 'Descriptions',
    incMeta: 'Dates & Locations',
    incTags: 'Mood & Tags',
    sourceLabel: 'Quick Selection',
    srcAll: 'All',
    srcFav: 'Favorites',
    selectShown: 'Select All Shown',
    clearSelection: 'Clear',
    selectedSummary: '{count} selected · {pages} total pages',
    previewHeader: 'Live A4 Book Preview',
    downloadPdf: 'Export Keepsake PDF',
    generating: 'Rendering PDF...',
    exportSuccess: 'Your Keepsake Photo Book PDF has been downloaded.',
    exportError: 'Could not generate the PDF. Please try again with fewer photos.',
    noPhotosTitle: 'Pick at least one photo to preview your Keepsake Book',
    noPhotosHint: 'Switch to the Photos tab on the left to include memories.',
    editCaption: 'Edit',
    saveDone: 'Done',
    storyPageEyebrow: 'Chomraeun & Chin · Our Story',
    storyPageTitle: 'Key Relationship Milestones',
    storyPageSubtitle: 'From our wedding vows on June 12, 2021 to the family chapters we cherish today.',
    keepsakeLabel: 'Keepsakes',
    coverSince: 'Together Since June 12, 2021',
  },
  km: {
    modalTitle: 'សៀវភៅរូបថតអនុស្សាវរីយ៍ PDF',
    modalSubtitle: 'រចនាសៀវភៅរូបថត A4 សម្រាប់បោះពុម្ពរក្សាទុកអនុស្សាវរីយ៍ Chomraeun & Chin។',
    tabDesign: 'រចនា',
    tabPhotos: 'រូបថត',
    bookDetails: 'ព័ត៌មានសៀវភៅ',
    bookTitle: 'ចំណងជើងសៀវភៅ',
    bookSubtitle: 'ចំណងជើងរង',
    authorLabel: 'រៀបចំដោយ',
    dedicationLabel: 'ពាក្យឧទ្ទិស',
    dedicationPlaceholder: 'សារដ៏កក់ក្តៅសម្រាប់គ្រួសារយើងអាននៅពេលអនាគត...',
    coverTheme: 'រចនាប័ទ្មគម្រប',
    layoutLabel: 'ប្លង់ទំព័រ',
    onePerPage: '១ រូបថត / ទំព័រ (សៀវភៅរឿង)',
    twoPerPage: '២ រូបថត / ទំព័រ (គូ)',
    fourPerPage: '៤ រូបថត / ទំព័រ (បណ្តុំ)',
    includeOptions: 'ជំពូក និងចំណងជើងរូប',
    incStoryPage: 'បញ្ចូលទំព័រព្រឹត្តិការណ៍រឿងស្នេហា',
    incTitle: 'ចំណងជើងរូបថត',
    incDesc: 'ការពិពណ៌នា',
    incMeta: 'កាលបរិច្ឆេទ & ទីតាំង',
    incTags: 'អារម្មណ៍ & ស្លាក',
    sourceLabel: 'ជ្រើសរើសរហ័ស',
    srcAll: 'ទាំងអស់',
    srcFav: 'សំណព្វ',
    selectShown: 'ជ្រើសទាំងអស់',
    clearSelection: 'សម្អាត',
    selectedSummary: '{count} រូប · {pages} ទំព័រសរុប',
    previewHeader: 'មើលជាមុនទំព័រសៀវភៅ A4',
    downloadPdf: 'ទាញយកសៀវភៅ PDF',
    generating: 'កំពុងបង្កើត PDF...',
    exportSuccess: 'បានទាញយកសៀវភៅរូបថតអនុស្សាវរីយ៍ PDF ដោយជោគជ័យ។',
    exportError: 'មិនអាចបង្កើត PDF បានទេ។ សូមព្យាយាមម្តងទៀត។',
    noPhotosTitle: 'សូមជ្រើសរើសរូបថតយ៉ាងហោចណាស់ ១ សន្លឹក',
    noPhotosHint: 'ចូលទៅផ្ទាំង រូបថត ដើម្បីជ្រើសរើសអនុស្សាវរីយ៍។',
    editCaption: 'កែប្រែ',
    saveDone: 'រួចរាល់',
    storyPageEyebrow: 'Chomraeun & Chin · រឿងរ៉ាវយើង',
    storyPageTitle: 'ព្រឹត្តិការណ៍ស្នេហាសំខាន់ៗ',
    storyPageSubtitle: 'ចាប់ពីថ្ងៃអាពាហ៍ពិពាហ៍ ១២ មិថុនា ២០២១ រហូតដល់អនុស្សាវរីយ៍គ្រួសារដ៏ផ្អែមល្ហែម។',
    keepsakeLabel: 'អនុស្សាវរីយ៍',
    coverSince: 'ជាមួយគ្នាតាំងពីថ្ងៃ ១២ មិថុនា ២០២១',
  },
} as const;

function loadAllMilestonesForBook(): StoryMilestone[] {
  let custom: StoryMilestone[] = [];
  try {
    const raw = localStorage.getItem(CUSTOM_MILESTONES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) custom = parsed;
    }
  } catch {
    custom = [];
  }
  return [...DEFAULT_STORY_MILESTONES, ...custom].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
}

export const ExportPdfModal = ({
  isOpen,
  onClose,
  allPhotos,
  initialSelectedPhotos,
  customization,
  language = 'en',
}: ExportPdfModalProps) => {
  const activeLang: Language = language === 'km' ? 'km' : 'en';
  const t = COPY[activeLang];

  const [sidebarTab, setSidebarTab] = useState<'design' | 'photos'>('design');
  const [albumTitle, setAlbumTitle] = useState(
    customization.siteTitle || 'CHOMRAEUN-CHIN Memory Vault'
  );
  const [albumSubtitle, setAlbumSubtitle] = useState(
    activeLang === 'km'
      ? 'អនុស្សាវរីយ៍អាពាហ៍ពិពាហ៍ និងគ្រួសារដ៏មានតម្លៃ'
      : 'Our Wedding, Family & Precious Moments'
  );
  const [authorName, setAuthorName] = useState(
    customization.profileName || 'CHOMRAEUN-CHIN'
  );
  const [dedicationNote, setDedicationNote] = useState(
    activeLang === 'km'
      ? 'សៀវភៅនេះត្រូវបានរក្សាទុកសម្រាប់ក្តីស្រឡាញ់ សំណើច និងអនុស្សាវរីយ៍គ្រប់ជំពូករបស់គ្រួសារយើង។'
      : 'For every laugh we shared, every milestone we celebrated, and every chapter still to come.'
  );

  const [coverThemeId, setCoverThemeId] = useState<CoverThemeId>('rose');
  const [layoutMode, setLayoutMode] = useState<PdfLayoutMode>('2-per-page');

  const [includeStoryPage, setIncludeStoryPage] = useState(true);
  const [includeTitle, setIncludeTitle] = useState(true);
  const [includeDesc, setIncludeDesc] = useState(true);
  const [includeMeta, setIncludeMeta] = useState(true);
  const [includeTags, setIncludeTags] = useState(true);

  const [sourceFilter, setSourceFilter] = useState<PhotoSourceFilter>('all');
  const [orderedSelectedIds, setOrderedSelectedIds] = useState<string[]>([]);
  const [captionOverrides, setCaptionOverrides] = useState<
    Record<string, { title?: string; description?: string }>
  >({});
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const pagesContainerRef = useRef<HTMLDivElement>(null);

  // Initialize selection each time the modal opens
  useEffect(() => {
    if (!isOpen) return;
    const seed =
      initialSelectedPhotos && initialSelectedPhotos.length > 0
        ? initialSelectedPhotos
        : allPhotos;
    setOrderedSelectedIds(seed.slice(0, 12).map((p) => p.id));
    setFeedback(null);
    setEditingPhotoId(null);
  }, [isOpen, initialSelectedPhotos, allPhotos]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGenerating) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isGenerating, onClose]);

  const photoMap = useMemo(() => {
    const map = new Map<string, Photo>();
    allPhotos.forEach((p) => map.set(p.id, p));
    return map;
  }, [allPhotos]);

  const selectedPhotos = useMemo(() => {
    return orderedSelectedIds
      .map((id) => photoMap.get(id))
      .filter((p): p is Photo => Boolean(p));
  }, [orderedSelectedIds, photoMap]);

  const filteredSourcePhotos = useMemo(() => {
    if (sourceFilter === 'all') return allPhotos;
    if (sourceFilter === 'favorites') return allPhotos.filter((p) => p.isFavorite);
    return allPhotos.filter((p) => p.category === sourceFilter);
  }, [allPhotos, sourceFilter]);

  const milestones = useMemo(
    () => (isOpen ? loadAllMilestonesForBook().slice(0, 7) : []),
    [isOpen]
  );

  const activeCover =
    COVER_THEMES.find((c) => c.id === coverThemeId) || COVER_THEMES[0];

  const perPage =
    layoutMode === '1-per-page' ? 1 : layoutMode === '2-per-page' ? 2 : 4;
  const pages: Photo[][] = [];
  for (let i = 0; i < selectedPhotos.length; i += perPage) {
    pages.push(selectedPhotos.slice(i, i + perPage));
  }
  const totalPages = 1 + (includeStoryPage && milestones.length > 0 ? 1 : 0) + pages.length;

  const togglePhotoSelection = (photoId: string) => {
    setOrderedSelectedIds((prev) =>
      prev.includes(photoId)
        ? prev.filter((id) => id !== photoId)
        : [...prev, photoId]
    );
  };

  const moveSelectedPhoto = (photoId: string, direction: -1 | 1) => {
    setOrderedSelectedIds((prev) => {
      const idx = prev.indexOf(photoId);
      if (idx === -1) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  const handleSelectAllShown = () => {
    const shownIds = filteredSourcePhotos.map((p) => p.id);
    setOrderedSelectedIds((prev) => {
      const merged = [...prev];
      shownIds.forEach((id) => {
        if (!merged.includes(id)) merged.push(id);
      });
      return merged;
    });
  };

  const handleUpdateCaption = (photoId: string, title: string, description: string) => {
    setCaptionOverrides((prev) => ({
      ...prev,
      [photoId]: { title, description },
    }));
  };

  const handleGeneratePdf = async () => {
    if (!pagesContainerRef.current || selectedPhotos.length === 0) return;
    setEditingPhotoId(null);
    setFeedback(null);
    setIsGenerating(true);
    setGenerationProgress('Preparing book pages...');

    // Allow React to hide any open inline caption editor before capturing
    await new Promise((resolve) => setTimeout(resolve, 60));

    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageElements = Array.from(
        pagesContainerRef.current.querySelectorAll('.pdf-album-page')
      ) as HTMLElement[];

      for (let index = 0; index < pageElements.length; index++) {
        setGenerationProgress(`Rendering page ${index + 1} of ${pageElements.length}...`);
        const pageEl = pageElements[index];

        const canvas = await html2canvas(pageEl, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: '#ffffff',
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        if (index > 0) pdf.addPage('a4', 'portrait');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      }

      setGenerationProgress('Finalizing PDF...');
      const cleanFileName =
        albumTitle.replace(/[^a-zA-Z0-9_-]/g, '_') || 'Keepsake_Photo_Book';
      pdf.save(`${cleanFileName}_KeepsakeBook.pdf`);

      setFeedback({ type: 'success', message: t.exportSuccess });
      triggerConfettiBurst({ variant: 'upload' });
    } catch (err) {
      console.error('Failed to export Keepsake Photo Book PDF:', err);
      setFeedback({ type: 'error', message: t.exportError });
    } finally {
      setIsGenerating(false);
      setGenerationProgress('');
    }
  };

  if (!isOpen) return null;

  const summaryText = t.selectedSummary
    .replace('{count}', String(selectedPhotos.length))
    .replace('{pages}', String(totalPages));

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
        onClick={() => !isGenerating && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-6xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col my-auto max-h-[92vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0"
                style={{ backgroundImage: activeCover.badgeBg }}
              >
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-black text-base sm:text-lg text-slate-900 dark:text-white truncate">
                  {t.modalTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {summaryText}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Split */}
          <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
            {/* Sidebar Controls */}
            <div className="w-full lg:w-[340px] flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 shrink-0 max-h-[45vh] lg:max-h-none">
              {/* Tabs */}
              <div className="grid grid-cols-2 p-2.5 gap-1.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setSidebarTab('design')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    sidebarTab === 'design'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>{t.tabDesign}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('photos')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    sidebarTab === 'photos'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>
                    {t.tabPhotos} ({selectedPhotos.length})
                  </span>
                </button>
              </div>

              {/* Scrollable Controls */}
              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                {sidebarTab === 'design' ? (
                  <>
                    {/* Book Details */}
                    <div className="space-y-3">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                        {t.bookDetails}
                      </h3>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {t.bookTitle}
                        </label>
                        <input
                          type="text"
                          value={albumTitle}
                          onChange={(e) => setAlbumTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {t.bookSubtitle}
                        </label>
                        <input
                          type="text"
                          value={albumSubtitle}
                          onChange={(e) => setAlbumSubtitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {t.authorLabel}
                        </label>
                        <input
                          type="text"
                          value={authorName}
                          onChange={(e) => setAuthorName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {t.dedicationLabel}
                        </label>
                        <textarea
                          rows={2}
                          value={dedicationNote}
                          onChange={(e) => setDedicationNote(e.target.value)}
                          placeholder={t.dedicationPlaceholder}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                        />
                      </div>
                    </div>

                    {/* Cover Theme Picker */}
                    <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-amber-500" />
                        {t.coverTheme}
                      </h3>
                      <div className="grid grid-cols-2 gap-2">
                        {COVER_THEMES.map((theme) => {
                          const selected = coverThemeId === theme.id;
                          return (
                            <button
                              key={theme.id}
                              type="button"
                              onClick={() => setCoverThemeId(theme.id)}
                              className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-slate-900 dark:border-white bg-white dark:bg-slate-800 shadow-sm'
                                  : 'border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                              }`}
                            >
                              <span
                                className="w-5 h-5 rounded-lg shrink-0 shadow-inner"
                                style={{ backgroundImage: theme.swatch }}
                              />
                              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-tight">
                                {activeLang === 'km' ? theme.labelKm : theme.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Layout Picker */}
                    <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Layout className="w-3.5 h-3.5 text-indigo-500" />
                        {t.layoutLabel}
                      </h3>
                      <div className="space-y-1.5">
                        {[
                          { id: '1-per-page', label: t.onePerPage },
                          { id: '2-per-page', label: t.twoPerPage },
                          { id: '4-per-page', label: t.fourPerPage },
                        ].map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setLayoutMode(mode.id as PdfLayoutMode)}
                            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer border ${
                              layoutMode === mode.id
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                          >
                            <span>{mode.label}</span>
                            {layoutMode === mode.id && <Check className="w-3.5 h-3.5" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Chapters & Captions */}
                    <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-emerald-500" />
                        {t.includeOptions}
                      </h3>
                      <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                        {[
                          { checked: includeStoryPage, set: setIncludeStoryPage, label: t.incStoryPage },
                          { checked: includeTitle, set: setIncludeTitle, label: t.incTitle },
                          { checked: includeDesc, set: setIncludeDesc, label: t.incDesc },
                          { checked: includeMeta, set: setIncludeMeta, label: t.incMeta },
                          { checked: includeTags, set: setIncludeTags, label: t.incTags },
                        ].map((opt) => (
                          <label
                            key={opt.label}
                            className="flex items-center gap-2.5 cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              checked={opt.checked}
                              onChange={(e) => opt.set(e.target.checked)}
                              className="w-3.5 h-3.5 accent-rose-500 rounded"
                            />
                            <span className="font-medium">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    {/* Quick Filter Chips */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {t.sourceLabel}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={handleSelectAllShown}
                            className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                          >
                            {t.selectShown}
                          </button>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <button
                            type="button"
                            onClick={() => setOrderedSelectedIds([])}
                            className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {t.clearSelection}
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'all', label: t.srcAll },
                            { id: 'favorites', label: t.srcFav },
                            { id: 'wedding', label: 'Wedding' },
                            { id: 'wife', label: 'Wife' },
                            { id: 'son', label: 'Son' },
                            { id: 'family', label: 'Family' },
                            { id: 'vacation', label: 'Travel' },
                          ] as { id: PhotoSourceFilter; label: string }[]
                        ).map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setSourceFilter(chip.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              sourceFilter === chip.id
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Photo Picker List */}
                    <div className="space-y-2">
                      {filteredSourcePhotos.map((photo) => {
                        const orderIdx = orderedSelectedIds.indexOf(photo.id);
                        const isPicked = orderIdx !== -1;
                        return (
                          <div
                            key={photo.id}
                            className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all ${
                              isPicked
                                ? 'bg-white dark:bg-slate-800 border-rose-400 dark:border-rose-500/70'
                                : 'bg-white/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/70'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => togglePhotoSelection(photo.id)}
                              className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 cursor-pointer"
                            >
                              <img
                                src={photo.url}
                                alt={photo.title}
                                className="w-full h-full object-cover"
                              />
                              {isPicked && (
                                <span className="absolute inset-0 bg-rose-500/45 flex items-center justify-center text-white font-black text-xs tabular-nums">
                                  {orderIdx + 1}
                                </span>
                              )}
                            </button>
                            <div
                              onClick={() => togglePhotoSelection(photo.id)}
                              className="min-w-0 flex-1 cursor-pointer"
                            >
                              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {photo.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {photo.date}
                              </div>
                            </div>
                            {isPicked && (
                              <div className="flex flex-col gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => moveSelectedPhoto(photo.id, -1)}
                                  disabled={orderIdx === 0}
                                  className="p-0.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                                  aria-label="Move up"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveSelectedPhoto(photo.id, 1)}
                                  disabled={orderIdx === orderedSelectedIds.length - 1}
                                  className="p-0.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-25 cursor-pointer"
                                  aria-label="Move down"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Export Footer */}
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-white dark:bg-slate-900 shrink-0">
                {feedback && (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs font-semibold border ${
                      feedback.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {feedback.message}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGeneratePdf}
                  disabled={isGenerating || selectedPhotos.length === 0}
                  className="w-full py-3 rounded-2xl text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                  style={{ backgroundImage: activeCover.badgeBg }}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{generationProgress || t.generating}</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>{t.downloadPdf}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Live A4 Preview Pane */}
            <div className="flex-1 bg-slate-200/70 dark:bg-slate-950 p-4 sm:p-6 overflow-y-auto flex flex-col items-center space-y-6">
              <div className="w-full max-w-[595px] flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-rose-500" />
                  <span>{t.previewHeader}</span>
                </span>
                <span className="tabular-nums">{totalPages} A4 pages</span>
              </div>

              {selectedPhotos.length === 0 ? (
                <div className="w-full max-w-[520px] rounded-2xl border border-dashed border-slate-400/50 dark:border-slate-700 bg-white/70 dark:bg-slate-900 p-10 text-center space-y-2 my-auto">
                  <ImageIcon className="w-8 h-8 text-rose-500 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.noPhotosTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.noPhotosHint}
                  </p>
                </div>
              ) : (
                <div
                  ref={pagesContainerRef}
                  className="space-y-8 flex flex-col items-center w-full overflow-x-auto pb-4"
                >
                  {/* COVER PAGE */}
                  <div
                    className="pdf-album-page p-12 flex flex-col justify-between shadow-2xl rounded-sm relative shrink-0 overflow-hidden"
                    style={{
                      width: '595px',
                      height: '842px',
                      backgroundColor: activeCover.pageBg,
                      color: activeCover.pageText,
                    }}
                  >
                    <div
                      className="absolute inset-5 pointer-events-none"
                      style={{ border: `1.5px solid ${activeCover.borderColor}` }}
                    />
                    <div className="z-10 mt-10 space-y-4 text-center px-6">
                      <div
                        className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center shadow-md"
                        style={{
                          backgroundImage: activeCover.badgeBg,
                          color: activeCover.badgeText,
                        }}
                      >
                        <Heart className="w-6 h-6 fill-current" />
                      </div>
                      <div
                        className="text-[11px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: activeCover.subText }}
                      >
                        {t.coverSince}
                      </div>
                      <h1 className="text-3xl font-black tracking-tight leading-tight">
                        {albumTitle}
                      </h1>
                      <p
                        className="text-sm font-medium max-w-md mx-auto"
                        style={{ color: activeCover.subText }}
                      >
                        {albumSubtitle}
                      </p>
                    </div>

                    {/* 2x2 Hero Photo Grid */}
                    <div className="z-10 grid grid-cols-2 gap-3 my-auto max-w-[360px] mx-auto w-full">
                      {selectedPhotos.slice(0, 4).map((p) => (
                        <div
                          key={p.id}
                          className="aspect-square rounded-xl overflow-hidden shadow-md bg-slate-200"
                          style={{ border: `1px solid ${activeCover.borderColor}` }}
                        >
                          <img
                            src={p.url}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Dedication & Footer */}
                    <div
                      className="z-10 text-center pt-5 space-y-2.5"
                      style={{ borderTop: `1px solid ${activeCover.footerRule}` }}
                    >
                      {dedicationNote.trim() && (
                        <p className="text-xs italic max-w-sm mx-auto leading-relaxed opacity-85">
                          “{dedicationNote.trim()}”
                        </p>
                      )}
                      <div className="text-[11px] font-bold uppercase tracking-[0.18em]">
                        {authorName}
                      </div>
                      <div className="text-[10px] opacity-60 tabular-nums">
                        {WEDDING_DATE_ISO} · {selectedPhotos.length} {t.keepsakeLabel}
                      </div>
                    </div>
                  </div>

                  {/* OPTIONAL LOVE STORY MILESTONES PAGE */}
                  {includeStoryPage && milestones.length > 0 && (
                    <div
                      className="pdf-album-page bg-white text-slate-900 p-11 flex flex-col justify-between shadow-2xl rounded-sm border border-slate-200 relative shrink-0 overflow-hidden"
                      style={{ width: '595px', height: '842px' }}
                    >
                      <div className="space-y-2 border-b border-slate-200 pb-5">
                        <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-rose-600">
                          {t.storyPageEyebrow}
                        </div>
                        <h2 className="text-2xl font-black tracking-tight text-slate-900">
                          {t.storyPageTitle}
                        </h2>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {t.storyPageSubtitle}
                        </p>
                      </div>

                      <div className="flex-1 py-6 relative pl-6 space-y-5">
                        <div
                          className="absolute left-2 top-8 bottom-8 w-0.5"
                          style={{
                            backgroundImage:
                              'linear-gradient(to bottom, #f43f5e, #f59e0b, #0ea5e9)',
                          }}
                        />
                        {milestones.map((ms) => {
                          const meta = CHAPTER_META[ms.chapter];
                          return (
                            <div key={ms.id} className="relative pl-3">
                              <span
                                className="absolute -left-[22px] top-1 w-3.5 h-3.5 rounded-full ring-4 ring-white"
                                style={{ backgroundColor: ms.accentHex }}
                              />
                              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                                <span style={{ color: ms.accentHex }}>
                                  {activeLang === 'km' ? meta.labelKm : meta.label}
                                </span>
                                <span className="text-slate-300">·</span>
                                <span className="text-slate-500 tabular-nums">{ms.date}</span>
                                <span className="text-slate-300">·</span>
                                <span className="text-slate-500">{ms.location}</span>
                              </div>
                              <div className="text-sm font-bold text-slate-900 mt-0.5">
                                {activeLang === 'km' ? ms.titleKm : ms.title}
                              </div>
                              <div className="text-[11px] italic text-slate-600 leading-snug mt-0.5">
                                “{activeLang === 'km' ? ms.quoteKm : ms.quote}”
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                        <span>{albumTitle}</span>
                        <span className="tabular-nums">Page 2 of {totalPages}</span>
                      </div>
                    </div>
                  )}

                  {/* PHOTO PAGES */}
                  {pages.map((pagePhotos, pageIdx) => {
                    const pageNumber =
                      pageIdx + 2 + (includeStoryPage && milestones.length > 0 ? 1 : 0);

                    return (
                      <div
                        key={pageIdx}
                        className="pdf-album-page bg-white text-slate-900 p-10 flex flex-col justify-between shadow-2xl rounded-sm border border-slate-200 relative shrink-0 overflow-hidden"
                        style={{ width: '595px', height: '842px' }}
                      >
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                          <span
                            className="text-[11px] font-black uppercase tracking-wider"
                            style={{ color: activeCover.accentColor === '#0f172a' ? '#334155' : activeCover.accentColor }}
                          >
                            {albumTitle}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                            Page {pageNumber} of {totalPages}
                          </span>
                        </div>

                        <div
                          className={`flex-1 my-4 grid gap-4 ${
                            layoutMode === '1-per-page'
                              ? 'grid-cols-1'
                              : layoutMode === '2-per-page'
                              ? 'grid-cols-1 grid-rows-2'
                              : 'grid-cols-2 grid-rows-2'
                          }`}
                        >
                          {pagePhotos.map((photo) => {
                            const override = captionOverrides[photo.id] || {};
                            const displayTitle =
                              override.title !== undefined ? override.title : photo.title;
                            const displayDesc =
                              override.description !== undefined
                                ? override.description
                                : photo.description;
                            const isEditing = editingPhotoId === photo.id;

                            return (
                              <div
                                key={photo.id}
                                className="flex flex-col justify-between bg-slate-50 border border-slate-200 rounded-2xl p-3.5 overflow-hidden"
                              >
                                <div
                                  className={`w-full rounded-xl overflow-hidden bg-slate-200 flex-1 ${
                                    layoutMode === '1-per-page'
                                      ? 'max-h-[480px]'
                                      : layoutMode === '2-per-page'
                                      ? 'max-h-[215px]'
                                      : 'max-h-[155px]'
                                  }`}
                                >
                                  <img
                                    src={photo.url}
                                    alt={displayTitle}
                                    className="w-full h-full object-cover"
                                  />
                                </div>

                                <div className="mt-2.5 space-y-1">
                                  <div className="flex items-start justify-between gap-2">
                                    {includeTitle && (
                                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug line-clamp-1">
                                        {displayTitle}
                                      </h4>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingPhotoId(isEditing ? null : photo.id)
                                      }
                                      className="text-[10px] font-bold text-rose-600 hover:underline shrink-0 cursor-pointer"
                                    >
                                      {isEditing ? t.saveDone : t.editCaption}
                                    </button>
                                  </div>

                                  {isEditing && (
                                    <div className="p-2 bg-rose-50 border border-rose-200 rounded-xl space-y-1.5">
                                      <input
                                        type="text"
                                        value={displayTitle}
                                        onChange={(e) =>
                                          handleUpdateCaption(
                                            photo.id,
                                            e.target.value,
                                            displayDesc || ''
                                          )
                                        }
                                        className="w-full px-2 py-1 rounded-lg bg-white border border-rose-200 text-xs text-slate-900"
                                      />
                                      <textarea
                                        rows={2}
                                        value={displayDesc || ''}
                                        onChange={(e) =>
                                          handleUpdateCaption(
                                            photo.id,
                                            displayTitle,
                                            e.target.value
                                          )
                                        }
                                        className="w-full px-2 py-1 rounded-lg bg-white border border-rose-200 text-xs text-slate-900 resize-none"
                                      />
                                    </div>
                                  )}

                                  {includeDesc && displayDesc && !isEditing && (
                                    <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                                      {displayDesc}
                                    </p>
                                  )}

                                  {includeMeta && (photo.date || photo.location) && (
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold text-slate-500 pt-0.5">
                                      {photo.date && (
                                        <span className="inline-flex items-center gap-1 tabular-nums">
                                          <Calendar className="w-2.5 h-2.5" />
                                          {photo.date}
                                        </span>
                                      )}
                                      {photo.location && (
                                        <span className="inline-flex items-center gap-1">
                                          <MapPin className="w-2.5 h-2.5" />
                                          {photo.location}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {includeTags &&
                                    (photo.mood || (photo.tags && photo.tags.length > 0)) && (
                                      <div className="flex flex-wrap gap-1 pt-0.5 text-[9px] font-semibold text-slate-500">
                                        {photo.mood && <span>{photo.mood}</span>}
                                        {photo.mood && photo.tags?.length > 0 && <span>·</span>}
                                        {photo.tags?.slice(0, 3).map((tg) => (
                                          <span key={tg}>#{tg}</span>
                                        ))}
                                      </div>
                                    )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="border-t border-slate-200 pt-2.5 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                          <span>{authorName} Keepsake Collection</span>
                          <span className="tabular-nums">{new Date().getFullYear()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
