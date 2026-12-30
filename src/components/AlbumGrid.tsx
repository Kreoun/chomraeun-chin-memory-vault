import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FolderHeart, Images, Calendar, ArrowRight, Sparkles, Wand2, X, Check, Layers, MapPin, Tag, RefreshCw, Info } from 'lucide-react';
import { Album, FilterState, Photo } from '../types';
import { Language, TRANSLATIONS } from '../utils/translations';

interface AlbumGridProps {
  albums: Album[];
  photos: Photo[];
  setFilter: React.Dispatch<React.SetStateAction<FilterState>>;
  onReorganize?: (newAlbums: Album[], updatedPhotos?: Photo[]) => void;
  language?: Language;
}

interface SuggestedAlbum {
  id: string;
  name: string;
  category: string;
  description: string;
  dateRange: string;
  photoIds: string[];
  coverPhotoId: string;
}

interface CurationResult {
  curationStrategy: string;
  suggestedAlbums: SuggestedAlbum[];
}

export const AlbumGrid: React.FC<AlbumGridProps> = ({ albums, photos, setFilter, onReorganize, language = 'en' }) => {
  const t = TRANSLATIONS[language];
  const [isOrganizing, setIsOrganizing] = useState(false);
  const [organizeError, setOrganizeError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [curationResult, setCurationResult] = useState<CurationResult | null>(null);

  // Keyboard shortcut listener for Esc key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showModal && e.key === 'Escape') {
        setShowModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal]);

  const handleAiOrganize = async () => {
    setIsOrganizing(true);
    setOrganizeError(null);

    try {
      const response = await fetch('/api/organize-albums', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photos,
          existingAlbums: albums,
        }),
      });

      const resData = await response.json();

      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Failed to organize albums with Gemini AI');
      }

      setCurationResult(resData.data);
      setShowModal(true);
    } catch (err: any) {
      console.error('AI Album Curation Error:', err);
      setOrganizeError(err.message || 'Failed to analyze photo collection with Gemini AI.');
    } finally {
      setIsOrganizing(false);
    }
  };

  const handleApplyReorganization = (replaceExisting: boolean) => {
    if (!curationResult || !onReorganize) return;

    // Build new Album list from AI suggestions
    const newAlbums: Album[] = curationResult.suggestedAlbums.map((sa) => {
      // Find cover photo URL
      const coverPhoto = photos.find((p) => p.id === sa.coverPhotoId) || photos.find((p) => sa.photoIds.includes(p.id));
      const defaultCover = coverPhoto ? coverPhoto.url : 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&q=80&w=1000';

      return {
        id: sa.id || `album-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: sa.name,
        category: sa.category as any,
        description: sa.description,
        coverUrl: defaultCover,
        dateRange: sa.dateRange || 'Memory Vault',
        photoCount: sa.photoIds.length,
      };
    });

    let finalAlbums: Album[] = newAlbums;
    if (!replaceExisting) {
      // Merge unique albums
      const existingIds = new Set(albums.map((a) => a.id));
      finalAlbums = [...albums, ...newAlbums.filter((a) => !existingIds.has(a.id))];
    }

    // Update photo albumId and category mapping if replaceExisting
    let updatedPhotos: Photo[] | undefined = undefined;
    if (replaceExisting) {
      const photoAlbumMap = new Map<string, { albumId: string; category: string }>();
      curationResult.suggestedAlbums.forEach((sa) => {
        sa.photoIds.forEach((pid) => {
          photoAlbumMap.set(pid, { albumId: sa.id, category: sa.category });
        });
      });

      updatedPhotos = photos.map((p) => {
        const assignment = photoAlbumMap.get(p.id);
        if (assignment) {
          return {
            ...p,
            albumId: assignment.albumId,
            category: assignment.category as any,
          };
        }
        return p;
      });
    }

    onReorganize(finalAlbums, updatedPhotos);
    setShowModal(false);
  };

  return (
    <section id="albums-section" className="space-y-6">
      
      {/* Section Title & AI Reorganize Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <FolderHeart className="w-6 h-6 text-rose-500" />
            <span>{t.albums.title}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.albums.subtitle}
          </p>
        </div>

        {/* AI Reorganize Button */}
        <button
          id="ai-organize-albums-btn"
          type="button"
          onClick={handleAiOrganize}
          disabled={isOrganizing || photos.length === 0}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-rose-600 via-purple-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-rose-600/25 transition-all cursor-pointer shrink-0"
        >
          {isOrganizing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>{t.albums.analyzing}</span>
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4" />
              <span>{t.albums.aiReorganize}</span>
            </>
          )}
        </button>
      </div>

      {/* Error Alert */}
      {organizeError && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{organizeError}</span>
          </div>
          <button
            type="button"
            onClick={() => setOrganizeError(null)}
            className="p-1 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Albums Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {albums.map((album) => {
          const albumPhotos = photos.filter((p) => p.category === album.category || p.albumId === album.id);
          const count = albumPhotos.length;

          return (
            <motion.div
              key={album.id}
              whileHover={{ y: -8, scale: 1.01 }}
              transition={{ duration: 0.3 }}
              onClick={() => setFilter(prev => ({ ...prev, category: album.category, viewMode: 'masonry' }))}
              className="group relative rounded-3xl overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md hover:shadow-2xl cursor-pointer transition-all flex flex-col"
            >
              {/* Cover Image */}
              <div className="relative h-56 overflow-hidden bg-slate-900">
                <img
                  src={album.coverUrl}
                  alt={album.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                
                {/* Photo Count Badge */}
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1.5 shadow-md">
                  <Images className="w-3.5 h-3.5 text-rose-400" />
                  <span>{count} photos</span>
                </div>

                {/* Category Badge */}
                <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-rose-500/90 text-white text-xs font-bold shadow-md uppercase tracking-wider">
                  {album.category}
                </div>
              </div>

              {/* Info Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                    {album.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {album.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-700/80 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1 font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{album.dateRange}</span>
                  </span>

                  <span className="flex items-center gap-1 font-bold text-rose-500 group-hover:translate-x-1 transition-transform">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Gemini AI Reorganization Curation Modal */}
      <AnimatePresence>
        {showModal && curationResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-rose-500/10 via-purple-500/10 to-amber-500/10">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-rose-600 via-purple-600 to-amber-500 text-white shadow-lg shadow-rose-500/30">
                    <Sparkles className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Gemini AI Collection Curation</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] uppercase font-extrabold tracking-wider">
                        Smart Curation
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Gemini analyzed photo metadata, dates, location clusters, and emotional moods
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body Scrollable */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                
                {/* AI Strategy Summary Card */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-950 text-white border border-slate-800 space-y-2 shadow-md">
                  <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
                    <Wand2 className="w-4 h-4" />
                    <span>Curation Strategy & Insights</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {curationResult.curationStrategy}
                  </p>
                </div>

                {/* Suggested Albums Grid */}
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-rose-500" />
                    <span>Proposed Story Collections ({curationResult.suggestedAlbums.length})</span>
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {curationResult.suggestedAlbums.map((sa) => {
                      const albumCover = photos.find((p) => p.id === sa.coverPhotoId) || photos.find((p) => sa.photoIds.includes(p.id));
                      const matchingPhotos = photos.filter((p) => sa.photoIds.includes(p.id));

                      return (
                        <div
                          key={sa.id}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between space-y-3 shadow-sm hover:border-rose-400 transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            {/* Thumbnail */}
                            <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-slate-200 dark:border-slate-700">
                              {albumCover ? (
                                <img src={albumCover.url} alt={sa.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-500">
                                  <Images className="w-6 h-6" />
                                </div>
                              )}
                            </div>

                            {/* Details */}
                            <div className="flex-1 space-y-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <h5 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                  {sa.name}
                                </h5>
                                <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-extrabold uppercase">
                                  {sa.category}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">
                                {sa.description}
                              </p>
                              <div className="flex items-center gap-3 text-[10px] text-slate-400 font-medium pt-1">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-rose-400" />
                                  <span>{sa.dateRange}</span>
                                </span>
                                <span className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                                  <Images className="w-3 h-3 text-rose-400" />
                                  <span>{matchingPhotos.length} Photos</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Preview Thumbnails Strip */}
                          {matchingPhotos.length > 0 && (
                            <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center gap-1.5 overflow-x-auto pb-1">
                              {matchingPhotos.slice(0, 6).map((mp) => (
                                <div
                                  key={mp.id}
                                  className="w-8 h-8 rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-slate-300 dark:border-slate-700"
                                  title={mp.title}
                                >
                                  <img src={mp.url} alt={mp.title} className="w-full h-full object-cover" />
                                </div>
                              ))}
                              {matchingPhotos.length > 6 && (
                                <span className="text-[10px] text-slate-400 font-bold px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700">
                                  +{matchingPhotos.length - 6}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Actions Footer */}
              <div className="p-4 sm:p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select whether to replace current groupings or add new collections.
                </p>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    id="add-new-albums-btn"
                    onClick={() => handleApplyReorganization(false)}
                    className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Add New Collections</span>
                  </button>

                  <button
                    type="button"
                    id="apply-ai-reorganize-btn"
                    onClick={() => handleApplyReorganization(true)}
                    className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/30 transition-all cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Apply Full AI Reorganization</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </section>
  );
};

