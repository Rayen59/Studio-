import React, { useState } from 'react';
import { SlidersHorizontal, Type } from 'lucide-react';
import { ExportQuality, StudioConfig, VideoAmbiance } from '../types/studio';

interface ConfigurationCardProps {
  config: StudioConfig;
  onChange: (patch: Partial<StudioConfig>) => void;
}

const THEMES_PRESETS = [
  'Théorie des Nombres',
  'Géométrie',
  'Combinatoire',
  'Inégalités',
  'Équations Fonctionnelles',
];

export const ConfigurationCard: React.FC<ConfigurationCardProps> = ({
  config,
  onChange,
}) => {
  const [activeTab, setActiveTab] = useState<'credits' | 'ambiance'>('credits');

  return (
    <section
      id="configuration-studio"
      className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden"
    >
      {/* Clean Segmented Header Tabs matching screenshot */}
      <div className="px-5 sm:px-6 pt-4 border-b border-slate-200 flex items-center gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('credits')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'credits'
              ? 'border-[#0052CC] text-[#0052CC]'
              : 'border-transparent text-slate-500 hover:text-[#0F2942]'
          }`}
        >
          <Type className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Crédits & Entrée MK</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ambiance')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'ambiance'
              ? 'border-[#0052CC] text-[#0052CC]'
              : 'border-transparent text-slate-500 hover:text-[#0F2942]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Ambiance & Qualité</span>
        </button>
      </div>

      <div className="p-5 sm:p-6">
        {activeTab === 'credits' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="channel-name"
                  className="block text-xs font-semibold text-[#0F2942] mb-1.5"
                >
                  Nom de la chaîne
                </label>
                <input
                  id="channel-name"
                  type="text"
                  value={config.channelName}
                  onChange={(e) => onChange({ channelName: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-[#0F2942] focus:outline-none focus:border-[#0052CC]"
                />
              </div>

              <div>
                <label
                  htmlFor="presenter-name"
                  className="block text-xs font-semibold text-[#0F2942] mb-1.5"
                >
                  Présentateur (sous le titre)
                </label>
                <input
                  id="presenter-name"
                  type="text"
                  value={config.presenterName}
                  onChange={(e) => onChange({ presenterName: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-[#0F2942] focus:outline-none focus:border-[#0052CC]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="presente-text"
                  className="block text-xs font-semibold text-[#0F2942] mb-1.5"
                >
                  Mention d’ouverture
                </label>
                <input
                  id="presente-text"
                  type="text"
                  value={config.presenteText}
                  onChange={(e) => onChange({ presenteText: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-[#0F2942] focus:outline-none focus:border-[#0052CC]"
                />
              </div>

              <div>
                <label
                  htmlFor="coop-label"
                  className="block text-xs font-semibold text-[#0F2942] mb-1.5"
                >
                  Titre de coopération
                </label>
                <input
                  id="coop-label"
                  type="text"
                  value={config.cooperationLabel}
                  onChange={(e) => onChange({ cooperationLabel: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-[#0F2942] focus:outline-none focus:border-[#0052CC]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2942] mb-2">
                Thématique Olympiade
              </label>
              <div className="flex items-center sm:flex-wrap gap-1.5 mb-2.5 overflow-x-auto pb-1">
                {THEMES_PRESETS.map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => onChange({ problemTag: theme })}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      config.problemTag === theme
                        ? 'bg-[#0052CC] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0F2942]'
                    }`}
                  >
                    {theme}
                  </button>
                ))}
              </div>
              <input
                type="text"
                aria-label="Sous-titre ou intitulé du problème"
                value={config.topicTitle}
                onChange={(e) => onChange({ topicTitle: e.target.value })}
                placeholder="Ex : Fraction irréductible · Problème N° 1"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#0052CC]"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Ambiance selector */}
            <div>
              <span className="block text-xs font-semibold text-[#0F2942] mb-2">
                Ambiance visuelle de la vidéo
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: 'academic_clean',
                      title: 'Académique Épuré',
                      desc: 'Logo MK en haut + cadre sobre',
                    },
                    {
                      id: 'board_clarity',
                      title: 'Contraste Tableau',
                      desc: 'Netteté écriture + logo MK',
                    },
                    {
                      id: 'original_branded',
                      title: 'Original + MK',
                      desc: 'Image brute + barre MK',
                    },
                  ] as { id: VideoAmbiance; title: string; desc: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChange({ videoAmbiance: item.id })}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      config.videoAmbiance === item.id
                        ? 'border-[#0052CC] bg-[#F0F6FF]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold ${
                        config.videoAmbiance === item.id
                          ? 'text-[#0052CC]'
                          : 'text-[#0F2942]'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Quality & FPS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#0F2942] mb-2">
                  Résolution d’export
                </span>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: '1080p', label: '1080p HD' },
                      { id: 'native', label: 'Native Max' },
                      { id: '720p', label: '720p' },
                    ] as { id: ExportQuality; label: string }[]
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onChange({ exportQuality: q.id })}
                      className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        config.exportQuality === q.id
                          ? 'bg-white text-[#0052CC] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F2942]'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#0F2942] mb-2">
                  Fluidité vidéo
                </span>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {([30, 60] as const).map((fps) => (
                    <button
                      key={fps}
                      type="button"
                      onClick={() => onChange({ exportFps: fps })}
                      className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer font-mono-num whitespace-nowrap ${
                        config.exportFps === fps
                          ? 'bg-white text-[#0052CC] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F2942]'
                      }`}
                    >
                      {fps} ips
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Intro Duration Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label
                  htmlFor="intro-dur"
                  className="font-semibold text-[#0F2942]"
                >
                  Durée de l’animation d’entrée
                </label>
                <span className="font-mono-num font-semibold text-[#0052CC]">
                  {config.introDurationSec.toFixed(1)} s
                </span>
              </div>
              <input
                id="intro-dur"
                type="range"
                min={4.0}
                max={6.5}
                step={0.5}
                value={config.introDurationSec}
                onChange={(e) =>
                  onChange({ introDurationSec: parseFloat(e.target.value) })
                }
                className="mk-slider w-full"
              />
            </div>

            {/* Checkboxes */}
            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0F2942] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includeIntroAudio}
                  onChange={(e) => onChange({ includeIntroAudio: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-[#0052CC] focus:ring-[#0052CC]"
                />
                <span>Son harmonique académique pendant l’entrée MK</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0F2942] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showBottomMonogram}
                  onChange={(e) => onChange({ showBottomMonogram: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-[#0052CC] focus:ring-[#0052CC]"
                />
                <span>Afficher aussi le monogramme MK discret en bas à droite</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
