export type MilestoneChapter = 'love' | 'family' | 'travel' | 'milestone';

export interface StoryMilestone {
  id: string;
  date: string; // YYYY-MM-DD
  chapter: MilestoneChapter;
  title: string;
  titleKm: string;
  subtitle: string;
  subtitleKm: string;
  quote: string;
  quoteKm: string;
  story: string;
  storyKm: string;
  location: string;
  accentHex: string;
  secondaryHex: string;
  iconName: 'Heart' | 'Baby' | 'Plane' | 'Star' | 'Home' | 'Sparkles';
  linkedPhotoIds?: string[];
  hearts: number;
  isCustom?: boolean;
}

export const WEDDING_DATE_ISO = '2021-06-12';

export const CHAPTER_META: Record<
  MilestoneChapter,
  { label: string; labelKm: string; accent: string; secondary: string }
> = {
  love: {
    label: 'Love & Vows',
    labelKm: 'ក្តីស្រឡាញ់ & សច្ចា',
    accent: '#f43f5e',
    secondary: '#ec4899',
  },
  family: {
    label: 'Family & Son',
    labelKm: 'គ្រួសារ & កូនប្រុស',
    accent: '#f59e0b',
    secondary: '#f97316',
  },
  travel: {
    label: 'Travels',
    labelKm: 'ដំណើរកម្សាន្ត',
    accent: '#0ea5e9',
    secondary: '#6366f1',
  },
  milestone: {
    label: 'Milestones',
    labelKm: 'ស្នាដៃសំខាន់ៗ',
    accent: '#10b981',
    secondary: '#06b6d4',
  },
};

