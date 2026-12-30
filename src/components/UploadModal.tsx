import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, Image as ImageIcon, Sparkles, Check, Plus, Crop, ZoomIn, ZoomOut, Move, Target, RotateCcw, Sliders, Smile, Heart, Tag, Wand2 } from 'lucide-react';
import { Album, Photo, PhotoCategory } from '../types';
import { saveImageToIndexedDB } from '../utils/storage';

interface UploadModalProps {
  isOpen: boolean;
  albums: Album[];
  onClose: () => void;
  onAddPhoto: (photo: Photo) => void;
  initialDraft?: {
    title?: string;
    description?: string;
    category?: PhotoCategory;
    tags?: string[];
  } | null;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  albums,
  onClose,
  onAddPhoto,
  initialDraft,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PhotoCategory>('wedding');
  const [albumId, setAlbumId] = useState('album-wedding');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  
  // Image states
  const [rawImage, setRawImage] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState<string | null>(null);
  const [enhanceSuccess, setEnhanceSuccess] = useState(false);

  // Auto-Detect Mood AI states
  const [isDetectingMood, setIsDetectingMood] = useState(false);
  const [detectedMood, setDetectedMood] = useState<string | null>(null);
  const [moodDescription, setMoodDescription] = useState<string | null>(null);
  const [suggestedMoods, setSuggestedMoods] = useState<string[]>([]);
  const [moodError, setMoodError] = useState<string | null>(null);

  // Crop & Focal Point Tool States
  const [isCropping, setIsCropping] = useState(false);
  const [cropAspect, setCropAspect] = useState<'1:1' | '16:9' | '4:3' | '3:2' | 'original'>('16:9');
  const [zoom, setZoom] = useState(1.1);
  const [focalX, setFocalX] = useState(0); // -50 to 50
  const [focalY, setFocalY] = useState(0); // -50 to 50
  const [isCropped, setIsCropped] = useState(false);

