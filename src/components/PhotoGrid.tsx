import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  SlidersHorizontal, ImageOff, Plus, Sparkles, LayoutGrid, CheckSquare, 
  Square, Heart, Trash2, FolderOutput, X, Check, CheckCircle2,
  Smile, Wand2, Loader2, Tag, PlusCircle, MinusCircle, Film, BookOpen, Feather
} from 'lucide-react';
import { FilterState, Photo, SiteCustomization } from '../types';
import { PhotoCard } from './PhotoCard';
import { Language, TRANSLATIONS } from '../utils/translations';

interface PhotoGridProps {
  photos: Photo[];
  allPhotos?: Photo[];
  customization: SiteCustomization;
  filter: FilterState;
  setFilter: React.Dispatch<React.SetStateAction<FilterState>>;
  onSelectPhoto: (photo: Photo) => void;
  onLikePhoto: (photoId: string) => void;
  onToggleFavorite: (photoId: string) => void;
  onDeletePhoto: (photoId: string) => void;
  onBulkDelete?: (photoIds: string[]) => void;
  onBulkFavorite?: (photoIds: string[], favoriteState?: boolean) => void;
  onBulkMoveCategory?: (photoIds: string[], targetCategory: Photo['category']) => void;
  onBulkUpdateTags?: (photoIds: string[], tagsToAdd: string[], tagsToRemove: string[]) => void;
  onUpdatePhotoMoods?: (moodMap: Record<string, string>) => void;
  onOpenUpload: () => void;
  onOpenCollageModal?: () => void;
  onOpenKeepsakeBook?: (preselectedIds?: string[]) => void;
  onOpenStoryWriter?: (preselectedIds?: string[]) => void;
  language?: Language;
}