export const DEFAULT_STORY_MILESTONES: StoryMilestone[] = [
  {
    id: 'ms-wedding-day',
    date: '2021-06-12',
    chapter: 'love',
    title: 'Chomraeun & Chin Say "I Do"',
    titleKm: 'ថ្ងៃអាពាហ៍ពិពាហ៍ Chomraeun & Chin',
    subtitle: 'Beginning our forever under the summer lights',
    subtitleKm: 'ចាប់ផ្តើមដំណើរជីវិតគូក្រោមពន្លឺរាត្រីដ៏ស្រស់ស្អាត',
    quote: 'Two hearts, one promise, and a lifetime of laughter ahead.',
    quoteKm: 'បេះដូងពីរ ពាក្យសន្យាតែមួយ និងសំណើចអស់មួយជីវិត។',
    story:
      'Surrounded by loved ones, golden roses, and warm fairy lights, Chomraeun and Chin exchanged vows and shared their very first dance as husband and wife. Every glance and joyful tear marked the opening chapter of our family vault.',
    storyKm:
      'ជុំវិញដោយក្រុមគ្រួសារ និងផ្កាកុលាបសដ៏ស្រស់ស្អាត Chomraeun និង Chin បានប្តេជ្ញាសច្ចានឹងរាំរបាំដំបូងជាប្តីប្រពន្ធ។ គ្រប់ទិដ្ឋភាពសុទ្ធតែជាការចាប់ផ្តើមដ៏មានតម្លៃ។',
    location: 'Napa Valley, California',
    accentHex: '#f43f5e',
    secondaryHex: '#fb7185',
    iconName: 'Heart',
    linkedPhotoIds: ['photo-w1', 'photo-w2', 'photo-w4'],
    hearts: 68,
  },
  {
    id: 'ms-first-year',
    date: '2022-04-18',
    chapter: 'love',
    title: 'Golden Days Together',
    titleKm: 'ថ្ងៃដ៏ផ្អែមល្ហែមជាមួយគ្នា',
    subtitle: 'Quiet afternoons, sunlit smiles, and growing roots',
    subtitleKm: 'រសៀលដ៏ស្ងប់ស្ងាត់ ស្នាមញញឹម និងក្តីសុខក្នុងជីវិត',
    quote: 'Home is wherever Chin laughs in the golden afternoon light.',
    quoteKm: 'ផ្ទះដ៏កក់ក្តៅ គឺជាកន្លែងដែលមានស្នាមញញឹមរបស់ Chin។',
    story:
      'Through our first year as newlyweds, every simple walk in the park and cozy evening coffee deepened our bond. We turned everyday moments into cherished rituals and prepared our hearts for the next big adventure.',
    storyKm:
      'ក្នុងឆ្នាំដំបូងនៃជីវិតអាពាហ៍ពិពាហ៍ រាល់ការដើរកម្សាន្ត និងកាហ្វេពេលល្ងាចបានធ្វើឱ្យក្តីស្រឡាញ់កាន់តែរឹងមាំ។',
    location: 'Golden Gate Park',
    accentHex: '#ec4899',
    secondaryHex: '#f59e0b',
    iconName: 'Home',
    linkedPhotoIds: ['photo-wf1'],
    hearts: 44,
  },
  {
    id: 'ms-son-arrives',
    date: '2023-01-15',
    chapter: 'family',
    title: 'Our Baby Boy Arrives',
    titleKm: 'កូនប្រុសជាទីស្រឡាញ់បានចាប់កំណើត',
    subtitle: 'Two became three — our greatest blessing',
    subtitleKm: 'ពីរនាក់ក្លាយជាបីនាក់ — ពរជ័យដ៏ធំធេងបំផុត',
    quote: 'The moment we held our son, our hearts learned a brand-new language.',
    quoteKm: 'ពេលដែលបានឱបកូនប្រុស បេះដូងយើងបានស្គាល់ក្តីស្រឡាញ់បែបថ្មី។',
    story:
      'On a peaceful winter morning, our little explorer joined Chomraeun and Chin and changed our world forever. Watching him sleep peacefully made every dream feel complete.',
    storyKm:
      'នៅព្រឹកដ៏ស្ងប់ស្ងាត់ កូនប្រុសតូចបានមកបំពេញជីវិតគ្រួសារ Chomraeun និង Chin ឱ្យកាន់តែមានន័យ។',
    location: "St. Mary's Hospital",
    accentHex: '#f59e0b',
    secondaryHex: '#f97316',
    iconName: 'Baby',
    linkedPhotoIds: ['photo-s2'],
    hearts: 92,
  },
  {
    id: 'ms-paris-anniversary',
    date: '2023-06-12',
    chapter: 'travel',
    title: '2nd Anniversary in Paris',
    titleKm: 'ខួបអាពាហ៍ពិពាហ៍ទី ២ នៅទីក្រុងប៉ារីស',
    subtitle: 'Celebrating two wonderful years across the ocean',
    subtitleKm: 'អបអរសាទររយៈពេល ២ ឆ្នាំដ៏អស្ចារ្យជាមួយគ្នា',
    quote: 'Still falling in love with you in every city we explore.',
    quoteKm: 'នៅតែស្រឡាញ់គ្នាកាន់តែខ្លាំងនៅគ្រប់ទីក្រុងដែលយើងបានទៅ។',
    story:
      'Hand in hand through lantern-lit Parisian streets, we celebrated two years of marriage and toasted to the family we had built together. Later that autumn, crisp forest leaves gave us even more memories to keep.',
    storyKm:
      'ដឹកដៃគ្នាដើរតាមដងផ្លូវទីក្រុងប៉ារីស អបអរសាទរខួបទី ២ និងក្តីស្រឡាញ់ដែលកាន់តែរីកចម្រើន។',
    location: 'Paris, France',
    accentHex: '#0ea5e9',
    secondaryHex: '#6366f1',
    iconName: 'Plane',
    linkedPhotoIds: ['photo-wf2', 'photo-wf3'],
    hearts: 57,
  },
  {
    id: 'ms-first-birthday',
    date: '2024-01-15',
    chapter: 'milestone',
    title: 'First 365 Days & Smash Cake',
    titleKm: 'ខួបកំណើតទី ១ របស់កូនប្រុស',
    subtitle: 'One full year of giggles, steps, and sweet frosting',
    subtitleKm: 'មួយឆ្នាំពេញនៃសំណើច ជំហានដំបូង និងនំខួបកំណើត',
    quote: 'A whole year of tiny hands holding onto our biggest hopes.',
    quoteKm: 'មួយឆ្នាំពេញដែលដៃតូចៗកាន់ក្តីសង្ឃឹមដ៏ធំរបស់ប៉ាម៉ាក់។',
    story:
      'Cake batter covered every smile in our garden as we celebrated our son turning one. That spring brought his very first playground slide and cozy bedtime stories filled with imagination.',
    storyKm:
      'សំណើចពេញសួនផ្ទះក្នុងថ្ងៃខួបកំណើតទី ១ របស់កូនប្រុស អមដោយភាពកក់ក្តៅនៃគ្រួសារ។',
    location: 'Home Garden',
    accentHex: '#10b981',
    secondaryHex: '#06b6d4',
    iconName: 'Star',
    linkedPhotoIds: ['photo-s3', 'photo-s1'],
    hearts: 76,
  },
  {
    id: 'ms-family-traditions',
    date: '2024-07-20',
    chapter: 'family',
    title: 'Summer Picnics & Fireside Joy',
    titleKm: 'ដំណើរកំសាន្តរដូវក្តៅ & ថ្ងៃឈប់សម្រាក',
    subtitle: 'Building yearly traditions our son will always remember',
    subtitleKm: 'បង្កើតទំនៀមទម្លាប់គ្រួសារដ៏កក់ក្តៅរាល់ឆ្នាំ',
    quote: 'The best days are simply spent side by side under an open sky.',
    quoteKm: 'ថ្ងៃដ៏ល្អបំផុត គឺគ្រាន់តែបាននៅក្បែរគ្នាជារៀងរាល់ថ្ងៃ។',
    story:
      'From sunny blanket picnics in Meadow Park to hot cocoa around the winter fireplace, 2024 was filled with gentle rituals that brought Chomraeun, Chin, and their growing boy even closer.',
    storyKm:
      'ចាប់ពីអាហារថ្ងៃត្រង់ក្រោមម្លប់ឈើ រហូតដល់រាត្រីដ៏កក់ក្តៅជុំវិញចង្ក្រាន គ្រួសារយើងពោរពេញដោយក្តីសុខ។',
    location: 'Meadow Park & Home',
    accentHex: '#f59e0b',
    secondaryHex: '#ec4899',
    iconName: 'Sparkles',
    linkedPhotoIds: ['photo-f1', 'photo-f2'],
    hearts: 61,
  },
  {
    id: 'ms-horizons-2025',
    date: '2025-03-14',
    chapter: 'travel',
    title: 'Mountain Peaks & Sunset Shores',
    titleKm: 'កំពូលភ្នំ និងឆ្នេរសមុទ្រថ្ងៃលិច',
    subtitle: 'Chasing new horizons together as one strong team',
    subtitleKm: 'ស្វែងរកទិដ្ឋភាពថ្មីៗជាមួយគ្នាជាគ្រួសារតែមួយ',
    quote: 'No matter how far we wander, every sunset brings us home to each other.',
    quoteKm: 'ទោះបីដើរទៅឆ្ងាយយ៉ាងណា ថ្ងៃលិចតែងនាំយើងត្រឡប់មករកគ្នា។',
    story:
      'Climbing pine trails in Tahoe and strolling along the Pacific shore reminded us how blessed we are to witness the world together — saving every chapter inside this living Memory Vault.',
    storyKm:
      'ការឡើងភ្នំ និងដើរលេងតាមឆ្នេរសមុទ្រ រំលឹកយើងឱ្យចេះស្រឡាញ់ និងថែរក្សាគ្រប់ខណៈពេលជាមួយគ្នា។',
    location: 'Tahoe Pines & Pacific Coast',
    accentHex: '#6366f1',
    secondaryHex: '#f43f5e',
    iconName: 'Plane',
    linkedPhotoIds: ['photo-f3', 'photo-f4'],
    hearts: 83,
  },
];
