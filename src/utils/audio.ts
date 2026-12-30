// Web Audio API romantic ambient playlist synthesizer & sound effects engine

export interface AmbientTrack {
  id: string;
  title: string;
  titleKm: string;
  mood: string;
  moodKm: string;
  bpm: number;
  accentHex: string;
  secondaryHex: string;
  style: 'piano-pad' | 'waltz-box' | 'harp-rain' | 'celesta' | 'strings-pad';
  stepMs: number;
  /** Each entry is a chord (Hz) played gently as a warm pad, plus an optional arpeggio melody sequence */
  chords: {
    pad: number[];
    melody: (number | null)[];
  }[];
}

export const ROMANTIC_PLAYLIST: AmbientTrack[] = [
  {
    id: 'moonlit-vows',
    title: 'Moonlit Vows',
    titleKm: 'សច្ចាក្រោមពន្លឺច័ន្ទ',
    mood: 'Soft Piano & Pad',
    moodKm: 'ព្យាណូស្រទន់',
    bpm: 64,
    accentHex: '#f43f5e',
    secondaryHex: '#ec4899',
    style: 'piano-pad',
    stepMs: 920,
    chords: [
      { pad: [130.81, 196.0, 246.94, 329.63], melody: [523.25, 493.88, 392.0, 523.25] }, // Cmaj7
      { pad: [110.0, 164.81, 196.0, 261.63], melody: [440.0, 392.0, 329.63, 440.0] },   // Am7
      { pad: [174.61, 220.0, 261.63, 329.63], melody: [523.25, 587.33, 523.25, 440.0] }, // Fmaj7
      { pad: [196.0, 246.94, 293.66, 349.23], melody: [493.88, 440.0, 392.0, null] },    // G7
    ],
  },
  {
    id: 'golden-hour-waltz',
    title: 'Golden Hour Waltz',
    titleKm: 'វ៉ាល់ស៍ពេលថ្ងៃលិច',
    mood: 'Music Box 3/4',
    moodKm: 'ប្រអប់តន្ត្រីកក់ក្តៅ',
    bpm: 78,
    accentHex: '#f59e0b',
    secondaryHex: '#f97316',
    style: 'waltz-box',
    stepMs: 740,
    chords: [
      { pad: [174.61, 220.0, 261.63], melody: [523.25, 659.25, 587.33] }, // F
      { pad: [146.83, 174.61, 220.0], melody: [587.33, 523.25, 440.0] },  // Dm
      { pad: [116.54, 174.61, 233.08], melody: [466.16, 523.25, 587.33] }, // Bb
      { pad: [130.81, 196.0, 261.63], melody: [659.25, 523.25, 440.0] },  // C
    ],
  },
  {
    id: 'parisian-rain',
    title: 'Parisian Rain',
    titleKm: 'ភ្លៀងនៅប៉ារីស',
    mood: 'Harp & Soft Rain',
    moodKm: 'សំឡេងភ្លៀង & ពិណ',
    bpm: 60,
    accentHex: '#0ea5e9',
    secondaryHex: '#6366f1',
    style: 'harp-rain',
    stepMs: 960,
    chords: [
      { pad: [164.81, 196.0, 246.94, 293.66], melody: [493.88, 587.33, 659.25, 493.88] }, // Em7
      { pad: [130.81, 196.0, 246.94, 329.63], melody: [523.25, 493.88, 392.0, 329.63] },  // Cmaj7
      { pad: [196.0, 246.94, 293.66], melody: [587.33, 493.88, 392.0, 493.88] },          // G
      { pad: [146.83, 220.0, 293.66, 369.99], melody: [440.0, 587.33, 493.88, null] },    // D
    ],
  },
  {
    id: 'lullaby-son',
    title: 'Lullaby for Our Son',
    titleKm: 'បទបំពេរកូនប្រុស',
    mood: 'Celesta Chimes',
    moodKm: 'កណ្តឹងតន្ត្រីស្រទន់',
    bpm: 70,
    accentHex: '#10b981',
    secondaryHex: '#06b6d4',
    style: 'celesta',
    stepMs: 840,
    chords: [
      { pad: [196.0, 246.94, 293.66], melody: [587.33, 587.33, 739.99, 587.33] }, // G
      { pad: [164.81, 196.0, 246.94], melody: [659.25, 587.33, 493.88, null] },   // Em
      { pad: [130.81, 196.0, 261.63], melody: [523.25, 587.33, 659.25, 523.25] }, // C
      { pad: [146.83, 220.0, 293.66], melody: [493.88, 440.0, 392.0, null] },     // D/G
    ],
  },
  {
    id: 'candlelight-reverie',
    title: 'Candlelight Reverie',
    titleKm: 'សុបិនក្រោមពន្លឺទៀន',
    mood: 'Warm Strings Pad',
    moodKm: 'ឧបករណ៍ខ្សែដ៏កក់ក្តៅ',
    bpm: 52,
    accentHex: '#8b5cf6',
    secondaryHex: '#ec4899',
    style: 'strings-pad',
    stepMs: 1180,
    chords: [
      { pad: [146.83, 174.61, 220.0, 261.63], melody: [349.23, 440.0, 392.0, 349.23] }, // Dm7
      { pad: [116.54, 174.61, 220.0, 293.66], melody: [392.0, 440.0, 466.16, 440.0] },  // Bbmaj7
      { pad: [174.61, 220.0, 261.63, 329.63], melody: [440.0, 523.25, 440.0, 392.0] },  // Fmaj7
      { pad: [130.81, 196.0, 261.63, 329.63], melody: [392.0, 329.63, 293.66, null] },  // C
    ],
  },
];

