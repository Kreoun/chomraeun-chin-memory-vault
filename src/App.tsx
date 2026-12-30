import React, { useState, useEffect, useMemo } from 'react';
import { AccentColor, Album, Comment, FilterState, Photo, SiteCustomization } from './types';
import { Language } from './utils/translations';
import { 
  getStoredAlbums, 
  getStoredCustomization, 
  getStoredPhotos, 
  resetToDefaults, 
  saveStoredAlbums, 
  saveStoredCustomization, 
  saveStoredPhotos,
  getImageFromIndexedDB
} from './utils/storage';
import { startAmbientMelody, stopAmbientMelody } from './utils/audio';
import { applyThemeToDocument } from './utils/themes';
import { triggerConfettiBurst } from './utils/confetti';
import { triggerFloatingHearts } from './utils/floatingHearts';

import { Header } from './components/Header';
import { Hero, UploadPromptDraft } from './components/Hero';
import { PhotoGrid } from './components/PhotoGrid';
import { AlbumGrid } from './components/AlbumGrid';
import { TimelineView } from './components/TimelineView';
import { LightboxModal } from './components/LightboxModal';
import { UploadModal } from './components/UploadModal';
import { CustomizationModal } from './components/CustomizationModal';
import { CollageModal } from './components/CollageModal';
import { ExportPdfModal } from './components/ExportPdfModal';
import { StoryWriterModal } from './components/StoryWriterModal';
import { ParticleBackground } from './components/ParticleBackground';
import { ConfettiBurst } from './components/ConfettiBurst';
import { AmbientMusicPlayer } from './components/AmbientMusicPlayer';
import { Footer } from './components/Footer';
import { ToolsBoxView } from './components/tools/ToolsBoxView';
import { PdfStudioView } from './components/pdf/PdfStudioView';
import { PhotoStudioView } from './components/photo/PhotoStudioView';
import { FamilyTreeView } from './components/FamilyTreeView';

