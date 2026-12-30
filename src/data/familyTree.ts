export type FamilySide = 'chomraeun' | 'chin' | 'core' | 'next';
export type FamilyGeneration = 1 | 2 | 3;

export interface FamilyMember {
  id: string;
  name: string;
  nameKm: string;
  roleLabel: string;
  roleLabelKm: string;
  side: FamilySide;
  generation: FamilyGeneration;
  birthYear?: string;
  location: string;
  locationKm: string;
  avatarUrl: string;
  accentHex: string;
  secondaryHex: string;
  spouseId?: string;
  parentIds?: string[];
  bio: string;
  bioKm: string;
  quote: string;
  quoteKm: string;
  favoriteMemory: string;
  favoriteMemoryKm: string;
  linkedPhotoIds?: string[];
  isCustom?: boolean;
}

export const FAMILY_SIDE_META: Record<
  FamilySide,
  { label: string; labelKm: string; accent: string; secondary: string }
> = {
  core: {
    label: 'Core Family',
    labelKm: 'គ្រួសារស្នូល',
    accent: '#f43f5e',
    secondary: '#ec4899',
  },
  chomraeun: {
    label: "Chomraeun's Side",
    labelKm: 'ខាង Chomraeun',
    accent: '#0ea5e9',
    secondary: '#6366f1',
  },
  chin: {
    label: "Chin's Side",
    labelKm: 'ខាង Chin',
    accent: '#f59e0b',
    secondary: '#f97316',
  },
  next: {
    label: 'Next Generation',
    labelKm: 'ជំនាន់ក្រោយ',
    accent: '#10b981',
    secondary: '#06b6d4',
  },
};

export const GENERATION_META: Record<
  FamilyGeneration,
  { label: string; labelKm: string; subtitle: string; subtitleKm: string }
> = {
  1: {
    label: 'Generation I · Elders & Parents',
    labelKm: 'ជំនាន់ទី ១ · មាតាបិតា & លោកយាយលោកតា',
    subtitle: 'The roots of wisdom, warmth, and tradition',
    subtitleKm: 'ឫសគល់នៃប្រាជ្ញា ភាពកក់ក្តៅ និងប្រពៃណី',
  },
  2: {
    label: 'Generation II · Couple & Siblings',
    labelKm: 'ជំនាន់ទី ២ · គូស្វាមីភរិយា & បងប្អូន',
    subtitle: 'Chomraeun, Chin, and the siblings who cheer them on',
    subtitleKm: 'Chomraeun, Chin និងបងប្អូនដែលតែងគាំទ្រគ្នា',
  },
  3: {
    label: 'Generation III · Little Ones',
    labelKm: 'ជំនាន់ទី ៣ · កូនចៅជំនាន់ថ្មី',
    subtitle: 'Our brightest hopes carrying the story forward',
    subtitleKm: 'ក្តីសង្ឃឹមដ៏ភ្លឺស្វាងបន្តដំណើររឿងគ្រួសារ',
  },
};

