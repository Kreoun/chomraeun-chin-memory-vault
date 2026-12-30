import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Baby,
  BookOpen,
  Calendar,
  Check,
  Copy,
  Download,
  Feather,
  FileText,
  Globe,
  Heart,
  History,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Quote,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Photo, PhotoCategory } from '../types';
import { Language } from '../utils/translations';
import { triggerConfettiBurst } from '../utils/confetti';
import { triggerFloatingHearts } from '../utils/floatingHearts';

export type StoryType = 'love-story' | 'family-memoir' | 'sons-letter' | 'anniversary-tribute';
export type StoryTone = 'warm' | 'poetic' | 'joyful' | 'classic';
export type ExportLangMode = 'bilingual' | 'en' | 'km';

export interface StoryChapter {
  chapterNumber: number;
  photoId: string;
  dateLabel: string;
  headingEn: string;
  headingKm: string;
  narrativeEn: string;
  narrativeKm: string;
  pullQuoteEn: string;
  pullQuoteKm: string;
}

export interface GeneratedStory {
  id: string;
  createdAt: string;
  storyType: StoryType;
  tone: StoryTone;
  photoIds: string[];
  titleEn: string;
  titleKm: string;
  subtitleEn: string;
  subtitleKm: string;
  dedicationEn: string;
  dedicationKm: string;
  prologueEn: string;
  prologueKm: string;
  chapters: StoryChapter[];
  epilogueEn: string;
  epilogueKm: string;
  closingSignature: string;
}

interface StoryWriterModalProps {
  isOpen: boolean;
  onClose: () => void;
  allPhotos: Photo[];
  initialSelectedIds?: string[];
  onSelectPhoto?: (photo: Photo) => void;
  language?: Language;
}

const SAVED_STORIES_STORAGE_KEY = 'chomraeun_chin_saved_stories_v1';

