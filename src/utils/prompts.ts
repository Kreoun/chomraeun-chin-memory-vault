import { PhotoCategory } from '../types';

export interface MemoryPrompt {
  id: string;
  category: PhotoCategory;
  question: {
    en: string;
    km: string;
  };
  hint: {
    en: string;
    km: string;
  };
  suggestedTitle: {
    en: string;
    km: string;
  };
  suggestedTags: string[];
}

export const MEMORY_PROMPTS: MemoryPrompt[] = [
  {
    id: 'wedding-quiet-moment',
    category: 'wedding',
    question: {
      en: 'Which quiet, unposed moment from your wedding day still makes your heart smile?',
      km: 'តើពេលវេលាស្ងប់ស្ងាត់ និងធម្មជាតិមួយណាក្នុងថ្ងៃអាពាហ៍ពិពាហ៍ ដែលនៅតែធ្វើឱ្យអ្នកញញឹម?',
    },
    hint: {
      en: 'Look for a candid glance, a laugh behind the scenes, or a detail you almost forgot.',
      km: 'ស្វែងរករូបថតសម្លឹងមើលគ្នា សំណើចក្រៅឆាក ឬព័ត៌មានលម្អិតដែលអ្នកស្ទើរតែភ្លេច។',
    },
    suggestedTitle: {
      en: 'A Quiet Wedding Moment',
      km: 'ពេលវេលាស្ងប់ស្ងាត់នៃថ្ងៃអាពាហ៍ពិពាហ៍',
    },
    suggestedTags: ['Wedding', 'Candid', 'Nostalgia'],
  },
  {
    id: 'wife-favorite-laugh',
    category: 'wife',
    question: {
      en: 'What photo of your wife captures her laugh or warmth exactly as you love to remember it?',
      km: 'តើរូបថតភរិយារបស់អ្នកមួយណា ដែលបង្ហាញពីស្នាមញញឹម និងភាពកក់ក្តៅបានច្បាស់បំផុត?',
    },
    hint: {
      en: 'Could be a coffee date, a sunlit walk, or an everyday smile at home.',
      km: 'អាចជារូបពេលផឹកកាហ្វេ ដើរលេងក្រោមពន្លឺថ្ងៃ ឬស្នាមញញឹមប្រចាំថ្ងៃនៅផ្ទះ។',
    },
    suggestedTitle: {
      en: 'Her Warmest Smile',
      km: 'ស្នាមញញឹមដ៏កក់ក្តៅរបស់ភរិយា',
    },
    suggestedTags: ['Wife', 'Smile', 'Love'],
  },
  {
    id: 'son-first-discovery',
    category: 'son',
    question: {
      en: 'Remember the first time your son discovered something new and his eyes lit up with wonder?',
      km: 'តើអ្នកចាំពេលដំបូងដែលកូនប្រុសរកឃើញអ្វីថ្មី ហើយភ្នែករបស់គាត់ភ្លឺដោយភាពភ្ញាក់ផ្អើលទេ?',
    },
    hint: {
      en: 'A favorite toy, splashing in water, meeting a pet, or stepping outside after rain.',
      km: 'ប្រដាប់លេងសំណព្វ លេងទឹក ឬការដើរចេញក្រៅផ្ទះបន្ទាប់ពីភ្លៀងរាំង។',
    },
    suggestedTitle: {
      en: 'Eyes Full of Wonder',
      km: 'កែវភ្នែកពោរពេញដោយភាពភ្ញាក់ផ្អើល',
    },
    suggestedTags: ['Son', 'Wonder', 'Childhood'],
  },
  {
    id: 'family-sunday-table',
    category: 'family',
    question: {
      en: 'What shared meal or cozy afternoon together feels most like home to you?',
      km: 'តើអាហារជុំគ្នា ឬរសៀលដ៏កក់ក្តៅមួយណា ដែលធ្វើឱ្យអ្នកមានអារម្មណ៍ថាជាផ្ទះពិតប្រាកដ?',
    },
    hint: {
      en: 'Think of messy kitchen counters, holiday tables, or everyone squeezed on one sofa.',
      km: 'នឹកដល់តុអាហារថ្ងៃបុណ្យ ការជួបជុំនៅផ្ទះបាយ ឬអង្គុយជិតគ្នាលើសាឡុង។',
    },
    suggestedTitle: {
      en: 'Feels Like Home',
      km: 'ភាពកក់ក្តៅដូចនៅផ្ទះ',
    },
    suggestedTags: ['Family', 'Home', 'Together'],
  },
  {
    id: 'vacation-unexpected-turn',
    category: 'vacation',
    question: {
      en: 'Which trip took an unexpected detour that ended up becoming your favorite story?',
      km: 'តើដំណើរកម្សាន្តមួយណាដែលមានរឿងមិនបានរំពឹងទុក តែក្លាយជាអនុស្សាវរីយ៍ល្អបំផុត?',
    },
    hint: {
      en: 'A sudden rainstorm, a hidden cafe, a golden sunset, or getting happily lost.',
      km: 'ភ្លៀងធ្លាក់ភ្លាមៗ ហាងកាហ្វេតូចមួយ ថ្ងៃលិចពណ៌មាស ឬវង្វេងផ្លូវបែបសប្បាយ។',
    },
    suggestedTitle: {
      en: 'Our Favorite Detour',
      km: 'ដំណើរក្រៅគម្រោងដ៏ល្អបំផុត',
    },
    suggestedTags: ['Vacation', 'Adventure', 'Story'],
  },
  {
    id: 'milestone-proud-moment',
    category: 'milestones',
    question: {
      en: 'Looking back, what small victory from the past few years makes you proudest today?',
      km: 'ក្រឡេកទៅក្រោយ តើជោគជ័យតូចមួយណាក្នុងប៉ុន្មានឆ្នាំនេះ ដែលធ្វើឱ្យអ្នកមានមោទនភាពបំផុត?',
    },
    hint: {
      en: 'Moving into a new place, a first day of school, or finishing something difficult together.',
      km: 'ការចូលផ្ទះថ្មី ថ្ងៃដំបូងទៅសាលា ឬការឆ្លងកាត់រឿងលំបាកជាមួយគ្នា។',
    },
    suggestedTitle: {
      en: 'A Milestone Worth Remembering',
      km: 'ស្នាដៃដែលគួរចងចាំ',
    },
    suggestedTags: ['Milestone', 'Proud', 'Growth'],
  },
  {
    id: 'wedding-song-memory',
    category: 'wedding',
    question: {
      en: 'If you hear your wedding song today, what exact scene flashes back first?',
      km: 'បើអ្នកបានឮបទភ្លេងថ្ងៃអាពាហ៍ពិពាហ៍ថ្ងៃនេះ តើរូបភាពមួយណាដែលលេចឡើងមុនគេ?',
    },
    hint: {
      en: 'Share a dance floor snapshot, the lights overhead, or holding hands before the toast.',
      km: 'ចែករំលែករូបថតពេលរាំ ភ្លើងតុបតែង ឬការកាន់ដៃគ្នាមុនពេលជល់កែវ។',
    },
    suggestedTitle: {
      en: 'When Our Song Plays',
      km: 'ពេលបទភ្លេងយើងបន្លឺឡើង',
    },
    suggestedTags: ['Wedding', 'Music', 'Dance'],
  },
  {
    id: 'family-golden-hour',
    category: 'family',
    question: {
      en: 'Where were you the last time the evening sunlight made everything feel slow and golden?',
      km: 'តើអ្នកនៅទីណាពេលចុងក្រោយ ដែលពន្លឺថ្ងៃលិចធ្វើឱ្យអ្វីៗមើលទៅស្រស់ស្អាត និងស្ងប់ស្ងាត់?',
    },
    hint: {
      en: 'A park bench, a porch, a beach walk, or light pouring through the living room window.',
      km: 'សួនច្បារ មុខផ្ទះ ដើរលេងមាត់សមុទ្រ ឬពន្លឺថ្ងៃចាំងចូលតាមបង្អួចផ្ទះ។',
    },
    suggestedTitle: {
      en: 'Golden Evening Light',
      km: 'ពន្លឺថ្ងៃលិចពណ៌មាស',
    },
    suggestedTags: ['GoldenHour', 'Family', 'Calm'],
  },
  {
    id: 'son-belly-laugh',
    category: 'son',
    question: {
      en: 'What silly game or face always guaranteed the biggest belly laugh from your son?',
      km: 'តើល្បែង ឬទឹកមុខកំប្លែងមួយណា ដែលតែងតែធ្វើឱ្យកូនប្រុសសើចខ្លាំងបំផុត?',
    },
    hint: {
      en: 'A blurry action shot of pure laughter is often the best photo in the whole vault.',
      km: 'រូបថតដែលមានចលនា និងសំណើចពិតប្រាកដ ច្រើនតែជារូបថតដ៏មានតម្លៃបំផុត។',
    },
    suggestedTitle: {
      en: 'Pure Belly Laugh',
      km: 'សំណើចសប្បាយបំផុត',
    },
    suggestedTags: ['Son', 'Laughter', 'Playtime'],
  },
  {
    id: 'wife-early-days',
    category: 'wife',
    question: {
      en: 'What is one early photo of the two of you that reminds you how far you have come?',
      km: 'តើមានរូបថតចាស់មួយណារបស់អ្នកទាំងពីរ ដែលរំលឹកពីដំណើរឆ្ងាយដែលអ្នកបានដើររួមគ្នា?',
    },
    hint: {
      en: 'A first trip, an early date, or a simple selfie from the very beginning.',
      km: 'ដំណើរកម្សាន្តដំបូង ការណាត់ជួបដំបូង ឬរូបថតស៊ែលហ្វីកាលពីចាប់ផ្តើម។',
    },
    suggestedTitle: {
      en: 'How Far We Have Come',
      km: 'ដំណើររួមគ្នារបស់យើង',
    },
    suggestedTags: ['Wife', 'Throwback', 'Journey'],
  },
  {
    id: 'vacation-view-from-window',
    category: 'vacation',
    question: {
      en: 'Which morning view from a trip made you wish you could wake up there every day?',
      km: 'តើទេសភាពពេលព្រឹកពីដំណើរកម្សាន្តមួយណា ដែលធ្វើឱ្យអ្នកចង់ភ្ញាក់ឡើងឃើញរាល់ថ្ងៃ?',
    },
    hint: {
      en: 'Ocean waves, misty mountains, quiet streets, or coffee on a balcony.',
      km: 'រលកសមុទ្រ ភ្នំអ័ព្ទ ផ្លូវស្ងប់ស្ងាត់ ឬកាហ្វេនៅលើយ៉ផ្ទះ។',
    },
    suggestedTitle: {
      en: 'A Morning to Remember',
      km: 'ព្រឹកព្រលឹមដែលមិនអាចបំភ្លេចបាន',
    },
    suggestedTags: ['Vacation', 'Morning', 'Scenery'],
  },
  {
    id: 'family-tradition',
    category: 'family',
    question: {
      en: 'Which family tradition do you hope your son carries forward and remembers forever?',
      km: 'តើទំនៀមទម្លាប់គ្រួសារមួយណា ដែលអ្នកសង្ឃឹមថាកូនប្រុសនឹងចងចាំ និងបន្តទៅមុខទៀត?',
    },
    hint: {
      en: 'Holiday celebrations, weekend visits with grandparents, or a seasonal outing.',
      km: 'ពិធីបុណ្យ ការទៅលេងជីដូនជីតាចុងសប្តាហ៍ ឬដំណើរកម្សាន្តប្រចាំរដូវ។',
    },
    suggestedTitle: {
      en: 'A Tradition We Cherish',
      km: 'ទំនៀមទម្លាប់ដែលយើងស្រឡាញ់',
    },
    suggestedTags: ['Family', 'Tradition', 'Heritage'],
  },
  {
    id: 'son-tiny-hands',
    category: 'son',
    question: {
      en: 'What tiny detail about your son—his hands, shoes, or favorite blanket—changed faster than you expected?',
      km: 'តើព័ត៌មានលម្អិតតូចមួយណារបស់កូនប្រុស ដូចជាដៃ ស្បែកជើង ឬភួយសំណព្វ ដែលផ្លាស់ប្តូរលឿនជាងការគិត?',
    },
    hint: {
      en: 'Close-up photos of little things become the sweetest time capsules.',
      km: 'រូបថតជិតៗនៃវត្ថុតូចៗ ក្លាយជាអនុស្សាវរីយ៍ដ៏ផ្អែមល្ហែមបំផុត។',
    },
    suggestedTitle: {
      en: 'Growing Up So Fast',
      km: 'ធំឡើងលឿនមែនទែន',
    },
    suggestedTags: ['Son', 'Details', 'TimeCapsule'],
  },
  {
    id: 'milestone-new-chapter',
    category: 'milestones',
    question: {
      en: 'What photo marks the exact day a brand new chapter began for your family?',
      km: 'តើរូបថតមួយណាដែលកត់ត្រាថ្ងៃដំបូងនៃជំពូកថ្មីសម្រាប់គ្រួសាររបស់អ្នក?',
    },
    hint: {
      en: 'Keys in hand, packed boxes, a birth announcement, or celebrating an anniversary.',
      km: 'កូនសោផ្ទះថ្មី ការផ្លាស់ប្តូរទីលំនៅ ឬការអបអរខួបដ៏សំខាន់។',
    },
    suggestedTitle: {
      en: 'Start of a New Chapter',
      km: 'ការចាប់ផ្តើមជំពូកថ្មី',
    },
    suggestedTags: ['Milestone', 'NewChapter', 'Family'],
  },
  {
    id: 'family-rainy-day',
    category: 'family',
    question: {
      en: 'How did your family spend a cozy rainy day when plans were canceled?',
      km: 'តើគ្រួសារអ្នកចំណាយពេលថ្ងៃភ្លៀងដ៏កក់ក្តៅបែបណា ពេលកម្មវិធីខាងក្រៅត្រូវបានលុបចោល?',
    },
    hint: {
      en: 'Board games, warm soup, movie blankets, or watching rain from the doorway.',
      km: 'លេងល្បែង ស៊ុបក្តៅ មើលកុនជុំគ្នា ឬអង្គុយមើលភ្លៀងនៅមុខទ្វារ។',
    },
    suggestedTitle: {
      en: 'Cozy Rainy Day Together',
      km: 'ថ្ងៃភ្លៀងដ៏កក់ក្តៅជុំគ្នា',
    },
    suggestedTags: ['Family', 'RainyDay', 'Cozy'],
  },
  {
    id: 'wife-simple-kindness',
    category: 'wife',
    question: {
      en: 'When did your wife do something small and thoughtful that made an ordinary day unforgettable?',
      km: 'តើពេលណាដែលភរិយាអ្នកធ្វើរឿងតូចមួយដ៏យកចិត្តទុកដាក់ ធ្វើឱ្យថ្ងៃធម្មតាក្លាយជាថ្ងៃពិសេស?',
    },
    hint: {
      en: 'A homemade meal, a surprise note, flowers on the table, or a quiet evening talk.',
      km: 'អាហារចម្អិនដោយដៃ សារភ្ញាក់ផ្អើល ផ្កាលើតុ ឬការជជែកគ្នានៅពេលល្ងាច។',
    },
    suggestedTitle: {
      en: 'Small Act of Love',
      km: 'ក្តីស្រឡាញ់ក្នុងរឿងតូចតាច',
    },
    suggestedTags: ['Wife', 'Kindness', 'Everyday'],
  },
];

export function getDailyPromptIndex(total: number, referenceDate: Date = new Date()): number {
  if (total <= 0) return 0;
  const dateString = `${referenceDate.getFullYear()}-${referenceDate.getMonth() + 1}-${referenceDate.getDate()}`;
  let hash = 0;
  for (let i = 0; i < dateString.length; i += 1) {
    hash = (hash * 31 + dateString.charCodeAt(i)) >>> 0;
  }
  return hash % total;
}

export function getRandomNextPromptIndex(total: number, currentIndex: number): number {
  if (total <= 1) return 0;
  let next = currentIndex;
  while (next === currentIndex) {
    next = Math.floor(Math.random() * total);
  }
  return next;
}
