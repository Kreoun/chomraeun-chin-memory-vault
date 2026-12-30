import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowUpDown,
  Baby,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Feather,
  Heart,
  Home,
  Images,
  MapPin,
  PartyPopper,
  Plane,
  Plus,
  Quote,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Photo } from '../types';
import { Language } from '../utils/translations';
import {
  CHAPTER_META,
  DEFAULT_STORY_MILESTONES,
  MilestoneChapter,
  StoryMilestone,
  WEDDING_DATE_ISO,
} from '../data/milestones';
import { getElementCenterOrigin, triggerConfettiBurst } from '../utils/confetti';
import { triggerFloatingHearts } from '../utils/floatingHearts';
import {
  computeNextAnniversaryCountdown,
  formatOrdinal,
} from '../utils/anniversary';

interface TimelineViewProps {
  photos: Photo[];
  allPhotos?: Photo[];
  onSelectPhoto: (photo: Photo) => void;
  onOpenStoryWriter?: () => void;
  language?: Language;
}

const CUSTOM_MILESTONES_STORAGE_KEY = 'chomraeun_chin_milestones_v1';
const MILESTONE_HEARTS_STORAGE_KEY = 'chomraeun_chin_milestone_hearts_v1';
const CHECKPOINTS_STORAGE_KEY = 'chomraeun_chin_checkpoints_v1';

