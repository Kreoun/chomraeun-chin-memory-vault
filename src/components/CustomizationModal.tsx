import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Settings, Upload, Image as ImageIcon, Check, RefreshCw, Palette, Sparkles, User, ShieldCheck, Download, FolderInput, Database, Sun, Moon } from 'lucide-react';
import { AccentColor, Album, Photo, SiteCustomization } from '../types';
import { saveImageToIndexedDB } from '../utils/storage';
import { THEMES } from '../utils/themes';

interface CustomizationModalProps {
  isOpen: boolean;
  customization: SiteCustomization;
  photos?: Photo[];
  albums?: Album[];
  onClose: () => void;
  onSaveCustomization: (updated: SiteCustomization) => void;
  onResetDefaults: () => void;
  onImportData?: (imported: { photos?: Photo[]; albums?: Album[]; customization?: SiteCustomization }) => void;
}

export const CustomizationModal: React.FC<CustomizationModalProps> = ({
  isOpen,
  customization,
  photos = [],
  albums = [],
  onClose,
  onSaveCustomization,
  onResetDefaults,
  onImportData,
}) => {
  const [siteTitle, setSiteTitle] = useState(customization.siteTitle);
  const [siteSubtitle, setSiteSubtitle] = useState(customization.siteSubtitle);
  const [profileName, setProfileName] = useState(customization.profileName);
  const [profileBio, setProfileBio] = useState(customization.profileBio);
  const [accentColor, setAccentColor] = useState<AccentColor>(customization.accentColor);
  const [showParticles, setShowParticles] = useState(customization.showParticles);

  // Images state
  const [logoUrl, setLogoUrl] = useState(customization.logoUrl);
  const [bgImageUrl, setBgImageUrl] = useState(customization.bgImageUrl);
  const [fgImageUrl, setFgImageUrl] = useState(customization.fgImageUrl);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(customization.profileAvatarUrl);

  // Import / Export state
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const fgInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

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

  // Keep active theme synced with Header quick switcher changes
  useEffect(() => {
    if (isOpen) {
      setAccentColor(customization.accentColor);
    }
  }, [isOpen, customization.accentColor]);

  if (!isOpen) return null;

  const handleExportData = () => {
    try {
      let customMilestones: unknown[] = [];
      let milestoneHearts: Record<string, number> = {};
      let customFamilyMembers: unknown[] = [];
      let familyHearts: Record<string, number> = {};
      let savedStories: unknown[] = [];
      try {
        const rawMs = localStorage.getItem('chomraeun_chin_milestones_v1');
        if (rawMs) customMilestones = JSON.parse(rawMs);
        const rawHearts = localStorage.getItem('chomraeun_chin_milestone_hearts_v1');
        if (rawHearts) milestoneHearts = JSON.parse(rawHearts);
        const rawFam = localStorage.getItem('chomraeun_chin_family_tree_v1');
        if (rawFam) customFamilyMembers = JSON.parse(rawFam);
        const rawFamHearts = localStorage.getItem('chomraeun_chin_family_hearts_v1');
        if (rawFamHearts) familyHearts = JSON.parse(rawFamHearts);
        const rawStories = localStorage.getItem('chomraeun_chin_saved_stories_v1');
        if (rawStories) savedStories = JSON.parse(rawStories);
      } catch {
        // ignore parse errors
      }

      const exportObject = {
        version: '2.2',
        exportedAt: new Date().toISOString(),
        customization: {
          siteTitle: siteTitle.trim() || 'The Memory Vault',
          siteSubtitle: siteSubtitle.trim() || 'Wedding, Wife, Son & Family Treasures',
          profileName: profileName.trim() || 'Family Showcase',
          profileBio: profileBio.trim(),
          accentColor,
          showParticles,
          logoUrl,
          bgImageUrl,
          fgImageUrl,
          profileAvatarUrl,
        },
        photos,
        albums,
        customMilestones,
        milestoneHearts,
        customFamilyMembers,
        familyHearts,
        savedStories,
      };

      const jsonString = JSON.stringify(exportObject, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `memory-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const msCount = Array.isArray(customMilestones) ? customMilestones.length : 0;
      const storyCount = Array.isArray(savedStories) ? savedStories.length : 0;
      setImportStatus({
        type: 'success',
        message: `Exported backup with ${photos.length} photos, ${albums.length} albums, ${msCount} custom milestones, and ${storyCount} saved stories.`,
      });
    } catch (err: any) {
      setImportStatus({
        type: 'error',
        message: `Export failed: ${err.message || 'Unknown error'}`,
      });
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);

        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid JSON file structure.');
        }

        if (!parsed.photos && !parsed.albums && !parsed.customization) {
          throw new Error('JSON file does not contain valid Memory Vault backup data.');
        }

        // Update local form inputs if customization exists
        if (parsed.customization) {
          if (parsed.customization.siteTitle) setSiteTitle(parsed.customization.siteTitle);
          if (parsed.customization.siteSubtitle) setSiteSubtitle(parsed.customization.siteSubtitle);
          if (parsed.customization.profileName) setProfileName(parsed.customization.profileName);
          if (parsed.customization.profileBio) setProfileBio(parsed.customization.profileBio);
          if (parsed.customization.accentColor) setAccentColor(parsed.customization.accentColor);
          if (typeof parsed.customization.showParticles === 'boolean') {
            setShowParticles(parsed.customization.showParticles);
          }
          if (parsed.customization.logoUrl) setLogoUrl(parsed.customization.logoUrl);
          if (parsed.customization.bgImageUrl) setBgImageUrl(parsed.customization.bgImageUrl);
          if (parsed.customization.fgImageUrl) setFgImageUrl(parsed.customization.fgImageUrl);
          if (parsed.customization.profileAvatarUrl) setProfileAvatarUrl(parsed.customization.profileAvatarUrl);
        }

        // Restore custom relationship milestones & heart counts when present
        let restoredMsCount = 0;
        if (Array.isArray(parsed.customMilestones)) {
          localStorage.setItem('chomraeun_chin_milestones_v1', JSON.stringify(parsed.customMilestones));
          restoredMsCount = parsed.customMilestones.length;
        }
        if (parsed.milestoneHearts && typeof parsed.milestoneHearts === 'object') {
          localStorage.setItem('chomraeun_chin_milestone_hearts_v1', JSON.stringify(parsed.milestoneHearts));
        }
        if (Array.isArray(parsed.customFamilyMembers)) {
          localStorage.setItem('chomraeun_chin_family_tree_v1', JSON.stringify(parsed.customFamilyMembers));
        }
        if (parsed.familyHearts && typeof parsed.familyHearts === 'object') {
          localStorage.setItem('chomraeun_chin_family_hearts_v1', JSON.stringify(parsed.familyHearts));
        }
        let restoredStoryCount = 0;
        if (Array.isArray(parsed.savedStories)) {
          localStorage.setItem('chomraeun_chin_saved_stories_v1', JSON.stringify(parsed.savedStories));
          restoredStoryCount = parsed.savedStories.length;
        }

        if (onImportData) {
          onImportData({
            photos: parsed.photos,
            albums: parsed.albums,
            customization: parsed.customization,
          });
        }

        const photoCount = Array.isArray(parsed.photos) ? parsed.photos.length : 0;
        const albumCount = Array.isArray(parsed.albums) ? parsed.albums.length : 0;

        setImportStatus({
          type: 'success',
          message: `Restored ${photoCount} photos, ${albumCount} albums, ${restoredMsCount} custom milestones, ${restoredStoryCount} stories, and settings!`,
        });
      } catch (err: any) {
        setImportStatus({
          type: 'error',
          message: `Import failed: ${err.message || 'Invalid backup file'}`,
        });
      } finally {
        if (e.target) e.target.value = '';
      }
    };

    reader.readAsText(file);
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void,
    keyPrefix: string
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const dataUrl = reader.result as string;
        try {
          const key = `${keyPrefix}-${Date.now()}`;
          await saveImageToIndexedDB(key, dataUrl);
          setter(dataUrl);
        } catch {
          setter(dataUrl);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: SiteCustomization = {
      ...customization,
      siteTitle: siteTitle.trim() || 'The Memory Vault',
      siteSubtitle: siteSubtitle.trim() || 'Wedding, Wife, Son & Family Treasures',
      profileName: profileName.trim() || 'Family Showcase',
      profileBio: profileBio.trim(),
      accentColor,
      showParticles,
      logoUrl,
      bgImageUrl,
      fgImageUrl,
      profileAvatarUrl,
    };
    onSaveCustomization(updated);
    onClose();
  };

  const lightThemes = THEMES.filter((theme) => theme.mode === 'light');
  const darkThemes = THEMES.filter((theme) => theme.mode === 'dark');

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Site Branding & Media Uploads
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Upload logo, hero background, foreground frame, profile avatar, and theme colors
                </p>
              </div>
            </div>
            <button
              id="close-customize-modal-btn"
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSave} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
            
            {/* 1. Media Uploads Section */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-rose-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Upload className="w-4 h-4" /> Upload Custom Branding Media
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Upload Website Logo */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Site Logo</span>
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Upload
                    </button>
                  </div>
                  <input
                    type="file"
                    ref={logoInputRef}
                    onChange={(e) => handleFileUpload(e, setLogoUrl, 'logo')}
                    accept="image/*"
                    className="hidden"
                  />
                  <div className="h-20 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 flex items-center justify-center">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Site Logo" className="h-full object-contain p-2" />
                    ) : (
                      <span className="text-xs text-slate-500">No logo uploaded</span>
                    )}
                  </div>
                </div>

                {/* Upload Profile Avatar */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Profile Avatar</span>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Upload
                    </button>
                  </div>
                  <input
                    type="file"
                    ref={avatarInputRef}
                    onChange={(e) => handleFileUpload(e, setProfileAvatarUrl, 'avatar')}
                    accept="image/*"
                    className="hidden"
                  />
                  <div className="h-20 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 flex items-center justify-center">
                    {profileAvatarUrl ? (
                      <img src={profileAvatarUrl} alt="Avatar" className="w-16 h-16 rounded-full object-cover" />
                    ) : (
                      <span className="text-xs text-slate-500">No avatar uploaded</span>
                    )}
                  </div>
                </div>

                {/* Upload Hero Background Image */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Hero Background</span>
                    <button
                      type="button"
                      onClick={() => bgInputRef.current?.click()}
                      className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Upload
                    </button>
                  </div>
                  <input
                    type="file"
                    ref={bgInputRef}
                    onChange={(e) => handleFileUpload(e, setBgImageUrl, 'bg')}
                    accept="image/*"
                    className="hidden"
                  />
                  <div className="h-20 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 relative">
                    {bgImageUrl ? (
                      <img src={bgImageUrl} alt="Background" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-slate-500 flex items-center justify-center h-full">No background</span>
                    )}
                  </div>
                </div>

                {/* Upload Hero Foreground Image / Frame */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Hero Foreground Frame</span>
                    <button
                      type="button"
                      onClick={() => fgInputRef.current?.click()}
                      className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Upload
                    </button>
                  </div>
                  <input
                    type="file"
                    ref={fgInputRef}
                    onChange={(e) => handleFileUpload(e, setFgImageUrl, 'fg')}
                    accept="image/*"
                    className="hidden"
                  />
                  <div className="h-20 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 relative">
                    {fgImageUrl ? (
                      <img src={fgImageUrl} alt="Foreground" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-slate-500 flex items-center justify-center h-full">No foreground</span>
                    )}
                  </div>
                </div>

              </div>
            </div>

            {/* 2. Text Information */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-rose-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                <User className="w-4 h-4" /> Profile & Website Titles
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Website Main Title
                  </label>
                  <input
                    type="text"
                    value={siteTitle}
                    onChange={(e) => setSiteTitle(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Profile Name
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Subtitle / Tagline
                  </label>
                  <input
                    type="text"
                    value={siteSubtitle}
                    onChange={(e) => setSiteSubtitle(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                    Profile Story / Bio
                  </label>
                  <textarea
                    rows={2}
                    value={profileBio}
                    onChange={(e) => setProfileBio(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 3. Theme Colors & Visual FX */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-rose-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Palette className="w-4 h-4" /> Color Palette & Particle Effects
              </h4>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    <span>Light Themes ({lightThemes.length})</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {lightThemes.map((theme) => {
                      const isActive = accentColor === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setAccentColor(theme.id)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                            isActive
                              ? 'ring-2 ring-slate-900 dark:ring-white border-transparent text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 shadow-sm'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center shadow-inner ring-1 ring-black/10"
                            style={{ background: theme.swatchGradient }}
                          >
                            {isActive && <Check className="w-2.5 h-2.5 text-white drop-shadow" />}
                          </span>
                          <span className="truncate">{theme.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Dark Themes ({darkThemes.length})</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {darkThemes.map((theme) => {
                      const isActive = accentColor === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setAccentColor(theme.id)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                            isActive
                              ? 'ring-2 ring-slate-900 dark:ring-white border-transparent text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 shadow-sm'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center shadow-inner ring-1 ring-white/20"
                            style={{ background: theme.swatchGradient }}
                          >
                            {isActive && <Check className="w-2.5 h-2.5 text-white drop-shadow" />}
                          </span>
                          <span className="truncate">{theme.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Background Sparkle & Floating Hearts Animation
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowParticles(!showParticles)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                    showParticles ? 'bg-rose-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                      showParticles ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* 4. Backup & Restore Vault Data */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-rose-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Database className="w-4 h-4" /> Backup & Restore Vault Data
              </h4>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Export or Import Backup
                  </h5>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Save all photos ({photos.length}), albums ({albums.length}), comments & site settings into a JSON backup file, or restore from an existing file.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  {/* Export Button */}
                  <button
                    type="button"
                    id="export-data-btn"
                    onClick={handleExportData}
                    className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-rose-400" />
                    <span>Export Data</span>
                  </button>

                  {/* Import Button */}
                  <button
                    type="button"
                    id="import-data-btn"
                    onClick={() => importInputRef.current?.click()}
                    className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <FolderInput className="w-3.5 h-3.5 text-indigo-200" />
                    <span>Import Data</span>
                  </button>

                  <input
                    type="file"
                    ref={importInputRef}
                    onChange={handleImportFile}
                    accept=".json,application/json"
                    className="hidden"
                  />
                </div>
              </div>

              {/* Status / Feedback Banner */}
              {importStatus && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
                    importStatus.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {importStatus.type === 'success' ? (
                      <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <X className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span>{importStatus.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImportStatus(null)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Reset site branding and sample photos back to defaults?')) {
                    onResetDefaults();
                    onClose();
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 font-semibold text-xs hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Branding Changes</span>
                </button>
              </div>
            </div>

          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