// --- Shared Web Audio Context & Master Bus ---
let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let masterFilter: BiquadFilterNode | null = null;
let rainSource: AudioBufferSourceNode | null = null;
let rainGain: GainNode | null = null;

let ambientTimer: number | null = null;
let activeTrackId: string = ROMANTIC_PLAYLIST[0].id;
let currentVolume = 0.55; // 0..1
let isMuted = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.value = 2400;
      masterFilter.Q.value = 0.6;

      masterGain = audioCtx.createGain();
      masterGain.gain.value = isMuted ? 0 : currentVolume * 0.48;

      masterFilter.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function updateMasterGain(): void {
  if (!audioCtx || !masterGain) return;
  const target = isMuted ? 0 : Math.max(0, Math.min(1, currentVolume)) * 0.48;
  masterGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.08);
}

function startSoftRain(): void {
  const ctx = getAudioContext();
  if (!ctx || !masterGain || rainSource) return;

  const bufferSize = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    // Gentle pink/brown filtered noise resembling distant rain
    data[i] = (lastOut + 0.03 * white) / 1.03;
    lastOut = data[i];
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 950;
  filter.Q.value = 0.45;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 1.8);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  source.start();

  rainSource = source;
  rainGain = gain;
}

function stopSoftRain(): void {
  if (rainSource && audioCtx) {
    const src = rainSource;
    const g = rainGain;
    rainSource = null;
    rainGain = null;
    try {
      if (g) {
        g.gain.cancelScheduledValues(audioCtx.currentTime);
        g.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.12);
      }
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // already stopped
        }
      }, 350);
    } catch {
      // ignore cleanup error
    }
  }
}

function playPadChord(freqs: number[], durationSec: number, style: AmbientTrack['style']): void {
  const ctx = getAudioContext();
  if (!ctx || !masterFilter) return;

  const now = ctx.currentTime;
  const peak = style === 'strings-pad' ? 0.075 : 0.045;
  const attack = style === 'strings-pad' ? 1.15 : 0.55;
  const oscType: OscillatorType = style === 'strings-pad' ? 'triangle' : 'sine';

  freqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = oscType;
    // Slight warm detune on upper harmonics
    osc.frequency.setValueAtTime(freq * (i % 2 === 0 ? 1 : 1.0018), now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak / Math.sqrt(freqs.length), now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(g);
    g.connect(masterFilter!);

    osc.start(now);
    osc.stop(now + durationSec + 0.1);
  });
}

