import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Heart, MapPin, Calendar, Tag, Trash2, Eye, Sparkles, Mic, Check, Smile } from 'lucide-react';
import { Photo, SiteCustomization } from '../types';
import { playHeartLikeSound } from '../utils/audio';
import { getElementCenterOrigin, triggerConfettiBurst } from '../utils/confetti';
import { triggerFloatingHearts } from '../utils/floatingHearts';

interface PhotoCardProps {
  photo: Photo;
  customization: SiteCustomization;
  onSelectPhoto: (photo: Photo) => void;
  onLikePhoto: (photoId: string) => void;
  onToggleFavorite: (photoId: string) => void;
  onDeletePhoto: (photoId: string) => void;
  isSelectMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (photoId: string) => void;
  isCinematic?: boolean;
}

export const PhotoCard: React.FC<PhotoCardProps> = ({
  photo,
  customization,
  onSelectPhoto,
  onLikePhoto,
  onToggleFavorite,
  onDeletePhoto,
  isSelectMode = false,
  isSelected = false,
  onToggleSelect,
  isCinematic = false,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [likedAnim, setLikedAnim] = useState(false);

  const handleCardClick = () => {
    if (isSelectMode && onToggleSelect) {
      onToggleSelect(photo.id);
    } else {
      onSelectPhoto(photo);
    }
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleSelect) {
      onToggleSelect(photo.id);
    }
  };

  const handleLikeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const origin = getElementCenterOrigin(e.currentTarget);
    onLikePhoto(photo.id);
    playHeartLikeSound();
    triggerConfettiBurst({
      variant: 'like',
      origin,
    });
    triggerFloatingHearts({
      variant: 'like',
      origin,
    });
    setLikedAnim(true);
    setTimeout(() => setLikedAnim(false), 600);
  };

  const handleFavoriteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const nextIsFavorite = !photo.isFavorite;
    onToggleFavorite(photo.id);
    playHeartLikeSound();
    if (nextIsFavorite) {
      triggerFloatingHearts({
        variant: 'favorite',
        origin: getElementCenterOrigin(e.currentTarget),
      });
    }
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${photo.title}"?`)) {
      onDeletePhoto(photo.id);
    }
  };

  const categoryColorMap: Record<string, string> = {
    wedding: 'bg-rose-500/90 text-white',
    wife: 'bg-pink-500/90 text-white',
    son: 'bg-amber-500/90 text-white',
    family: 'bg-emerald-500/90 text-white',
    vacation: 'bg-cyan-500/90 text-white',
    milestones: 'bg-violet-500/90 text-white',
  };

  const badgeColor = categoryColorMap[photo.category] || 'bg-slate-700/90 text-white';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: isSelectMode ? 0 : -6 }}
      transition={{ duration: 0.3 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleCardClick}
      className={`group relative rounded-3xl overflow-hidden bg-white dark:bg-slate-800 border shadow-md hover:shadow-2xl transition-all cursor-pointer flex flex-col ${
        isSelected
          ? 'ring-4 ring-rose-500 border-rose-500 shadow-rose-500/20 dark:border-rose-500'
          : isCinematic
          ? 'ring-2 ring-amber-500/40 border-amber-500/50 shadow-amber-500/10 dark:border-amber-500/60'
          : 'border-slate-200/80 dark:border-slate-700/80'
      }`}
    >
      {/* Photo Image Container */}
      <div className="relative overflow-hidden aspect-[4/3] bg-slate-100 dark:bg-slate-900">
        <motion.img
          src={photo.url}
          alt={photo.title}
          loading="lazy"
          animate={
            isCinematic
              ? {
                  scale: [1.05, 1.18, 1.1, 1.2, 1.05],
                  x: [0, -10, 8, -6, 0],
                  y: [0, -8, 6, -10, 0],
                }
              : { scale: isHovered && !isSelectMode ? 1.05 : 1, x: 0, y: 0 }
          }
          transition={
            isCinematic
              ? {
                  duration: 18 + (photo.title.length % 7) * 2,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeInOut',
                }
              : { duration: 0.5, ease: 'easeOut' }
          }
          className="w-full h-full object-cover object-center"
        />

        {/* Cinematic Vignette Overlay */}
        {isCinematic && (
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/40 via-transparent to-slate-950/20 border-y border-amber-500/20" />
        )}

        {/* Selection Checkbox Overlay */}
        {(isSelectMode || isHovered || isSelected) && onToggleSelect && (
          <button
            type="button"
            onClick={handleCheckboxClick}
            className={`absolute top-3 left-3 z-20 w-7 h-7 rounded-full flex items-center justify-center transition-all shadow-lg ${
              isSelected
                ? 'bg-rose-500 text-white scale-110 ring-2 ring-white'
                : 'bg-slate-900/60 text-white/70 hover:bg-slate-900/90 hover:text-white backdrop-blur-sm'
            }`}
            title={isSelected ? 'Deselect photo' : 'Select photo'}
          >
            {isSelected ? (
              <Check className="w-4 h-4 stroke-[3]" />
            ) : (
              <div className="w-3.5 h-3.5 rounded-full border-2 border-white/80" />
            )}
          </button>
        )}

        {/* Floating Category & Voice Note Badges (shift right if select mode active or checkbox showing) */}
        <div className={`absolute top-3 z-10 flex items-center gap-1.5 transition-all ${
          (isSelectMode || isHovered || isSelected) && onToggleSelect ? 'left-12' : 'left-3'
        }`}>
          <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-md backdrop-blur-md capitalize ${badgeColor}`}>
            {photo.category}
          </span>
          {photo.audioNoteUrl && (
            <span
              className="px-2 py-1 rounded-full text-xs font-bold shadow-md backdrop-blur-md bg-purple-600/90 text-white flex items-center gap-1"
              title="Voice memory attached"
            >
              <Mic className="w-3 h-3 animate-pulse" />
              <span className="text-[10px] hidden sm:inline">Voice</span>
            </span>
          )}
        </div>

        {/* Favorite Heart Star */}
        <button
          id={`fav-btn-${photo.id}`}
          onClick={handleFavoriteClick}
          title={photo.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          className={`absolute top-3 right-3 z-10 p-2.5 rounded-full backdrop-blur-md transition-all shadow-md ${
            photo.isFavorite
              ? 'bg-rose-500 text-white scale-110'
              : 'bg-slate-900/40 text-white/80 hover:bg-slate-900/80 hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${photo.isFavorite ? 'fill-current' : ''}`} />
        </button>

        {/* AI Sentiment Mood Badge */}
        {photo.mood && (
          <div className="absolute top-3 right-12 z-10">
            <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-md backdrop-blur-md bg-slate-900/75 text-amber-300 border border-amber-400/30 flex items-center gap-1 uppercase tracking-wider">
              <Smile className="w-3 h-3 text-amber-300 shrink-0" />
              <span>{photo.mood}</span>
            </span>
          </div>
        )}

        {/* Popping Heart Animation on Like */}
        {likedAnim && (
          <motion.div
            initial={{ scale: 0.5, opacity: 1 }}
            animate={{ scale: 2, opacity: 0 }}
            className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
          >
            <Heart className="w-16 h-16 text-rose-500 fill-current drop-shadow-xl" />
          </motion.div>
        )}

        {/* Hover Quick Actions Overlay */}
        <div className={`absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] transition-opacity duration-300 flex items-center justify-center gap-3 ${
          isHovered ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}>
          <button
            id={`preview-btn-${photo.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectPhoto(photo);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold shadow-lg hover:bg-slate-100 transition-all scale-100 active:scale-95"
          >
            <Eye className="w-4 h-4" />
            <span>View Full</span>
          </button>

          <button
            id={`delete-btn-${photo.id}`}
            onClick={handleDeleteClick}
            title="Delete photo"
            className="p-2 rounded-xl bg-rose-600/90 text-white hover:bg-rose-700 transition-all shadow-lg"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Card Details Footer */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-1 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
            {photo.title}
          </h3>
          {photo.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 font-normal leading-relaxed">
              {photo.description}
            </p>
          )}
        </div>

        {/* Metadata & Tags */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            {photo.date && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{photo.date}</span>
              </span>
            )}
            {photo.location && (
              <span className="flex items-center gap-1 hidden sm:flex">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span className="line-clamp-1">{photo.location}</span>
              </span>
            )}
          </div>

          {/* Like Counter Button */}
          <button
            id={`like-btn-${photo.id}`}
            onClick={handleLikeClick}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 font-semibold transition-all"
          >
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" />
            <span>{photo.likes}</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};
