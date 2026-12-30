export type PhotoCategory = 'wedding' | 'wife' | 'son' | 'family' | 'vacation' | 'milestones';

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  avatarUrl?: string;
}

export interface Photo {
  id: string;
  url: string;
  title: string;
  description?: string;
  category: PhotoCategory;
  albumId: string;
  date: string;
  location?: string;
  tags: string[];
  likes: number;
  isFavorite: boolean;
  aspectRatio: 'portrait' | 'landscape' | 'square';
  uploadedAt: string;
  mood?: string;
  audioNoteUrl?: string;
  audioNoteDuration?: number;
  comments?: Comment[];
}

export interface Album {
  id: string;
  name: string;
  category: PhotoCategory;
  description: string;
  coverUrl: string;
  photoCount?: number;
  photoIds?: string[];
  dateRange: string;
}

export type AccentColor =
  | 'rose'
  | 'sunset'
  | 'amber'
  | 'emerald'
  | 'indigo'
  | 'sky'
  | 'violet'
  | 'midnight'
  | 'obsidian'
  | 'aurora'
  | 'forest'
  | 'sapphire'
  | 'crimson'
  | 'mocha';
export type ThemeStyle = 'vibrant' | 'luxury' | 'glass' | 'warm';

export interface SiteCustomization {
  siteTitle: string;
  siteSubtitle: string;
  logoUrl: string;
  bgImageUrl: string;
  fgImageUrl: string;
  profileAvatarUrl: string;
  profileName: string;
  profileBio: string;
  accentColor: AccentColor;
  themeStyle: ThemeStyle;
  showParticles: boolean;
  bgMusicEnabled: boolean;
}

export type ViewMode = 'grid' | 'masonry' | 'timeline' | 'albums' | 'favorites' | 'family-tree' | 'tools' | 'pdf' | 'photo-studio';

export interface FilterState {
  search: string;
  category: PhotoCategory | 'all';
  albumId: string | 'all';
  tag: string | 'all';
  mood: string | 'all';
  viewMode: ViewMode;
  sortBy: 'newest' | 'oldest' | 'popular' | 'title';
}