export default function App() {
  const [customization, setCustomization] = useState<SiteCustomization>(getStoredCustomization());
  const [photos, setPhotos] = useState<Photo[]>(getStoredPhotos());
  const [albums, setAlbums] = useState<Album[]>(getStoredAlbums());

  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('memories_lang_v1') as Language) || 'en';
  });

  const handleToggleLanguage = () => {
    setLanguage((prev) => {
      const next = prev === 'en' ? 'km' : 'en';
      localStorage.setItem('memories_lang_v1', next);
      return next;
    });
  };

  const [filter, setFilter] = useState<FilterState>({
    search: '',
    category: 'all',
    albumId: 'all',
    tag: 'all',
    mood: 'all',
    viewMode: 'masonry',
    sortBy: 'newest',
  });

  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [slideshowAutoplay, setSlideshowAutoplay] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadDraft, setUploadDraft] = useState<UploadPromptDraft | null>(null);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isCollageOpen, setIsCollageOpen] = useState(false);
  const [isKeepsakeBookOpen, setIsKeepsakeBookOpen] = useState(false);
  const [keepsakeSeedIds, setKeepsakeSeedIds] = useState<string[] | null>(null);
  const [isStoryWriterOpen, setIsStoryWriterOpen] = useState(false);
  const [storySeedIds, setStorySeedIds] = useState<string[] | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);

  // Load photos & resolve any IndexedDB image keys on initial load
  useEffect(() => {
    async function loadIndexedImages() {
      const currentPhotos = getStoredPhotos();
      const updatedPhotos = await Promise.all(
        currentPhotos.map(async (photo) => {
          if (photo.id.startsWith('photo-user-')) {
            const dbUrl = await getImageFromIndexedDB(photo.id);
            if (dbUrl) return { ...photo, url: dbUrl };
          }
          return photo;
        })
      );
      setPhotos(updatedPhotos);

      // Resolve customization images if stored in IndexedDB
      const curCustom = getStoredCustomization();
      const logo = curCustom.logoUrl.startsWith('logo-') ? await getImageFromIndexedDB(curCustom.logoUrl) : curCustom.logoUrl;
      const avatar = curCustom.profileAvatarUrl.startsWith('avatar-') ? await getImageFromIndexedDB(curCustom.profileAvatarUrl) : curCustom.profileAvatarUrl;
      const bg = curCustom.bgImageUrl.startsWith('bg-') ? await getImageFromIndexedDB(curCustom.bgImageUrl) : curCustom.bgImageUrl;
      const fg = curCustom.fgImageUrl.startsWith('fg-') ? await getImageFromIndexedDB(curCustom.fgImageUrl) : curCustom.fgImageUrl;

      setCustomization({
        ...curCustom,
        logoUrl: logo || curCustom.logoUrl,
        profileAvatarUrl: avatar || curCustom.profileAvatarUrl,
        bgImageUrl: bg || curCustom.bgImageUrl,
        fgImageUrl: fg || curCustom.fgImageUrl,
      });
    }
    loadIndexedImages();
  }, []);

  // Apply selected theme class and CSS variables to document root
  useEffect(() => {
    applyThemeToDocument(customization.accentColor);
  }, [customization.accentColor]);

  // Save changes to localStorage when state updates
  useEffect(() => {
    saveStoredCustomization(customization);
  }, [customization]);

  useEffect(() => {
    saveStoredPhotos(photos);
  }, [photos]);

  useEffect(() => {
    saveStoredAlbums(albums);
  }, [albums]);

  // Audio ambient melody toggle
  const handleToggleAudio = () => {
    if (isAudioPlaying) {
      stopAmbientMelody();
      setIsAudioPlaying(false);
    } else {
      startAmbientMelody();
      setIsAudioPlaying(true);
    }
  };

  const handleSelectTheme = (themeId: AccentColor) => {
    setCustomization((prev) => ({ ...prev, accentColor: themeId }));
  };

  // Photo actions
  const handleAddPhoto = (newPhoto: Photo) => {
    setPhotos((prev) => [newPhoto, ...prev]);
    // Also update matching album photo count
    setAlbums((prev) =>
      prev.map((a) => (a.category === newPhoto.category ? { ...a, photoCount: (a.photoCount || 0) + 1 } : a))
    );
    triggerConfettiBurst({ variant: 'upload' });
  };

  const handleLikePhoto = (photoId: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, likes: p.likes + 1 } : p))
    );
  };

  const handleToggleFavorite = (photoId: string) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, isFavorite: !p.isFavorite } : p))
    );
  };

  const handleDeletePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleBulkDelete = (photoIds: string[]) => {
    const idSet = new Set(photoIds);
    setPhotos((prev) => prev.filter((p) => !idSet.has(p.id)));
  };

  const handleBulkFavorite = (photoIds: string[], favoriteState?: boolean) => {
    const idSet = new Set(photoIds);
    setPhotos((prev) =>
      prev.map((p) => {
        if (idSet.has(p.id)) {
          const isFav = favoriteState !== undefined ? favoriteState : !p.isFavorite;
          return { ...p, isFavorite: isFav };
        }
        return p;
      })
    );
    if (favoriteState !== false && photoIds.length > 0) {
      triggerFloatingHearts({
        variant: 'bulk-favorite',
        count: Math.min(24, Math.max(12, photoIds.length * 3)),
      });
    }
  };

  const handleBulkMoveCategory = (photoIds: string[], targetCategory: Photo['category']) => {
    const idSet = new Set(photoIds);
    setPhotos((prev) =>
      prev.map((p) => {
        if (idSet.has(p.id)) {
          return { ...p, category: targetCategory };
        }
        return p;
      })
    );
  };

  const handleBulkUpdateTags = (photoIds: string[], tagsToAdd: string[], tagsToRemove: string[]) => {
    const idSet = new Set(photoIds);
    const cleanToAdd = tagsToAdd.map((t) => t.trim()).filter(Boolean);
    const removeSet = new Set(tagsToRemove.map((t) => t.trim().toLowerCase()));

    setPhotos((prev) =>
      prev.map((p) => {
        if (!idSet.has(p.id)) return p;

        // Remove designated tags
        let newTags = p.tags.filter((tag) => !removeSet.has(tag.trim().toLowerCase()));

        // Add new tags if not present
        cleanToAdd.forEach((tag) => {
          if (!newTags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
            newTags.push(tag);
          }
        });

        return { ...p, tags: newTags };
      })
    );
  };

  const handleUpdatePhotoMoods = (moodMap: Record<string, string>) => {
    setPhotos((prev) =>
      prev.map((p) => (moodMap[p.id] ? { ...p, mood: moodMap[p.id] } : p))
    );
  };

  const handleAddComment = (photoId: string, text: string, author: string) => {
    const newComment: Comment = {
      id: `comment-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      author: author.trim() || 'Family Member',
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };

    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id === photoId) {
          return {
            ...p,
            comments: [...(p.comments || []), newComment],
          };
        }
        return p;
      })
    );
  };

  const handleDeleteComment = (photoId: string, commentId: string) => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id === photoId) {
          return {
            ...p,
            comments: (p.comments || []).filter((c) => c.id !== commentId),
          };
        }
        return p;
      })
    );
  };

  const handleSaveAudioNote = (photoId: string, audioUrl: string | null, duration?: number) => {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id === photoId) {
          return {
            ...p,
            audioNoteUrl: audioUrl || undefined,
            audioNoteDuration: duration,
          };
        }
        return p;
      })
    );
  };

  const handleResetDefaults = () => {
    const res = resetToDefaults();
    setCustomization(res.customization);
    setPhotos(res.photos);
    setAlbums(res.albums);
  };

  const handleImportData = (imported: { photos?: Photo[]; albums?: Album[]; customization?: SiteCustomization }) => {
    if (imported.customization) {
      setCustomization(imported.customization);
      saveStoredCustomization(imported.customization);
    }
    if (imported.photos && Array.isArray(imported.photos)) {
      setPhotos(imported.photos);
      saveStoredPhotos(imported.photos);
    }
    if (imported.albums && Array.isArray(imported.albums)) {
      setAlbums(imported.albums);
      saveStoredAlbums(imported.albums);
    }
  };

  const handleStartSlideshow = () => {
    if (filteredPhotos.length > 0) {
      setActivePhotoId(filteredPhotos[0].id);
      setSlideshowAutoplay(true);
    }
  };

  // Filtered and Sorted Photos
  const filteredPhotos = useMemo(() => {
    return photos
      .filter((photo) => {
        // Search filter
        if (filter.search.trim()) {
          const q = filter.search.toLowerCase();
          const matchTitle = photo.title.toLowerCase().includes(q);
          const matchDesc = photo.description?.toLowerCase().includes(q);
          const matchLoc = photo.location?.toLowerCase().includes(q);
          const matchTag = photo.tags.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchDesc && !matchLoc && !matchTag) return false;
        }

        // Category filter
        if (filter.category !== 'all' && photo.category !== filter.category) {
          return false;
        }

        // Tag filter
        if (filter.tag !== 'all' && !photo.tags.includes(filter.tag)) {
          return false;
        }

        // Mood filter
        if (filter.mood && filter.mood !== 'all') {
          if (!photo.mood || photo.mood.toLowerCase() !== filter.mood.toLowerCase()) {
            return false;
          }
        }

        // Favorites mode
        if (filter.viewMode === 'favorites' && !photo.isFavorite) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (filter.sortBy === 'newest') {
          return new Date(b.date || b.uploadedAt).getTime() - new Date(a.date || a.uploadedAt).getTime();
        }
        if (filter.sortBy === 'oldest') {
          return new Date(a.date || a.uploadedAt).getTime() - new Date(b.date || b.uploadedAt).getTime();
        }
        if (filter.sortBy === 'popular') {
          return b.likes - a.likes;
        }
        if (filter.sortBy === 'title') {
          return a.title.localeCompare(b.title);
        }
        return 0;
      });
  }, [photos, filter]);

  return (
    <div className="min-h-screen bg-[var(--theme-canvas)] text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans selection:bg-rose-500 selection:text-white">
      
      {/* Dynamic Animated Particle Sparkles Background */}
      <ParticleBackground active={customization.showParticles} colorScheme={customization.accentColor} />

      {/* Celebratory Confetti Burst Layer */}
      <ConfettiBurst accentColor={customization.accentColor} />

      {/* Main Header Bar */}
      <Header
        customization={customization}
        filter={filter}
        setFilter={setFilter}
        onOpenUpload={() => setIsUploadOpen(true)}
        onOpenCustomize={() => setIsCustomizeOpen(true)}
        onToggleAudio={handleToggleAudio}
        isAudioPlaying={isAudioPlaying}
        totalPhotosCount={photos.length}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        onSelectTheme={handleSelectTheme}
        onOpenKeepsakeBook={() => {
          setKeepsakeSeedIds(null);
          setIsKeepsakeBookOpen(true);
        }}
        onOpenStoryWriter={() => {
          setStorySeedIds(null);
          setIsStoryWriterOpen(true);
        }}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 relative z-10 pb-12">
        {filter.viewMode === 'tools' ? (
          <ToolsBoxView
            photos={photos}
            language={language}
            onBackToGallery={() => setFilter((prev) => ({ ...prev, viewMode: 'masonry' }))}
          />
        ) : filter.viewMode === 'pdf' ? (
          <PdfStudioView
            photos={photos}
            language={language}
            onBackToGallery={() => setFilter((prev) => ({ ...prev, viewMode: 'masonry' }))}
          />
        ) : filter.viewMode === 'photo-studio' ? (
          <PhotoStudioView
            photos={photos}
            language={language}
            onBackToGallery={() => setFilter((prev) => ({ ...prev, viewMode: 'masonry' }))}
            onAddPhoto={handleAddPhoto}
            siteLogoUrl={customization.logoUrl}
          />
        ) : filter.viewMode === 'family-tree' ? (
          <FamilyTreeView
            allPhotos={photos}
            onSelectPhoto={(p) => setActivePhotoId(p.id)}
            language={language}
            onBackToGallery={() => setFilter((prev) => ({ ...prev, viewMode: 'masonry' }))}
          />
        ) : (
          <>
            {/* Hero Banner Section */}
            <Hero
              customization={customization}
              photos={photos}
              onStartSlideshow={handleStartSlideshow}
              onOpenCustomize={() => setIsCustomizeOpen(true)}
              onOpenUpload={() => {
                setUploadDraft(null);
                setIsUploadOpen(true);
              }}
              onOpenUploadWithPrompt={(draft) => {
                setUploadDraft(draft);
                setIsUploadOpen(true);
              }}
              language={language}
            />

            {/* Dynamic View Switcher (Gallery Grid / Albums / Timeline / Favorites) */}
            {filter.viewMode === 'albums' ? (
          <AlbumGrid
            albums={albums}
            photos={photos}
            setFilter={setFilter}
            language={language}
            onReorganize={(newAlbums, updatedPhotos) => {
              setAlbums(newAlbums);
              saveStoredAlbums(newAlbums);
              if (updatedPhotos) {
                setPhotos(updatedPhotos);
                saveStoredPhotos(updatedPhotos);
              }
            }}
          />
        ) : filter.viewMode === 'timeline' ? (
          <TimelineView
            photos={filteredPhotos}
            allPhotos={photos}
            onSelectPhoto={(p) => setActivePhotoId(p.id)}
            onOpenStoryWriter={() => {
              setStorySeedIds(null);
              setIsStoryWriterOpen(true);
            }}
            language={language}
          />
        ) : (
          <PhotoGrid
            photos={filteredPhotos}
            allPhotos={photos}
            customization={customization}
            filter={filter}
            setFilter={setFilter}
            onSelectPhoto={(p) => {
              setActivePhotoId(p.id);
              setSlideshowAutoplay(false);
            }}
            onLikePhoto={handleLikePhoto}
            onToggleFavorite={handleToggleFavorite}
            onDeletePhoto={handleDeletePhoto}
            onBulkDelete={handleBulkDelete}
            onBulkFavorite={handleBulkFavorite}
            onBulkMoveCategory={handleBulkMoveCategory}
            onBulkUpdateTags={handleBulkUpdateTags}
            onUpdatePhotoMoods={handleUpdatePhotoMoods}
            onOpenUpload={() => setIsUploadOpen(true)}
            onOpenCollageModal={() => setIsCollageOpen(true)}
            onOpenKeepsakeBook={(preselectedIds) => {
              setKeepsakeSeedIds(preselectedIds && preselectedIds.length > 0 ? preselectedIds : null);
              setIsKeepsakeBookOpen(true);
            }}
            onOpenStoryWriter={(preselectedIds) => {
              setStorySeedIds(preselectedIds && preselectedIds.length > 0 ? preselectedIds : null);
              setIsStoryWriterOpen(true);
            }}
            language={language}
          />
        )}
          </>
        )}

      </main>

      {/* Footer */}
      <Footer
        customization={customization}
        totalPhotosCount={photos.length}
        setFilter={setFilter}
        language={language}
      />

      {/* Fullscreen Animated Lightbox & Slideshow Modal */}
      <LightboxModal
        photos={filteredPhotos.length > 0 ? filteredPhotos : photos}
        activePhotoId={activePhotoId}
        onClose={() => setActivePhotoId(null)}
        onLikePhoto={handleLikePhoto}
        onToggleFavorite={handleToggleFavorite}
        onAddComment={handleAddComment}
        onDeleteComment={handleDeleteComment}
        onSaveAudioNote={handleSaveAudioNote}
        initialAutoplay={slideshowAutoplay}
        language={language}
      />

      {/* Upload Memory Photo Modal */}
      <UploadModal
        isOpen={isUploadOpen}
        albums={albums}
        initialDraft={uploadDraft}
        onClose={() => {
          setIsUploadOpen(false);
          setUploadDraft(null);
        }}
        onAddPhoto={handleAddPhoto}
      />

      {/* Branding & Media Upload Customization Modal */}
      <CustomizationModal
        isOpen={isCustomizeOpen}
        customization={customization}
        photos={photos}
        albums={albums}
        onClose={() => setIsCustomizeOpen(false)}
        onSaveCustomization={(updated) => setCustomization(updated)}
        onResetDefaults={handleResetDefaults}
        onImportData={handleImportData}
      />

      {/* AI Album Collage & Best-Of Montage Modal */}
      <CollageModal
        isOpen={isCollageOpen}
        onClose={() => setIsCollageOpen(false)}
        photos={photos}
        albums={albums}
        onAddPhotoToGallery={handleAddPhoto}
        language={language}
      />

      {/* Printable Keepsake Photo Book PDF Builder Modal */}
      <ExportPdfModal
        isOpen={isKeepsakeBookOpen}
        onClose={() => {
          setIsKeepsakeBookOpen(false);
          setKeepsakeSeedIds(null);
        }}
        allPhotos={photos}
        initialSelectedPhotos={
          keepsakeSeedIds
            ? photos.filter((p) => keepsakeSeedIds.includes(p.id))
            : filteredPhotos.length > 0
            ? filteredPhotos
            : photos
        }
        customization={customization}
        language={language}
      />

      {/* AI Memory Story Writer Modal */}
      <StoryWriterModal
        isOpen={isStoryWriterOpen}
        onClose={() => {
          setIsStoryWriterOpen(false);
          setStorySeedIds(null);
        }}
        allPhotos={photos}
        initialSelectedIds={storySeedIds || undefined}
        onSelectPhoto={(p) => setActivePhotoId(p.id)}
        language={language}
      />

      {/* Floating Bottom-Corner Romantic Ambient Music Playlist Controller */}
      <AmbientMusicPlayer
        isPlaying={isAudioPlaying}
        onPlayingChange={setIsAudioPlaying}
        language={language}
      />

    </div>
  );
}