export const PhotoGrid: React.FC<PhotoGridProps> = ({
  photos,
  allPhotos,
  customization,
  filter,
  setFilter,
  onSelectPhoto,
  onLikePhoto,
  onToggleFavorite,
  onDeletePhoto,
  onBulkDelete,
  onBulkFavorite,
  onBulkMoveCategory,
  onBulkUpdateTags,
  onUpdatePhotoMoods,
  onOpenUpload,
  onOpenCollageModal,
  onOpenKeepsakeBook,
  onOpenStoryWriter,
  language = 'en',
}) => {
  const t = TRANSLATIONS[language];
  
  // Multi-select state
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);

  // Bulk Tag Editor state
  const [isTagModalOpen, setIsTagModalOpen] = useState(false);
  const [tagsToAdd, setTagsToAdd] = useState<string[]>([]);
  const [tagsToRemove, setTagsToRemove] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');

  // Cinematic Flow state
  const [isCinematicFlow, setIsCinematicFlow] = useState(false);

  // AI Sentiment Analysis state
  const [isAnalyzingMood, setIsAnalyzingMood] = useState(false);
  const [moodAnalysisMsg, setMoodAnalysisMsg] = useState<string | null>(null);

  const handleRunAISentimentAnalysis = async () => {
    const listToAnalyze = allPhotos || photos;
    if (!listToAnalyze || listToAnalyze.length === 0) return;

    setIsAnalyzingMood(true);
    setMoodAnalysisMsg(null);

    try {
      const res = await fetch('/api/analyze-description-mood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photos: listToAnalyze.map((p) => ({
            id: p.id,
            title: p.title,
            description: p.description || '',
            tags: p.tags || [],
          })),
        }),
      });

      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const moodMap: Record<string, string> = {};
        data.data.forEach((item: { id: string; mood: string }) => {
          if (item.id && item.mood) {
            moodMap[item.id] = item.mood;
          }
        });
        if (onUpdatePhotoMoods) {
          onUpdatePhotoMoods(moodMap);
        }
        setMoodAnalysisMsg(`Gemini AI analyzed sentiment for ${Object.keys(moodMap).length} photos and updated mood tags!`);
      } else {
        setMoodAnalysisMsg('Failed to analyze photo moods. Please try again.');
      }
    } catch (err) {
      console.error('Mood sentiment analysis error:', err);
      setMoodAnalysisMsg('Error connecting to Gemini AI sentiment service.');
    } finally {
      setIsAnalyzingMood(false);
    }
  };

  // Collect all unique tags
  const allTags: string[] = Array.from(new Set(photos.flatMap((p) => p.tags))).filter(Boolean) as string[];

  const toggleSelectPhoto = (photoId: string) => {
    if (!isSelectMode) {
      setIsSelectMode(true);
    }
    setSelectedPhotoIds((prev) =>
      prev.includes(photoId) ? prev.filter((id) => id !== photoId) : [...prev, photoId]
    );
  };

  const handleSelectAll = () => {
    setIsSelectMode(true);
    setSelectedPhotoIds(photos.map((p) => p.id));
  };

  const handleDeselectAll = () => {
    setSelectedPhotoIds([]);
  };

  const handleToggleSelectMode = () => {
    if (isSelectMode) {
      setIsSelectMode(false);
      setSelectedPhotoIds([]);
    } else {
      setIsSelectMode(true);
    }
  };

  const handleExecuteBulkFavorite = (favorite: boolean) => {
    if (selectedPhotoIds.length === 0 || !onBulkFavorite) return;
    onBulkFavorite(selectedPhotoIds, favorite);
  };

  const handleExecuteBulkDelete = () => {
    if (selectedPhotoIds.length === 0 || !onBulkDelete) return;
    const msg = (t.bulk?.confirmDelete || 'Are you sure you want to delete {count} selected photos?')
      .replace('{count}', selectedPhotoIds.length.toString());
    if (window.confirm(msg)) {
      onBulkDelete(selectedPhotoIds);
      setSelectedPhotoIds([]);
    }
  };

  const handleExecuteBulkMove = (targetCategory: Photo['category']) => {
    if (selectedPhotoIds.length === 0 || !onBulkMoveCategory) return;
    onBulkMoveCategory(selectedPhotoIds, targetCategory);
    setIsMoveModalOpen(false);
    setSelectedPhotoIds([]);
  };

  const handleOpenTagModal = () => {
    setTagsToAdd([]);
    setTagsToRemove([]);
    setCustomTagInput('');
    setIsTagModalOpen(true);
  };

  const handleAddCustomTag = () => {
    const trimmed = customTagInput.trim().replace(/^#/, '');
    if (!trimmed) return;
    if (!tagsToAdd.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setTagsToAdd((prev) => [...prev, trimmed]);
    }
    setTagsToRemove((prev) => prev.filter((t) => t.toLowerCase() !== trimmed.toLowerCase()));
    setCustomTagInput('');
  };

  const handleToggleAddTag = (tag: string) => {
    if (tagsToAdd.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      setTagsToAdd((prev) => prev.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    } else {
      setTagsToAdd((prev) => [...prev, tag]);
      setTagsToRemove((prev) => prev.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    }
  };

  const handleToggleRemoveTag = (tag: string) => {
    if (tagsToRemove.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      setTagsToRemove((prev) => prev.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    } else {
      setTagsToRemove((prev) => [...prev, tag]);
      setTagsToAdd((prev) => prev.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    }
  };

  const handleExecuteBulkTags = () => {
    if (selectedPhotoIds.length === 0 || !onBulkUpdateTags) return;
    onBulkUpdateTags(selectedPhotoIds, tagsToAdd, tagsToRemove);
    setIsTagModalOpen(false);
    const msg = (t.bulk?.tagsUpdatedMsg || 'Updated tags on {count} selected photos!')
      .replace('{count}', selectedPhotoIds.length.toString());
    setMoodAnalysisMsg(msg);
  };

  const isAllSelected = photos.length > 0 && selectedPhotoIds.length === photos.length;

  const selectedPhotosList = (allPhotos || photos).filter((p) => selectedPhotoIds.includes(p.id));
  const existingTagsInSelection: string[] = Array.from(
    new Set(selectedPhotosList.flatMap((p) => p.tags))
  ).filter(Boolean) as string[];

  return (
    <section id="photo-gallery-section" className="space-y-4 relative">
      
      {/* Mood Filter & AI Sentiment Analysis Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-indigo-500/10 dark:from-amber-950/40 dark:via-rose-950/40 dark:to-indigo-950/40 p-3.5 rounded-3xl border border-amber-500/20 dark:border-amber-500/30 shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 no-scrollbar">
          <span className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider mr-1 flex items-center gap-1.5 shrink-0">
            <Smile className="w-4 h-4 text-amber-500" />
            <span>{t.moods?.filterByMood || 'Mood'}:</span>
          </span>

          {[
            { id: 'all', label: t.moods?.all || 'All Moods' },
            { id: 'Happy', label: t.moods?.happy || 'Happy 😊' },
            { id: 'Calm', label: t.moods?.calm || 'Calm 🧘' },
            { id: 'Exciting', label: t.moods?.exciting || 'Exciting ⚡' },
            { id: 'Romantic', label: t.moods?.romantic || 'Romantic 💕' },
            { id: 'Nostalgic', label: t.moods?.nostalgic || 'Nostalgic 🌅' },
            { id: 'Joyful', label: t.moods?.joyful || 'Joyful 🎉' },
          ].map((m) => {
            const isSelected = filter.mood === m.id || (filter.mood === 'all' && m.id === 'all');
            return (
              <button
                key={m.id}
                id={`mood-filter-${m.id.toLowerCase()}`}
                onClick={() => setFilter((prev) => ({ ...prev, mood: m.id }))}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-md shadow-amber-500/20 ring-2 ring-amber-400 dark:ring-amber-300'
                    : 'bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-amber-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700'
                }`}
              >
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* AI Sentiment Analysis Trigger Button */}
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <button
            id="ai-sentiment-analyze-btn"
            onClick={handleRunAISentimentAnalysis}
            disabled={isAnalyzingMood}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 hover:from-amber-600 hover:to-purple-700 text-white font-black text-xs shadow-md shadow-amber-500/20 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
            title="Analyze photo descriptions with Gemini AI sentiment model"
          >
            {isAnalyzingMood ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t.moods?.analyzing || 'Analyzing...'}</span>
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5" />
                <span>{t.moods?.aiAnalyze || 'AI Mood Detector'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {moodAnalysisMsg && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-medium rounded-2xl flex items-center justify-between">
          <span>{moodAnalysisMsg}</span>
          <button onClick={() => setMoodAnalysisMsg(null)} className="text-amber-600 hover:text-amber-900 font-bold ml-2">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sub-Header Toolbar: Tag Chips, Multi-Select Toggle & Sorting Controls & AI Collage Feature */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-800/80 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm">
        
        {/* Tag Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 no-scrollbar">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Tags:
          </span>
          <button
            id="tag-filter-all"
            onClick={() => setFilter(prev => ({ ...prev, tag: 'all' }))}
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              filter.tag === 'all'
                ? 'bg-rose-500 text-white'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            All Tags
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              id={`tag-filter-${tag}`}
              onClick={() => setFilter(prev => ({ ...prev, tag: tag === filter.tag ? 'all' : tag }))}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                filter.tag === tag
                  ? 'bg-rose-500 text-white font-semibold'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>

        {/* Right Actions: Multi-Select Button, AI Collage Generator & Sorting Dropdown */}
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
          
          {/* Cinematic Flow Toggle Button */}
          <button
            id="cinematic-flow-toggle-btn"
            onClick={() => setIsCinematicFlow((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all shadow-sm cursor-pointer ${
              isCinematicFlow
                ? 'bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 text-white ring-2 ring-amber-400 dark:ring-amber-300 shadow-md shadow-amber-500/20'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
            title={t.bulk?.cinematicDesc || 'Slow-panning gallery motion'}
          >
            <Film className={`w-3.5 h-3.5 ${isCinematicFlow ? 'animate-pulse text-amber-200' : ''}`} />
            <span>{t.bulk?.cinematicFlow || 'Cinematic Flow 🎬'}</span>
          </button>

          {/* Multi-Select Toggle Button */}
          <button
            id="multi-select-toggle-btn"
            onClick={handleToggleSelectMode}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all shadow-sm cursor-pointer ${
              isSelectMode
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 ring-2 ring-slate-900 dark:ring-white'
                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>{isSelectMode ? (t.bulk?.exitSelect || 'Done') : (t.bulk?.selectMode || 'Multi-Select')}</span>
          </button>

          {/* Select All / Deselect All Controls when select mode is active */}
          {isSelectMode && (
            <button
              id="select-all-btn"
              onClick={isAllSelected ? handleDeselectAll : handleSelectAll}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
            >
              <span>{isAllSelected ? (t.bulk?.deselectAll || 'Deselect All') : (t.bulk?.selectAll || 'Select All')}</span>
            </button>
          )}

          {/* Keepsake Photo Book PDF Trigger */}
          {onOpenKeepsakeBook && (
            <button
              id="open-keepsake-book-btn"
              onClick={() =>
                onOpenKeepsakeBook(selectedPhotoIds.length > 0 ? selectedPhotoIds : undefined)
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white hover:opacity-90 text-white dark:text-slate-900 font-bold text-xs shadow-sm active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
              title={
                language === 'km'
                  ? 'បង្កើតសៀវភៅរូបថតអនុស្សាវរីយ៍ PDF'
                  : 'Create a printable Keepsake Photo Book PDF'
              }
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {selectedPhotoIds.length > 0
                  ? language === 'km'
                    ? `សៀវភៅ PDF (${selectedPhotoIds.length})`
                    : `Book (${selectedPhotoIds.length})`
                  : language === 'km'
                  ? 'សៀវភៅ PDF'
                  : 'Keepsake Book'}
              </span>
            </button>
          )}

          {/* AI Memory Story Writer Trigger */}
          {onOpenStoryWriter && (
            <button
              id="open-story-writer-btn"
              onClick={() =>
                onOpenStoryWriter(selectedPhotoIds.length > 0 ? selectedPhotoIds : undefined)
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white font-bold text-xs shadow-sm active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
              title={
                language === 'km'
                  ? 'សរសេររឿងរ៉ាវស្នេហា ឬកំណត់ត្រាគ្រួសារដោយ AI'
                  : 'Compile selected photos into an AI bilingual love story or family memoir'
              }
            >
              <Feather className="w-3.5 h-3.5" />
              <span>
                {selectedPhotoIds.length > 0
                  ? language === 'km'
                    ? `សរសេររឿង (${selectedPhotoIds.length})`
                    : `Story (${selectedPhotoIds.length})`
                  : language === 'km'
                  ? 'សរសេររឿង AI'
                  : 'AI Story Writer'}
              </span>
            </button>
          )}

          {/* AI Collage Modal Trigger */}
          {onOpenCollageModal && (
            <button
              id="open-ai-collage-modal-btn"
              onClick={onOpenCollageModal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 via-purple-500 to-indigo-600 hover:from-rose-600 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-rose-500/20 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
              title="Use Gemini AI to analyze album photos and create a best-of collage layout or montage"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{t.collage?.buttonLabel || 'AI Collage & Montage'}</span>
            </button>
          )}

          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            <select
              id="sort-by-select"
              value={filter.sortBy}
              onChange={(e) => setFilter(prev => ({ ...prev, sortBy: e.target.value as FilterState['sortBy'] }))}
              className="bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold py-1.5 px-3 rounded-xl border-none focus:ring-2 focus:ring-rose-500 focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="popular">Most Liked</option>
              <option value="title">Alphabetical</option>
            </select>
          </div>
        </div>

      </div>

      {/* Grid or Empty State */}
      {photos.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white dark:bg-slate-800/50 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 max-w-md mx-auto space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 flex items-center justify-center mx-auto">
            <ImageOff className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No photos found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Try adjusting your search terms or filters, or upload your first photo!
          </p>
          <button
            id="empty-state-upload-btn"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Memory</span>
          </button>
        </div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
        >
          <AnimatePresence>
            {photos.map((photo) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                customization={customization}
                onSelectPhoto={onSelectPhoto}
                onLikePhoto={onLikePhoto}
                onToggleFavorite={onToggleFavorite}
                onDeletePhoto={onDeletePhoto}
                isSelectMode={isSelectMode}
                isSelected={selectedPhotoIds.includes(photo.id)}
                onToggleSelect={toggleSelectPhoto}
                isCinematic={isCinematicFlow}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Sticky Floating Bulk Actions Bar */}
      <AnimatePresence>
        {selectedPhotoIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-950/90 text-white dark:bg-slate-900/95 backdrop-blur-xl px-5 py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center gap-3 sm:gap-4 max-w-[95vw] sm:max-w-xl"
          >
            {/* Selected Count Badge */}
            <div className="flex items-center gap-2 pr-2 border-r border-slate-800">
              <span className="w-6 h-6 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center shadow-md">
                {selectedPhotoIds.length}
              </span>
              <span className="text-xs font-bold text-slate-300 hidden sm:inline">
                {t.bulk?.selectedCount || 'selected'}
              </span>
            </div>

            {/* Favorite Selected */}
            {onBulkFavorite && (
              <button
                id="bulk-favorite-btn"
                onClick={() => handleExecuteBulkFavorite(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-400 font-bold text-xs transition-all cursor-pointer"
                title={t.bulk?.favoriteAll || 'Favorite Selected'}
              >
                <Heart className="w-3.5 h-3.5 fill-current" />
                <span className="hidden md:inline">{t.bulk?.favoriteAll || 'Favorite'}</span>
              </button>
            )}

            {/* Move to Category */}
            {onBulkMoveCategory && (
              <button
                id="bulk-move-btn"
                onClick={() => setIsMoveModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 font-bold text-xs transition-all cursor-pointer"
                title={t.bulk?.moveCategory || 'Move Category'}
              >
                <FolderOutput className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.bulk?.moveCategory || 'Move'}</span>
              </button>
            )}

            {/* Bulk Edit Tags */}
            {onBulkUpdateTags && (
              <button
                id="bulk-tags-btn"
                onClick={handleOpenTagModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs transition-all cursor-pointer"
                title={t.bulk?.editTags || 'Edit Tags'}
              >
                <Tag className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.bulk?.editTags || 'Edit Tags'}</span>
              </button>
            )}

            {/* Delete Selected */}
            {onBulkDelete && (
              <button
                id="bulk-delete-btn"
                onClick={handleExecuteBulkDelete}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                title={t.bulk?.deleteSelected || 'Delete Selected'}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{t.bulk?.deleteSelected || 'Delete'}</span>
              </button>
            )}

            {/* Clear Selection X */}
            <button
              id="clear-selection-btn"
              onClick={handleDeselectAll}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer ml-auto"
              title="Clear selection"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Move Category Selector Modal */}
      <AnimatePresence>
        {isMoveModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderOutput className="w-5 h-5 text-purple-500" />
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {t.bulk?.selectTargetCategory || 'Select Target Category'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsMoveModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Moving <span className="font-bold text-slate-900 dark:text-white">{selectedPhotoIds.length}</span> photos to:
              </p>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'wedding', label: t.categories.wedding, icon: '💍', color: 'hover:border-rose-500' },
                  { id: 'wife', label: t.categories.wife, icon: '💖', color: 'hover:border-pink-500' },
                  { id: 'son', label: t.categories.son, icon: '🧸', color: 'hover:border-amber-500' },
                  { id: 'family', label: t.categories.family, icon: '🏡', color: 'hover:border-emerald-500' },
                  { id: 'vacation', label: t.categories.vacation, icon: '🏖️', color: 'hover:border-cyan-500' },
                  { id: 'milestones', label: t.categories.milestones, icon: '🌟', color: 'hover:border-violet-500' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => handleExecuteBulkMove(cat.id as Photo['category'])}
                    className={`p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2 transition-all cursor-pointer ${cat.color}`}
                  >
                    <span>{cat.icon}</span>
                    <span className="truncate">{cat.label}</span>
                  </button>
                ))}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setIsMoveModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs"
                >
                  {t.bulk?.cancel || 'Cancel'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bulk Tag Editor Modal */}
      <AnimatePresence>
        {isTagModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Tag className="w-5 h-5 text-amber-500" />
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {t.bulk?.bulkTags || 'Bulk Tag Editor'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsTagModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Modifying tags for <span className="font-bold text-slate-900 dark:text-white">{selectedPhotoIds.length}</span> selected photos:
              </p>

              {/* Add Custom Tag */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <PlusCircle className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{t.bulk?.addTagsLabel || 'Add Tags to Selected'}</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTag();
                      }
                    }}
                    placeholder={t.bulk?.typeNewTag || 'Type tag name...'}
                    className="flex-1 px-3.5 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    onClick={handleAddCustomTag}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                  >
                    {t.bulk?.addTagBtn || 'Add'}
                  </button>
                </div>
              </div>

              {/* Tags to Add Preview Chips */}
              {tagsToAdd.length > 0 && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800 space-y-1.5">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">
                    Will be added ({tagsToAdd.length}):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {tagsToAdd.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                      >
                        +#{tag}
                        <button
                          onClick={() => handleToggleAddTag(tag)}
                          className="hover:opacity-75 cursor-pointer ml-1"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Existing Tags in Selected Photos (Click to mark for removal) */}
              {existingTagsInSelection.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <MinusCircle className="w-3.5 h-3.5 text-rose-500" />
                    <span>{t.bulk?.existingTagsInSelection || 'Tags in Selection (Click to remove)'}</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1">
                    {existingTagsInSelection.map((tag) => {
                      const isMarkedToRemove = tagsToRemove.some((t) => t.toLowerCase() === tag.toLowerCase());
                      return (
                        <button
                          key={tag}
                          onClick={() => handleToggleRemoveTag(tag)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                            isMarkedToRemove
                              ? 'bg-rose-500 text-white line-through ring-2 ring-rose-400'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-rose-100 dark:hover:bg-rose-950/50'
                          }`}
                        >
                          <span>#{tag}</span>
                          {isMarkedToRemove ? <Check className="w-3 h-3" /> : <X className="w-3 h-3 opacity-60" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Popular Gallery Tags (Click to add) */}
              {allTags.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                    {t.bulk?.suggestedTags || 'Popular Gallery Tags (Click to add)'}
                  </label>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                    {allTags.map((tag) => {
                      const isAdded = tagsToAdd.some((t) => t.toLowerCase() === tag.toLowerCase());
                      return (
                        <button
                          key={tag}
                          onClick={() => handleToggleAddTag(tag)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                            isAdded
                              ? 'bg-emerald-500 text-white font-bold ring-2 ring-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                          }`}
                        >
                          +{tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  onClick={() => setIsTagModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  {t.bulk?.cancel || 'Cancel'}
                </button>
                <button
                  onClick={handleExecuteBulkTags}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer"
                >
                  {t.bulk?.applyTags || 'Apply Tag Changes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </section>
  );
};