export const DEFAULT_FAMILY_MEMBERS: FamilyMember[] = [
  // Generation 1 — Chomraeun's Parents
  {
    id: 'fm-sopheap',
    name: 'Sopheap',
    nameKm: 'លោកតា Sopheap',
    roleLabel: "Chomraeun's Father",
    roleLabelKm: 'ឪពុក Chomraeun',
    side: 'chomraeun',
    generation: 1,
    birthYear: '1963',
    location: 'Phnom Penh, Cambodia',
    locationKm: 'ភ្នំពេញ កម្ពុជា',
    avatarUrl:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    accentHex: '#0ea5e9',
    secondaryHex: '#6366f1',
    spouseId: 'fm-rose',
    bio: 'A steady, generous storyteller whose quiet humor and love of family dinners shaped Chomraeun’s values. He is always the first to wake early for morning coffee and share advice on building a happy home.',
    bioKm:
      'ជាឪពុកដ៏កក់ក្តៅ និងមានទឹកចិត្តសប្បុរស ដែលតែងតែបង្រៀន Chomraeun ពីតម្លៃគ្រួសារ និងការរស់នៅដោយក្តីស្រឡាញ់។',
    quote: 'A strong home is built one kind word and one shared meal at a time.',
    quoteKm: 'ផ្ទះដ៏រឹងមាំត្រូវបានកសាងឡើងដោយពាក្យសម្តីផ្អែមល្ហែម និងអាហារជុំគ្នា។',
    favoriteMemory: 'Walking Chomraeun through every vow blessing on the wedding morning.',
    favoriteMemoryKm: 'ពេលជូនពរ Chomraeun នាព្រឹកថ្ងៃរៀបអាពាហ៍ពិពាហ៍។',
    linkedPhotoIds: ['photo-w2', 'photo-f2'],
  },
  {
    id: 'fm-rose',
    name: 'Grandma Rose',
    nameKm: 'លោកយាយ Rose',
    roleLabel: "Chomraeun's Mother",
    roleLabelKm: 'ម្តាយ Chomraeun',
    side: 'chomraeun',
    generation: 1,
    birthYear: '1965',
    location: 'Phnom Penh, Cambodia',
    locationKm: 'ភ្នំពេញ កម្ពុជា',
    avatarUrl:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    accentHex: '#6366f1',
    secondaryHex: '#ec4899',
    spouseId: 'fm-sopheap',
    bio: 'The heart of Sunday gatherings, known for her fragrant home-cooked dishes, gentle laughter, and thoughtful wedding notes. She dotes endlessly on her grandson and loves framing every new family print.',
    bioKm:
      'ជាដួងចិត្តនៃការជួបជុំគ្រួសារ ល្បីខាងម្ហូបឆ្ងាញ់ ស្នាមញញឹមស្រទន់ និងក្តីស្រឡាញ់គ្មានព្រំដែនចំពោះចៅប្រុស។',
    quote: 'Such a beautiful moment! You both looked breathtaking.',
    quoteKm: 'ជាខណៈពេលដ៏ស្រស់ស្អាត! អ្នកទាំងពីរពិតជាសមគ្នាខ្លាំងណាស់។',
    favoriteMemory: 'Watching Chomraeun and Chin share their first dance under fairy lights.',
    favoriteMemoryKm: 'មើល Chomraeun និង Chin រាំរបាំដំបូងក្រោមពន្លឺភ្លើងរាត្រី។',
    linkedPhotoIds: ['photo-w1', 'photo-f1'],
  },

  // Generation 1 — Chin's Parents
  {
    id: 'fm-vannak',
    name: 'Vannak',
    nameKm: 'លោកតា Vannak',
    roleLabel: "Chin's Father",
    roleLabelKm: 'ឪពុក Chin',
    side: 'chin',
    generation: 1,
    birthYear: '1962',
    location: 'Siem Reap, Cambodia',
    locationKm: 'សៀមរាប កម្ពុជា',
    avatarUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    accentHex: '#f59e0b',
    secondaryHex: '#d97706',
    spouseId: 'fm-sreyneang',
    bio: 'A patient craftsman and dedicated grandfather who taught Chin to appreciate music, gardening, and coastal sunsets. Whenever the family visits, he loves taking little ones to explore the garden.',
    bioKm:
      'ជាឪពុកដ៏អត់ធ្មត់ ដែលបានបង្រៀន Chin ឱ្យស្រឡាញ់តន្ត្រី សួនផ្កា និងធម្មជាតិដ៏ស្រស់ស្អាត។',
    quote: 'Keep curiosity alive and your laughter will always light the room.',
    quoteKm: 'រក្សាការចង់ដឹងចង់ឃើញ និងសំណើចជានិច្ចដើម្បីបំភ្លឺជីវិតគ្រួសារ។',
    favoriteMemory: 'Family holiday evenings gathered warmly by the fireplace.',
    favoriteMemoryKm: 'រាត្រីថ្ងៃឈប់សម្រាកដ៏កក់ក្តៅជុំវិញគ្រួសារ។',
    linkedPhotoIds: ['photo-f2', 'photo-f3'],
  },
  {
    id: 'fm-sreyneang',
    name: 'Sreyneang',
    nameKm: 'លោកយាយ Sreyneang',
    roleLabel: "Chin's Mother",
    roleLabelKm: 'ម្តាយ Chin',
    side: 'chin',
    generation: 1,
    birthYear: '1966',
    location: 'Siem Reap, Cambodia',
    locationKm: 'សៀមរាប កម្ពុជា',
    avatarUrl:
      'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=400&q=80',
    accentHex: '#f97316',
    secondaryHex: '#f43f5e',
    spouseId: 'fm-vannak',
    bio: 'Warm, graceful, and endlessly supportive, Sreyneang fills every room with blooming orchids and calm encouragement. She passed her love of timeless keepsakes and handwritten notes straight to Chin.',
    bioKm:
      'ជាម្តាយដ៏ទន់ភ្លន់ និងតែងតែលើកទឹកចិត្តកូនចៅគ្រប់ពេលវេលា ពោរពេញដោយក្តីមេត្តា និងស្នាមញញឹម។',
    quote: 'Love grows richer when you pause to treasure even the quietest days.',
    quoteKm: 'ក្តីស្រឡាញ់កាន់តែជ្រាលជ្រៅ ពេលយើងចេះថែរក្សាសូម្បីថ្ងៃដ៏ស្ងប់ស្ងាត់។',
    favoriteMemory: 'Preparing fresh white roses and blessings for the bridal arch walk.',
    favoriteMemoryKm: 'រៀបចំផ្កាកុលាបស និងពរជ័យសម្រាប់ថ្ងៃពិសេសរបស់កូន។',
    linkedPhotoIds: ['photo-w3', 'photo-w6'],
  },

  // Generation 2 — Core Couple & Extended Siblings
  {
    id: 'fm-david',
    name: 'Uncle David',
    nameKm: 'ពូ David',
    roleLabel: "Chomraeun's Brother",
    roleLabelKm: 'បងប្រុស Chomraeun',
    side: 'chomraeun',
    generation: 2,
    birthYear: '1988',
    location: 'San Jose, California',
    locationKm: 'សាន់ហូសេ កាលីហ្វ័រញ៉ា',
    avatarUrl:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    accentHex: '#0ea5e9',
    secondaryHex: '#06b6d4',
    parentIds: ['fm-sopheap', 'fm-rose'],
    bio: 'The family photographer, road-trip planner, and unstoppable cheerleader at every milestone. Whether hiking pine trails or cracking jokes at the dinner table, Uncle David turns every visit into an adventure.',
    bioKm:
      'ជាអ្នកថតរូបប្រចាំគ្រួសារ និងជាអ្នកបង្កើតភាពសប្បាយរីករាយគ្រប់ដំណើរកម្សាន្ត និងពិធីជួបជុំ។',
    quote: 'Best dance of the night! Unforgettable evening.',
    quoteKm: 'របាំល្អបំផុតប្រចាំរាត្រី! ជាល្ងាចដែលមិនអាចបំភ្លេចបាន។',
    favoriteMemory: 'Toasting the newlyweds and leading the outdoor picnic games.',
    favoriteMemoryKm: 'អបអរសាទរថ្ងៃអាពាហ៍ពិពាហ៍ និងលេងល្បែងកម្សាន្តនៅសួន។',
    linkedPhotoIds: ['photo-w1', 'photo-f3'],
  },
  {
    id: 'fm-chomraeun',
    name: 'Chomraeun',
    nameKm: 'Chomraeun',
    roleLabel: 'Husband & Father',
    roleLabelKm: 'ស្វាមី & ឪពុក',
    side: 'core',
    generation: 2,
    birthYear: '1991',
    location: 'Home · Napa & Bay Area',
    locationKm: 'ផ្ទះ · កាលីហ្វ័រញ៉ា',
    avatarUrl:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    accentHex: '#f43f5e',
    secondaryHex: '#8b5cf6',
    spouseId: 'fm-chin',
    parentIds: ['fm-sopheap', 'fm-rose'],
    bio: 'Curator of this living Memory Vault, devoted husband to Chin, and proud father to our little explorer. Passionate about capturing everyday magic — from morning coffee smiles to mountain sunsets together.',
    bioKm:
      'ជាអ្នកថែរក្សាបណ្ណសារអនុស្សាវរីយ៍នេះ ជាស្វាមីដ៏ស្មោះត្រង់របស់ Chin និងជាឪពុកដ៏មានមោទនភាពរបស់កូនប្រុស។',
    quote: 'Two hearts, one promise, and a lifetime of laughter ahead.',
    quoteKm: 'បេះដូងពីរ ពាក្យសន្យាតែមួយ និងសំណើចអស់មួយជីវិត។',
    favoriteMemory: 'Exchanging vows with Chin on June 12, 2021 and welcoming our baby boy.',
    favoriteMemoryKm: 'ប្តេជ្ញាសច្ចាជាមួយ Chin ថ្ងៃ ១២ មិថុនា ២០២១ និងទទួលស្វាគមន៍កូនប្រុស។',
    linkedPhotoIds: ['photo-w1', 'photo-w2', 'photo-f4'],
  },
  {
    id: 'fm-chin',
    name: 'Chin',
    nameKm: 'Chin',
    roleLabel: 'Wife & Mother',
    roleLabelKm: 'ភរិយា & ម្តាយ',
    side: 'core',
    generation: 2,
    birthYear: '1993',
    location: 'Home · Napa & Bay Area',
    locationKm: 'ផ្ទះ · កាលីហ្វ័រញ៉ា',
    avatarUrl:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    accentHex: '#ec4899',
    secondaryHex: '#f43f5e',
    spouseId: 'fm-chomraeun',
    parentIds: ['fm-vannak', 'fm-sreyneang'],
    bio: 'Radiant heart of the family, graceful partner to Chomraeun, and the most loving mom in the world. Chin brings warmth, creativity, and effortless joy to every tradition, trip, and quiet morning at home.',
    bioKm:
      'ជាដួងចិត្តដ៏ភ្លឺស្វាងនៃគ្រួសារ ជាដៃគូជីវិតដ៏ស្រស់ស្អាតរបស់ Chomraeun និងជាម្តាយដ៏កក់ក្តៅបំផុត។',
    quote: 'Home is wherever we laugh together in the golden afternoon light.',
    quoteKm: 'ផ្ទះដ៏កក់ក្តៅ គឺជាកន្លែងដែលយើងសើចជាមួយគ្នារាល់ថ្ងៃ។',
    favoriteMemory: 'Our 2nd anniversary stroll through Paris and bedtime stories with our son.',
    favoriteMemoryKm: 'ដំណើរកម្សាន្តខួបទី ២ នៅប៉ារីស និងអានរឿងនិទានឱ្យកូនប្រុស។',
    linkedPhotoIds: ['photo-wf1', 'photo-wf2', 'photo-wf4'],
  },
  {
    id: 'fm-sreymom',
    name: 'Aunt Sreymom',
    nameKm: 'មីង Sreymom',
    roleLabel: "Chin's Sister",
    roleLabelKm: 'បងស្រី Chin',
    side: 'chin',
    generation: 2,
    birthYear: '1990',
    location: 'Long Beach, California',
    locationKm: 'ឡុងប៊ិច កាលីហ្វ័រញ៉ា',
    avatarUrl:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80',
    accentHex: '#f59e0b',
    secondaryHex: '#ec4899',
    parentIds: ['fm-vannak', 'fm-sreyneang'],
    bio: 'Creative spirit, gifted baker, and Chin’s lifelong confidante. From designing floral centerpieces to baking smash cakes for her nephew’s first birthday, Aunt Sreymom adds sparkle to every celebration.',
    bioKm:
      'ជាបងស្រីដ៏ច្នៃប្រឌិត និងតែងតែធ្វើនំខួបកំណើត និងរៀបចំផ្កាយ៉ាងស្រស់ស្អាតសម្រាប់គ្រួសារ។',
    quote: 'Every milestone deserves confetti, cake, and a photo to match.',
    quoteKm: 'គ្រប់ព្រឹត្តិការណ៍សុទ្ធតែស័ក្តិសមនឹងសំណើច នំ និងរូបថតអនុស្សាវរីយ៍។',
    favoriteMemory: 'Baking the garden smash cake for our little explorer’s first birthday.',
    favoriteMemoryKm: 'ធ្វើនំខួបកំណើតទី ១ ជូនកូនប្រុសនៅសួនផ្ទះ។',
    linkedPhotoIds: ['photo-w5', 'photo-s3'],
  },

  // Generation 3 — Next Generation
  {
    id: 'fm-son',
    name: 'Our Son',
    nameKm: 'កូនប្រុសយើង',
    roleLabel: 'Little Explorer',
    roleLabelKm: 'អ្នករុករកតូច',
    side: 'next',
    generation: 3,
    birthYear: '2023',
    location: 'With Mom & Dad',
    locationKm: 'ជាមួយប៉ា & ម៉ាក់',
    avatarUrl:
      'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&w=400&q=80',
    accentHex: '#10b981',
    secondaryHex: '#06b6d4',
    parentIds: ['fm-chomraeun', 'fm-chin'],
    bio: 'Born on January 15, 2023 — our greatest blessing and bundle of curiosity. He loves park slides, bedtime picture books, giggling in the garden, and chasing golden afternoon bubbles with Chomraeun and Chin.',
    bioKm:
      'ចាប់កំណើតថ្ងៃ ១៥ មករា ២០២៣ — ជាពរជ័យដ៏ធំធេងបំផុត។ គាត់ចូលចិត្តលេងនៅសួនកុមារ ស្តាប់រឿងនិទាន និងញញឹមស្រស់រាល់ថ្ងៃ។',
    quote: 'Two became three — and our hearts learned a brand-new language.',
    quoteKm: 'ពីរនាក់ក្លាយជាបីនាក់ — បេះដូងយើងបានស្គាល់ក្តីស្រឡាញ់បែបថ្មី។',
    favoriteMemory: 'First birthday smash cake and joyful playground slide afternoons.',
    favoriteMemoryKm: 'ខួបកំណើតទី ១ និងពេលលេងសួនកុមារដ៏សប្បាយរីករាយ។',
    linkedPhotoIds: ['photo-s2', 'photo-s3', 'photo-s1', 'photo-s4'],
  },
  {
    id: 'fm-mia',
    name: 'Cousin Mia',
    nameKm: 'ប្អូនស្រី Mia',
    roleLabel: 'Niece · Extended Family',
    roleLabelKm: 'ក្មួយស្រី',
    side: 'next',
    generation: 3,
    birthYear: '2019',
    location: 'San Jose, California',
    locationKm: 'សាន់ហូសេ កាលីហ្វ័រញ៉ា',
    avatarUrl:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80',
    accentHex: '#8b5cf6',
    secondaryHex: '#06b6d4',
    parentIds: ['fm-david'],
    bio: 'Uncle David’s bright and bubbly daughter who adores being the protective older cousin. She leads storytime adventures, draws family portraits in crayon, and brings endless giggles to every reunion.',
    bioKm:
      'ជាកូនស្រីដ៏ឆ្លាតវៃរបស់ពូ David ដែលតែងតែមើលថែ និងលេងជាមួយប្អូនប្រុសរាល់ពេលជួបជុំ។',
    quote: 'Wait for me — let’s take a picture all together!',
    quoteKm: 'ចាំខ្ញុំផង — មកថតរូបជុំគ្នាទាំងអស់!',
    favoriteMemory: 'Leading summer sunshine picnic adventures with the whole family.',
    favoriteMemoryKm: 'រត់លេងយ៉ាងសប្បាយនៅថ្ងៃជួបជុំរដូវក្តៅ។',
    linkedPhotoIds: ['photo-f1', 'photo-s1'],
  },
];