  // Dragging state for interactive canvas focal point adjustment
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; initialFx: number; initialFy: number }>({
    x: 0,
    y: 0,
    initialFx: 0,
    initialFy: 0,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Keyboard shortcut listener for Esc key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isOpen && e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Apply Daily Memory Prompt draft when opening the modal with a prompt
  useEffect(() => {
    if (!isOpen || !initialDraft) return;
    if (initialDraft.title !== undefined) setTitle(initialDraft.title);
    if (initialDraft.description !== undefined) setDescription(initialDraft.description);
    if (initialDraft.category) {
      setCategory(initialDraft.category);
      const matchingAlbum = albums.find((a) => a.category === initialDraft.category);
      setAlbumId(matchingAlbum ? matchingAlbum.id : `album-${initialDraft.category}`);
    }
    if (initialDraft.tags && initialDraft.tags.length > 0) {
      setTagsInput(initialDraft.tags.join(', '));
    }
  }, [isOpen, initialDraft, albums]);

  // Render crop preview canvas whenever crop controls change
  useEffect(() => {
    if (!isCropping || !rawImage || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      let targetW = 600;
      let targetH = 400;

      if (cropAspect === '1:1') {
        targetW = 500;
        targetH = 500;
      } else if (cropAspect === '16:9') {
        targetW = 640;
        targetH = 360;
      } else if (cropAspect === '4:3') {
        targetW = 600;
        targetH = 450;
      } else if (cropAspect === '3:2') {
        targetW = 600;
        targetH = 400;
      } else if (cropAspect === 'original') {
        targetW = 600;
        targetH = Math.round(600 * (img.naturalHeight / (img.naturalWidth || 1)));
      }

      canvas.width = targetW;
      canvas.height = targetH;

      const imgAspect = img.naturalWidth / img.naturalHeight;
      const targetAspect = targetW / targetH;

      let drawW, drawH;
      if (imgAspect > targetAspect) {
        drawH = targetH * zoom;
        drawW = drawH * imgAspect;
      } else {
        drawW = targetW * zoom;
        drawH = drawW / imgAspect;
      }

      const maxOffsetX = Math.max(0, (drawW - targetW) / 2);
      const maxOffsetY = Math.max(0, (drawH - targetH) / 2);

      const offsetX = (targetW - drawW) / 2 - (focalX / 50) * maxOffsetX;
      const offsetY = (targetH - drawH) / 2 - (focalY / 50) * maxOffsetY;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // Draw rule of thirds grid overlay
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;

      // Vertical lines
      ctx.beginPath();
      ctx.moveTo(targetW / 3, 0);
      ctx.lineTo(targetW / 3, targetH);
      ctx.moveTo((2 * targetW) / 3, 0);
      ctx.lineTo((2 * targetW) / 3, targetH);
      // Horizontal lines
      ctx.moveTo(0, targetH / 3);
      ctx.lineTo(targetW, targetH / 3);
      ctx.moveTo(0, (2 * targetH) / 3);
      ctx.lineTo(targetW, (2 * targetH) / 3);
      ctx.stroke();

      // Draw focal point crosshair
      const centerX = targetW / 2 + (focalX / 50) * (targetW / 3);
      const centerY = targetH / 2 + (focalY / 50) * (targetH / 3);

      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
      ctx.fill();
    };
    img.src = rawImage;
  }, [isCropping, rawImage, cropAspect, zoom, focalX, focalY]);

  if (!isOpen) return null;

  const handleApplyCrop = () => {
    if (!rawImage || !canvasRef.current) return;
    const croppedDataUrl = canvasRef.current.toDataURL('image/jpeg', 0.92);
    setImagePreview(croppedDataUrl);
    setIsCropped(true);
    setIsCropping(false);
  };

  const handleResetCrop = () => {
    if (rawImage) {
      setImagePreview(rawImage);
      setZoom(1.1);
      setFocalX(0);
      setFocalY(0);
      setCropAspect('16:9');
      setIsCropped(false);
    }
  };

  // Canvas Drag Handlers for direct manipulation of focal point
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX,
      y: e.clientY,
      initialFx: focalX,
      initialFy: focalY,
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStart.x;
    const deltaY = e.clientY - dragStart.y;

    const newFx = Math.min(50, Math.max(-50, dragStart.initialFx - deltaX * 0.4));
    const newFy = Math.min(50, Math.max(-50, dragStart.initialFy - deltaY * 0.4));

    setFocalX(Math.round(newFx));
    setFocalY(Math.round(newFy));
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(false);
  };

  const handleAiEnhance = async () => {
    if (!imagePreview) return;
    setIsEnhancing(true);
    setEnhanceError(null);
    setEnhanceSuccess(false);

    try {
      const response = await fetch('/api/enhance-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: imagePreview }),
      });

      const resData = await response.json();

      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Failed to enhance photo with Gemini AI');
      }

      const { title: aiTitle, description: aiDesc, tags: aiTags, category: aiCat } = resData.data;

      if (aiTitle) setTitle(aiTitle);
      if (aiDesc) setDescription(aiDesc);
      if (aiTags && Array.isArray(aiTags)) setTagsInput(aiTags.join(', '));
      if (aiCat && ['wedding', 'wife', 'son', 'family', 'vacation', 'milestones'].includes(aiCat)) {
        setCategory(aiCat as PhotoCategory);
        const matchingAlbum = albums.find((a) => a.category === aiCat);
        if (matchingAlbum) setAlbumId(matchingAlbum.id);
      }

      setEnhanceSuccess(true);
    } catch (err: any) {
      console.error('AI enhancement failed:', err);
      setEnhanceError(err.message || 'Failed to analyze photo with Gemini AI.');
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleDetectMood = async () => {
    if (!imagePreview) return;
    setIsDetectingMood(true);
    setMoodError(null);

    try {
      const response = await fetch('/api/detect-mood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: imagePreview }),
      });

      const resData = await response.json();

      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Failed to detect mood with Gemini AI');
      }

      const { primaryMood, moodTag, moodDescription: desc, suggestedMoodTags } = resData.data;

      const formattedTag = moodTag
        ? moodTag.startsWith('#')
          ? moodTag
          : `#${moodTag}`
        : `#${primaryMood || 'joyful'}`;

      setDetectedMood(formattedTag);
      if (desc) setMoodDescription(desc);
      if (suggestedMoodTags && Array.isArray(suggestedMoodTags)) {
        setSuggestedMoods(suggestedMoodTags);
      }

      // Automatically append mood tag to metadata tagsInput
      setTagsInput((prev) => {
        const existing = prev
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        if (!existing.includes(formattedTag)) {
          return existing.length > 0 ? `${existing.join(', ')}, ${formattedTag}` : formattedTag;
        }
        return prev;
      });
    } catch (err: any) {
      console.error('Mood detection failed:', err);
      setMoodError(err.message || 'Failed to analyze photo mood with Gemini AI.');
    } finally {
      setIsDetectingMood(false);
    }
  };

  const handleToggleMoodTag = (tagToToggle: string) => {
    const cleanTag = tagToToggle.startsWith('#') ? tagToToggle : `#${tagToToggle}`;
    setTagsInput((prev) => {
      const existing = prev
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (existing.includes(cleanTag)) {
        return existing.filter((t) => t !== cleanTag).join(', ');
      } else {
        return existing.length > 0 ? `${existing.join(', ')}, ${cleanTag}` : cleanTag;
      }
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setRawImage(dataUrl);
        setImagePreview(dataUrl);
        setZoom(1.1);
        setFocalX(0);
        setFocalY(0);
        setCropAspect('16:9');
        setIsCropped(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setRawImage(dataUrl);
        setImagePreview(dataUrl);
        setZoom(1.1);
        setFocalX(0);
        setFocalY(0);
        setCropAspect('16:9');
        setIsCropped(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePreview) {
      alert('Please select or drag an image file to upload!');
      return;
    }
    if (!title.trim()) {
      alert('Please enter a title for this memory photo.');
      return;
    }

    setIsSubmitting(true);

    try {
      const id = `photo-user-${Date.now()}`;
      // Save large image to IndexedDB
      await saveImageToIndexedDB(id, imagePreview);

      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      let cleanMood = detectedMood ? detectedMood.replace(/^#/, '') : undefined;
      if (cleanMood) {
        cleanMood = cleanMood.charAt(0).toUpperCase() + cleanMood.slice(1);
      }

      const newPhoto: Photo = {
        id,
        url: imagePreview,
        title: title.trim(),
        description: description.trim(),
        category,
        albumId: albumId || `album-${category}`,
        date: date || new Date().toISOString().split('T')[0],
        location: location.trim(),
        tags: tags.length > 0 ? tags : [category, 'UserUpload'],
        mood: cleanMood,
        likes: 1,
        isFavorite: false,
        aspectRatio: 'landscape',
        uploadedAt: new Date().toISOString(),
      };

      onAddPhoto(newPhoto);
      setIsSubmitting(false);
      onClose();
    } catch (err) {
      console.error('Failed to upload photo:', err);
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Upload New Memory Photo</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Publish wedding, wife, son, family, or vacation photos
                </p>
              </div>
            </div>
            <button
              id="close-upload-modal-btn"
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            
            {/* File Drop Zone / Preview & Crop Editor */}
            {!isCropping ? (
              <div className="space-y-3">
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-3xl cursor-pointer transition-all ${
                    imagePreview
                      ? 'border-rose-500 bg-rose-50/10 dark:bg-rose-950/10'
                      : 'border-slate-300 dark:border-slate-700 hover:border-rose-400 bg-slate-50 dark:bg-slate-800/50'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />

                  {imagePreview ? (
                    <div className="relative w-full max-h-60 rounded-2xl overflow-hidden flex items-center justify-center bg-slate-950">
                      <img src={imagePreview} alt="Upload preview" className="w-full max-h-60 object-contain" />
                      <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                        <span className="px-4 py-2 rounded-full bg-white text-slate-900 text-xs font-bold shadow-lg">
                          Click to change image
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center mx-auto">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        Click or Drag & Drop photo here
                      </p>
                      <p className="text-xs text-slate-400">
                        Supports JPG, PNG, WEBP high quality family photos
                      </p>
                    </div>
                  )}
                </div>

                {/* Crop & Edit Controls Bar */}
                {imagePreview && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        id="open-crop-editor-btn"
                        onClick={() => setIsCropping(true)}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all"
                      >
                        <Crop className="w-4 h-4 text-rose-400" />
                        <span>Crop & Focal Point</span>
                      </button>

                      {isCropped && (
                        <button
                          type="button"
                          onClick={handleResetCrop}
                          className="px-3 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-rose-500 font-medium text-xs flex items-center gap-1.5 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Original</span>
                        </button>
                      )}
                    </div>

                    {isCropped ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Custom Focal Point Applied
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        Adjust framing & focal point for best display
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Crop & Focal Point Editor Tool View */
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 rounded-3xl bg-slate-900 border border-slate-800 text-white space-y-4 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Crop className="w-4 h-4 text-rose-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                      Crop & Adjust Focal Point
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full">
                    Drag photo or target crosshair to set focus
                  </span>
                </div>

                {/* Canvas Container with Rule of Thirds & Crosshair */}
                <div className="relative flex items-center justify-center bg-slate-950 rounded-2xl p-2 border border-slate-800 overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    onMouseDown={handleCanvasMouseDown}
                    onMouseMove={handleCanvasMouseMove}
                    onMouseUp={handleCanvasMouseUp}
                    onMouseLeave={handleCanvasMouseUp}
                    className="max-h-64 object-contain rounded-xl cursor-grab active:cursor-grabbing touch-none shadow-2xl"
                  />
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-md text-[10px] text-slate-300 border border-slate-700/80 pointer-events-none flex items-center gap-1.5">
                    <Move className="w-3 h-3 text-rose-400" />
                    <span>Drag photo canvas to pan focal point</span>
                  </div>
                </div>

                {/* Aspect Ratio Selector */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                    <Sliders className="w-3.5 h-3.5 text-rose-400" />
                    <span>Aspect Ratio Frame</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: '16:9', label: '16:9 Landscape' },
                        { id: '4:3', label: '4:3 Photo' },
                        { id: '1:1', label: '1:1 Square' },
                        { id: '3:2', label: '3:2 Classic' },
                        { id: 'original', label: 'Original' },
                      ] as const
                    ).map((ratio) => (
                      <button
                        key={ratio.id}
                        type="button"
                        onClick={() => setCropAspect(ratio.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          cropAspect === ratio.id
                            ? 'bg-rose-600 border-rose-500 text-white shadow-md'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        {ratio.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Zoom & Focal Sliders Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-800/80">
                  {/* Zoom Slider */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-300 font-medium">
                      <span className="flex items-center gap-1">
                        <ZoomIn className="w-3.5 h-3.5 text-rose-400" />
                        <span>Zoom Scale</span>
                      </span>
                      <span className="text-[11px] text-rose-400 font-bold">{Math.round(zoom * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="1.0"
                      max="2.5"
                      step="0.05"
                      value={zoom}
                      onChange={(e) => setZoom(parseFloat(e.target.value))}
                      className="w-full accent-rose-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Quick Center Button & Offsets */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-300 font-medium">
                      <span className="flex items-center gap-1">
                        <Target className="w-3.5 h-3.5 text-rose-400" />
                        <span>Focal Offset (X: {focalX}, Y: {focalY})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFocalX(0);
                          setFocalY(0);
                        }}
                        className="text-[10px] text-rose-400 hover:underline font-bold"
                      >
                        Center
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="range"
                        min="-50"
                        max="50"
                        value={focalX}
                        onChange={(e) => setFocalX(parseInt(e.target.value, 10))}
                        className="w-full accent-rose-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
                        title="Horizontal focal pan"
                      />
                      <input
                        type="range"
                        min="-50"
                        max="50"
                        value={focalY}
                        onChange={(e) => setFocalY(parseInt(e.target.value, 10))}
                        className="w-full accent-rose-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
                        title="Vertical focal pan"
                      />
                    </div>
                  </div>
                </div>

                {/* Crop Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsCropping(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    id="apply-crop-btn"
                    onClick={handleApplyCrop}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-600/30 transition-all"
                  >
                    <Check className="w-4 h-4" />
                    <span>Apply Crop & Focal Point</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* AI Enhance & Mood Detection Banner */}
            {imagePreview && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-gradient-to-r from-rose-500/10 via-purple-500/10 to-amber-500/10 border border-rose-500/30 space-y-3 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-gradient-to-tr from-rose-600 via-purple-600 to-amber-500 text-white shadow-md shadow-rose-500/30 shrink-0">
                      <Sparkles className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>Gemini AI Photo Intelligence</span>
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] uppercase font-extrabold tracking-wider">
                          Smart AI
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Auto-generate caption story, title, category & detect photo atmosphere mood
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    {/* Auto-Detect Mood Button */}
                    <button
                      type="button"
                      id="auto-detect-mood-btn"
                      onClick={handleDetectMood}
                      disabled={isDetectingMood}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer shrink-0"
                    >
                      {isDetectingMood ? (
                        <>
                          <Smile className="w-4 h-4 animate-spin" />
                          <span>Detecting Mood...</span>
                        </>
                      ) : (
                        <>
                          <Smile className="w-4 h-4" />
                          <span>Auto-Detect Mood</span>
                        </>
                      )}
                    </button>

                    {/* AI Enhance Button */}
                    <button
                      type="button"
                      id="ai-enhance-btn"
                      onClick={handleAiEnhance}
                      disabled={isEnhancing}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-rose-600/30 transition-all cursor-pointer shrink-0"
                    >
                      {isEnhancing ? (
                        <>
                          <Wand2 className="w-4 h-4 animate-spin" />
                          <span>Enhancing...</span>
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-4 h-4" />
                          <span>AI Enhance</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Detected Mood Display Badge */}
                {detectedMood && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-white space-y-1.5 shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Smile className="w-4 h-4 text-rose-400 shrink-0" />
                        <span className="text-xs font-bold text-slate-300">Detected Mood:</span>
                        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white font-extrabold text-xs shadow-sm flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          <span>{detectedMood}</span>
                        </span>
                      </div>
                      <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950/80 border border-emerald-800 px-2 py-0.5 rounded-full">
                        Assigned to Photo Tags
                      </span>
                    </div>

                    {moodDescription && (
                      <p className="text-[11px] text-slate-300 italic pl-6">
                        "{moodDescription}"
                      </p>
                    )}

                    {suggestedMoods.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 pl-6">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">Quick Mood Tags:</span>
                        {suggestedMoods.map((sm) => (
                          <button
                            key={sm}
                            type="button"
                            onClick={() => handleToggleMoodTag(sm)}
                            className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white text-[11px] font-bold border border-slate-700 transition-colors cursor-pointer"
                          >
                            {sm}
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </motion.div>
            )}

            {/* AI Success Banner */}
            {enhanceSuccess && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2 font-medium"
              >
                <Check className="w-4 h-4 shrink-0 text-emerald-500" />
                <span>Memory enhanced! Title, caption, tags & category auto-populated using Gemini AI.</span>
              </motion.div>
            )}

            {/* AI Error / Mood Error Banner */}
            {(enhanceError || moodError) && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2 font-medium"
              >
                <span>{enhanceError || moodError}</span>
                <button
                  type="button"
                  onClick={() => {
                    setEnhanceError(null);
                    setMoodError(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Photo Title */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Memory Title *
                </label>
                <input
                  id="upload-title-input"
                  type="text"
                  required
                  placeholder="e.g. Cutting the Cake at Sunset"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Category *
                </label>
                <select
                  id="upload-category-select"
                  value={category}
                  onChange={(e) => {
                    const cat = e.target.value as PhotoCategory;
                    setCategory(cat);
                    const matchingAlbum = albums.find((a) => a.category === cat);
                    if (matchingAlbum) setAlbumId(matchingAlbum.id);
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none cursor-pointer"
                >
                  <option value="wedding">💍 Wedding</option>
                  <option value="wife">💖 My Wife</option>
                  <option value="son">🧸 Our Son</option>
                  <option value="family">🏡 Family</option>
                  <option value="vacation">🏖️ Vacation</option>
                  <option value="milestones">🌟 Milestones</option>
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Date
                </label>
                <input
                  id="upload-date-input"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              {/* Location */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Location
                </label>
                <input
                  id="upload-location-input"
                  type="text"
                  placeholder="e.g. Napa Valley, CA or Beach Resort"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              {/* Description */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Memory Story / Caption
                </label>
                <textarea
                  id="upload-description-input"
                  rows={2}
                  placeholder="Tell the story behind this special moment..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              {/* Tags */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Tags (separated by comma)
                  </label>
                  {imagePreview && (
                    <button
                      type="button"
                      onClick={handleDetectMood}
                      disabled={isDetectingMood}
                      className="text-xs text-rose-500 hover:text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Smile className="w-3.5 h-3.5" />
                      <span>{isDetectingMood ? 'Detecting...' : 'Auto-Detect Mood'}</span>
                    </button>
                  )}
                </div>
                <input
                  id="upload-tags-input"
                  type="text"
                  placeholder="e.g. Wedding, Vows, Sunset, #joyful"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                id="cancel-upload-btn"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="submit-upload-btn"
                disabled={isSubmitting || !imagePreview}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all"
              >
                {isSubmitting ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Publish Memory Photo</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
