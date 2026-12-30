import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ListMusic,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Language } from '../utils/translations';
import {
  AmbientTrack,
  ROMANTIC_PLAYLIST,
  setAmbientMuted,
  setAmbientVolume,
  startAmbientMelody,
  stopAmbientMelody,
} from '../utils/audio';

interface AmbientMusicPlayerProps {
  isPlaying: boolean;
  onPlayingChange: (playing: boolean) => void;
  language?: Language;
}

const PREFS_STORAGE_KEY = 'memories_music_prefs_v1';

interface MusicPrefs {
  trackId: string;
  volume: number; // 0..100
  isMuted: boolean;
}

function loadMusicPrefs(): MusicPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const validTrack = ROMANTIC_PLAYLIST.some((t) => t.id === parsed.trackId)
        ? parsed.trackId
        : ROMANTIC_PLAYLIST[0].id;
      const validVolume =
        typeof parsed.volume === 'number'
          ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
          : 55;
      return {
        trackId: validTrack,
        volume: validVolume,
        isMuted: Boolean(parsed.isMuted),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { trackId: ROMANTIC_PLAYLIST[0].id, volume: 55, isMuted: false };
}

const COPY = {
  en: {
    eyebrow: 'Ambient Playlist',
    playing: 'Playing',
    paused: 'Paused',
    volume: 'Volume',
    openPlaylist: 'Open playlist',
    collapse: 'Collapse player',
    play: 'Play',
    pause: 'Pause',
    prev: 'Previous tune',
    next: 'Next tune',
    mute: 'Mute',
    unmute: 'Unmute',
    endless: 'Looping ambient',
    bpmUnit: 'BPM',
  },
  km: {
    eyebrow: 'បញ្ជីតន្ត្រីរ៉ូមែនទិក',
    playing: 'កំពុងចាក់',
    paused: 'បានផ្អាក',
    volume: 'កម្រិតសំឡេង',
    openPlaylist: 'បើកបញ្ជីបទ',
    collapse: 'បង្រួម',
    play: 'ចាក់',
    pause: 'ផ្អាក',
    prev: 'បទមុន',
    next: 'បទបន្ទាប់',
    mute: 'បិទសំឡេង',
    unmute: 'បើកសំឡេង',
    endless: 'ចាក់វិលជុំស្រទន់',
    bpmUnit: 'BPM',
  },
} as const;

const EqualizerBars = ({ active, color }: { active: boolean; color: string }) => {
  return (
    <div className="flex items-end gap-[2px] h-3.5 w-3.5 shrink-0" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full"
          style={{ backgroundColor: color }}
          animate={
            active
              ? {
                  height: ['28%', i === 1 ? '100%' : '76%', '38%', '92%', '28%'],
                }
              : { height: '28%' }
          }
          transition={
            active
              ? {
                  duration: 0.9 + i * 0.18,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: i * 0.12,
                }
              : { duration: 0.2 }
          }
        />
      ))}
    </div>
  );
};