function loadSavedStories(): GeneratedStory[] {
  try {
    const raw = localStorage.getItem(SAVED_STORIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const STORY_TYPES: {
  id: StoryType;
  label: string;
  labelKm: string;
  desc: string;
  descKm: string;
  accent: string;
  icon: 'heart' | 'users' | 'baby' | 'sparkles';
}[] = [
  {
    id: 'love-story',
    label: 'Love Story',
    labelKm: 'រឿងស្នេហា',
    desc: 'Romantic chronological journey',
    descKm: 'ដំណើរស្នេហាតាមកាលប្បវត្តិ',
    accent: '#f43f5e',
    icon: 'heart',
  },
  {
    id: 'family-memoir',
    label: 'Family Memoir',
    labelKm: 'កំណត់ហេតុគ្រួសារ',
    desc: 'Multi-generation heritage tale',
    descKm: 'រឿងរ៉ាវគ្រួសារច្រើនជំនាន់',
    accent: '#f59e0b',
    icon: 'users',
  },
  {
    id: 'sons-letter',
    label: 'Letter to Our Son',
    labelKm: 'សំបុត្រជូនកូនប្រុស',
    desc: 'Tender keepsake for his future',
    descKm: 'សារដ៏កក់ក្តៅសម្រាប់អនាគតកូន',
    accent: '#10b981',
    icon: 'baby',
  },
  {
    id: 'anniversary-tribute',
    label: 'Anniversary Tribute',
    labelKm: 'អបអរខួបអាពាហ៍ពិពាហ៍',
    desc: 'Celebrate vows & milestones',
    descKm: 'អបអរសច្ចា និងព្រឹត្តិការណ៍',
    accent: '#8b5cf6',
    icon: 'sparkles',
  },
];

const TONE_OPTIONS: { id: StoryTone; label: string; labelKm: string }[] = [
  { id: 'warm', label: 'Warm & Nostalgic', labelKm: 'កក់ក្តៅ' },
  { id: 'poetic', label: 'Tender & Poetic', labelKm: 'កំណាព្យ' },
  { id: 'joyful', label: 'Bright & Joyful', labelKm: 'រីករាយ' },
  { id: 'classic', label: 'Heirloom Classic', labelKm: 'បុរាណប្រណិត' },
];

const COPY = {
  en: {
    title: 'AI Memory Story Writer',
    subtitle: 'Weave selected photos into a chronological bilingual love story or family memoir.',
    tabCompose: 'Compose',
    tabSaved: 'Saved',
    storyTypeLabel: 'Story Format',
    toneLabel: 'Writing Tone',
    noteLabel: 'Personal Focus (Optional)',
    notePlaceholder: 'e.g. Highlight our wedding vows, Paris stroll, and watching our son laugh...',
    photosLabel: 'Select Memories',
    selectShown: 'Select Shown',
    clear: 'Clear',
    selectedCount: '{count} selected (max 20)',
    writeBtn: 'Write Bilingual Story',
    writingBtn: 'Weaving your story...',
    writingHint: 'Crafting English & Khmer chapters in chronological order...',
    emptyTitle: 'Ready to write Chomraeun & Chin’s next keepsake',
    emptyHint: 'Pick your favorite memories on the left and press Write Bilingual Story.',
    savedEmpty: 'No saved stories yet. Generated stories appear here automatically.',
    exportModeLabel: 'Display & Export',
    modeBilingual: 'Bilingual',
    modeEn: 'English',
    modeKm: 'ខ្មែរ',
    copyBtn: 'Copy',
    copied: 'Copied',
    mdBtn: 'Markdown',
    txtBtn: 'TXT',
    pdfBtn: 'PDF',
    exportingPdf: 'Rendering PDF...',
    dedication: 'Dedication',
    prologue: 'Prologue',
    epilogue: 'Epilogue',
    chapterLabel: 'Chapter',
    errorPickOne: 'Please select at least one photo memory first.',
    errorGeneric: 'Unable to write the story right now. Please try again.',
    pdfSuccess: 'Exported your bilingual story PDF!',
    pdfError: 'Could not render the story PDF. Please try again.',
  },
  km: {
    title: 'អ្នកនិពន្ធរឿងអនុស្សាវរីយ៍ AI',
    subtitle: 'ចងក្រងរូបថតដែលអ្នកជ្រើសរើសទៅជារឿងស្នេហា ឬកំណត់ហេតុគ្រួសារពីរភាសាតាមកាលប្បវត្តិ។',
    tabCompose: 'រៀបចំ',
    tabSaved: 'បានរក្សាទុក',
    storyTypeLabel: 'ទម្រង់រឿង',
    toneLabel: 'សំឡេងនិពន្ធ',
    noteLabel: 'ចំណុចពិសេស (ជម្រើស)',
    notePlaceholder: 'ឧ. រំលេចពីថ្ងៃអាពាហ៍ពិពាហ៍ ដំណើរទៅប៉ារីស និងសំណើចកូនប្រុស...',
    photosLabel: 'ជ្រើសរើសអនុស្សាវរីយ៍',
    selectShown: 'ជ្រើសទាំងអស់',
    clear: 'សម្អាត',
    selectedCount: '{count} បានជ្រើស (អតិបរមា 20)',
    writeBtn: 'និពន្ធរឿងពីរភាសា',
    writingBtn: 'កំពុងនិពន្ធរឿង...',
    writingHint: 'កំពុងសរសេរជំពូកអង់គ្លេស និងខ្មែរតាមកាលប្បវត្តិ...',
    emptyTitle: 'ត្រៀមនិពន្ធសៀវភៅអនុស្សាវរីយ៍ Chomraeun & Chin',
    emptyHint: 'ជ្រើសរើសរូបថតនៅខាងឆ្វេង រួចចុច និពន្ធរឿងពីរភាសា។',
    savedEmpty: 'មិនទាន់មានរឿងរក្សាទុកទេ។',
    exportModeLabel: 'បង្ហាញ & នាំចេញ',
    modeBilingual: 'ពីរភាសា',
    modeEn: 'EN',
    modeKm: 'ខ្មែរ',
    copyBtn: 'ចម្លង',
    copied: 'បានចម្លង',
    mdBtn: 'MD',
    txtBtn: 'TXT',
    pdfBtn: 'PDF',
    exportingPdf: 'កំពុងបង្កើត PDF...',
    dedication: 'ពាក្យឧទ្ទិស',
    prologue: 'បុព្វកថា',
    epilogue: 'សេចក្តីបញ្ចប់',
    chapterLabel: 'ជំពូក',
    errorPickOne: 'សូមជ្រើសរើសរូបថតយ៉ាងហោចណាស់ ១ សន្លឹក។',
    errorGeneric: 'មិនអាចនិពន្ធរឿងបានទេ។ សូមព្យាយាមម្តងទៀត។',
    pdfSuccess: 'បានទាញយកសៀវភៅរឿង PDF ដោយជោគជ័យ!',
    pdfError: 'មិនអាចបង្កើត PDF បានទេ។ សូមព្យាយាមម្តងទៀត។',
  },
} as const;

function renderStoryTypeIcon(icon: 'heart' | 'users' | 'baby' | 'sparkles', className = 'w-4 h-4') {
  switch (icon) {
    case 'heart':
      return <Heart className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

function formatStoryForExport(
  story: GeneratedStory,
  mode: ExportLangMode,
  format: 'md' | 'txt'
): string {
  const showEn = mode === 'bilingual' || mode === 'en';
  const showKm = mode === 'bilingual' || mode === 'km';
  const h1 = format === 'md' ? '# ' : '';
  const h2 = format === 'md' ? '## ' : '';
  const hr = format === 'md' ? '\n---\n' : '\n' + '─'.repeat(48) + '\n';
  const quotePrefix = format === 'md' ? '> ' : '  "';
  const quoteSuffix = format === 'md' ? '' : '"';

  const lines: string[] = [];

  if (showEn) lines.push(`${h1}${story.titleEn}`);
  if (showKm) lines.push(`${h1}${story.titleKm}`);
  if (showEn) lines.push(story.subtitleEn);
  if (showKm) lines.push(story.subtitleKm);
  lines.push(hr);

  lines.push(`${h2}Dedication / ពាក្យឧទ្ទិស`);
  if (showEn) lines.push(story.dedicationEn);
  if (showKm) lines.push(story.dedicationKm);
  lines.push('');

  lines.push(`${h2}Prologue / បុព្វកថា`);
  if (showEn) lines.push(story.prologueEn);
  if (showKm) lines.push(story.prologueKm);
  lines.push(hr);

  story.chapters.forEach((ch) => {
    const chLabel = `Chapter ${ch.chapterNumber} · ${ch.dateLabel}`;
    if (showEn) lines.push(`${h2}${chLabel} — ${ch.headingEn}`);
    if (showKm) lines.push(`${showEn ? '' : h2}${showEn ? '' : `${chLabel} — `}${ch.headingKm}`);
    lines.push('');
    if (showEn) {
      lines.push(ch.narrativeEn);
      lines.push(`${quotePrefix}${ch.pullQuoteEn}${quoteSuffix}`);
      lines.push('');
    }
    if (showKm) {
      lines.push(ch.narrativeKm);
      lines.push(`${quotePrefix}${ch.pullQuoteKm}${quoteSuffix}`);
      lines.push('');
    }
  });

  lines.push(hr);
  lines.push(`${h2}Epilogue / សេចក្តីបញ្ចប់`);
  if (showEn) lines.push(story.epilogueEn);
  if (showKm) lines.push(story.epilogueKm);
  lines.push('');
  lines.push(`— ${story.closingSignature}`);

  return lines.join('\n');
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const StoryWriterModal = ({
  isOpen,
  onClose,
  allPhotos,
  initialSelectedIds,
  onSelectPhoto,
  language = 'en',
}: StoryWriterModalProps) => {
  const activeLang: Language = language === 'km' ? 'km' : 'en';
  const t = COPY[activeLang];

  const [sidebarTab, setSidebarTab] = useState<'compose' | 'saved'>('compose');
  const [storyType, setStoryType] = useState<StoryType>('love-story');
  const [tone, setTone] = useState<StoryTone>('warm');
  const [customPrompt, setCustomPrompt] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'favorites' | PhotoCategory>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exportMode, setExportMode] = useState<ExportLangMode>('bilingual');

  const [savedStories, setSavedStories] = useState<GeneratedStory[]>(() => loadSavedStories());
  const [currentStory, setCurrentStory] = useState<GeneratedStory | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const storyPrintRef = useRef<HTMLDivElement | null>(null);

  // Sync saved stories to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORIES_STORAGE_KEY, JSON.stringify(savedStories));
    } catch {
      // ignore storage errors
    }
  }, [savedStories]);

  // Seed selected photos & sync saved stories when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setStatusBanner(null);
    const freshStories = loadSavedStories();
    setSavedStories(freshStories);
    if (initialSelectedIds && initialSelectedIds.length > 0) {
      setSelectedIds(initialSelectedIds.slice(0, 20));
    } else if (selectedIds.length === 0) {
      const sorted = [...allPhotos].sort((a, b) =>
        (a.date || '').localeCompare(b.date || '')
      );
      setSelectedIds(sorted.slice(0, 6).map((p) => p.id));
    }
    if (!currentStory && freshStories.length > 0) {
      setCurrentStory(freshStories[0]);
    }
  }, [isOpen, initialSelectedIds]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGenerating && !isExportingPdf) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isGenerating, isExportingPdf, onClose]);

  const photoMap = useMemo(() => {
    const map = new Map<string, Photo>();
    allPhotos.forEach((p) => map.set(p.id, p));
    return map;
  }, [allPhotos]);

  const sortedSourcePhotos = useMemo(() => {
    const filtered =
      sourceFilter === 'all'
        ? allPhotos
        : sourceFilter === 'favorites'
        ? allPhotos.filter((p) => p.isFavorite)
        : allPhotos.filter((p) => p.category === sourceFilter);
    return [...filtered].sort((a, b) =>
      (a.date || a.uploadedAt || '').localeCompare(b.date || b.uploadedAt || '')
    );
  }, [allPhotos, sourceFilter]);

  const togglePhoto = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 20) return prev;
      return [...prev, id];
    });
  };

  const handleSelectShown = () => {
    setSelectedIds((prev) => {
      const next = [...prev];
      for (const p of sortedSourcePhotos) {
        if (!next.includes(p.id) && next.length < 20) {
          next.push(p.id);
        }
      }
      return next;
    });
  };

  const handleGenerateStory = async () => {
    const pickedPhotos = selectedIds
      .map((id) => photoMap.get(id))
      .filter((p): p is Photo => Boolean(p))
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    if (pickedPhotos.length === 0) {
      setStatusBanner({ type: 'error', text: t.errorPickOne });
      return;
    }

    setStatusBanner(null);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/write-memory-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photos: pickedPhotos.map((p) => ({
            id: p.id,
            title: p.title,
            description: p.description || '',
            date: p.date || '',
            location: p.location || '',
            category: p.category,
            mood: p.mood || '',
            tags: p.tags || [],
          })),
          storyType,
          tone,
          customPrompt: customPrompt.trim(),
          familyNames: 'Chomraeun & Chin',
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.success || !payload?.data) {
        throw new Error(payload?.error || t.errorGeneric);
      }

      const data = payload.data;
      const newStory: GeneratedStory = {
        id: `story-${Date.now()}`,
        createdAt: new Date().toISOString(),
        storyType,
        tone,
        photoIds: pickedPhotos.map((p) => p.id),
        titleEn: data.titleEn || 'Our Cherished Story',
        titleKm: data.titleKm || 'រឿងរ៉ាវអនុស្សាវរីយ៍របស់យើង',
        subtitleEn: data.subtitleEn || '',
        subtitleKm: data.subtitleKm || '',
        dedicationEn: data.dedicationEn || '',
        dedicationKm: data.dedicationKm || '',
        prologueEn: data.prologueEn || '',
        prologueKm: data.prologueKm || '',
        chapters: Array.isArray(data.chapters) ? data.chapters : [],
        epilogueEn: data.epilogueEn || '',
        epilogueKm: data.epilogueKm || '',
        closingSignature: data.closingSignature || 'With love, Chomraeun & Chin',
      };

      setCurrentStory(newStory);
      setSavedStories((prev) => [newStory, ...prev].slice(0, 15));
      triggerConfettiBurst({ variant: 'upload' });
      triggerFloatingHearts({ variant: 'favorite', count: 14 });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err?.message || t.errorGeneric,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!currentStory) return;
    const text = formatStoryForExport(currentStory, exportMode, 'txt');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback ignored
    }
  };

  const handleDownloadFile = (format: 'md' | 'txt') => {
    if (!currentStory) return;
    const content = formatStoryForExport(currentStory, exportMode, format);
    const slug = (currentStory.titleEn || 'Memory_Story')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    const suffix = exportMode === 'bilingual' ? 'EN_KM' : exportMode.toUpperCase();
    downloadTextFile(
      `${slug}_${suffix}.${format}`,
      content,
      format === 'md' ? 'text/markdown' : 'text/plain'
    );
  };

  const handleExportPdf = async () => {
    if (!currentStory || !storyPrintRef.current) return;
    setIsExportingPdf(true);
    setStatusBanner(null);

    try {
      const target = storyPrintRef.current;
      const canvas = await html2canvas(target, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: '#fffcf9',
      });

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgW = pdfW;
      const imgH = (canvas.height * imgW) / canvas.width;
      const imgData = canvas.toDataURL('image/jpeg', 0.94);

      let remaining = imgH;
      let yOffset = 0;

      pdf.addImage(imgData, 'JPEG', 0, yOffset, imgW, imgH);
      remaining -= pdfH;

      while (remaining > 0) {
        yOffset -= pdfH;
        pdf.addPage('a4', 'portrait');
        pdf.addImage(imgData, 'JPEG', 0, yOffset, imgW, imgH);
        remaining -= pdfH;
      }

      const slug = (currentStory.titleEn || 'Memory_Story')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      const suffix = exportMode === 'bilingual' ? 'EN_KM' : exportMode.toUpperCase();
      pdf.save(`${slug}_${suffix}.pdf`);
      setStatusBanner({ type: 'success', text: t.pdfSuccess });
      triggerConfettiBurst({ variant: 'upload' });
    } catch (err) {
      console.error('Story PDF export error:', err);
      setStatusBanner({ type: 'error', text: t.pdfError });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDeleteSaved = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSavedStories((prev) => prev.filter((s) => s.id !== id));
    if (currentStory?.id === id) {
      setCurrentStory(null);
    }
  };

  if (!isOpen) return null;

  const showEn = exportMode === 'bilingual' || exportMode === 'en';
  const showKm = exportMode === 'bilingual' || exportMode === 'km';

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/75 backdrop-blur-sm overflow-y-auto"
        onClick={() => !isGenerating && !isExportingPdf && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-6xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col my-auto max-h-[92vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 via-pink-500 to-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
                <Feather className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-black text-base sm:text-lg text-slate-900 dark:text-white truncate">
                  {t.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {t.subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating || isExportingPdf}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main Split */}
          <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
            {/* Left Composer Sidebar */}
            <div className="w-full lg:w-[360px] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-col shrink-0 max-h-[46vh] lg:max-h-none">
              {/* Tabs */}
              <div className="grid grid-cols-2 p-2.5 gap-1.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setSidebarTab('compose')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    sidebarTab === 'compose'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Feather className="w-3.5 h-3.5" />
                  <span>{t.tabCompose}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('saved')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    sidebarTab === 'saved'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>
                    {t.tabSaved} ({savedStories.length})
                  </span>
                </button>
              </div>

              {/* Scrollable Sidebar Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {sidebarTab === 'compose' ? (
                  <>
                    {/* Story Format */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t.storyTypeLabel}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {STORY_TYPES.map((item) => {
                          const selected = storyType === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setStoryType(item.id)}
                              className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                                selected
                                  ? 'bg-white dark:bg-slate-800 border-slate-900 dark:border-white shadow-sm'
                                  : 'bg-white/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/70 hover:bg-white dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span style={{ color: item.accent }}>
                                  {renderStoryTypeIcon(item.icon, 'w-3.5 h-3.5')}
                                </span>
                                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {activeLang === 'km' ? item.labelKm : item.label}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                {activeLang === 'km' ? item.descKm : item.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Tone */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {t.toneLabel}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {TONE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTone(opt.id)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                              tone === opt.id
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {activeLang === 'km' ? opt.labelKm : opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Personal Guidance Note */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        {t.noteLabel}
                      </label>
                      <textarea
                        rows={2}
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        placeholder={t.notePlaceholder}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                      />
                    </div>

                    {/* Photo Selector */}
                    <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {t.photosLabel}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={handleSelectShown}
                            className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                          >
                            {t.selectShown}
                          </button>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <button
                            type="button"
                            onClick={() => setSelectedIds([])}
                            className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {t.clear}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {(['all', 'favorites', 'wedding', 'wife', 'son', 'family', 'vacation'] as const).map(
                          (chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setSourceFilter(chip)}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border capitalize cursor-pointer transition-colors ${
                                sourceFilter === chip
                                  ? 'bg-rose-500 text-white border-rose-500'
                                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {chip}
                            </button>
                          )
                        )}
                      </div>

                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        {t.selectedCount.replace('{count}', String(selectedIds.length))}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {sortedSourcePhotos.map((photo) => {
                          const picked = selectedIds.includes(photo.id);
                          return (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={() => togglePhoto(photo.id)}
                              className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                                picked
                                  ? 'border-rose-500 shadow-sm scale-[0.97]'
                                  : 'border-transparent opacity-70 hover:opacity-100'
                              }`}
                              title={`${photo.title} (${photo.date})`}
                            >
                              <img
                                src={photo.url}
                                alt={photo.title}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-1">
                                <div className="text-[9px] font-bold text-white truncate tabular-nums">
                                  {photo.date?.slice(0, 4) || ''}
                                </div>
                              </div>
                              {picked && (
                                <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : savedStories.length === 0 ? (
                  <div className="py-10 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <BookOpen className="w-6 h-6 mx-auto text-slate-400" />
                    <p>{t.savedEmpty}</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {savedStories.map((story) => {
                      const active = currentStory?.id === story.id;
                      return (
                        <div
                          key={story.id}
                          onClick={() => setCurrentStory(story)}
                          className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-1 ${
                            active
                              ? 'bg-white dark:bg-slate-800 border-rose-400 dark:border-rose-500 shadow-sm'
                              : 'bg-white/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs font-black text-slate-900 dark:text-white line-clamp-1">
                              {activeLang === 'km' ? story.titleKm : story.titleEn}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteSaved(e, story.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                              aria-label="Delete story"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {new Date(story.createdAt).toLocaleDateString()} · {story.chapters.length} chapters
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Compose CTA */}
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                <button
                  type="button"
                  onClick={handleGenerateStory}
                  disabled={isGenerating || selectedIds.length === 0}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 hover:opacity-95 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t.writingBtn}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{t.writeBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Story Reading & Export Pane */}
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-100/80 dark:bg-slate-950">
              {/* Reading & Export Toolbar */}
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                {/* Output Language Switch */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
                  {(
                    [
                      { id: 'bilingual', label: t.modeBilingual },
                      { id: 'en', label: t.modeEn },
                      { id: 'km', label: t.modeKm },
                    ] as { id: ExportLangMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setExportMode(m.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                        exportMode === m.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Export Controls */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCopy}
                    disabled={!currentStory}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? t.copied : t.copyBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadFile('md')}
                    disabled={!currentStory}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{t.mdBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadFile('txt')}
                    disabled={!currentStory}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.txtBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={!currentStory || isExportingPdf}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-bold hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    {isExportingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <BookOpen className="w-3.5 h-3.5" />
                    )}
                    <span>{isExportingPdf ? t.exportingPdf : t.pdfBtn}</span>
                  </button>
                </div>
              </div>

              {/* Status Banner */}
              {statusBanner && (
                <div
                  className={`mx-4 mt-3 rounded-xl px-3.5 py-2 text-xs font-semibold border shrink-0 ${
                    statusBanner.type === 'error'
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {statusBanner.text}
                </div>
              )}

              {/* Story Manuscript Preview */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                {isGenerating ? (
                  <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white flex items-center justify-center shadow-lg">
                      <Feather className="w-6 h-6 animate-bounce" />
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      {t.writingBtn}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                      {t.writingHint}
                    </p>
                  </div>
                ) : !currentStory ? (
                  <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center space-y-2.5 px-6">
                    <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-rose-500 flex items-center justify-center shadow-sm">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      {t.emptyTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                      {t.emptyHint}
                    </p>
                  </div>
                ) : (
                  <div
                    ref={storyPrintRef}
                    className="max-w-2xl mx-auto rounded-3xl border border-amber-200/70 bg-[#fffcf9] text-slate-900 p-6 sm:p-10 shadow-xl space-y-8"
                  >
                    {/* Title Page Header */}
                    <div className="text-center space-y-3 pb-7 border-b border-rose-200/60">
                      <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-rose-600">
                        <Heart className="w-3 h-3 fill-current" />
                        <span>Chomraeun & Chin · Keepsake Edition</span>
                      </div>
                      {showEn && (
                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-tight">
                          {currentStory.titleEn}
                        </h1>
                      )}
                      {showKm && (
                        <h2
                          className={`font-black text-rose-700 leading-snug ${
                            showEn ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl text-slate-900'
                          }`}
                        >
                          {currentStory.titleKm}
                        </h2>
                      )}
                      {showEn && currentStory.subtitleEn && (
                        <p className="text-sm text-slate-600 max-w-lg mx-auto">
                          {currentStory.subtitleEn}
                        </p>
                      )}
                      {showKm && currentStory.subtitleKm && (
                        <p className="text-sm text-slate-500 max-w-lg mx-auto">
                          {currentStory.subtitleKm}
                        </p>
                      )}
                    </div>

                    {/* Dedication */}
                    {(currentStory.dedicationEn || currentStory.dedicationKm) && (
                      <div className="rounded-2xl bg-rose-50/70 border border-rose-100 p-4 text-center space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-600">
                          {t.dedication}
                        </div>
                        {showEn && (
                          <p className="text-xs sm:text-sm italic text-slate-700 leading-relaxed">
                            “{currentStory.dedicationEn}”
                          </p>
                        )}
                        {showKm && (
                          <p className="text-xs sm:text-sm italic text-slate-600 leading-relaxed">
                            “{currentStory.dedicationKm}”
                          </p>
                        )}
                      </div>
                    )}

                    {/* Prologue */}
                    <div className="space-y-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">
                        {t.prologue}
                      </div>
                      {showEn && (
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {currentStory.prologueEn}
                        </p>
                      )}
                      {showKm && (
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {currentStory.prologueKm}
                        </p>
                      )}
                    </div>

                    {/* Chronological Chapters */}
                    <div className="space-y-8 pt-2">
                      {currentStory.chapters.map((ch) => {
                        const linkedPhoto = photoMap.get(ch.photoId);
                        return (
                          <article
                            key={`${ch.chapterNumber}-${ch.photoId}`}
                            className="space-y-3.5 pt-6 border-t border-slate-200/80"
                          >
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-600">
                              <span>
                                {t.chapterLabel} {ch.chapterNumber}
                              </span>
                              <span className="text-slate-300">·</span>
                              <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                                <Calendar className="w-3 h-3" />
                                {ch.dateLabel}
                              </span>
                              {linkedPhoto?.location && (
                                <>
                                  <span className="text-slate-300">·</span>
                                  <span className="inline-flex items-center gap-1 text-slate-500">
                                    <MapPin className="w-3 h-3" />
                                    {linkedPhoto.location}
                                  </span>
                                </>
                              )}
                            </div>

                            {showEn && (
                              <h3 className="text-lg sm:text-xl font-black text-slate-900">
                                {ch.headingEn}
                              </h3>
                            )}
                            {showKm && (
                              <h4
                                className={`font-bold text-rose-700 ${
                                  showEn ? 'text-base' : 'text-lg sm:text-xl text-slate-900'
                                }`}
                              >
                                {ch.headingKm}
                              </h4>
                            )}

                            {linkedPhoto && (
                              <div
                                onClick={() => onSelectPhoto && onSelectPhoto(linkedPhoto)}
                                className={`rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm ${
                                  onSelectPhoto ? 'cursor-pointer' : ''
                                }`}
                              >
                                <img
                                  src={linkedPhoto.url}
                                  alt={linkedPhoto.title}
                                  crossOrigin="anonymous"
                                  className="w-full max-h-[300px] object-cover"
                                />
                              </div>
                            )}

                            {showEn && (
                              <p className="text-sm text-slate-700 leading-relaxed">
                                {ch.narrativeEn}
                              </p>
                            )}
                            {showKm && (
                              <p className="text-sm text-slate-600 leading-relaxed">
                                {ch.narrativeKm}
                              </p>
                            )}

                            <div className="rounded-xl bg-amber-50/80 border border-amber-200/60 px-4 py-3 flex items-start gap-2.5">
                              <Quote className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" />
                              <div className="space-y-1">
                                {showEn && (
                                  <p className="text-xs italic font-medium text-slate-800">
                                    “{ch.pullQuoteEn}”
                                  </p>
                                )}
                                {showKm && (
                                  <p className="text-xs italic text-slate-600">
                                    “{ch.pullQuoteKm}”
                                  </p>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {/* Epilogue */}
                    <div className="pt-6 border-t border-rose-200/60 space-y-3">
                      <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">
                        {t.epilogue}
                      </div>
                      {showEn && (
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {currentStory.epilogueEn}
                        </p>
                      )}
                      {showKm && (
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {currentStory.epilogueKm}
                        </p>
                      )}
                      <div className="pt-4 text-center text-sm font-black text-rose-700">
                        — {currentStory.closingSignature}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
