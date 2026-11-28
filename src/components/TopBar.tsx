import React from 'react';
import { Sparkles } from 'lucide-react';

interface TopBarProps {
  onGenerateClick: () => void;
  canGenerate: boolean;
  isExporting: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  onGenerateClick,
  canGenerate,
  isExporting,
}) => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Brand Wordmark matching MK Olympiades */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0052CC] rounded-lg"
        >
          <span className="inline-flex items-center justify-center bg-[#0052CC] text-white font-extrabold text-xs sm:text-sm tracking-tight px-2 sm:px-2.5 py-1 rounded-md shadow-xs">
            MK
          </span>
          <span className="text-base sm:text-lg font-bold tracking-tight text-[#0F2942]">
            MK Olympiades
          </span>
        </a>

        {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => scrollTo('apercu-studio')}
            className="hover:text-[#0F2942] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Aperçu Studio
          </button>
          <button
            type="button"
            onClick={() => scrollTo('medias-cooperation')}
            className="hover:text-[#0F2942] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vidéo & Coopération
          </button>
          <button
            type="button"
            onClick={() => scrollTo('configuration-studio')}
            className="hover:text-[#0F2942] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Style & Crédits
          </button>
          <button
            type="button"
            onClick={() => scrollTo('export-video')}
            className="hover:text-[#0F2942] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export HD
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onGenerateClick}
            disabled={isExporting}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0052CC] ${
              isExporting
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : canGenerate
                ? 'bg-[#0052CC] text-white hover:bg-[#0043A8]'
                : 'bg-[#0052CC]/90 text-white hover:bg-[#0052CC]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{isExporting ? 'En cours...' : 'Générer'}</span>
            <span className="hidden sm:inline">
              {isExporting ? 'Génération...' : 'Générer la vidéo'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
