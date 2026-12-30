import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Baby,
  Calendar,
  GitFork,
  Heart,
  Images,
  LayoutGrid,
  MapPin,
  Plus,
  Quote,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { Photo } from '../types';
import { Language } from '../utils/translations';
import {
  DEFAULT_FAMILY_MEMBERS,
  FAMILY_SIDE_META,
  FamilyGeneration,
  FamilyMember,
  FamilySide,
  GENERATION_META,
} from '../data/familyTree';
import { getElementCenterOrigin, triggerConfettiBurst } from '../utils/confetti';
import { triggerFloatingHearts } from '../utils/floatingHearts';

interface FamilyTreeViewProps {
  allPhotos: Photo[];
  onSelectPhoto: (photo: Photo) => void;
  language?: Language;
  onBackToGallery?: () => void;
}

const CUSTOM_FAMILY_STORAGE_KEY = 'chomraeun_chin_family_tree_v1';
const FAMILY_HEARTS_STORAGE_KEY = 'chomraeun_chin_family_hearts_v1';

function loadCustomMembers(): FamilyMember[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FAMILY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadMemberHearts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(FAMILY_HEARTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

const MemberAvatar = ({
  member,
  sizeClass,
  ringClass = '',
}: {
  member: FamilyMember;
  sizeClass: string;
  ringClass?: string;
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [member.avatarUrl]);

  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 flex items-center justify-center font-black text-white shadow-sm ${sizeClass} ${ringClass}`}
      style={{
        backgroundImage: `linear-gradient(135deg, ${member.accentHex}, ${member.secondaryHex})`,
      }}
    >
      {member.avatarUrl && !imgError ? (
        <img
          src={member.avatarUrl}
          alt={member.name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{getInitials(member.name)}</span>
      )}
    </div>
  );
};

const COPY = {
  en: {
    eyebrow: 'Chomraeun & Chin Heritage',
    title: 'Interactive Family Tree',
    subtitle:
      'Explore three generations of love — from parents and elders to Chomraeun, Chin, their son, and extended family.',
    addMember: 'Add Member',
    viewTree: 'Tree View',
    viewDirectory: 'Directory',
    statGenerations: 'Generations',
    statMembers: 'Family Members',
    statRoots: 'Branches United',
    statLove: 'Family Love',
    allSides: 'All Family',
    sendLove: 'Send Love',
    quoteLabel: 'Family Quote',
    bioLabel: 'Story & Bio',
    memoryLabel: 'Favorite Family Memory',
    relativesLabel: 'Connected Family',
    linkedPhotosLabel: 'Linked Vault Photos',
    spouseTag: 'Spouse',
    parentTag: 'Parent',
    childTag: 'Child',
    customBadge: 'Custom',
    deleteMember: 'Remove member',
    marriedLabel: 'Married June 12, 2021',
    parentsBranchLeft: "Chomraeun's Parents",
    parentsBranchRight: "Chin's Parents",
    extendedLabel: 'Added Extended Family',
    modalTitle: 'Add Family Member',
    modalSubtitle:
      'Add a grandparent, aunt, uncle, sibling, cousin, or child to Chomraeun & Chin’s living family tree.',
    fieldName: 'Full Name',
    fieldNamePlaceholder: 'e.g. Uncle Sovann',
    fieldRole: 'Relationship / Role',
    fieldRolePlaceholder: "e.g. Chin's Brother",
    fieldSide: 'Family Side',
    fieldGeneration: 'Generation',
    gen1: 'Generation I · Elders & Parents',
    gen2: 'Generation II · Couple & Siblings',
    gen3: 'Generation III · Little Ones',
    fieldBirthYear: 'Birth Year (Optional)',
    fieldLocation: 'Location',
    fieldLocationPlaceholder: 'e.g. Battambang, Cambodia',
    fieldPhoto: 'Portrait Photo (Optional)',
    uploadPhoto: 'Upload Portrait',
    fieldQuote: 'Favorite Quote',
    fieldQuotePlaceholder: 'A memorable line they love to say...',
    fieldBio: 'Short Bio',
    fieldBioPlaceholder: 'Share what makes them special to the family...',
    fieldMemory: 'Favorite Shared Memory',
    fieldMemoryPlaceholder: 'A cherished moment spent together...',
    fieldLinkParent: 'Connect Parent (Optional)',
    noneParent: 'None selected',
    cancel: 'Cancel',
    save: 'Add to Tree',
    errorRequired: 'Please enter a name and relationship role.',
    bornPrefix: 'b.',
  },
  km: {
    eyebrow: 'ត្រកូលគ្រួសារ Chomraeun & Chin',
    title: 'ដើមឈើគ្រួសារអន្តរកម្ម',
    subtitle:
      'ស្វែងយល់ពីជំនាន់ទាំងបីនៃក្តីស្រឡាញ់ — ចាប់ពីមាតាបិតា ដល់ Chomraeun, Chin, កូនប្រុស និងសាច់ញាតិ។',
    addMember: 'បន្ថែមសមាជិក',
    viewTree: 'ទម្រង់ដើមឈើ',
    viewDirectory: 'បញ្ជីសមាជិក',
    statGenerations: 'ជំនាន់',
    statMembers: 'សមាជិកគ្រួសារ',
    statRoots: 'សាខាគ្រួសារ',
    statLove: 'ក្តីស្រឡាញ់សរុប',
    allSides: 'ទាំងអស់',
    sendLove: 'ផ្ញើក្តីស្រឡាញ់',
    quoteLabel: 'ពាក្យសម្តីអនុស្សាវរីយ៍',
    bioLabel: 'ប្រវត្តិសង្ខេប',
    memoryLabel: 'អនុស្សាវរីយ៍គ្រួសារដ៏ល្អបំផុត',
    relativesLabel: 'សាច់ញាតិភ្ជាប់គ្នា',
    linkedPhotosLabel: 'រូបថតភ្ជាប់មកជាមួយ',
    spouseTag: 'ស្វាមី/ភរិយា',
    parentTag: 'មាតាបិតា',
    childTag: 'កូន',
    customBadge: 'ផ្ទាល់ខ្លួន',
    deleteMember: 'លុបសមាជិក',
    marriedLabel: 'រៀបអាពាហ៍ពិពាហ៍ ១២ មិថុនា ២០២១',
    parentsBranchLeft: 'មាតាបិតា Chomraeun',
    parentsBranchRight: 'មាតាបិតា Chin',
    extendedLabel: 'សាច់ញាតិបន្ថែមថ្មី',
    modalTitle: 'បន្ថែមសមាជិកគ្រួសារ',
    modalSubtitle: 'បន្ថែមលោកយាយ លោកតា ពូ មីង បងប្អូន ឬក្មួយចូលក្នុងដើមឈើគ្រួសារ។',
    fieldName: 'ឈ្មោះពេញ',
    fieldNamePlaceholder: 'ឧ. ពូ សុវណ្ណ',
    fieldRole: 'ទំនាក់ទំនង / តួនាទី',
    fieldRolePlaceholder: 'ឧ. បងប្រុស Chin',
    fieldSide: 'សាខាគ្រួសារ',
    fieldGeneration: 'ជំនាន់',
    gen1: 'ជំនាន់ទី ១ · មាតាបិតា & លោកយាយលោកតា',
    gen2: 'ជំនាន់ទី ២ · គូស្វាមីភរិយា & បងប្អូន',
    gen3: 'ជំនាន់ទី ៣ · កូនចៅជំនាន់ថ្មី',
    fieldBirthYear: 'ឆ្នាំកំណើត (ជម្រើស)',
    fieldLocation: 'ទីតាំង',
    fieldLocationPlaceholder: 'ឧ. បាត់ដំបង កម្ពុជា',
    fieldPhoto: 'រូបថត (ជម្រើស)',
    uploadPhoto: 'ផ្ទុករូបថត',
    fieldQuote: 'ពាក្យសម្តីពិសេស',
    fieldQuotePlaceholder: 'ឃ្លាមួយដែលគាត់ចូលចិត្តនិយាយ...',
    fieldBio: 'ប្រវត្តិសង្ខេប',
    fieldBioPlaceholder: 'សរសេររឿងរ៉ាវពិសេសអំពីសមាជិកនេះ...',
    fieldMemory: 'អនុស្សាវរីយ៍រួមដ៏ល្អ',
    fieldMemoryPlaceholder: 'ពេលវេលាដ៏កក់ក្តៅជាមួយគ្នា...',
    fieldLinkParent: 'ភ្ជាប់មាតាបិតា (ជម្រើស)',
    noneParent: 'មិនបានជ្រើសរើស',
    cancel: 'បោះបង់',
    save: 'បន្ថែមចូលដើមឈើ',
    errorRequired: 'សូមបញ្ចូលឈ្មោះ និងទំនាក់ទំនង។',
    bornPrefix: 'កើត',
  },
} as const;

const SIDE_FILTER_ORDER: Array<'all' | FamilySide> = [
  'all',
  'core',
  'chomraeun',
  'chin',
  'next',
];

export const FamilyTreeView = ({
  allPhotos,
  onSelectPhoto,
  language = 'en',
}: FamilyTreeViewProps) => {
  const activeLang: Language = language === 'km' ? 'km' : 'en';
  const t = COPY[activeLang];

  const [customMembers, setCustomMembers] = useState<FamilyMember[]>(() =>
    loadCustomMembers()
  );
  const [memberHearts, setMemberHearts] = useState<Record<string, number>>(() =>
    loadMemberHearts()
  );
  const [selectedId, setSelectedId] = useState<string>('fm-chomraeun');
  const [sideFilter, setSideFilter] = useState<'all' | FamilySide>('all');
  const [layoutMode, setLayoutMode] = useState<'tree' | 'directory'>('tree');
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add Member Form
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formSide, setFormSide] = useState<FamilySide>('chomraeun');
  const [formGen, setFormGen] = useState<FamilyGeneration>(2);
  const [formBirthYear, setFormBirthYear] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formAvatarUrl, setFormAvatarUrl] = useState('');
  const [formQuote, setFormQuote] = useState('');
  const [formBio, setFormBio] = useState('');
  const [formMemory, setFormMemory] = useState('');
  const [formParentId, setFormParentId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const profileRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_FAMILY_STORAGE_KEY, JSON.stringify(customMembers));
    } catch {
      // ignore quota failures
    }
  }, [customMembers]);

  useEffect(() => {
    try {
      localStorage.setItem(FAMILY_HEARTS_STORAGE_KEY, JSON.stringify(memberHearts));
    } catch {
      // ignore quota failures
    }
  }, [memberHearts]);

  useEffect(() => {
    if (!isAddOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAddOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAddOpen]);

  const allMembers = useMemo(
    () => [...DEFAULT_FAMILY_MEMBERS, ...customMembers],
    [customMembers]
  );

  const memberMap = useMemo(() => {
    const map = new Map<string, FamilyMember>();
    allMembers.forEach((m) => map.set(m.id, m));
    return map;
  }, [allMembers]);

  const photoMap = useMemo(() => {
    const map = new Map<string, Photo>();
    allPhotos.forEach((p) => map.set(p.id, p));
    return map;
  }, [allPhotos]);

  const selectedMember = memberMap.get(selectedId) || allMembers[0];

  const totalLoveCount = useMemo(() => {
    let total = 0;
    Object.keys(memberHearts).forEach((key) => {
      total += Number(memberHearts[key] || 0);
    });
    return total;
  }, [memberHearts]);

  const filteredDirectoryMembers = useMemo(() => {
    if (sideFilter === 'all') return allMembers;
    return allMembers.filter((m) => m.side === sideFilter);
  }, [allMembers, sideFilter]);

  const matchesFilter = (member: FamilyMember) =>
    sideFilter === 'all' || member.side === sideFilter;

  const handleSelectMember = (member: FamilyMember, shouldScroll = false) => {
    setSelectedId(member.id);
    if (shouldScroll && profileRef.current) {
      profileRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleSendLove = (
    e: React.MouseEvent<HTMLButtonElement>,
    member: FamilyMember
  ) => {
    e.stopPropagation();
    const origin = getElementCenterOrigin(e.currentTarget);
    setMemberHearts((prev) => ({ ...prev, [member.id]: (prev[member.id] || 0) + 1 }));
    triggerConfettiBurst({
      variant: 'like',
      origin,
      colors: [member.accentHex, member.secondaryHex, '#fb7185', '#fde047'],
    });
    triggerFloatingHearts({
      variant: 'like',
      origin,
      colors: [member.accentHex, member.secondaryHex, '#fb7185'],
    });
  };

  const handleCoupleHeartClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const origin = getElementCenterOrigin(e.currentTarget);
    setMemberHearts((prev) => ({
      ...prev,
      'fm-chomraeun': (prev['fm-chomraeun'] || 0) + 1,
      'fm-chin': (prev['fm-chin'] || 0) + 1,
    }));
    triggerFloatingHearts({
      variant: 'favorite',
      origin,
      count: 14,
      colors: ['#f43f5e', '#ec4899', '#fbbf24', '#fb7185'],
    });
    triggerConfettiBurst({
      variant: 'like',
      origin,
      colors: ['#f43f5e', '#ec4899', '#fbbf24', '#ffffff'],
    });
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateMember = (e: React.FormEvent) => {
    e.preventDefault();
    const name = formName.trim();
    const role = formRole.trim();
    if (!name || !role) {
      setFormError(t.errorRequired);
      return;
    }

    const sideInfo = FAMILY_SIDE_META[formSide];
    const newId = `custom-fm-${Date.now()}`;
    const newMember: FamilyMember = {
      id: newId,
      name,
      nameKm: name,
      roleLabel: role,
      roleLabelKm: role,
      side: formSide,
      generation: formGen,
      birthYear: formBirthYear.trim() || undefined,
      location: formLocation.trim() || 'Family Home',
      locationKm: formLocation.trim() || 'ផ្ទះគ្រួសារ',
      avatarUrl: formAvatarUrl,
      accentHex: sideInfo.accent,
      secondaryHex: sideInfo.secondary,
      parentIds: formParentId ? [formParentId] : undefined,
      bio:
        formBio.trim() ||
        `${name} is a cherished member of Chomraeun and Chin’s extended family tree.`,
      bioKm:
        formBio.trim() ||
        `${name} គឺជាសមាជិកដ៏មានតម្លៃក្នុងដើមឈើគ្រួសារ Chomraeun និង Chin។`,
      quote:
        formQuote.trim() || 'Family is where life begins and love never ends.',
      quoteKm:
        formQuote.trim() || 'គ្រួសារជាកន្លែងដែលជីវិតចាប់ផ្តើម ហើយក្តីស្រឡាញ់មិនចេះរលត់។',
      favoriteMemory:
        formMemory.trim() || 'Celebrating milestones together around the family table.',
      favoriteMemoryKm:
        formMemory.trim() || 'អបអរសាទរគ្រប់ព្រឹត្តិការណ៍ជុំវិញតុគ្រួសារ។',
      linkedPhotoIds: [],
      isCustom: true,
    };

    setCustomMembers((prev) => [...prev, newMember]);
    setSelectedId(newId);
    setSideFilter('all');
    setIsAddOpen(false);
    setFormName('');
    setFormRole('');
    setFormBirthYear('');
    setFormLocation('');
    setFormAvatarUrl('');
    setFormQuote('');
    setFormBio('');
    setFormMemory('');
    setFormParentId('');
    setFormError(null);

    triggerConfettiBurst({
      variant: 'upload',
      colors: [sideInfo.accent, sideInfo.secondary, '#fde047', '#ffffff'],
    });
    triggerFloatingHearts({
      variant: 'favorite',
      count: 10,
      colors: [sideInfo.accent, sideInfo.secondary, '#fb7185'],
    });
  };

  const handleDeleteCustomMember = (id: string) => {
    setCustomMembers((prev) => prev.filter((m) => m.id !== id));
    if (selectedId === id) {
      setSelectedId('fm-chomraeun');
    }
  };

  // Connected relatives of the selected member
  const connectedRelatives = useMemo(() => {
    if (!selectedMember) return [];
    const list: { member: FamilyMember; relationLabel: string }[] = [];

    if (selectedMember.spouseId) {
      const spouse = memberMap.get(selectedMember.spouseId);
      if (spouse) list.push({ member: spouse, relationLabel: t.spouseTag });
    }
    (selectedMember.parentIds || []).forEach((pid) => {
      const parent = memberMap.get(pid);
      if (parent) list.push({ member: parent, relationLabel: t.parentTag });
    });
    allMembers.forEach((m) => {
      if ((m.parentIds || []).includes(selectedMember.id)) {
        list.push({ member: m, relationLabel: t.childTag });
      }
    });
    return list;
  }, [selectedMember, memberMap, allMembers, t.spouseTag, t.parentTag, t.childTag]);

  const linkedPhotos = useMemo(() => {
    if (!selectedMember?.linkedPhotoIds) return [];
    return selectedMember.linkedPhotoIds
      .map((id) => photoMap.get(id))
      .filter((p): p is Photo => Boolean(p));
  }, [selectedMember, photoMap]);

  // Tree node helper
  const renderNodeCard = (id: string, emphasize = false) => {
    const member = memberMap.get(id);
    if (!member) return null;
    const isSelected = selectedMember?.id === member.id;
    const isMatch = matchesFilter(member);
    const displayName = activeLang === 'km' ? member.nameKm : member.name;
    const displayRole = activeLang === 'km' ? member.roleLabelKm : member.roleLabel;
    const hearts = memberHearts[member.id] || 0;

    return (
      <motion.button
        key={member.id}
        type="button"
        onClick={() => handleSelectMember(member, true)}
        whileHover={{ y: -3, scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 380, damping: 26 }}
        className={`relative text-center rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col items-center gap-2 shrink-0 ${
          emphasize ? 'w-[168px] sm:w-[186px]' : 'w-[144px] sm:w-[160px]'
        } ${
          isSelected
            ? 'bg-white dark:bg-slate-800 border-slate-900 dark:border-white shadow-lg ring-2 ring-rose-500/35'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600 shadow-sm'
        } ${isMatch ? 'opacity-100' : 'opacity-35 grayscale-[40%]'}`}
      >
        <MemberAvatar
          member={member}
          sizeClass={emphasize ? 'w-16 h-16 text-lg' : 'w-13 h-13 text-base'}
          ringClass={
            isSelected
              ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-800 ring-rose-500'
              : 'ring-2 ring-white dark:ring-slate-900'
          }
        />
        <div className="space-y-0.5 w-full min-w-0">
          <div
            className={`font-black text-slate-900 dark:text-white leading-tight truncate ${
              emphasize ? 'text-sm' : 'text-xs sm:text-[13px]'
            }`}
          >
            {displayName}
          </div>
          <div
            className="text-[11px] font-semibold truncate"
            style={{ color: member.accentHex }}
          >
            {displayRole}
          </div>
          {member.birthYear && (
            <div className="text-[10px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
              {t.bornPrefix} {member.birthYear}
              {hearts > 0 ? ` · ♥ ${hearts}` : ''}
            </div>
          )}
        </div>
      </motion.button>
    );
  };

  return (
    <section id="family-tree-section" className="space-y-6 max-w-7xl mx-auto py-4">
      {/* Heirloom Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20 dark:opacity-25 bg-gradient-to-br from-rose-500 via-amber-400 to-emerald-400"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-15 dark:opacity-20 bg-gradient-to-tr from-sky-500 via-indigo-400 to-pink-400"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-rose-600 dark:text-rose-400">
              <GitFork className="w-3.5 h-3.5" />
              <span>{t.eyebrow}</span>
              <span aria-hidden="true">·</span>
              <span>{t.marriedLabel}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              {t.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setLayoutMode('tree')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                  layoutMode === 'tree'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <GitFork className="w-3.5 h-3.5" />
                <span>{t.viewTree}</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('directory')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                  layoutMode === 'directory'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{t.viewDirectory}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 active:scale-[0.98] transition-all text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addMember}</span>
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="relative mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.statGenerations}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              3
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.statMembers}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              {allMembers.length}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.statRoots}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              2
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.statLove}
            </div>
            <div className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums flex items-center gap-1.5">
              <Heart className="w-5 h-5 fill-current" />
              <span>{totalLoveCount}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Side Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {SIDE_FILTER_ORDER.map((sideKey) => {
          const isSelected = sideFilter === sideKey;
          const meta = sideKey === 'all' ? null : FAMILY_SIDE_META[sideKey];
          const count =
            sideKey === 'all'
              ? allMembers.length
              : allMembers.filter((m) => m.side === sideKey).length;

          return (
            <button
              key={sideKey}
              type="button"
              onClick={() => setSideFilter(sideKey)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                isSelected
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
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
                  ? activeLang === 'km'
                    ? meta.labelKm
                    : meta.label
                  : t.allSides}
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

      {/* Main Layout: Tree / Directory + Interactive Selected Member Bio Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Tree Canvas OR Directory Grid */}
        <div className="xl:col-span-8">
          {layoutMode === 'tree' ? (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-sm overflow-x-auto">
              <div className="min-w-[720px] flex flex-col items-center space-y-6 py-2">
                {/* Generation 1: Two Parental Branches */}
                <div className="w-full space-y-2">
                  <div className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                    {activeLang === 'km' ? GENERATION_META[1].labelKm : GENERATION_META[1].label}
                  </div>
                  <div className="grid grid-cols-2 gap-8 justify-items-center pt-1">
                    {/* Chomraeun's Parents */}
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400">
                        {t.parentsBranchLeft}
                      </span>
                      <div className="flex items-center gap-2.5">
                        {renderNodeCard('fm-sopheap')}
                        <div className="w-6 h-0.5 bg-sky-300 dark:bg-sky-700 rounded-full shrink-0" />
                        {renderNodeCard('fm-rose')}
                      </div>
                    </div>

                    {/* Chin's Parents */}
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                        {t.parentsBranchRight}
                      </span>
                      <div className="flex items-center gap-2.5">
                        {renderNodeCard('fm-vannak')}
                        <div className="w-6 h-0.5 bg-amber-300 dark:bg-amber-700 rounded-full shrink-0" />
                        {renderNodeCard('fm-sreyneang')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Branch Connectors Gen 1 -> Gen 2 */}
                <div className="grid grid-cols-2 gap-8 w-full -my-3 pointer-events-none" aria-hidden="true">
                  <div className="flex flex-col items-center">
                    <div className="w-0.5 h-5 bg-sky-300 dark:bg-sky-700" />
                    <div className="w-44 h-0.5 bg-sky-300 dark:bg-sky-700" />
                    <div className="flex justify-between w-44">
                      <div className="w-0.5 h-4 bg-sky-300 dark:bg-sky-700" />
                      <div className="w-0.5 h-4 bg-sky-300 dark:bg-sky-700" />
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="w-0.5 h-5 bg-amber-300 dark:bg-amber-700" />
                    <div className="w-44 h-0.5 bg-amber-300 dark:bg-amber-700" />
                    <div className="flex justify-between w-44">
                      <div className="w-0.5 h-4 bg-amber-300 dark:bg-amber-700" />
                      <div className="w-0.5 h-4 bg-amber-300 dark:bg-amber-700" />
                    </div>
                  </div>
                </div>

                {/* Generation 2: Extended Siblings + Core Couple */}
                <div className="w-full space-y-2.5">
                  <div className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                    {activeLang === 'km' ? GENERATION_META[2].labelKm : GENERATION_META[2].label}
                  </div>
                  <div className="flex items-center justify-center gap-3.5">
                    {renderNodeCard('fm-david')}
                    <div className="w-3 h-0.5 border-t-2 border-dashed border-slate-300 dark:border-slate-700 shrink-0" />

                    {/* Core Couple Union Frame */}
                    <div className="p-2.5 rounded-3xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/45 dark:bg-rose-950/20 flex items-center gap-2 relative">
                      {renderNodeCard('fm-chomraeun', true)}

                      <motion.button
                        type="button"
                        onClick={handleCoupleHeartClick}
                        whileHover={{ scale: 1.18 }}
                        whileTap={{ scale: 0.9 }}
                        title={t.marriedLabel}
                        aria-label={t.marriedLabel}
                        className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-pink-500 text-white shadow-md ring-4 ring-white dark:ring-slate-900 flex items-center justify-center shrink-0 cursor-pointer z-10 -mx-1"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </motion.button>

                      {renderNodeCard('fm-chin', true)}
                    </div>

                    <div className="w-3 h-0.5 border-t-2 border-dashed border-slate-300 dark:border-slate-700 shrink-0" />
                    {renderNodeCard('fm-sreymom')}
                  </div>
                </div>

                {/* Branch Connectors Gen 2 -> Gen 3 */}
                <div className="grid grid-cols-3 w-full max-w-[680px] -my-3 pointer-events-none" aria-hidden="true">
                  <div className="flex justify-center">
                    <div className="w-0.5 h-8 bg-indigo-300 dark:bg-indigo-700/80" />
                  </div>
                  <div className="flex justify-center">
                    <div className="w-0.5 h-8 bg-gradient-to-b from-rose-400 to-emerald-400" />
                  </div>
                  <div />
                </div>

                {/* Generation 3: Our Son & Next Generation */}
                <div className="w-full space-y-2.5">
                  <div className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">
                    {activeLang === 'km' ? GENERATION_META[3].labelKm : GENERATION_META[3].label}
                  </div>
                  <div className="grid grid-cols-3 w-full max-w-[680px] mx-auto justify-items-center items-start gap-4">
                    <div>{renderNodeCard('fm-mia')}</div>
                    <div>{renderNodeCard('fm-son', true)}</div>
                    <div className="flex flex-col items-center justify-center pt-5">
                      <button
                        type="button"
                        onClick={() => {
                          setFormGen(3);
                          setFormSide('next');
                          setIsAddOpen(true);
                        }}
                        className="w-[144px] h-[112px] rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-rose-400 dark:hover:border-rose-500 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Plus className="w-5 h-5" />
                        <span className="text-[11px] font-bold">{t.addMember}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* User-Added Custom Extended Family Members */}
                {customMembers.length > 0 && (
                  <div className="w-full pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
                      {t.extendedLabel} ({customMembers.length})
                    </div>
                    <div className="flex flex-wrap justify-center gap-3.5">
                      {customMembers.map((cm) => renderNodeCard(cm.id))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDirectoryMembers.map((member) => {
                const isSelected = selectedMember?.id === member.id;
                const displayName = activeLang === 'km' ? member.nameKm : member.name;
                const displayRole =
                  activeLang === 'km' ? member.roleLabelKm : member.roleLabel;
                const hearts = memberHearts[member.id] || 0;

                return (
                  <motion.button
                    key={member.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    onClick={() => handleSelectMember(member, true)}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-3.5 ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800 border-slate-900 dark:border-white shadow-md'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm'
                    }`}
                  >
                    <MemberAvatar member={member} sizeClass="w-14 h-14 text-base" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-black text-sm text-slate-900 dark:text-white truncate">
                        {displayName}
                      </div>
                      <div
                        className="text-xs font-semibold truncate"
                        style={{ color: member.accentHex }}
                      >
                        {displayRole}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                        {member.birthYear ? `${t.bornPrefix} ${member.birthYear} · ` : ''}
                        {activeLang === 'km' ? member.locationKm : member.location}
                        {hearts > 0 ? ` · ♥ ${hearts}` : ''}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Member Interactive Profile & Story Panel */}
        <div ref={profileRef} className="xl:col-span-4 xl:sticky xl:top-28">
          <AnimatePresence mode="wait">
            {selectedMember && (
              <motion.div
                key={selectedMember.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5"
              >
                {/* Header */}
                <div className="flex items-start gap-4">
                  <MemberAvatar
                    member={selectedMember}
                    sizeClass="w-20 h-20 text-xl"
                    ringClass="ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 ring-slate-200 dark:ring-slate-700"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: selectedMember.accentHex }}
                      >
                        {activeLang === 'km'
                          ? FAMILY_SIDE_META[selectedMember.side].labelKm
                          : FAMILY_SIDE_META[selectedMember.side].label}
                      </span>
                      {selectedMember.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomMember(selectedMember.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title={t.deleteMember}
                          aria-label={t.deleteMember}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                      {activeLang === 'km' ? selectedMember.nameKm : selectedMember.name}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {activeLang === 'km'
                        ? selectedMember.roleLabelKm
                        : selectedMember.roleLabel}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                      {selectedMember.birthYear && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3 h-3" />
                          {t.bornPrefix} {selectedMember.birthYear}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {activeLang === 'km'
                          ? selectedMember.locationKm
                          : selectedMember.location}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Send Love Action */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={(e) => handleSendLove(e, selectedMember)}
                  className="w-full py-2.5 rounded-2xl text-white text-xs font-bold shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-95"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${selectedMember.accentHex}, ${selectedMember.secondaryHex})`,
                  }}
                >
                  <Heart className="w-4 h-4 fill-current" />
                  <span>{t.sendLove}</span>
                  {(memberHearts[selectedMember.id] || 0) > 0 && (
                    <span className="tabular-nums opacity-90">
                      · {memberHearts[selectedMember.id]}
                    </span>
                  )}
                </motion.button>

                {/* Quote */}
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 flex items-start gap-2.5">
                  <Quote
                    className="w-4 h-4 mt-0.5 shrink-0"
                    style={{ color: selectedMember.accentHex }}
                  />
                  <p className="text-xs sm:text-sm italic font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                    “{activeLang === 'km' ? selectedMember.quoteKm : selectedMember.quote}”
                  </p>
                </div>

                {/* Bio */}
                <div className="space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {t.bioLabel}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeLang === 'km' ? selectedMember.bioKm : selectedMember.bio}
                  </p>
                </div>

                {/* Favorite Memory */}
                <div className="space-y-1 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    {t.memoryLabel}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeLang === 'km'
                      ? selectedMember.favoriteMemoryKm
                      : selectedMember.favoriteMemory}
                  </p>
                </div>

                {/* Connected Relatives */}
                {connectedRelatives.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                      <Users className="w-3 h-3" />
                      {t.relativesLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {connectedRelatives.map(({ member, relationLabel }) => (
                        <button
                          key={`${relationLabel}-${member.id}`}
                          type="button"
                          onClick={() => handleSelectMember(member, false)}
                          className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-rose-400 dark:hover:border-rose-500 transition-colors cursor-pointer text-xs"
                        >
                          <MemberAvatar member={member} sizeClass="w-5 h-5 text-[9px]" />
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {activeLang === 'km' ? member.nameKm : member.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {relationLabel}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Linked Memory Vault Photos */}
                {linkedPhotos.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                      <Images className="w-3 h-3" />
                      {t.linkedPhotosLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {linkedPhotos.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => onSelectPhoto(photo)}
                          className="group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 text-left cursor-pointer bg-slate-50 dark:bg-slate-800"
                        >
                          <div className="aspect-[16/10] overflow-hidden">
                            <img
                              src={photo.url}
                              alt={photo.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <div className="p-2 text-[11px] font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                            {photo.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Add Family Member Modal */}
      <AnimatePresence>
        {isAddOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
            onClick={() => setIsAddOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Baby className="w-5 h-5 text-rose-500" />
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

              <form onSubmit={handleCreateMember} className="space-y-3.5">
                {formError && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldName}
                    </label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => {
                        setFormName(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder={t.fieldNamePlaceholder}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldRole}
                    </label>
                    <input
                      type="text"
                      value={formRole}
                      onChange={(e) => {
                        setFormRole(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder={t.fieldRolePlaceholder}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldSide}
                    </label>
                    <select
                      value={formSide}
                      onChange={(e) => setFormSide(e.target.value as FamilySide)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      {(['core', 'chomraeun', 'chin', 'next'] as FamilySide[]).map((s) => (
                        <option key={s} value={s}>
                          {activeLang === 'km'
                            ? FAMILY_SIDE_META[s].labelKm
                            : FAMILY_SIDE_META[s].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldGeneration}
                    </label>
                    <select
                      value={formGen}
                      onChange={(e) =>
                        setFormGen(Number(e.target.value) as FamilyGeneration)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      <option value={1}>{t.gen1}</option>
                      <option value={2}>{t.gen2}</option>
                      <option value={3}>{t.gen3}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldBirthYear}
                    </label>
                    <input
                      type="text"
                      value={formBirthYear}
                      onChange={(e) => setFormBirthYear(e.target.value)}
                      placeholder="1995"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldLocation}
                    </label>
                    <input
                      type="text"
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                      placeholder={t.fieldLocationPlaceholder}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldLinkParent}
                    </label>
                    <select
                      value={formParentId}
                      onChange={(e) => setFormParentId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      <option value="">{t.noneParent}</option>
                      {allMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {activeLang === 'km' ? m.nameKm : m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {t.fieldPhoto}
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{formAvatarUrl ? 'Portrait Ready' : t.uploadPhoto}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.fieldQuote}
                  </label>
                  <input
                    type="text"
                    value={formQuote}
                    onChange={(e) => setFormQuote(e.target.value)}
                    placeholder={t.fieldQuotePlaceholder}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.fieldBio}
                  </label>
                  <textarea
                    rows={2}
                    value={formBio}
                    onChange={(e) => setFormBio(e.target.value)}
                    placeholder={t.fieldBioPlaceholder}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.fieldMemory}
                  </label>
                  <input
                    type="text"
                    value={formMemory}
                    onChange={(e) => setFormMemory(e.target.value)}
                    placeholder={t.fieldMemoryPlaceholder}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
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