function loadExploredCheckpoints(): string[] {
  try {
    const raw = localStorage.getItem(CHECKPOINTS_STORAGE_KEY);
    if (!raw) return ['ms-wedding-day'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : ['ms-wedding-day'];
  } catch {
    return ['ms-wedding-day'];
  }
}

const ICON_OPTIONS: StoryMilestone['iconName'][] = [
  'Heart',
  'Home',
  'Baby',
  'Plane',
  'Star',
  'Sparkles',
];

function renderMilestoneIcon(
  iconName: StoryMilestone['iconName'],
  className = 'w-4 h-4'
) {
  switch (iconName) {
    case 'Heart':
      return <Heart className={className} />;
    case 'Baby':
      return <Baby className={className} />;
    case 'Plane':
      return <Plane className={className} />;
    case 'Star':
      return <Star className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

function formatReadableDate(iso: string, language: Language): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  const [y, m, d] = parts;
  const dateObj = new Date(y, m - 1, d);
  try {
    return dateObj.toLocaleDateString(language === 'km' ? 'km-KH' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

function computeTimeTogether(startIso: string) {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const start = new Date(sy, (sm || 1) - 1, sd || 1);
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - start.getTime());
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  let years = now.getFullYear() - start.getFullYear();
  const annivThisYear = new Date(now.getFullYear(), start.getMonth(), start.getDate());
  if (now < annivThisYear) years = Math.max(0, years - 1);

  const lastAnniv = new Date(start.getFullYear() + years, start.getMonth(), start.getDate());
  const daysSinceAnniv = Math.max(
    0,
    Math.floor((now.getTime() - lastAnniv.getTime()) / (1000 * 60 * 60 * 24))
  );

  return { years, daysSinceAnniv, totalDays };
}

function loadCustomMilestones(): StoryMilestone[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MILESTONES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadHeartOverrides(): Record<string, number> {
  try {
    const raw = localStorage.getItem(MILESTONE_HEARTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const CHAPTER_ORDER: Array<'all' | MilestoneChapter> = [
  'all',
  'love',
  'family',
  'travel',
  'milestone',
];

const COPY = {
  en: {
    eyebrow: 'Chomraeun & Chin',
    title: 'Our Love Story Timeline',
    subtitle:
      'Follow every cherished chapter, animated milestone, and memory from our wedding day onward.',
    addMilestone: 'Add Milestone',
    yearsTogether: 'Years Married',
    daysBonus: 'days',
    totalDays: 'Total Days Together',
    storyChapters: 'Story Milestones',
    vaultPhotos: 'Timeline Photos',
    loveHearts: 'Love Hearts',
    allChapters: 'All Story',
    newest: 'Newest First',
    oldest: 'Oldest First',
    jumpYear: 'Jump to year',
    sendLove: 'Send Love',
    readStory: 'Read story',
    hideStory: 'Hide story',
    linkedMemories: 'Linked Vault Photos',
    customBadge: 'Custom',
    deleteMilestone: 'Delete milestone',
    memoriesFrom: 'Memories from',
    noMilestonesTitle: 'No story milestones match this chapter yet',
    noMilestonesHint: 'Switch chapters or add a brand-new milestone to Chomraeun & Chin’s timeline.',
    modalTitle: 'Add Relationship Milestone',
    modalSubtitle: 'Preserve a meaningful date between Chomraeun and Chin in this interactive timeline.',
    fieldTitle: 'Milestone Title',
    fieldTitlePlaceholder: 'e.g. First Family Beach Holiday',
    fieldDate: 'Date',
    fieldChapter: 'Chapter',
    fieldLocation: 'Location',
    fieldLocationPlaceholder: 'e.g. Kampot Coast, Cambodia',
    fieldQuote: 'Short Quote / Memory Line',
    fieldQuotePlaceholder: 'A line that captures how this moment felt...',
    fieldStory: 'Full Story',
    fieldStoryPlaceholder: 'Write the memory behind this special day...',
    fieldIcon: 'Marker Icon',
    fieldPhotos: 'Link Vault Photos (Optional)',
    cancel: 'Cancel',
    save: 'Save Milestone',
    errorRequired: 'Please enter a title and select a date.',
  },
  km: {
    eyebrow: 'Chomraeun & Chin',
    title: 'ខ្សែបន្ទាត់រឿងរ៉ាវស្នេហារបស់យើង',
    subtitle:
      'តាមដានគ្រប់ជំពូក ព្រឹត្តិការណ៍សំខាន់ៗ និងអនុស្សាវរីយ៍ដ៏ផ្អែមល្ហែមចាប់ពីថ្ងៃអាពាហ៍ពិពាហ៍។',
    addMilestone: 'បន្ថែមព្រឹត្តិការណ៍',
    yearsTogether: 'ឆ្នាំអាពាហ៍ពិពាហ៍',
    daysBonus: 'ថ្ងៃ',
    totalDays: 'ថ្ងៃសរុបជាមួយគ្នា',
    storyChapters: 'ព្រឹត្តិការណ៍ស្នេហា',
    vaultPhotos: 'រូបថតលើខ្សែបន្ទាត់',
    loveHearts: 'បេះដូងស្រឡាញ់',
    allChapters: 'ទាំងអស់',
    newest: 'ថ្មីមុន',
    oldest: 'ចាស់មុន',
    jumpYear: 'ទៅកាន់ឆ្នាំ',
    sendLove: 'ផ្ញើក្តីស្រឡាញ់',
    readStory: 'អានរឿង',
    hideStory: 'បិទរឿង',
    linkedMemories: 'រូបថតភ្ជាប់មកជាមួយ',
    customBadge: 'ផ្ទាល់ខ្លួន',
    deleteMilestone: 'លុបព្រឹត្តិការណ៍',
    memoriesFrom: 'អនុស្សាវរីយ៍ឆ្នាំ',
    noMilestonesTitle: 'មិនទាន់មានព្រឹត្តិការណ៍ក្នុងជំពូកនេះទេ',
    noMilestonesHint: 'ប្តូរជំពូក ឬបន្ថែមព្រឹត្តិការណ៍ថ្មីចូលក្នុងខ្សែបន្ទាត់ Chomraeun & Chin។',
    modalTitle: 'បន្ថែមព្រឹត្តិការណ៍ទំនាក់ទំនង',
    modalSubtitle: 'រក្សាទុកថ្ងៃដ៏មានន័យរវាង Chomraeun និង Chin ក្នុងខ្សែបន្ទាត់អនុស្សាវរីយ៍។',
    fieldTitle: 'ចំណងជើងព្រឹត្តិការណ៍',
    fieldTitlePlaceholder: 'ឧ. ដំណើរកំសាន្តឆ្នេរសមុទ្រគ្រួសារដំបូង',
    fieldDate: 'កាលបរិច្ឆេទ',
    fieldChapter: 'ជំពូក',
    fieldLocation: 'ទីតាំង',
    fieldLocationPlaceholder: 'ឧ. ឆ្នេរកំពត ប្រទេសកម្ពុជា',
    fieldQuote: 'ឃ្លាអនុស្សាវរីយ៍ខ្លី',
    fieldQuotePlaceholder: 'ឃ្លាមួយដែលពិពណ៌នាអារម្មណ៍ក្នុងថ្ងៃនោះ...',
    fieldStory: 'រឿងរ៉ាវពេញលេញ',
    fieldStoryPlaceholder: 'សរសេរអនុស្សាវរីយ៍នៅពីក្រោយថ្ងៃពិសេសនេះ...',
    fieldIcon: 'រូបតំណាងសញ្ញា',
    fieldPhotos: 'ភ្ជាប់រូបថតពីបណ្ណសារ (ជម្រើស)',
    cancel: 'បោះបង់',
    save: 'រក្សាទុក',
    errorRequired: 'សូមបញ្ចូលចំណងជើង និងជ្រើសរើសកាលបរិច្ឆេទ។',
  },
} as const;

export const TimelineView = ({
  photos,
  allPhotos,
  onSelectPhoto,
  onOpenStoryWriter,
  language = 'en',
}: TimelineViewProps) => {
  const activeLang: Language = language === 'km' ? 'km' : 'en';
  const t = COPY[activeLang];
  const lookupPhotos = allPhotos && allPhotos.length > 0 ? allPhotos : photos;

  const [customMilestones, setCustomMilestones] = useState<StoryMilestone[]>(() =>
    loadCustomMilestones()
  );
  const [heartOverrides, setHeartOverrides] = useState<Record<string, number>>(() =>
    loadHeartOverrides()
  );
  const [chapterFilter, setChapterFilter] = useState<'all' | MilestoneChapter>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [expandedId, setExpandedId] = useState<string | null>('ms-wedding-day');
  const [activeYear, setActiveYear] = useState<string | null>(null);
  const [floatingHeartId, setFloatingHeartId] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [exploredIds, setExploredIds] = useState<string[]>(() =>
    loadExploredCheckpoints()
  );

  // Add Milestone form state
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formChapter, setFormChapter] = useState<MilestoneChapter>('love');
  const [formLocation, setFormLocation] = useState('');
  const [formQuote, setFormQuote] = useState('');
  const [formStory, setFormStory] = useState('');
  const [formIcon, setFormIcon] = useState<StoryMilestone['iconName']>('Heart');
  const [formLinkedPhotoIds, setFormLinkedPhotoIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const timelineRef = useRef<HTMLDivElement | null>(null);
  const yearRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const milestoneRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Scroll-linked animated progress spine
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 78%', 'end 32%'],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });
  const spineGlowY = useTransform(smoothProgress, [0, 1], ['0%', '100%']);

  // Persist custom milestones & hearts
  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_MILESTONES_STORAGE_KEY, JSON.stringify(customMilestones));
    } catch {
      // ignore storage quota failures
    }
  }, [customMilestones]);

  useEffect(() => {
    try {
      localStorage.setItem(MILESTONE_HEARTS_STORAGE_KEY, JSON.stringify(heartOverrides));
    } catch {
      // ignore storage quota failures
    }
  }, [heartOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKPOINTS_STORAGE_KEY, JSON.stringify(exploredIds));
    } catch {
      // ignore storage quota failures
    }
  }, [exploredIds]);

  // Live 1-second tick for milestone anniversary countdowns
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Escape closes Add Milestone modal
  useEffect(() => {
    if (!isAddOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAddOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddOpen]);

  const photoMap = useMemo(() => {
    const map = new Map<string, Photo>();
    lookupPhotos.forEach((p) => map.set(p.id, p));
    return map;
  }, [lookupPhotos]);

  const allMilestones = useMemo(() => {
    return [...DEFAULT_STORY_MILESTONES, ...customMilestones].map((m) => ({
      ...m,
      hearts: heartOverrides[m.id] ?? m.hearts,
    }));
  }, [customMilestones, heartOverrides]);

  const filteredMilestones = useMemo(() => {
    const list =
      chapterFilter === 'all'
        ? allMilestones
        : allMilestones.filter((m) => m.chapter === chapterFilter);
    return [...list].sort((a, b) =>
      sortOrder === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
    );
  }, [allMilestones, chapterFilter, sortOrder]);

  const photosByYear = useMemo(() => {
    const acc: Record<string, Photo[]> = {};
    photos.forEach((photo) => {
      const year = photo.date ? photo.date.substring(0, 4) : '2025';
      if (!acc[year]) acc[year] = [];
      acc[year].push(photo);
    });
    return acc;
  }, [photos]);

  const milestonesByYear = useMemo(() => {
    const acc: Record<string, StoryMilestone[]> = {};
    filteredMilestones.forEach((ms) => {
      const year = ms.date ? ms.date.substring(0, 4) : '2025';
      if (!acc[year]) acc[year] = [];
      acc[year].push(ms);
    });
    return acc;
  }, [filteredMilestones]);

  const sortedYears = useMemo(() => {
    const yearSet = new Set<string>([
      ...Object.keys(milestonesByYear),
      ...Object.keys(photosByYear),
    ]);
    return Array.from(yearSet).sort((a, b) =>
      sortOrder === 'newest' ? Number(b) - Number(a) : Number(a) - Number(b)
    );
  }, [milestonesByYear, photosByYear, sortOrder]);

  const timeTogether = useMemo(() => computeTimeTogether(WEDDING_DATE_ISO), []);
  const totalHearts = useMemo(
    () => allMilestones.reduce((sum, m) => sum + m.hearts, 0),
    [allMilestones]
  );

  const chronologicalMilestones = useMemo(() => {
    return [...allMilestones].sort((a, b) => a.date.localeCompare(b.date));
  }, [allMilestones]);

  const exploredCount = useMemo(() => {
    return chronologicalMilestones.filter((m) => exploredIds.includes(m.id)).length;
  }, [chronologicalMilestones, exploredIds]);

  const checkpointPct =
    chronologicalMilestones.length > 0
      ? Math.round((exploredCount / chronologicalMilestones.length) * 100)
      : 0;

  // Top 3 upcoming milestone anniversary countdowns
  const upcomingCountdowns = useMemo(() => {
    const entries = allMilestones.map((ms) => ({
      ms,
      countdown: computeNextAnniversaryCountdown(ms.date, now),
    }));

    const wedding = entries.find((e) => e.ms.id === 'ms-wedding-day');
    const son = entries.find((e) => e.ms.id === 'ms-son-arrives');
    const others = entries
      .filter((e) => e.ms.id !== 'ms-wedding-day' && e.ms.id !== 'ms-son-arrives')
      .sort((a, b) => {
        if (a.countdown.isToday && !b.countdown.isToday) return -1;
        if (!a.countdown.isToday && b.countdown.isToday) return 1;
        return a.countdown.days - b.countdown.days;
      });

    const picked = [wedding, son, others[0]].filter(Boolean) as typeof entries;
    return picked.slice(0, 3);
  }, [allMilestones, now]);

  const toggleCheckpoint = (e: React.MouseEvent, milestone: StoryMilestone) => {
    e.stopPropagation();
    const isAlready = exploredIds.includes(milestone.id);
    setExploredIds((prev) => {
      if (isAlready) return prev.filter((id) => id !== milestone.id);
      const next = [...prev, milestone.id];
      if (next.length === chronologicalMilestones.length && chronologicalMilestones.length > 1) {
        triggerConfettiBurst({
          variant: 'upload',
          colors: ['#f43f5e', '#f59e0b', '#10b981', '#0ea5e9'],
        });
        triggerFloatingHearts({
          variant: 'bulk-favorite',
          count: 16,
        });
      }
      return next;
    });
  };

  const markExploredAndJump = (ms: StoryMilestone) => {
    setChapterFilter('all');
    setExpandedId(ms.id);
    setActiveYear(ms.date.slice(0, 4));
    setExploredIds((prev) => (prev.includes(ms.id) ? prev : [...prev, ms.id]));
    setTimeout(() => {
      milestoneRefs.current[ms.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const handleSendLove = (
    e: React.MouseEvent<HTMLButtonElement>,
    milestone: StoryMilestone
  ) => {
    e.stopPropagation();
    const nextCount = (heartOverrides[milestone.id] ?? milestone.hearts) + 1;
    setHeartOverrides((prev) => ({ ...prev, [milestone.id]: nextCount }));
    setFloatingHeartId(`${milestone.id}-${Date.now()}`);
    const origin = getElementCenterOrigin(e.currentTarget);
    triggerConfettiBurst({
      variant: 'like',
      origin,
      colors: [milestone.accentHex, milestone.secondaryHex, '#fb7185', '#fde047'],
    });
    triggerFloatingHearts({
      variant: 'like',
      origin,
      colors: [milestone.accentHex, milestone.secondaryHex, '#fb7185', '#fde047'],
    });
  };

  const handleMarkerClick = (ms: StoryMilestone) => {
    setExpandedId((prev) => (prev === ms.id ? null : ms.id));
    setActiveYear(ms.date.slice(0, 4));
    const el = milestoneRefs.current[ms.id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleJumpToYear = (year: string) => {
    setActiveYear(year);
    const el = yearRefs.current[year];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDeleteMilestone = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setCustomMilestones((prev) => prev.filter((m) => m.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const toggleLinkedPhoto = (photoId: string) => {
    setFormLinkedPhotoIds((prev) =>
      prev.includes(photoId) ? prev.filter((id) => id !== photoId) : [...prev, photoId]
    );
  };

  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = formTitle.trim();
    if (!trimmedTitle || !formDate) {
      setFormError(t.errorRequired);
      return;
    }

    const chapterInfo = CHAPTER_META[formChapter];
    const newId = `custom-ms-${Date.now()}`;
    const newMilestone: StoryMilestone = {
      id: newId,
      date: formDate,
      chapter: formChapter,
      title: trimmedTitle,
      titleKm: trimmedTitle,
      subtitle: formLocation.trim()
        ? `${chapterInfo.label} · ${formLocation.trim()}`
        : chapterInfo.label,
      subtitleKm: formLocation.trim()
        ? `${chapterInfo.labelKm} · ${formLocation.trim()}`
        : chapterInfo.labelKm,
      quote:
        formQuote.trim() ||
        'Every shared moment becomes a treasure we return to together.',
      quoteKm:
        formQuote.trim() ||
        'គ្រប់ខណៈពេលជាមួយគ្នាសុទ្ធតែជាទ្រព្យសម្បត្តិអនុស្សាវរីយ៍ដ៏មានតម្លៃ។',
      story:
        formStory.trim() ||
        'Added directly to Chomraeun and Chin’s living Memory Vault timeline.',
      storyKm:
        formStory.trim() ||
        'ត្រូវបានបន្ថែមចូលក្នុងខ្សែបន្ទាត់អនុស្សាវរីយ៍របស់ Chomraeun និង Chin។',
      location: formLocation.trim() || 'Chomraeun & Chin Home',
      accentHex: chapterInfo.accent,
      secondaryHex: chapterInfo.secondary,
      iconName: formIcon,
      linkedPhotoIds: formLinkedPhotoIds,
      hearts: 1,
      isCustom: true,
    };

    setCustomMilestones((prev) => [...prev, newMilestone]);
    setChapterFilter('all');
    setExpandedId(newId);
    setActiveYear(formDate.slice(0, 4));
    setIsAddOpen(false);
    setFormTitle('');
    setFormLocation('');
    setFormQuote('');
    setFormStory('');
    setFormIcon('Heart');
    setFormLinkedPhotoIds([]);
    setFormError(null);

    triggerConfettiBurst({
      variant: 'upload',
      colors: [chapterInfo.accent, chapterInfo.secondary, '#fde047', '#ffffff'],
    });

    setTimeout(() => {
      milestoneRefs.current[newId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
  };

  return (
    <section id="timeline-section" className="space-y-8 max-w-5xl mx-auto py-4">
      {/* Together Journey Banner */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20 dark:opacity-25 bg-gradient-to-br from-rose-500 via-amber-400 to-sky-500"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-15 dark:opacity-20 bg-gradient-to-tr from-pink-500 via-rose-400 to-indigo-500"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-rose-600 dark:text-rose-400">
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>{t.eyebrow}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Since June 12, 2021</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              {t.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenStoryWriter && (
              <button
                type="button"
                onClick={onOpenStoryWriter}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white active:scale-[0.98] transition-all text-sm font-bold whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
              >
                <Feather className="w-4 h-4" />
                <span>{activeLang === 'km' ? 'សរសេររឿង AI' : 'Write Our Story'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 active:scale-[0.98] transition-all text-sm font-bold whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addMilestone}</span>
            </button>
          </div>
        </div>

        {/* Clean Stats Row */}
        <div className="relative mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.yearsTogether}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              {timeTogether.years}y{' '}
              <span className="text-sm font-bold text-rose-600 dark:text-rose-400">
                {timeTogether.daysSinceAnniv} {t.daysBonus}
              </span>
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.totalDays}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              {timeTogether.totalDays.toLocaleString()}
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.storyChapters}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              {allMilestones.length}
            </div>
          </div>
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.loveHearts}
            </div>
            <div className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums flex items-center gap-1.5">
              <Heart className="w-5 h-5 fill-current" />
              <span>{totalHearts.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Live Milestone Anniversary Countdown Strip */}
      {upcomingCountdowns.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              <PartyPopper className="w-3.5 h-3.5 text-rose-500" />
              <span>
                {activeLang === 'km'
                  ? 'រាប់ថយក្រោយដល់ខួបអនុស្សាវរីយ៍'
                  : 'Upcoming Milestone Countdowns'}
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
              {activeLang === 'km' ? 'ផ្ទាល់' : 'Live'} ·{' '}
              {now.toLocaleTimeString(activeLang === 'km' ? 'km-KH' : 'en-US', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {upcomingCountdowns.map(({ ms, countdown }) => {
              const titleText = activeLang === 'km' ? ms.titleKm : ms.title;
              const isWedding = ms.id === 'ms-wedding-day';
              const isSon = ms.id === 'ms-son-arrives';
              const badgeLabel = isWedding
                ? activeLang === 'km'
                  ? `ខួបអាពាហ៍ពិពាហ៍ ${formatOrdinal(countdown.nextOccurrenceNumber, 'km')}`
                  : `${formatOrdinal(countdown.nextOccurrenceNumber, 'en')} Wedding Anniversary`
                : isSon
                ? activeLang === 'km'
                  ? `ខួបកំណើតកូនប្រុស ${formatOrdinal(countdown.nextOccurrenceNumber, 'km')}`
                  : `${formatOrdinal(countdown.nextOccurrenceNumber, 'en')} Birthday`
                : countdown.nextOccurrenceNumber > 0
                ? activeLang === 'km'
                  ? `ខួប ${formatOrdinal(countdown.nextOccurrenceNumber, 'km')}`
                  : `${formatOrdinal(countdown.nextOccurrenceNumber, 'en')} Anniversary`
                : activeLang === 'km'
                ? 'ព្រឹត្តិការណ៍ខាងមុខ'
                : 'Upcoming Milestone';

              return (
                <motion.button
                  key={ms.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => markExploredAndJump(ms)}
                  className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 p-4 shadow-sm transition-all cursor-pointer space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <div
                        className="text-[11px] font-bold truncate"
                        style={{ color: ms.accentHex }}
                      >
                        {badgeLabel}
                      </div>
                      <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                        {titleText}
                      </div>
                    </div>
                    <span
                      className="w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm"
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${ms.accentHex}, ${ms.secondaryHex})`,
                      }}
                    >
                      {renderMilestoneIcon(ms.iconName, 'w-4 h-4')}
                    </span>
                  </div>

                  {countdown.isToday ? (
                    <div
                      className="rounded-xl px-3 py-2 text-center text-sm font-black text-white"
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${ms.accentHex}, ${ms.secondaryHex})`,
                      }}
                    >
                      {activeLang === 'km' ? 'ថ្ងៃនេះជាថ្ងៃពិសេស!' : 'Celebrating Today!'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      {[
                        { val: countdown.days, unit: activeLang === 'km' ? 'ថ្ងៃ' : 'd' },
                        { val: countdown.hours, unit: activeLang === 'km' ? 'ម៉ោង' : 'h' },
                        { val: countdown.minutes, unit: activeLang === 'km' ? 'នាទី' : 'm' },
                        { val: countdown.seconds, unit: activeLang === 'km' ? 'វិ' : 's' },
                      ].map((seg) => (
                        <div
                          key={seg.unit}
                          className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/60 py-1.5 px-1"
                        >
                          <div className="text-base font-black tabular-nums text-slate-900 dark:text-white leading-none">
                            {String(seg.val).padStart(2, '0')}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5">
                            {seg.unit}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Cycle Progress Bar */}
                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${countdown.yearProgressPct}%` }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full"
                        style={{
                          backgroundImage: `linear-gradient(90deg, ${ms.accentHex}, ${ms.secondaryHex})`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                      <span>{countdown.nextDateIso}</span>
                      <span>{Math.round(countdown.yearProgressPct)}%</span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Milestone Checkpoints Rail */}
      {chronologicalMilestones.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {activeLang === 'km'
                  ? 'ចំណុចត្រួតពិនិត្យព្រឹត្តិការណ៍'
                  : 'Milestone Checkpoints'}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {exploredCount}/{chronologicalMilestones.length} ({checkpointPct}%)
              </span>
            </div>

            {exploredCount > 0 && (
              <button
                type="button"
                onClick={() => setExploredIds([])}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{activeLang === 'km' ? 'កំណត់ឡើងវិញ' : 'Reset'}</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto pb-1 no-scrollbar">
            <div className="relative min-w-[540px] flex items-start justify-between px-4">
              {/* Base horizontal rail */}
              <div
                aria-hidden="true"
                className="absolute left-8 right-8 top-4 h-1 rounded-full bg-slate-100 dark:bg-slate-800"
              />
              {/* Animated completion progress rail */}
              <motion.div
                aria-hidden="true"
                initial={{ width: 0 }}
                animate={{
                  width: `calc(${checkpointPct}% * 0.9)`,
                }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-8 top-4 h-1 rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500"
              />

              {chronologicalMilestones.map((ms) => {
                const isExplored = exploredIds.includes(ms.id);
                const isActive = expandedId === ms.id;
                const shortYear = ms.date.slice(0, 4);
                const label = activeLang === 'km' ? ms.titleKm : ms.title;

                return (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() => markExploredAndJump(ms)}
                    className="relative z-10 flex flex-col items-center gap-1.5 group w-16 sm:w-20 cursor-pointer shrink-0"
                    title={label}
                  >
                    <motion.span
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.9 }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ring-4 ring-white dark:ring-slate-900 ${
                        isActive
                          ? 'text-white shadow-md scale-110'
                          : isExplored
                          ? 'text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                      }`}
                      style={
                        isActive || isExplored
                          ? {
                              backgroundImage: `linear-gradient(135deg, ${ms.accentHex}, ${ms.secondaryHex})`,
                            }
                          : undefined
                      }
                    >
                      {isExplored ? (
                        <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                      ) : (
                        renderMilestoneIcon(ms.iconName, 'w-3.5 h-3.5')
                      )}
                    </motion.span>
                    <span className="text-[10px] font-bold tabular-nums text-slate-700 dark:text-slate-300 leading-none">
                      {shortYear}
                    </span>
                    <span className="text-[9px] text-slate-400 dark:text-slate-500 line-clamp-1 max-w-[74px] text-center">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Controls Bar: Chapter Filters, Sort Order, Year Quick-Jump */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Chapter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {CHAPTER_ORDER.map((chapterKey) => {
              const isSelected = chapterFilter === chapterKey;
              const meta = chapterKey === 'all' ? null : CHAPTER_META[chapterKey];
              const count =
                chapterKey === 'all'
                  ? allMilestones.length
                  : allMilestones.filter((m) => m.chapter === chapterKey).length;

              return (
                <button
                  key={chapterKey}
                  type="button"
                  onClick={() => setChapterFilter(chapterKey)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                      : 'bg-transparent text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {meta && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.accent }}
                    />
                  )}
                  <span>
                    {meta
                      ? language === 'km'
                        ? meta.labelKm
                        : meta.label
                      : t.allChapters}
                  </span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      isSelected
                        ? 'text-slate-300 dark:text-slate-600'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort Toggle */}
          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
            }
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortOrder === 'newest' ? t.newest : t.oldest}</span>
          </button>
        </div>

        {/* Year Quick-Jump */}
        {sortedYears.length > 0 && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {t.jumpYear}:
            </span>
            {sortedYears.map((year) => {
              const isYearActive = activeYear === year;
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => handleJumpToYear(year)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isYearActive
                      ? 'bg-rose-500 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {year}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Empty milestone notice when chapter has 0 matches */}
      {filteredMilestones.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
          <Sparkles className="w-6 h-6 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {t.noMilestonesTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.noMilestonesHint}
          </p>
        </div>
      )}

      {/* Animated Scroll-Linked Spine Stream */}
      <div ref={timelineRef} className="relative pl-12 sm:pl-36 space-y-12 pb-6">
        {/* Background static spine */}
        <div
          aria-hidden="true"
          className="absolute left-5 sm:left-24 top-2 bottom-2 w-0.5 bg-slate-200 dark:bg-slate-800 rounded-full"
        />

        {/* Animated scroll-driven gradient spine */}
        <motion.div
          aria-hidden="true"
          style={{ scaleY: smoothProgress, transformOrigin: 'top center' }}
          className="absolute left-5 sm:left-24 top-2 bottom-2 w-0.5 rounded-full bg-gradient-to-b from-rose-500 via-amber-400 to-sky-500"
        />

        {/* Traveling radiant spark tracking scroll progress */}
        <motion.div
          aria-hidden="true"
          style={{ top: spineGlowY }}
          className="pointer-events-none absolute left-[16px] sm:left-[92px] w-2.5 h-2.5 -mt-1.5 rounded-full bg-white ring-2 ring-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.85)]"
        />

        {sortedYears.map((year) => {
          const yearMilestones = milestonesByYear[year] || [];
          const yearPhotos = photosByYear[year] || [];

          return (
            <div
              key={year}
              ref={(el) => {
                yearRefs.current[year] = el;
              }}
              className="relative scroll-mt-24 space-y-6"
            >
              {/* Year Anchor Marker */}
              <div className="relative flex items-center min-h-[2.25rem]">
                <span className="hidden sm:flex items-center justify-end pr-5 w-24 absolute -left-36 text-right font-black text-xl tracking-tight tabular-nums text-slate-900 dark:text-white">
                  {year}
                </span>

                <motion.button
                  type="button"
                  onClick={() => handleJumpToYear(year)}
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.94 }}
                  className="absolute -left-[41px] sm:-left-[61px] w-7 h-7 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 ring-4 ring-slate-50 dark:ring-slate-950 flex items-center justify-center shadow-sm cursor-pointer z-10"
                  aria-label={`Year ${year}`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                </motion.button>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="sm:hidden font-black text-lg tabular-nums text-slate-900 dark:text-white">
                    {year}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {yearMilestones.length > 0
                      ? `${yearMilestones.length} ${t.storyChapters.toLowerCase()}`
                      : ''}
                    {yearMilestones.length > 0 && yearPhotos.length > 0 ? ' · ' : ''}
                    {yearPhotos.length > 0
                      ? `${yearPhotos.length} ${t.vaultPhotos.toLowerCase()}`
                      : ''}
                  </span>
                </div>
              </div>

              {/* Interactive Story Milestones for this Year */}
              {yearMilestones.length > 0 && (
                <div className="space-y-5">
                  {yearMilestones.map((ms, idx) => {
                    const isExpanded = expandedId === ms.id;
                    const meta = CHAPTER_META[ms.chapter];
                    const linkedPhotos = (ms.linkedPhotoIds || [])
                      .map((id) => photoMap.get(id))
                      .filter((p): p is Photo => Boolean(p));
                    const titleText = language === 'km' ? ms.titleKm : ms.title;
                    const subtitleText =
                      language === 'km' ? ms.subtitleKm : ms.subtitle;
                    const quoteText = language === 'km' ? ms.quoteKm : ms.quote;
                    const storyText = language === 'km' ? ms.storyKm : ms.story;
                    const showHeartPop =
                      floatingHeartId?.startsWith(`${ms.id}-`) ?? false;

                    return (
                      <motion.div
                        key={ms.id}
                        ref={(el) => {
                          milestoneRefs.current[ms.id] = el;
                        }}
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{
                          duration: 0.42,
                          delay: Math.min(idx * 0.06, 0.2),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="relative"
                      >
                        {/* Animated Interactive Milestone Marker on the Spine */}
                        <div className="absolute -left-[47px] sm:-left-[67px] top-5 z-10 flex items-center justify-center">
                          {isExpanded && (
                            <motion.span
                              aria-hidden="true"
                              initial={{ scale: 0.9, opacity: 0.7 }}
                              animate={{ scale: 1.55, opacity: 0 }}
                              transition={{
                                duration: 1.8,
                                repeat: Infinity,
                                ease: 'easeOut',
                              }}
                              className="absolute inset-0 rounded-full pointer-events-none"
                              style={{ backgroundColor: ms.accentHex }}
                            />
                          )}
                          <motion.button
                            type="button"
                            onClick={() => handleMarkerClick(ms)}
                            whileHover={{ scale: 1.15, rotate: 6 }}
                            whileTap={{ scale: 0.92 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                            className="relative w-10 h-10 rounded-full flex items-center justify-center text-white shadow-md ring-4 ring-slate-50 dark:ring-slate-950 cursor-pointer"
                            style={{
                              backgroundImage: `linear-gradient(135deg, ${ms.accentHex}, ${ms.secondaryHex})`,
                            }}
                            aria-label={titleText}
                            title={titleText}
                          >
                            {renderMilestoneIcon(ms.iconName, 'w-4 h-4')}
                          </motion.button>
                        </div>

                        {/* Story Card */}
                        <div
                          onClick={() =>
                            setExpandedId((prev) => (prev === ms.id ? null : ms.id))
                          }
                          className={`rounded-2xl border bg-white dark:bg-slate-900 transition-all cursor-pointer overflow-hidden ${
                            isExpanded
                              ? 'border-slate-300 dark:border-slate-600 shadow-md'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm'
                          }`}
                        >
                          <div className="p-5 sm:p-6 space-y-3">
                            {/* Unboxed metadata row */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                <span
                                  className="inline-flex items-center gap-1.5 font-bold"
                                  style={{ color: ms.accentHex }}
                                >
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: ms.accentHex }}
                                  />
                                  {language === 'km' ? meta.labelKm : meta.label}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {formatReadableDate(ms.date, activeLang)}
                                </span>
                                {ms.location && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="w-3 h-3" />
                                      {ms.location}
                                    </span>
                                  </>
                                )}
                                {ms.isCustom && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                      {t.customBadge}
                                    </span>
                                  </>
                                )}
                                {(() => {
                                  const cd = computeNextAnniversaryCountdown(ms.date, now);
                                  return (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className="font-semibold tabular-nums"
                                        style={{ color: cd.isToday ? ms.accentHex : undefined }}
                                      >
                                        {cd.isToday
                                          ? activeLang === 'km'
                                            ? 'ថ្ងៃនេះ!'
                                            : 'Today!'
                                          : activeLang === 'km'
                                          ? `នៅសល់ ${cd.days} ថ្ងៃ`
                                          : `Next in ${cd.days}d`}
                                      </span>
                                    </>
                                  );
                                })()}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {/* Checkpoint Explored Toggle */}
                                <button
                                  type="button"
                                  onClick={(e) => toggleCheckpoint(e, ms)}
                                  className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${
                                    exploredIds.includes(ms.id)
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400'
                                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-emerald-600'
                                  }`}
                                  title={
                                    exploredIds.includes(ms.id)
                                      ? activeLang === 'km'
                                        ? 'បានពិនិត្យចំណុចនេះ'
                                        : 'Checkpoint explored'
                                      : activeLang === 'km'
                                      ? 'សម្គាល់ថាបានពិនិត្យ'
                                      : 'Mark checkpoint explored'
                                  }
                                  aria-label="Toggle checkpoint"
                                >
                                  {exploredIds.includes(ms.id) ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <Circle className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                {/* Send Love Button */}
                                <div className="relative">
                                  <AnimatePresence>
                                    {showHeartPop && (
                                      <motion.span
                                        key={floatingHeartId}
                                        initial={{ opacity: 1, y: 0, scale: 0.8 }}
                                        animate={{ opacity: 0, y: -26, scale: 1.15 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.75, ease: 'easeOut' }}
                                        onAnimationComplete={() =>
                                          setFloatingHeartId(null)
                                        }
                                        className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-black text-rose-500 tabular-nums"
                                      >
                                        +1
                                      </motion.span>
                                    )}
                                  </AnimatePresence>
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.86 }}
                                    onClick={(e) => handleSendLove(e, ms)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 dark:hover:border-rose-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer whitespace-nowrap"
                                    title={t.sendLove}
                                  >
                                    <Heart
                                      className="w-3.5 h-3.5"
                                      style={{
                                        color: ms.accentHex,
                                        fill: ms.accentHex,
                                      }}
                                    />
                                    <span className="tabular-nums">{ms.hearts}</span>
                                  </motion.button>
                                </div>

                                {ms.isCustom && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteMilestone(e, ms.id)}
                                    className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                    title={t.deleteMilestone}
                                    aria-label={t.deleteMilestone}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Headline & Subtitle */}
                            <div className="flex items-start justify-between gap-4">
                              <div className="space-y-1 min-w-0">
                                <h3 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
                                  {titleText}
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                  {subtitleText}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 mt-1">
                                <span className="hidden sm:inline">
                                  {isExpanded ? t.hideStory : t.readStory}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </span>
                            </div>

                            {/* Collapsed preview thumbnails count */}
                            {!isExpanded && linkedPhotos.length > 0 && (
                              <div className="flex items-center gap-2 pt-1">
                                <div className="flex -space-x-2">
                                  {linkedPhotos.slice(0, 3).map((photo) => (
                                    <img
                                      key={photo.id}
                                      src={photo.url}
                                      alt={photo.title}
                                      className="w-7 h-7 rounded-lg object-cover ring-2 ring-white dark:ring-slate-900"
                                    />
                                  ))}
                                </div>
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                                  {linkedPhotos.length} {t.linkedMemories.toLowerCase()}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Expanded Interactive Story Content */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden"
                              >
                                <div className="px-5 sm:px-6 pb-6 pt-1 space-y-5 border-t border-slate-100 dark:border-slate-800">
                                  {/* Heartfelt Quote */}
                                  <div className="mt-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-4 flex items-start gap-3">
                                    <Quote
                                      className="w-4 h-4 mt-0.5 shrink-0"
                                      style={{ color: ms.accentHex }}
                                    />
                                    <p className="text-sm italic font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                                      “{quoteText}”
                                    </p>
                                  </div>

                                  {/* Full Story Prose */}
                                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                    {storyText}
                                  </p>

                                  {/* Linked Vault Photo Cards */}
                                  {linkedPhotos.length > 0 && (
                                    <div className="space-y-2.5">
                                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                        <Images className="w-3.5 h-3.5" />
                                        <span>{t.linkedMemories}</span>
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {linkedPhotos.map((photo) => (
                                          <motion.button
                                            key={photo.id}
                                            type="button"
                                            whileHover={{ y: -2 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onSelectPhoto(photo);
                                            }}
                                            className="group text-left rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 cursor-pointer"
                                          >
                                            <div className="aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-slate-900">
                                              <img
                                                src={photo.url}
                                                alt={photo.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                              />
                                            </div>
                                            <div className="p-2.5">
                                              <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                                                {photo.title}
                                              </div>
                                              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                                                {photo.date}
                                              </div>
                                            </div>
                                          </motion.button>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Vault Photos for this Year */}
              {yearPhotos.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    <Images className="w-3.5 h-3.5" />
                    <span>
                      {t.memoriesFrom} {year}
                    </span>
                    <span className="tabular-nums">({yearPhotos.length})</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {yearPhotos.map((photo) => (
                      <motion.div
                        key={photo.id}
                        whileHover={{ y: -2 }}
                        onClick={() => onSelectPhoto(photo)}
                        className="group p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md cursor-pointer transition-all space-y-3"
                      >
                        <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 relative">
                          <img
                            src={photo.url}
                            alt={photo.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-slate-900/75 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
                            {photo.category}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 tabular-nums">
                              <Calendar className="w-3 h-3" /> {photo.date}
                            </span>
                            <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 tabular-nums">
                              <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />{' '}
                              {photo.likes}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white line-clamp-1">
                            {photo.title}
                          </h4>
                          {photo.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                              {photo.description}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Relationship Milestone Modal */}
      <AnimatePresence>
        {isAddOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setIsAddOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    {t.modalTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.modalSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label={t.cancel}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateMilestone} className="space-y-4">
                {formError && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {formError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.fieldTitle}
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => {
                      setFormTitle(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder={t.fieldTitlePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldDate}
                    </label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-500"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldChapter}
                    </label>
                    <select
                      value={formChapter}
                      onChange={(e) =>
                        setFormChapter(e.target.value as MilestoneChapter)
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      {(['love', 'family', 'travel', 'milestone'] as MilestoneChapter[]).map(
                        (key) => (
                          <option key={key} value={key}>
                            {language === 'km'
                              ? CHAPTER_META[key].labelKm
                              : CHAPTER_META[key].label}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.fieldLocation}
                  </label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder={t.fieldLocationPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.fieldIcon}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ICON_OPTIONS.map((iconName) => {
                      const active = formIcon === iconName;
                      const chapterInfo = CHAPTER_META[formChapter];
                      return (
                        <button
                          key={iconName}
                          type="button"
                          onClick={() => setFormIcon(iconName)}
                          className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
                            active
                              ? 'text-white border-transparent shadow-sm scale-105'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundImage: `linear-gradient(135deg, ${chapterInfo.accent}, ${chapterInfo.secondary})`,
                                }
                              : undefined
                          }
                          aria-label={iconName}
                        >
                          {renderMilestoneIcon(iconName, 'w-4 h-4')}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.fieldQuote}
                  </label>
                  <input
                    type="text"
                    value={formQuote}
                    onChange={(e) => setFormQuote(e.target.value)}
                    placeholder={t.fieldQuotePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.fieldStory}
                  </label>
                  <textarea
                    rows={3}
                    value={formStory}
                    onChange={(e) => setFormStory(e.target.value)}
                    placeholder={t.fieldStoryPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                  />
                </div>

                {lookupPhotos.length > 0 && (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldPhotos}
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-32 overflow-y-auto pr-1">
                      {lookupPhotos.slice(0, 18).map((photo) => {
                        const selected = formLinkedPhotoIds.includes(photo.id);
                        return (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() => toggleLinkedPhoto(photo.id)}
                            className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                              selected
                                ? 'border-rose-500 scale-95'
                                : 'border-transparent opacity-75 hover:opacity-100'
                            }`}
                            title={photo.title}
                          >
                            <img
                              src={photo.url}
                              alt={photo.title}
                              className="w-full h-full object-cover"
                            />
                            {selected && (
                              <span className="absolute inset-0 bg-rose-500/30 flex items-center justify-center">
                                <Heart className="w-4 h-4 text-white fill-white" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.save}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
