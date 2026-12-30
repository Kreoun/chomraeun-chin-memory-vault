import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Pause, 
  Heart, 
  MapPin, 
  Calendar, 
  Tag, 
  Share2, 
  Download, 
  Sparkles,
  Maximize2,
  MessageSquare,
  Send,
  Trash2,
  User,
  Clock,
  Mic,
  Square,
  Volume2,
  VolumeX,
  Radio,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Move
} from 'lucide-react';
import { Photo } from '../types';
import { playHeartLikeSound } from '../utils/audio';
import { getElementCenterOrigin, triggerConfettiBurst } from '../utils/confetti';
import { triggerFloatingHearts } from '../utils/floatingHearts';
import { Language, TRANSLATIONS } from '../utils/translations';

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.5;
const DOUBLE_CLICK_ZOOM = 2.5;
const MINIMAP_THRESHOLD = 1.35;
const ZOOM_SPRING = { stiffness: 320, damping: 32, mass: 0.7 };
const PAN_SPRING = { stiffness: 360, damping: 34, mass: 0.65 };

interface LightboxModalProps {
  photos: Photo[];
  activePhotoId: string | null;
  onClose: () => void;
  onLikePhoto: (photoId: string) => void;
  onToggleFavorite: (photoId: string) => void;
  onAddComment?: (photoId: string, text: string, author: string) => void;
  onDeleteComment?: (photoId: string, commentId: string) => void;
  onSaveAudioNote?: (photoId: string, audioUrl: string | null, duration?: number) => void;
  initialAutoplay?: boolean;
  language?: Language;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  photos,
  activePhotoId,
  onClose,
  onLikePhoto,
  onToggleFavorite,
  onAddComment,
  onDeleteComment,
  onSaveAudioNote,
  initialAutoplay = false,
  language = 'en',
}) => {
  const t = TRANSLATIONS[language];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(initialAutoplay);
  const [slideSpeed, setSlideSpeed] = useState(4000); // 4 seconds
  const [copiedLink, setCopiedLink] = useState(false);

  // Voice note recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isPlayingVoiceNote, setIsPlayingVoiceNote] = useState(false);
  const [voiceNoteError, setVoiceNoteError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

  // Comments form state
  const [commentText, setCommentText] = useState('');
  const [authorName, setAuthorName] = useState(() => {
    return localStorage.getItem('memory_comment_author_name') || '';
  });

  // Zoom & Pan state + spring motion values
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [minimapRect, setMinimapRect] = useState({ left: 0, top: 0, width: 1, height: 1 });
  const [imageNaturalSize, setImageNaturalSize] = useState<{ width: number; height: number } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const minimapRef = useRef<HTMLDivElement | null>(null);
  const isMinimapDraggingRef = useRef(false);

  // Target values kept in refs for synchronous wheel/pinch/drag math
  const targetScaleRef = useRef(MIN_ZOOM);
  const targetXRef = useRef(0);
  const targetYRef = useRef(0);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{ pointerX: number; pointerY: number; startX: number; startY: number } | null>(null);
  const pinchOriginRef = useRef<{
    distance: number;
    scale: number;
    midX: number;
    midY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const rawScale = useMotionValue(MIN_ZOOM);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springScale = useSpring(rawScale, ZOOM_SPRING);
  const springX = useSpring(rawX, PAN_SPRING);
  const springY = useSpring(rawY, PAN_SPRING);

  const getFittedImageDimensions = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return { stageW: 0, stageH: 0, baseW: 0, baseH: 0 };

    const stageW = stage.clientWidth;
    const stageH = stage.clientHeight;
    const img = imgRef.current;
    const natW = imageNaturalSize?.width || img?.naturalWidth || 0;
    const natH = imageNaturalSize?.height || img?.naturalHeight || 0;

    if (!natW || !natH || !stageW || !stageH) {
      return { stageW, stageH, baseW: stageW, baseH: stageH };
    }

    const stageAspect = stageW / stageH;
    const imgAspect = natW / natH;

    if (imgAspect > stageAspect) {
      return { stageW, stageH, baseW: stageW, baseH: stageW / imgAspect };
    }
    return { stageW, stageH, baseW: stageH * imgAspect, baseH: stageH };
  }, [imageNaturalSize]);

  const getPanBounds = useCallback(
    (scale: number) => {
      const { stageW, stageH, baseW, baseH } = getFittedImageDimensions();
      return {
        maxX: Math.max(0, (baseW * scale - stageW) / 2),
        maxY: Math.max(0, (baseH * scale - stageH) / 2),
      };
    },
    [getFittedImageDimensions]
  );

  const clampPan = useCallback(
    (x: number, y: number, scale: number, elastic = 0) => {
      const { maxX, maxY } = getPanBounds(scale);
      return {
        x: Math.max(-maxX - elastic, Math.min(maxX + elastic, x)),
        y: Math.max(-maxY - elastic, Math.min(maxY + elastic, y)),
      };
    },
    [getPanBounds]
  );

  const updateMinimapRect = useCallback(
    (scale: number, x: number, y: number) => {
      const { stageW, stageH, baseW, baseH } = getFittedImageDimensions();
      if (!baseW || !baseH || !stageW || !stageH) return;

      const visHalfW = Math.min(baseW / 2, stageW / (2 * scale));
      const visHalfH = Math.min(baseH / 2, stageH / (2 * scale));
      const cx = -x / scale;
      const cy = -y / scale;

      const width = Math.min(1, (2 * visHalfW) / baseW);
      const height = Math.min(1, (2 * visHalfH) / baseH);
      const rawLeft = (baseW / 2 + cx - visHalfW) / baseW;
      const rawTop = (baseH / 2 + cy - visHalfH) / baseH;

      setMinimapRect({
        left: Math.max(0, Math.min(1 - width, rawLeft)),
        top: Math.max(0, Math.min(1 - height, rawTop)),
        width,
        height,
      });
    },
    [getFittedImageDimensions]
  );

  const applyTransform = useCallback(
    (nextScale: number, nextX: number, nextY: number, opts?: { instant?: boolean; elastic?: number }) => {
      const clampedScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextScale));
      const clampedPan =
        clampedScale <= MIN_ZOOM + 0.001
          ? { x: 0, y: 0 }
          : clampPan(nextX, nextY, clampedScale, opts?.elastic ?? 0);

      targetScaleRef.current = clampedScale;
      targetXRef.current = clampedPan.x;
      targetYRef.current = clampedPan.y;

      rawScale.set(clampedScale);
      rawX.set(clampedPan.x);
      rawY.set(clampedPan.y);

      if (opts?.instant) {
        springScale.jump(clampedScale);
        springX.jump(clampedPan.x);
        springY.jump(clampedPan.y);
      }

      setZoom(clampedScale);
      updateMinimapRect(clampedScale, clampedPan.x, clampedPan.y);

      if (clampedScale > MIN_ZOOM + 0.01) {
        setIsPlaying(false);
      }
    },
    [clampPan, rawScale, rawX, rawY, springScale, springX, springY, updateMinimapRect]
  );

  const resetZoom = useCallback(
    (instant = false) => {
      dragOriginRef.current = null;
      pinchOriginRef.current = null;
      activePointersRef.current.clear();
      setIsDraggingImage(false);
      applyTransform(MIN_ZOOM, 0, 0, { instant });
    },
    [applyTransform]
  );

  const zoomToPoint = useCallback(
    (nextScale: number, focalClientX?: number, focalClientY?: number) => {
      const clampedScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextScale));
      if (clampedScale <= MIN_ZOOM + 0.001) {
        applyTransform(MIN_ZOOM, 0, 0);
        return;
      }

      const prevScale = targetScaleRef.current;
      const ratio = clampedScale / prevScale;

      let px = 0;
      let py = 0;
      if (focalClientX !== undefined && focalClientY !== undefined && stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        px = focalClientX - (rect.left + rect.width / 2);
        py = focalClientY - (rect.top + rect.height / 2);
      }

      const nextX = px - (px - targetXRef.current) * ratio;
      const nextY = py - (py - targetYRef.current) * ratio;
      applyTransform(clampedScale, nextX, nextY);
    },
    [applyTransform]
  );

  const panBy = useCallback(
    (dx: number, dy: number) => {
      if (targetScaleRef.current <= MIN_ZOOM + 0.001) return;
      applyTransform(targetScaleRef.current, targetXRef.current + dx, targetYRef.current + dy);
    },
    [applyTransform]
  );

  useEffect(() => {
    if (activePhotoId) {
      const idx = photos.findIndex((p) => p.id === activePhotoId);
      if (idx !== -1) setCurrentIndex(idx);
    }
  }, [activePhotoId, photos]);

  // Reset recording/playing and zoom/pan states when changing photo
  useEffect(() => {
    if (isRecording) {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    }
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      setIsPlayingVoiceNote(false);
    }
    setRecordingSeconds(0);
    setVoiceNoteError(null);
    setImageNaturalSize(null);
    resetZoom(true);
  }, [currentIndex, activePhotoId]);

  // Keep pan bounds & minimap accurate on viewport resize
  useEffect(() => {
    if (!activePhotoId) return;
    const handleResize = () => {
      if (targetScaleRef.current > MIN_ZOOM + 0.001) {
        applyTransform(targetScaleRef.current, targetXRef.current, targetYRef.current, { instant: true });
      } else {
        updateMinimapRect(MIN_ZOOM, 0, 0);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activePhotoId, applyTransform, updateMinimapRect]);

  // Clean up audio & recorder on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (voiceAudioRef.current) voiceAudioRef.current.pause();
    };
  }, []);

  const photo = photos[currentIndex] || photos[0];

  const startRecording = async () => {
    setVoiceNoteError(null);
    audioChunksRef.current = [];

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVoiceNoteError('Microphone recording is not supported in this browser environment.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          if (onSaveAudioNote && photo) {
            onSaveAudioNote(photo.id, base64Audio, recordingSeconds);
          }
        };
        reader.readAsDataURL(audioBlob);

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 60) {
            stopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: any) {
      console.error('Error starting microphone recording:', err);
      setVoiceNoteError(
        err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Microphone access denied. Please grant microphone access to record audio memory.'
          : 'Unable to start microphone recording.'
      );
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    setIsRecording(false);
  };

  const handleTogglePlayVoiceNote = () => {
    if (!photo?.audioNoteUrl) return;

    if (isPlayingVoiceNote) {
      if (voiceAudioRef.current) {
        voiceAudioRef.current.pause();
      }
      setIsPlayingVoiceNote(false);
    } else {
      if (!voiceAudioRef.current) {
        const audio = new Audio(photo.audioNoteUrl);
        audio.onended = () => setIsPlayingVoiceNote(false);
        voiceAudioRef.current = audio;
      } else {
        voiceAudioRef.current.src = photo.audioNoteUrl;
      }

      voiceAudioRef.current.play().then(() => {
        setIsPlayingVoiceNote(true);
      }).catch((err) => {
        console.error('Playback error:', err);
        setIsPlayingVoiceNote(false);
      });
    }
  };

  const handleDeleteVoiceNote = () => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      setIsPlayingVoiceNote(false);
    }
    if (onSaveAudioNote && photo) {
      onSaveAudioNote(photo.id, null);
    }
  };

  const formatAudioTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Handle slideshow autoplay timer
  useEffect(() => {
    let timer: number | undefined;
    if (isPlaying && photos.length > 1) {
      timer = window.setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % photos.length);
      }, slideSpeed);
    }
    return () => clearInterval(timer);
  }, [isPlaying, photos.length, slideSpeed]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  // Wheel zoom listener (non-passive so we can prevent default scrolling)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !activePhotoId) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const deltaFactor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      const nextScale = targetScaleRef.current * deltaFactor;
      zoomToPoint(nextScale, e.clientX, e.clientY);
    };

    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [activePhotoId, zoomToPoint]);

  // Pointer drag pan + touch pinch-to-zoom handlers
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Ignore pointer events originating from buttons/inputs inside overlay controls
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, input, [data-zoom-control="true"]')) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts: { x: number; y: number }[] = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      pinchOriginRef.current = {
        distance: dist,
        scale: targetScaleRef.current,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        startX: targetXRef.current,
        startY: targetYRef.current,
      };
      dragOriginRef.current = null;
      setIsDraggingImage(true);
    } else if (targetScaleRef.current > MIN_ZOOM + 0.001) {
      dragOriginRef.current = {
        pointerX: e.clientX,
        pointerY: e.clientY,
        startX: targetXRef.current,
        startY: targetYRef.current,
      };
      setIsDraggingImage(true);
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2 && pinchOriginRef.current) {
      const pts: { x: number; y: number }[] = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      const stage = stageRef.current;
      const origin = pinchOriginRef.current;
      const nextScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, origin.scale * (dist / origin.distance)));
      const ratio = nextScale / origin.scale;

      let px = 0;
      let py = 0;
      if (stage) {
        const rect = stage.getBoundingClientRect();
        px = origin.midX - (rect.left + rect.width / 2);
        py = origin.midY - (rect.top + rect.height / 2);
      }

      const panX = px - (px - origin.startX) * ratio + (midX - origin.midX);
      const panY = py - (py - origin.startY) * ratio + (midY - origin.midY);
      applyTransform(nextScale, panX, panY, { elastic: 40 });
      return;
    }

    if (dragOriginRef.current && targetScaleRef.current > MIN_ZOOM + 0.001) {
      const dx = e.clientX - dragOriginRef.current.pointerX;
      const dy = e.clientY - dragOriginRef.current.pointerY;
      applyTransform(
        targetScaleRef.current,
        dragOriginRef.current.startX + dx,
        dragOriginRef.current.startY + dy,
        { elastic: 48 }
      );
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchOriginRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      dragOriginRef.current = null;
      setIsDraggingImage(false);
      // Snap smoothly back inside exact image bounds after elastic drag
      applyTransform(targetScaleRef.current, targetXRef.current, targetYRef.current);
    } else if (activePointersRef.current.size === 1 && targetScaleRef.current > MIN_ZOOM + 0.001) {
      const remaining = Array.from(activePointersRef.current.values())[0] as { x: number; y: number };
      dragOriginRef.current = {
        pointerX: remaining.x,
        pointerY: remaining.y,
        startX: targetXRef.current,
        startY: targetYRef.current,
      };
    }
  };

  const handleStageDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, input, [data-zoom-control="true"]')) return;

    if (targetScaleRef.current > MIN_ZOOM + 0.05) {
      resetZoom();
    } else {
      zoomToPoint(DOUBLE_CLICK_ZOOM, e.clientX, e.clientY);
    }
  };

  // Minimap click/drag to jump straight to any region of the photo
  const jumpFromMinimapEvent = (clientX: number, clientY: number) => {
    const mapEl = minimapRef.current;
    if (!mapEl) return;
    const rect = mapEl.getBoundingClientRect();
    const { baseW, baseH } = getFittedImageDimensions();
    if (!baseW || !baseH) return;

    const normX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const targetCenterX = (normX - 0.5) * baseW;
    const targetCenterY = (normY - 0.5) * baseH;
    const scale = targetScaleRef.current;

    applyTransform(scale, -targetCenterX * scale, -targetCenterY * scale);
  };

  const handleMinimapPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    isMinimapDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    jumpFromMinimapEvent(e.clientX, e.clientY);
  };

  const handleMinimapPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMinimapDraggingRef.current) return;
    e.stopPropagation();
    jumpFromMinimapEvent(e.clientX, e.clientY);
  };

  const handleMinimapPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isMinimapDraggingRef.current = false;
    e.stopPropagation();
  };

  // Keyboard navigation & zoom/pan listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activePhotoId) return;

      const activeTag = document.activeElement?.tagName.toLowerCase();
      const isInputOrTextArea = activeTag === 'input' || activeTag === 'textarea';

      if (e.key === 'Escape') {
        onClose();
        return;
      }

      // Don't trigger photo navigation, zoom, or space bar play/pause when typing in comment inputs
      if (isInputOrTextArea) return;

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomToPoint(targetScaleRef.current + ZOOM_STEP);
        return;
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomToPoint(targetScaleRef.current - ZOOM_STEP);
        return;
      }
      if (e.key === '0') {
        e.preventDefault();
        resetZoom();
        return;
      }

      const isZoomedNow = targetScaleRef.current > MIN_ZOOM + 0.01;
      if (isZoomedNow && (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        const step = 110;
        if (e.key === 'ArrowRight') panBy(-step, 0);
        if (e.key === 'ArrowLeft') panBy(step, 0);
        if (e.key === 'ArrowUp') panBy(0, step);
        if (e.key === 'ArrowDown') panBy(0, -step);
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePhotoId, photos.length, onClose, zoomToPoint, resetZoom, panBy]);

  if (!activePhotoId || photos.length === 0) return null;

  const comments = photo.comments || [];

  const handleLike = (e?: React.MouseEvent<HTMLButtonElement>) => {
    const origin = getElementCenterOrigin(e?.currentTarget);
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
  };

  const handleFavorite = (e?: React.MouseEvent<HTMLButtonElement>) => {
    const nextIsFavorite = !photo.isFavorite;
    onToggleFavorite(photo.id);
    playHeartLikeSound();
    if (nextIsFavorite) {
      triggerFloatingHearts({
        variant: 'favorite',
        origin: getElementCenterOrigin(e?.currentTarget),
      });
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = photo.url;
    a.download = `${photo.title || 'memory-photo'}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    const nameToUse = authorName.trim() || 'Family Member';
    localStorage.setItem('memory_comment_author_name', nameToUse);

    if (onAddComment) {
      onAddComment(photo.id, commentText, nameToUse);
    }
    setCommentText('');
  };

  const handleDeleteComment = (commentId: string) => {
    if (onDeleteComment) {
      onDeleteComment(photo.id, commentId);
    }
  };

  const formatCommentTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-xl p-3 sm:p-6"
      >
        {/* Top Floating Control Bar */}
        <div className="absolute top-4 left-4 right-4 z-50 flex items-center justify-between text-white">
          
          {/* Photo Counter, Category & Keyboard Shortcuts */}
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-bold border border-white/20">
              {currentIndex + 1} / {photos.length}
            </span>
            <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold uppercase tracking-wider hidden sm:inline-block">
              {photo.category}
            </span>

            {/* Keyboard Shortcuts Hint */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] text-slate-300 border border-white/15">
              <span className="flex items-center gap-1 font-mono text-[10px]">
                <kbd className="px-1.5 py-0.5 rounded bg-black/40 border border-white/20">←</kbd>
                <kbd className="px-1.5 py-0.5 rounded bg-black/40 border border-white/20">→</kbd>
              </span>
              <span>Navigate</span>
              <span className="mx-1 text-white/30">•</span>
              <kbd className="px-1.5 py-0.5 rounded bg-black/40 font-mono text-[10px] border border-white/20">Space</kbd>
              <span>Play</span>
              <span className="mx-1 text-white/30">•</span>
              <kbd className="px-1.5 py-0.5 rounded bg-black/40 font-mono text-[10px] border border-white/20">Esc</kbd>
              <span>Close</span>
            </div>
          </div>

          {/* Controls: Play/Pause, Speed, Share, Close */}
          <div className="flex items-center gap-2">
            <button
              id="slideshow-toggle-btn"
              onClick={() => setIsPlaying((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                isPlaying ? 'bg-rose-600 text-white animate-pulse' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? 'Pause Slideshow' : 'Play Slideshow'}</span>
            </button>

            <button
              id="lightbox-mic-top-btn"
              onClick={() => {
                if (isRecording) stopRecording();
                else if (photo.audioNoteUrl) handleTogglePlayVoiceNote();
                else startRecording();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                isRecording
                  ? 'bg-rose-600 text-white animate-pulse shadow-lg shadow-rose-600/40'
                  : photo.audioNoteUrl
                  ? 'bg-purple-600/80 hover:bg-purple-600 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title={photo.audioNoteUrl ? 'Play Voice Memory' : 'Record Voice Memory'}
            >
              <Mic className={`w-3.5 h-3.5 ${isRecording ? 'text-white animate-pulse' : photo.audioNoteUrl ? 'text-purple-200' : 'text-rose-400'}`} />
              <span className="hidden sm:inline">
                {isRecording
                  ? `Recording (${formatAudioTime(recordingSeconds)})`
                  : photo.audioNoteUrl
                  ? isPlayingVoiceNote ? 'Playing Voice' : 'Voice Memory'
                  : 'Record Voice'}
              </span>
            </button>

            <button
              id="lightbox-share-btn"
              onClick={handleShare}
              title="Copy share link"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-all"
            >
              {copiedLink ? <span className="text-emerald-400 font-bold px-1">Copied!</span> : <Share2 className="w-4 h-4" />}
            </button>

            <button
              id="lightbox-download-btn"
              onClick={handleDownload}
              title="Download Photo"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Download</span>
            </button>

            <button
              id="lightbox-close-btn"
              onClick={onClose}
              className="p-2 rounded-full bg-white/20 hover:bg-rose-600 text-white transition-all ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Previous Button */}
        <button
          id="lightbox-prev-btn"
          onClick={handlePrev}
          className="absolute left-4 z-40 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all shadow-xl hover:scale-110 active:scale-95"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        {/* Next Button */}
        <button
          id="lightbox-next-btn"
          onClick={handleNext}
          className="absolute right-4 z-40 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all shadow-xl hover:scale-110 active:scale-95"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Main Photo & Metadata Display Area */}
        <div className="w-full max-w-6xl max-h-[88vh] flex flex-col lg:flex-row items-center justify-center gap-6 overflow-hidden mt-10">
          
          {/* Interactive Spring Zoom & Pan Photo Frame */}
          <div className="relative flex-1 w-full h-[55vh] lg:h-[82vh] flex flex-col items-center justify-center">
            <div
              ref={stageRef}
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerCancel={handleStagePointerUp}
              onDoubleClick={handleStageDoubleClick}
              className={`relative w-full h-full flex items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 shadow-2xl select-none touch-none ${
                zoom > MIN_ZOOM + 0.01
                  ? isDraggingImage
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
                  : 'cursor-zoom-in'
              }`}
            >
              <motion.div
                style={{
                  scale: springScale,
                  x: springX,
                  y: springY,
                  transformOrigin: 'center center',
                }}
                className="w-full h-full flex items-center justify-center will-change-transform"
              >
                <motion.img
                  ref={imgRef}
                  key={photo.id}
                  src={photo.url}
                  alt={photo.title}
                  draggable={false}
                  onLoad={(e) => {
                    const imgEl = e.currentTarget;
                    setImageNaturalSize({
                      width: imgEl.naturalWidth,
                      height: imgEl.naturalHeight,
                    });
                    updateMinimapRect(targetScaleRef.current, targetXRef.current, targetYRef.current);
                  }}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  className="max-w-full max-h-full object-contain pointer-events-none select-none"
                />
              </motion.div>

              {/* Overview Minimap (shown when zoomed in to inspect details) */}
              <AnimatePresence>
                {zoom >= MINIMAP_THRESHOLD && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -6 }}
                    transition={{ duration: 0.18 }}
                    data-zoom-control="true"
                    className="hidden sm:block absolute top-3 left-3 z-20 p-1 rounded-xl bg-slate-950/85 border border-white/20 shadow-xl backdrop-blur-md"
                  >
                    <div
                      ref={minimapRef}
                      onPointerDown={handleMinimapPointerDown}
                      onPointerMove={handleMinimapPointerMove}
                      onPointerUp={handleMinimapPointerUp}
                      onPointerCancel={handleMinimapPointerUp}
                      className="relative w-28 overflow-hidden rounded-lg cursor-crosshair bg-slate-900"
                      style={{
                        aspectRatio: imageNaturalSize
                          ? `${imageNaturalSize.width} / ${imageNaturalSize.height}`
                          : '4 / 3',
                        maxHeight: '88px',
                      }}
                    >
                      <img
                        src={photo.url}
                        alt=""
                        draggable={false}
                        className="w-full h-full object-cover opacity-65 pointer-events-none select-none"
                      />
                      <div
                        className="absolute border-2 border-rose-400 bg-rose-400/15 rounded-xs shadow-sm pointer-events-none"
                        style={{
                          left: `${minimapRect.left * 100}%`,
                          top: `${minimapRect.top * 100}%`,
                          width: `${minimapRect.width * 100}%`,
                          height: `${minimapRect.height * 100}%`,
                        }}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Floating Zoom & Pan Control Dock */}
              <div
                data-zoom-control="true"
                className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[calc(100%-1.5rem)]"
              >
                <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-2xl bg-slate-950/85 backdrop-blur-md border border-white/15 shadow-2xl text-white">
                  <button
                    id="lightbox-zoom-out-btn"
                    type="button"
                    onClick={() => zoomToPoint(zoom - ZOOM_STEP)}
                    disabled={zoom <= MIN_ZOOM + 0.01}
                    title={`${t.lightbox.zoomOut} (-)`}
                    aria-label={t.lightbox.zoomOut}
                    className="p-2 rounded-xl hover:bg-white/15 disabled:opacity-35 disabled:hover:bg-transparent transition-colors cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>

                  <input
                    id="lightbox-zoom-slider"
                    type="range"
                    min={MIN_ZOOM}
                    max={MAX_ZOOM}
                    step={0.1}
                    value={zoom}
                    aria-label={t.lightbox.zoomLabel}
                    onChange={(e) => zoomToPoint(parseFloat(e.target.value))}
                    className="w-20 sm:w-28 accent-rose-500 h-1.5 rounded-lg cursor-pointer bg-white/20"
                  />

                  <button
                    id="lightbox-zoom-in-btn"
                    type="button"
                    onClick={() => zoomToPoint(zoom + ZOOM_STEP)}
                    disabled={zoom >= MAX_ZOOM - 0.01}
                    title={`${t.lightbox.zoomIn} (+)`}
                    aria-label={t.lightbox.zoomIn}
                    className="p-2 rounded-xl hover:bg-white/15 disabled:opacity-35 disabled:hover:bg-transparent transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>

                  <button
                    id="lightbox-zoom-percent-btn"
                    type="button"
                    onClick={() => (zoom > MIN_ZOOM + 0.05 ? resetZoom() : zoomToPoint(DOUBLE_CLICK_ZOOM))}
                    title={zoom > MIN_ZOOM + 0.05 ? `${t.lightbox.resetZoom} (0)` : t.lightbox.zoomIn}
                    className="min-w-[3.25rem] px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold tabular-nums whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {Math.round(zoom * 100)}%
                  </button>

                  <button
                    id="lightbox-zoom-reset-btn"
                    type="button"
                    onClick={() => resetZoom()}
                    disabled={zoom <= MIN_ZOOM + 0.01}
                    title={`${t.lightbox.resetZoom} (0)`}
                    aria-label={t.lightbox.resetZoom}
                    className="p-2 rounded-xl hover:bg-white/15 disabled:opacity-35 disabled:hover:bg-transparent text-rose-300 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-950/70 border border-white/10 text-[11px] text-slate-300 whitespace-nowrap pointer-events-none">
                  {zoom > MIN_ZOOM + 0.01 ? (
                    <>
                      <Move className="w-3 h-3 text-rose-400" />
                      <span>{t.lightbox.panHint}</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3 h-3 text-rose-400" />
                      <span>{t.lightbox.inspectHint}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Info & Comments Side Panel */}
          <motion.div
            key={`info-${photo.id}`}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-full lg:w-[380px] shrink-0 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 text-white flex flex-col gap-4 shadow-2xl max-h-[82vh] overflow-y-auto"
          >
            {/* Header info */}
            <div>
              <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                {photo.category} Memory
              </span>
              <h2 className="text-xl font-bold mt-1 leading-snug">{photo.title}</h2>
              {photo.description && (
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {photo.description}
                </p>
              )}
            </div>

            {/* Metadata Badges */}
            <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800/80">
              {photo.date && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-rose-400" />
                  <span>{photo.date}</span>
                </div>
              )}
              {photo.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-rose-400" />
                  <span>{photo.location}</span>
                </div>
              )}
            </div>

            {/* Tags */}
            {photo.tags && photo.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {photo.tags.map((tag) => (
                  <span key={tag} className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-medium border border-slate-700">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Action Buttons: Like, Favorite, Download */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
              <button
                id="lightbox-like-btn"
                onClick={(e) => handleLike(e)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-all shadow-lg active:scale-95 cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>{t.lightbox.like} ({photo.likes})</span>
              </button>

              <button
                id="lightbox-fav-btn"
                onClick={handleFavorite}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${
                  photo.isFavorite
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/50'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
                }`}
                title={photo.isFavorite ? 'Saved in favorites' : 'Add to favorites'}
              >
                <Heart className={`w-4 h-4 ${photo.isFavorite ? 'fill-current' : ''}`} />
              </button>

              <button
                id="lightbox-side-download-btn"
                onClick={handleDownload}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-white font-bold text-xs transition-all shadow-md active:scale-95 cursor-pointer"
                title="Download photo to device"
              >
                <Download className="w-4 h-4 text-rose-400" />
                <span>{t.lightbox.download}</span>
              </button>
            </div>

            {/* Voice-Over Memory Section */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-rose-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.lightbox.voiceMemory}
                  </h3>
                </div>
                {photo.audioNoteDuration !== undefined && photo.audioNoteDuration > 0 && (
                  <span className="text-[10px] text-slate-400 font-mono">
                    {formatAudioTime(photo.audioNoteDuration)}
                  </span>
                )}
              </div>

              {voiceNoteError && (
                <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-200 text-xs flex items-center justify-between">
                  <span>{voiceNoteError}</span>
                  <button
                    onClick={() => setVoiceNoteError(null)}
                    className="text-rose-400 hover:text-white ml-2 text-xs cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Recording state */}
              {isRecording ? (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-600/50 flex items-center justify-between gap-3 animate-pulse">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-rose-200">{t.lightbox.recording}</div>
                      <div className="text-[11px] font-mono text-rose-300">
                        {formatAudioTime(recordingSeconds)} / 1:00
                      </div>
                    </div>
                  </div>
                  <button
                    id="stop-voice-recording-btn"
                    onClick={stopRecording}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>{t.lightbox.stopSave}</span>
                  </button>
                </div>
              ) : photo.audioNoteUrl ? (
                /* Existing Recorded Voice Note Playback State */
                <div className="p-3 rounded-xl bg-slate-800/90 border border-purple-500/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <button
                      id="play-voice-note-btn"
                      onClick={handleTogglePlayVoiceNote}
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all shadow-md cursor-pointer ${
                        isPlayingVoiceNote
                          ? 'bg-purple-600 text-white animate-pulse'
                          : 'bg-rose-600 hover:bg-rose-500 text-white'
                      }`}
                      title={isPlayingVoiceNote ? 'Pause Voice Memory' : 'Play Voice Memory'}
                    >
                      {isPlayingVoiceNote ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                        <span>{t.lightbox.voiceAttached}</span>
                        {isPlayingVoiceNote && (
                          <span className="inline-flex gap-0.5 items-end h-3">
                            <span className="w-0.5 h-full bg-purple-400 animate-bounce" />
                            <span className="w-0.5 h-2/3 bg-purple-400 animate-bounce delay-75" />
                            <span className="w-0.5 h-4/5 bg-purple-400 animate-bounce delay-150" />
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {isPlayingVoiceNote ? 'Playing memory audio...' : 'Tap play to listen'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      id="rerecord-voice-note-btn"
                      onClick={startRecording}
                      className="p-2 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                      title={t.lightbox.recordNew}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id="delete-voice-note-btn"
                      onClick={handleDeleteVoiceNote}
                      className="p-2 rounded-lg bg-slate-700/60 hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 transition-all cursor-pointer"
                      title={t.lightbox.deleteVoice}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                /* No Voice Note Yet: Record Button */
                <button
                  id="record-voice-note-btn"
                  onClick={startRecording}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-rose-500/50 text-slate-200 hover:text-white font-semibold text-xs transition-all shadow-sm active:scale-95 cursor-pointer group"
                >
                  <div className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-400 group-hover:bg-rose-500 group-hover:text-white flex items-center justify-center transition-all">
                    <Mic className="w-3.5 h-3.5" />
                  </div>
                  <span>{t.lightbox.recordVoice}</span>
                </button>
              )}
            </div>

            {/* Comments Section */}
            <div className="pt-3 border-t border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-rose-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.lightbox.commentsTitle} ({comments.length})
                  </h3>
                </div>
              </div>

              {/* Comment List */}
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1 text-xs">
                {comments.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-800 text-center text-slate-400 text-xs">
                    {t.lightbox.noComments}
                  </div>
                ) : (
                  comments.map((comment) => (
                    <motion.div
                      key={comment.id}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/60 flex flex-col gap-1.5 group relative"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-rose-500 to-amber-500 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0">
                            {comment.author.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-slate-200 text-xs">{comment.author}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {formatCommentTime(comment.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            title="Delete comment"
                            className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-700 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-slate-300 leading-relaxed text-xs pl-7">
                        {comment.text}
                      </p>
                    </motion.div>
                  ))
                )}
              </div>

              {/* Add Comment Form */}
              <form onSubmit={handleCommentSubmit} className="space-y-2 pt-1">
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Your name (e.g. Alex, Mom, Aunt Sarah)"
                    className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 bg-slate-800/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-rose-500 transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim()}
                    className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Post</span>
                  </button>
                </div>
              </form>
            </div>

          </motion.div>

        </div>
      </motion.div>
    </AnimatePresence>
  );
};

