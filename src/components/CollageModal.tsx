import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Wand2, X, Download, PlusCircle, CheckCircle2, LayoutGrid, Image as ImageIcon, Heart, Info } from 'lucide-react';
import { Album, Photo } from '../types';
import { Language, TRANSLATIONS } from '../utils/translations';

interface CollageSlot {
  photoId: string;
  role: 'hero' | 'feature' | 'detail' | 'accent' | string;
  gridClass: string;
  caption: string;
  highlightReason: string;
}

interface CollageResult {
  themeTitle: string;
  poeticSubtitle: string;
  layoutType: string;
  layoutName: string;
  accentGradient: string;
  storyline: string;
  slots: CollageSlot[];
}

interface CollageModalProps {
  isOpen: boolean;
  onClose: () => void;
  photos: Photo[];
  albums: Album[];
  onAddPhotoToGallery: (photo: Photo) => void;
  language: Language;
}

export const CollageModal: React.FC<CollageModalProps> = ({
  isOpen,
  onClose,
  photos,
  albums,
  onAddPhotoToGallery,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collageResult, setCollageResult] = useState<CollageResult | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  // Filter photos based on selection
  const candidatePhotos = photos.filter((p) => {
    if (selectedAlbumId === 'all') return true;
    const album = albums.find((a) => a.id === selectedAlbumId);
    if (album) {
      return (
        (album.photoIds ? album.photoIds.includes(p.id) : false) ||
        p.albumId === album.id ||
        p.category === album.category
      );
    }
    return p.category === selectedAlbumId;
  });

  const selectedAlbumObj = albums.find((a) => a.id === selectedAlbumId);
  const selectedAlbumName = selectedAlbumObj
    ? selectedAlbumObj.name
    : selectedAlbumId === 'all'
    ? t.collage.allPhotosView
    : selectedAlbumId;

  const handleGenerateCollage = async () => {
    if (candidatePhotos.length === 0) {
      setError('No photos found in this selection.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setCollageResult(null);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/generate-collage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photos: candidatePhotos,
          albumName: selectedAlbumName,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to generate collage');
      }

      setCollageResult(json.data);
    } catch (err: any) {
      console.error('Collage generation error:', err);
      setError(err.message || 'Error communicating with Gemini API');
    } finally {
      setIsLoading(false);
    }
  };

  // HTML5 Canvas Montage Generator
  const generateCanvasPNG = async (result: CollageResult): Promise<string> => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Gradient Background
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 800);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.5, '#1e1b4b');
    bgGrad.addColorStop(1, '#31121f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 800);

    // Decorative Gold/Rose Outer Border
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 1160, 760);

    // Header Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(result.themeTitle || 'AI Memory Collage', 600, 75);

    ctx.fillStyle = '#fb7185';
    ctx.font = 'italic 18px sans-serif';
    ctx.fillText(result.poeticSubtitle || selectedAlbumName, 600, 108);

    // Preload slot images
    const loaded = await Promise.all(
      result.slots.map(async (slot) => {
        const photo = candidatePhotos.find((p) => p.id === slot.photoId) || photos.find((p) => p.id === slot.photoId);
        if (!photo) return null;

        return new Promise<{ img: HTMLImageElement; slot: CollageSlot }>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve({ img, slot });
          img.onerror = () => resolve({ img, slot });
          img.src = photo.url;
        });
      })
    );

    const validItems = loaded.filter(Boolean) as { img: HTMLImageElement; slot: CollageSlot }[];
    const count = validItems.length;

    // Draw frame positions
    if (count === 1) {
      drawCanvasFrame(ctx, validItems[0].img, 300, 140, 600, 520, validItems[0].slot.caption);
    } else if (count === 2) {
      drawCanvasFrame(ctx, validItems[0].img, 80, 140, 510, 520, validItems[0].slot.caption);
      drawCanvasFrame(ctx, validItems[1].img, 610, 140, 510, 520, validItems[1].slot.caption);
    } else if (count >= 3 && count <= 4) {
      drawCanvasFrame(ctx, validItems[0].img, 60, 140, 520, 520, validItems[0].slot.caption);
      const subH = (520 - (count - 2) * 15) / (count - 1);
      for (let i = 1; i < count; i++) {
        const y = 140 + (i - 1) * (subH + 15);
        drawCanvasFrame(ctx, validItems[i].img, 610, y, 530, subH, validItems[i].slot.caption);
      }
    } else {
      const cols = 3;
      const w = 350;
      const h = 240;
      validItems.forEach((item, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const x = 65 + col * (w + 20);
        const y = 140 + row * (h + 20);
        drawCanvasFrame(ctx, item.img, x, y, w, h, item.slot.caption);
      });
    }

    // Storyline Footer
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    const text = result.storyline ? result.storyline.substring(0, 130) : '';
    ctx.fillText(`"${text}"`, 600, 745);

    return canvas.toDataURL('image/png');
  };

  const drawCanvasFrame = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number,
    caption?: string
  ) => {
    ctx.save();
    // Shadow
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;

    // Outer white frame
    ctx.fillStyle = '#ffffff';
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();

    // Image clip area
    const pad = 8;
    const ix = x + pad;
    const iy = y + pad;
    const iw = w - pad * 2;
    const ih = h - pad * 2 - (caption ? 24 : 0);

    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(ix, iy, iw, ih, 10);
    } else {
      ctx.rect(ix, iy, iw, ih);
    }
    ctx.clip();

    if (img.complete && img.naturalWidth > 0) {
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const rectRatio = iw / ih;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (imgRatio > rectRatio) {
        sw = img.naturalHeight * rectRatio;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / rectRatio;
        sy = (img.naturalHeight - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, ix, iy, iw, ih);
    } else {
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(ix, iy, iw, ih);
    }
    ctx.restore();

    if (caption) {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(caption.substring(0, 36), x + w / 2, y + h - 10);
    }
  };

  const handleExportPNG = async () => {
    if (!collageResult) return;
    const dataUrl = await generateCanvasPNG(collageResult);
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.download = `Gemini_Collage_${collageResult.themeTitle.replace(/\s+/g, '_')}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handleSaveToGallery = async () => {
    if (!collageResult) return;
    const dataUrl = await generateCanvasPNG(collageResult);
    if (!dataUrl) return;

    const newPhoto: Photo = {
      id: `collage-${Date.now()}`,
      title: `[AI Collage] ${collageResult.themeTitle}`,
      description: `${collageResult.storyline}\n\nLayout: ${collageResult.layoutName}`,
      url: dataUrl,
      category: 'milestones',
      albumId: selectedAlbumId !== 'all' ? selectedAlbumId : 'milestones-album',
      date: new Date().toISOString().split('T')[0],
      location: 'Memory Vault Studio',
      tags: ['aimontage', 'collage', selectedAlbumId, 'gemini'],
      likes: 1,
      isFavorite: true,
      aspectRatio: 'landscape',
      uploadedAt: new Date().toISOString(),
      comments: [
        {
          id: `comment-${Date.now()}`,
          author: 'Gemini AI Art Director',
          text: `Curated a special ${collageResult.slots.length}-photo montage layout for ${selectedAlbumName}.`,
          createdAt: new Date().toISOString(),
        },
      ],
    };

    onAddPhotoToGallery(newPhoto);
    setSavedSuccess(true);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Modal Header */}
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/50 dark:bg-slate-800/50">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-gradient-to-tr from-rose-500 to-purple-600 text-white shadow-lg shadow-rose-500/20">
                <LayoutGrid className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{t.collage.title}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                    Gemini 3.6
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.collage.subtitle}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1">
            {/* Album Selector & Build Controls */}
            <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="space-y-1 flex-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  {t.collage.selectAlbum}
                </label>
                <select
                  value={selectedAlbumId}
                  onChange={(e) => setSelectedAlbumId(e.target.value)}
                  className="w-full sm:w-auto min-w-[240px] px-3 py-2 text-xs font-bold rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500 cursor-pointer"
                >
                  <option value="all">✨ {t.collage.allPhotosView} ({photos.length})</option>
                  <option value="wedding">💍 {t.categories.wedding} ({photos.filter(p => p.category === 'wedding').length})</option>
                  <option value="wife">💖 {t.categories.wife} ({photos.filter(p => p.category === 'wife').length})</option>
                  <option value="son">🧸 {t.categories.son} ({photos.filter(p => p.category === 'son').length})</option>
                  <option value="family">🏡 {t.categories.family} ({photos.filter(p => p.category === 'family').length})</option>
                  <option value="vacation">🏖️ {t.categories.vacation} ({photos.filter(p => p.category === 'vacation').length})</option>
                  <option value="milestones">🌟 {t.categories.milestones} ({photos.filter(p => p.category === 'milestones').length})</option>
                  {albums.map((alb) => {
                    const count = alb.photoIds
                      ? alb.photoIds.length
                      : photos.filter((p) => p.albumId === alb.id || p.category === alb.category).length;
                    return (
                      <option key={alb.id} value={alb.id}>
                        📁 {alb.name} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right hidden md:block">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {candidatePhotos.length} {t.collage.selectedCount}
                  </div>
                  <div className="text-[10px] text-slate-400">Ready for layout</div>
                </div>

                <button
                  id="generate-ai-collage-btn"
                  onClick={handleGenerateCollage}
                  disabled={isLoading || candidatePhotos.length === 0}
                  className="px-5 py-3 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-purple-600 hover:from-rose-600 hover:to-purple-700 text-white font-bold text-xs shadow-xl shadow-rose-500/20 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Wand2 className="w-4 h-4 animate-spin" />
                      <span>{t.collage.generating}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{t.collage.generateBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Error banner */}
            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Success Saved Notification */}
            {savedSuccess && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span>{t.collage.savedSuccess}</span>
                </div>
              </motion.div>
            )}

            {/* Generated Live Interactive Collage Preview */}
            {collageResult ? (
              <div className="space-y-6">
                {/* Collage Header Card */}
                <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl relative overflow-hidden border border-slate-800">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
                  
                  <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        <Sparkles className="w-3 h-3" />
                        <span>{collageResult.layoutName}</span>
                      </div>
                      <h3 className="text-2xl md:text-3xl font-black text-white">
                        {collageResult.themeTitle}
                      </h3>
                      <p className="text-sm text-rose-200 italic font-light">
                        "{collageResult.poeticSubtitle}"
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={handleExportPNG}
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold backdrop-blur-md border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-rose-400" />
                        <span>{t.collage.exportCanvas}</span>
                      </button>

                      <button
                        onClick={handleSaveToGallery}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white text-xs font-bold shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4" />
                        <span>{t.collage.saveToGallery}</span>
                      </button>
                    </div>
                  </div>

                  {/* Narrative summary */}
                  <p className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-300 leading-relaxed max-w-3xl">
                    {collageResult.storyline}
                  </p>
                </div>

                {/* Grid Slots */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {collageResult.slots.map((slot, idx) => {
                    const photo = candidatePhotos.find((p) => p.id === slot.photoId) || photos.find((p) => p.id === slot.photoId);
                    if (!photo) return null;

                    const isHero = slot.role === 'hero';

                    return (
                      <motion.div
                        key={slot.photoId + idx}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className={`group relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-md ${
                          isHero ? 'sm:col-span-2 md:col-span-2 sm:row-span-2' : ''
                        }`}
                      >
                        <div className={`w-full overflow-hidden ${isHero ? 'h-80 md:h-96' : 'h-52'}`}>
                          <img
                            src={photo.url}
                            alt={slot.caption}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>

                        {/* Floating Role Badge */}
                        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase shadow-md ${
                              isHero
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-900/80 text-white backdrop-blur-md border border-white/20'
                            }`}
                          >
                            {slot.role}
                          </span>
                        </div>

                        {/* Caption & Reason Overlay */}
                        <div className="absolute inset-x-0 bottom-0 z-10 p-4 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent text-white space-y-1">
                          <h4 className="text-xs font-bold text-white line-clamp-1">
                            {slot.caption}
                          </h4>
                          <p className="text-[11px] text-slate-300 line-clamp-2 font-light">
                            {slot.highlightReason}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Empty state before generating */
              <div className="py-12 px-6 text-center bg-slate-50 dark:bg-slate-800/40 rounded-3xl border border-dashed border-slate-200 dark:border-slate-700/80 space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-500 flex items-center justify-center mx-auto shadow-inner">
                  <Wand2 className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ready to compose an AI Collage
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Gemini AI will review the selected photo album to pick the best focal memories, create a custom layout schema, and write a poetic storyboard.
                </p>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex justify-end shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
            >
              {t.collage.close}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
