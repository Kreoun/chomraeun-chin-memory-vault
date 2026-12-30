import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Sparkles, Heart, Settings, Camera, UserCheck, Flame, Check, Plus, RefreshCw, BookOpen } from 'lucide-react';
import { Photo, PhotoCategory, SiteCustomization } from '../types';
import { Language, TRANSLATIONS } from '../utils/translations';
import { calculateMemoryStreak } from '../utils/streak';
import { MEMORY_PROMPTS, getDailyPromptIndex, getRandomNextPromptIndex } from '../utils/prompts';
import { getTheme } from '../utils/themes';

export interface UploadPromptDraft {
  title: string;
  description: string;
  category: PhotoCategory;
  tags: string[];
}

interface HeroProps {
  customization: SiteCustomization;
  photos: Photo[];
  onStartSlideshow: () => void;
  onOpenCustomize: () => void;
  onOpenUpload: () => void;
  onOpenUploadWithPrompt?: (draft: UploadPromptDraft) => void;
  language: Language;
}

export const Hero: React.FC<HeroProps> = ({
  customization,
  photos,
  onStartSlideshow,
  onOpenCustomize,
  onOpenUpload,
  onOpenUploadWithPrompt,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const weddingCount = photos.filter((p) => p.category === 'wedding').length;
  const wifeCount = photos.filter((p) => p.category === 'wife').length;
  const sonCount = photos.filter((p) => p.category === 'son').length;
  const familyCount = photos.filter((p) => p.category === 'family').length;

  const streak = useMemo(() => calculateMemoryStreak(photos), [photos]);

  const [promptIndex, setPromptIndex] = useState<number>(() =>
    getDailyPromptIndex(MEMORY_PROMPTS.length)
  );
  const currentPrompt = MEMORY_PROMPTS[promptIndex] || MEMORY_PROMPTS[0];

  const handleShufflePrompt = () => {
    setPromptIndex((prev) => getRandomNextPromptIndex(MEMORY_PROMPTS.length, prev));
  };

  const handleAnswerPrompt = () => {
    if (onOpenUploadWithPrompt) {
      onOpenUploadWithPrompt({
        title: currentPrompt.suggestedTitle[language],
        description: currentPrompt.question[language],
        category: currentPrompt.category,
        tags: currentPrompt.suggestedTags,
      });
    } else {
      onOpenUpload();
    }
  };

  const weekdayFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'km' ? 'km-KH' : 'en-US', {
        weekday: 'short',
      }),
    [language]
  );

  const dayUnit =
    streak.currentStreak === 1 ? t.hero.streakDaySingular : t.hero.streakDayPlural;
  const bestUnit =
    streak.bestStreak === 1 ? t.hero.streakDaySingular : t.hero.streakDayPlural;

  const streakStatusMessage = streak.addedToday
    ? t.hero.streakKeepGoing
    : streak.streakAtRisk
    ? t.hero.streakAtRisk.replace('{next}', String(streak.currentStreak + 1))
    : t.hero.streakStartPrompt;

  const getAccentGlow = () => getTheme(customization.accentColor).heroGlowClass;

  return (
    <section id="hero-banner" className="relative my-6 rounded-3xl overflow-hidden shadow-2xl bg-slate-900 text-white">
      {/* Background Image Layer */}
      <div className="absolute inset-0 z-0">
        <img
          src={customization.bgImageUrl}
          alt="Hero Background"
          className="w-full h-full object-cover object-center scale-105 filter brightness-75 contrast-110 blur-[1px]"
        />
        {/* Colorful Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-950/80" />
        <div className={`absolute inset-0 bg-gradient-to-t ${getAccentGlow()} opacity-60`} />
      </div>

      {/* Main Content Grid */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12 md:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Text & Profile Info */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Profile & Badge Pill */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-3 p-1.5 pr-4 rounded-full bg-white/10 dark:bg-slate-800/60 backdrop-blur-md border border-white/20 shadow-lg"
            >
              <img
                src={customization.profileAvatarUrl}
                alt={customization.profileName}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-rose-400"
              />
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300 uppercase tracking-wider">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{customization.profileName}</span>
                </div>
                <p className="text-xs text-slate-200 font-medium">{t.hero.adminRole}</p>
              </div>
            </motion.div>

            {/* Title & Tagline */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="space-y-3"
            >
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-white drop-shadow-md">
                {language === 'km' && customization.siteTitle === TRANSLATIONS.en.siteDefaultTitle
                  ? TRANSLATIONS.km.siteDefaultTitle
                  : customization.siteTitle}
              </h1>
              <p className="text-base sm:text-lg md:text-xl text-slate-200/90 font-light max-w-2xl leading-relaxed">
                {language === 'km' && customization.profileBio === TRANSLATIONS.en.siteDefaultBio
                  ? TRANSLATIONS.km.siteDefaultBio
                  : customization.profileBio}
              </p>
            </motion.div>

            {/* Quick Action Buttons */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-wrap items-center gap-3 pt-2"
            >
              <button
                id="hero-play-slideshow-btn"
                onClick={onStartSlideshow}
                className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-bold text-sm shadow-xl shadow-rose-900/40 hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t.hero.playSlideshow}</span>
              </button>

              <button
                id="hero-upload-photo-btn"
                onClick={onOpenUpload}
                className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm backdrop-blur-md border border-white/20 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{t.hero.uploadNewMemory}</span>
              </button>

              <button
                id="hero-customize-btn"
                onClick={onOpenCustomize}
                className="flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-slate-900/60 hover:bg-slate-900/80 text-slate-300 hover:text-white font-medium text-sm backdrop-blur-md border border-slate-700/80 transition-all cursor-pointer"
                title="Customize Background, Foreground & Profiles"
              >
                <Settings className="w-4 h-4" />
                <span>{t.hero.changeTheme}</span>
              </button>
            </motion.div>

            {/* Interactive Stats Grid */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10"
            >
              <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
                <div className="text-2xl font-black text-rose-400 tabular-nums">{weddingCount}</div>
                <div className="text-xs text-slate-300 font-medium flex items-center gap-1 mt-0.5">
                  <span>💍</span> {t.categories.wedding}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
                <div className="text-2xl font-black text-pink-400 tabular-nums">{wifeCount}</div>
                <div className="text-xs text-slate-300 font-medium flex items-center gap-1 mt-0.5">
                  <span>💖</span> {t.categories.wife}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
                <div className="text-2xl font-black text-amber-400 tabular-nums">{sonCount}</div>
                <div className="text-xs text-slate-300 font-medium flex items-center gap-1 mt-0.5">
                  <span>🧸</span> {t.categories.son}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
                <div className="text-2xl font-black text-emerald-400 tabular-nums">{familyCount}</div>
                <div className="text-xs text-slate-300 font-medium flex items-center gap-1 mt-0.5">
                  <span>🏡</span> {t.categories.family}
                </div>
              </div>
            </motion.div>

          </div>

          {/* Right Foreground Image / Decorative Photo Showcase */}
          <div className="lg:col-span-5 flex justify-center">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.5 }}
              className="relative group w-full max-w-sm sm:max-w-md"
            >
              {/* Outer Decorative Glow */}
              <div className="absolute -inset-2 rounded-3xl bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 opacity-30 blur-xl group-hover:opacity-60 transition-opacity" />

              {/* Foreground Card Frame */}
              <div className="relative rounded-3xl overflow-hidden border-4 border-white/20 shadow-2xl bg-slate-800">
                <img
                  src={customization.fgImageUrl}
                  alt="Foreground Highlight"
                  className="w-full h-80 sm:h-96 object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-80" />
                
                {/* Overlay Badge */}
                <div className="absolute bottom-4 left-4 right-4 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-rose-300 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> {t.hero.highlightMemory}
                      </p>
                      <p className="text-sm font-bold mt-0.5">{customization.siteSubtitle}</p>
                    </div>
                    <span className="p-2 rounded-xl bg-rose-500/30 text-rose-200">
                      <Heart className="w-4 h-4 fill-current" />
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

        </div>

        {/* Memory Streak & Daily Memory Prompt Dock */}
        <motion.div
          id="hero-memory-streak"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mt-8 pt-6 border-t border-white/10"
        >
          <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/15 divide-y divide-white/10 overflow-hidden">
            {/* Memory Streak Row */}
            <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            {/* Streak Counter & Encouraging Copy */}
            <div className="flex items-start sm:items-center gap-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border transition-colors ${
                  streak.currentStreak > 0
                    ? 'bg-gradient-to-br from-amber-500/30 to-rose-500/30 border-amber-400/40 text-amber-300 shadow-lg shadow-amber-950/30'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
                aria-hidden="true"
              >
                <Flame
                  className={`w-6 h-6 ${
                    streak.currentStreak > 0 ? 'fill-amber-400/40 text-amber-300' : 'text-slate-400'
                  }`}
                />
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span className="text-sm font-bold text-white tracking-tight">
                    {t.hero.streakTitle}
                  </span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span
                    id="memory-streak-count"
                    className="text-xl sm:text-2xl font-black tabular-nums text-amber-300 leading-none"
                  >
                    {streak.currentStreak}
                  </span>
                  <span className="text-sm font-semibold text-amber-200/90">
                    {dayUnit}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
                  <span className="tabular-nums">
                    {t.hero.streakBest}: {streak.bestStreak} {bestUnit}
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t.hero.streakActiveDays}: {streak.totalActiveDays}
                  </span>
                  {streak.addedToday && (
                    <>
                      <span className="text-slate-500" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-medium tabular-nums">
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        {t.hero.streakPhotosToday.replace('{count}', String(streak.todayCount))}
                      </span>
                    </>
                  )}
                </div>

                <p className="text-xs text-slate-300/90 leading-relaxed">
                  {streakStatusMessage}
                </p>
              </div>
            </div>

            {/* 7-Day Activity Strip & Quick Log CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:shrink-0">
              <div className="flex items-center gap-1.5" aria-label={t.hero.streakLast7Days}>
                {streak.last7Days.map((day) => {
                  const weekdayLabel = weekdayFormatter.format(day.date);
                  return (
                    <div
                      key={day.dateKey}
                      title={`${day.dateKey}: ${day.count} ${
                        day.count === 1 ? 'photo' : 'photos'
                      }`}
                      className="flex flex-col items-center gap-1"
                    >
                      <span
                        className={`text-[10px] font-medium ${
                          day.isToday ? 'text-amber-300 font-bold' : 'text-slate-400'
                        }`}
                      >
                        {weekdayLabel}
                      </span>
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold tabular-nums border transition-colors ${
                          day.hasUpload
                            ? 'bg-gradient-to-br from-amber-500/80 to-rose-500/80 border-amber-300/60 text-white shadow-sm'
                            : day.isToday
                            ? 'bg-white/10 border-dashed border-amber-300/60 text-amber-200'
                            : 'bg-white/[0.03] border-white/10 text-slate-500'
                        }`}
                      >
                        {day.hasUpload ? (
                          <Check className="w-4 h-4 stroke-[2.5]" />
                        ) : (
                          <span>{day.date.getDate()}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {!streak.addedToday && (
                <button
                  id="hero-streak-upload-btn"
                  type="button"
                  onClick={onOpenUpload}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0 shadow-lg shadow-amber-950/30 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>{t.hero.streakAddToday}</span>
                </button>
              )}
            </div>
            </div>

            {/* Daily Memory Prompt Row */}
            <div
              id="hero-daily-memory-prompt"
              className="px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white/[0.02]"
            >
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border bg-gradient-to-br from-rose-500/25 to-indigo-500/25 border-rose-300/30 text-rose-200"
                  aria-hidden="true"
                >
                  <BookOpen className="w-5 h-5" />
                </div>

                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
                    <span className="font-bold text-rose-200">
                      {t.hero.promptTitle}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span>{t.categories[currentPrompt.category]}</span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="tabular-nums text-slate-400">
                      {t.hero.promptNumberLabel
                        .replace('{index}', String(promptIndex + 1))
                        .replace('{total}', String(MEMORY_PROMPTS.length))}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${currentPrompt.id}-${language}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-1"
                    >
                      <p
                        id="daily-prompt-question"
                        className="text-sm sm:text-base font-semibold text-white leading-snug max-w-3xl"
                      >
                        “{currentPrompt.question[language]}”
                      </p>
                      <p className="text-xs text-slate-300/90 leading-relaxed max-w-2xl">
                        {currentPrompt.hint[language]}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 lg:shrink-0 pl-16 lg:pl-0">
                <button
                  id="hero-prompt-shuffle-btn"
                  type="button"
                  onClick={handleShufflePrompt}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 border border-white/15 font-medium text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.hero.promptShuffle}</span>
                </button>

                <button
                  id="hero-prompt-upload-btn"
                  type="button"
                  onClick={handleAnswerPrompt}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs whitespace-nowrap shrink-0 shadow-lg shadow-rose-950/30 transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t.hero.promptAnswerCta}</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