export const AmbientMusicPlayer = ({
  isPlaying,
  onPlayingChange,
  language = 'en',
}: AmbientMusicPlayerProps) => {
  const activeLang: Language = language === 'km' ? 'km' : 'en';
  const t = COPY[activeLang];

  const initialPrefs = loadMusicPrefs();
  const [trackId, setTrackId] = useState<string>(initialPrefs.trackId);
  const [volume, setVolume] = useState<number>(initialPrefs.volume);
  const [isMuted, setIsMuted] = useState<boolean>(initialPrefs.isMuted);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const activeIndex = Math.max(
    0,
    ROMANTIC_PLAYLIST.findIndex((item) => item.id === trackId)
  );
  const activeTrack: AmbientTrack = ROMANTIC_PLAYLIST[activeIndex] || ROMANTIC_PLAYLIST[0];

  // Persist prefs & push volume/mute to synthesizer
  useEffect(() => {
    setAmbientVolume(volume / 100);
    setAmbientMuted(isMuted);
    try {
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ trackId, volume, isMuted })
      );
    } catch {
      // ignore storage errors
    }
  }, [trackId, volume, isMuted]);

  // Escape closes expanded playlist drawer
  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopAmbientMelody();
    };
  }, []);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopAmbientMelody();
      onPlayingChange(false);
    } else {
      setAmbientVolume(volume / 100);
      setAmbientMuted(isMuted);
      startAmbientMelody(activeTrack.id);
      onPlayingChange(true);
    }
  };

  const handleSelectTrack = (nextTrack: AmbientTrack) => {
    setTrackId(nextTrack.id);
    setAmbientVolume(volume / 100);
    setAmbientMuted(isMuted);
    startAmbientMelody(nextTrack.id);
    onPlayingChange(true);
  };

  const handleStepTrack = (delta: -1 | 1) => {
    const nextIdx = (activeIndex + delta + ROMANTIC_PLAYLIST.length) % ROMANTIC_PLAYLIST.length;
    const nextTrack = ROMANTIC_PLAYLIST[nextIdx];
    setTrackId(nextTrack.id);
    if (isPlaying) {
      startAmbientMelody(nextTrack.id);
    }
  };

  const handleVolumeChange = (nextVal: number) => {
    const clamped = Math.max(0, Math.min(100, nextVal));
    setVolume(clamped);
    if (clamped > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  const activeTitle = activeLang === 'km' ? activeTrack.titleKm : activeTrack.title;
  const activeMood = activeLang === 'km' ? activeTrack.moodKm : activeTrack.mood;
  const effectiveVolume = isMuted ? 0 : volume;

  const VolumeIcon =
    effectiveVolume === 0 ? VolumeX : effectiveVolume < 50 ? Volume1 : Volume2;

  return (
    <div
      id="ambient-music-player"
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2.5"
    >
      {/* Expanded Playlist Drawer */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-[310px] sm:w-[340px] rounded-3xl border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0 relative overflow-hidden"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${activeTrack.accentHex}, ${activeTrack.secondaryHex})`,
                  }}
                >
                  <motion.div
                    animate={isPlaying ? { rotate: 360 } : { rotate: 0 }}
                    transition={
                      isPlaying
                        ? { duration: 12, repeat: Infinity, ease: 'linear' }
                        : { duration: 0.4 }
                    }
                  >
                    <Music2 className="w-5 h-5" />
                  </motion.div>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                    {t.eyebrow}
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {activeTitle}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                    {activeMood} · {activeTrack.bpm} {t.bpmUnit}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                aria-label={t.collapse}
                title={t.collapse}
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Transport Controls */}
            <div className="px-4 py-3.5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <EqualizerBars active={isPlaying} color={activeTrack.accentHex} />
                  <span>{isPlaying ? t.playing : t.paused}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStepTrack(-1)}
                    className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label={t.prev}
                    title={t.prev}
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={handleTogglePlay}
                    className="w-10 h-10 rounded-full text-white flex items-center justify-center shadow-md transition-opacity hover:opacity-95 cursor-pointer"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${activeTrack.accentHex}, ${activeTrack.secondaryHex})`,
                    }}
                    aria-label={isPlaying ? t.pause : t.play}
                    title={isPlaying ? t.pause : t.play}
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </motion.button>

                  <button
                    type="button"
                    onClick={() => handleStepTrack(1)}
                    className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label={t.next}
                    title={t.next}
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Volume Slider */}
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/70 px-3 py-2.5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="text-slate-600 dark:text-slate-300 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                  aria-label={isMuted ? t.unmute : t.mute}
                  title={isMuted ? t.unmute : t.mute}
                >
                  <VolumeIcon className="w-4 h-4" />
                </button>

                <div className="relative flex-1 flex items-center">
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden pointer-events-none">
                    <div
                      className="h-full rounded-full transition-[width] duration-75"
                      style={{
                        width: `${effectiveVolume}%`,
                        backgroundImage: `linear-gradient(90deg, ${activeTrack.accentHex}, ${activeTrack.secondaryHex})`,
                      }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={effectiveVolume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    aria-label={t.volume}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md ring-2 transition-[left] duration-75"
                    style={{
                      left: `${effectiveVolume}%`,
                      borderColor: activeTrack.accentHex,
                      boxShadow: `0 0 0 2px ${activeTrack.accentHex}`,
                    }}
                  />
                </div>

                <span className="w-8 text-right text-[11px] font-bold tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                  {effectiveVolume}%
                </span>
              </div>
            </div>

            {/* Track List */}
            <div className="px-2 pb-2.5 max-h-60 overflow-y-auto space-y-1">
              {ROMANTIC_PLAYLIST.map((track) => {
                const isSelected = track.id === activeTrack.id;
                const trackTitle = activeLang === 'km' ? track.titleKm : track.title;
                const trackMood = activeLang === 'km' ? track.moodKm : track.mood;

                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleSelectTrack(track)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-2xl text-left transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        : 'bg-transparent border-transparent hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-white"
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${track.accentHex}, ${track.secondaryHex})`,
                        opacity: isSelected ? 1 : 0.78,
                      }}
                    >
                      {isSelected && isPlaying ? (
                        <EqualizerBars active color="#ffffff" />
                      ) : (
                        <Play className="w-3 h-3 fill-current ml-0.5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs font-bold truncate ${
                          isSelected
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {trackTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {trackMood} · {track.bpm} {t.bpmUnit}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 text-[10px] font-medium text-slate-400 dark:text-slate-500 text-center">
              {t.endless}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Floating Corner Pill */}
      <motion.div
        layout
        className="flex items-center gap-1.5 pl-2 pr-1.5 py-1.5 rounded-full border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-lg"
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={handleTogglePlay}
          className="w-9 h-9 rounded-full text-white flex items-center justify-center shadow-sm cursor-pointer shrink-0"
          style={{
            backgroundImage: `linear-gradient(135deg, ${activeTrack.accentHex}, ${activeTrack.secondaryHex})`,
          }}
          aria-label={isPlaying ? t.pause : t.play}
          title={isPlaying ? t.pause : t.play}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </motion.button>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer min-w-0"
          aria-label={isExpanded ? t.collapse : t.openPlaylist}
          title={isExpanded ? t.collapse : t.openPlaylist}
        >
          <EqualizerBars active={isPlaying} color={activeTrack.accentHex} />
          <div className="hidden sm:flex flex-col items-start text-left max-w-[140px]">
            <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate w-full">
              {activeTitle}
            </span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 leading-tight tabular-nums">
              {isPlaying ? t.playing : t.paused} · {effectiveVolume}%
            </span>
          </div>
          <ListMusic className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
        </button>
      </motion.div>
    </div>
  );
};
