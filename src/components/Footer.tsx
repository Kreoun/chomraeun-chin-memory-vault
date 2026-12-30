import React from 'react';
import { Heart, Camera, ArrowUp } from 'lucide-react';
import { FilterState, SiteCustomization } from '../types';
import { Language, TRANSLATIONS } from '../utils/translations';

interface FooterProps {
  customization: SiteCustomization;
  totalPhotosCount: number;
  setFilter: React.Dispatch<React.SetStateAction<FilterState>>;
  language: Language;
}

export const Footer: React.FC<FooterProps> = ({ customization, totalPhotosCount, setFilter, language }) => {
  const t = TRANSLATIONS[language];
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="main-footer" className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 transition-colors mt-16 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center justify-between">
          
          {/* Logo & Tagline */}
          <div className="md:col-span-6 space-y-2">
            <div className="flex items-center gap-3">
              {customization.logoUrl ? (
                <img src={customization.logoUrl} alt="Logo" className="w-9 h-9 rounded-xl object-cover" />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold">
                  <Camera className="w-5 h-5" />
                </div>
              )}
              <span className="font-bold text-xl text-slate-900 dark:text-white">
                {language === 'km' && customization.siteTitle === TRANSLATIONS.en.siteDefaultTitle
                  ? TRANSLATIONS.km.siteDefaultTitle
                  : customization.siteTitle}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
              {language === 'km' && customization.profileBio === TRANSLATIONS.en.siteDefaultBio
                ? TRANSLATIONS.km.siteDefaultBio
                : customization.profileBio}
            </p>
          </div>

          {/* Quick Category Links */}
          <div className="md:col-span-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <button
              onClick={() => { setFilter(prev => ({ ...prev, category: 'wedding', viewMode: 'masonry' })); scrollToTop(); }}
              className="hover:text-rose-500 transition-colors"
            >
              💍 {t.categories.wedding}
            </button>
            <span>•</span>
            <button
              onClick={() => { setFilter(prev => ({ ...prev, category: 'wife', viewMode: 'masonry' })); scrollToTop(); }}
              className="hover:text-rose-500 transition-colors"
            >
              💖 {t.categories.wife}
            </button>
            <span>•</span>
            <button
              onClick={() => { setFilter(prev => ({ ...prev, category: 'son', viewMode: 'masonry' })); scrollToTop(); }}
              className="hover:text-rose-500 transition-colors"
            >
              🧸 {t.categories.son}
            </button>
            <span>•</span>
            <button
              onClick={() => { setFilter(prev => ({ ...prev, category: 'family', viewMode: 'masonry' })); scrollToTop(); }}
              className="hover:text-rose-500 transition-colors"
            >
              🏡 {t.categories.family}
            </button>
          </div>

          {/* Scroll to top */}
          <div className="md:col-span-2 flex justify-end">
            <button
              id="scroll-to-top-btn"
              onClick={scrollToTop}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 transition-all shadow-sm cursor-pointer"
            >
              <span>{t.footer.backToTop}</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>

        {/* Copyright */}
        <div className="pt-6 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <p>© {new Date().getFullYear()} {customization.profileName}. {t.footer.copyright}</p>
          <div className="flex items-center gap-1">
            <span>{t.footer.preserving} {totalPhotosCount} {t.footer.specialMoments}</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" />
          </div>
        </div>

      </div>
    </footer>
  );
};