function playMelodyVoice(freq: number, style: AmbientTrack['style'], durationSec: number): void {
  const ctx = getAudioContext();
  if (!ctx || !masterFilter) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();

  let overtone: OscillatorNode | null = null;
  let overtoneGain: GainNode | null = null;

  if (style === 'waltz-box' || style === 'celesta') {
    osc.type = 'sine';
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.13, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    // Subtle bell harmonic
    overtone = ctx.createOscillator();
    overtoneGain = ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);
    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.linearRampToValueAtTime(0.035, now + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 0.65);
    overtone.connect(overtoneGain);
    overtoneGain.connect(masterFilter);
  } else if (style === 'harp-rain') {
    osc.type = 'triangle';
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 1.15);
  } else if (style === 'strings-pad') {
    osc.type = 'sine';
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 1.35);
  } else {
    // Soft electric-piano style
    osc.type = 'triangle';
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.105, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    overtone = ctx.createOscillator();
    overtoneGain = ctx.createGain();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq, now);
    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.linearRampToValueAtTime(0.06, now + 0.04);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 1.2);
    overtone.connect(overtoneGain);
    overtoneGain.connect(masterFilter);
  }

  osc.frequency.setValueAtTime(freq, now);
  osc.connect(g);
  g.connect(masterFilter);

  osc.start(now);
  osc.stop(now + durationSec * 1.45 + 0.1);
  if (overtone) {
    overtone.start(now);
    overtone.stop(now + durationSec * 1.25 + 0.1);
  }
}

export function setAmbientVolume(volume: number): void {
  currentVolume = Math.max(0, Math.min(1, volume));
  updateMasterGain();
}

export function setAmbientMuted(muted: boolean): void {
  isMuted = muted;
  updateMasterGain();
}

export function getAmbientTrack(trackId?: string): AmbientTrack {
  return (
    ROMANTIC_PLAYLIST.find((t) => t.id === (trackId || activeTrackId)) ||
    ROMANTIC_PLAYLIST[0]
  );
}

export function startAmbientMelody(trackId?: string): void {
  stopAmbientMelody();
  const track = getAmbientTrack(trackId);
  activeTrackId = track.id;

  const ctx = getAudioContext();
  if (!ctx) return;
  updateMasterGain();

  if (track.style === 'harp-rain') {
    startSoftRain();
  }

  let chordIdx = 0;
  let melodyStep = 0;

  const tick = () => {
    const chord = track.chords[chordIdx % track.chords.length];
    const barDurationSec = (track.stepMs * chord.melody.length) / 1000;

    if (melodyStep === 0) {
      playPadChord(chord.pad, barDurationSec * 1.12, track.style);
    }

    const note = chord.melody[melodyStep % chord.melody.length];
    if (note !== null) {
      playMelodyVoice(note, track.style, (track.stepMs / 1000) * 1.9);
    }

    melodyStep++;
    if (melodyStep >= chord.melody.length) {
      melodyStep = 0;
      chordIdx++;
    }
  };

  // Immediate first gentle chord so user hears feedback right away
  tick();
  ambientTimer = window.setInterval(tick, track.stepMs);
}

export function stopAmbientMelody(): void {
  if (ambientTimer !== null) {
    clearInterval(ambientTimer);
    ambientTimer = null;
  }
  stopSoftRain();
}

// --- Short Interactive UI Sound Effects ---
export function playHeartLikeSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.15); // G5

    gain.gain.setValueAtTime(isMuted ? 0 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.35);
  } catch (e) {
    console.debug('Audio play skipped:', e);
  }
}

export function playChimeNote(freq = 659.25): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(isMuted ? 0 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.5);
  } catch (e) {
    console.debug('Chime audio skipped:', e);
  }
}
