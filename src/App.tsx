import { useEffect, useRef, useState } from 'react';
import { ConfigurationCard } from './components/ConfigurationCard';
import { ExportCard } from './components/ExportCard';
import { MediaInputsCard } from './components/MediaInputsCard';
import { StudioPreview } from './components/StudioPreview';
import { TopBar } from './components/TopBar';
import {
  CooperationPhoto,
  DEFAULT_STUDIO_CONFIG,
  ExportState,
  StudioConfig,
  VideoSource,
} from './types/studio';
import { exportBrandedVideo } from './utils/videoExporter';

const INITIAL_EXPORT_STATE: ExportState = {
  status: 'idle',
  phase: 'intro',
  progress: 0,
  elapsedSec: 0,
  estimatedTotalSec: 0,
  downloadUrl: null,
  outputBlob: null,
  mimeType: '',
  fileExtension: 'mp4',
  outputSizeBytes: 0,
  errorMessage: null,
};

export default function App() {
  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const [coopPhotos, setCoopPhotos] = useState<CooperationPhoto[]>([]);
  const [config, setConfig] = useState<StudioConfig>(DEFAULT_STUDIO_CONFIG);
  const [exportState, setExportState] = useState<ExportState>(INITIAL_EXPORT_STATE);

  const abortRef = useRef<AbortController | null>(null);
  const videoUrlRef = useRef<string | null>(null);
  const exportUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
      if (exportUrlRef.current) URL.revokeObjectURL(exportUrlRef.current);
    };
  }, []);

  const handleVideoSelected = (video: VideoSource) => {
    if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    videoUrlRef.current = video.url;
    setVideoSource(video);
    handleResetExport();
  };

  const handleVideoCleared = () => {
    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current);
      videoUrlRef.current = null;
    }
    setVideoSource(null);
    handleResetExport();
  };

  const handleAddCoopPhotos = (newPhotos: CooperationPhoto[]) => {
    setCoopPhotos((prev) => [...prev, ...newPhotos].slice(0, 6));
    if (exportState.status === 'complete') {
      handleResetExport();
    }
  };

  const handleRemoveCoopPhoto = (id: string) => {
    setCoopPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });
    if (exportState.status === 'complete') {
      handleResetExport();
    }
  };

  const handleMoveCoopPhoto = (id: string, dir: -1 | 1) => {
    setCoopPhotos((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx === -1) return prev;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
  };

  const handleUpdateCoopLabel = (id: string, label: string) => {
    setCoopPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, label } : p))
    );
  };

  const handleConfigChange = (patch: Partial<StudioConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleResetExport = () => {
    if (exportUrlRef.current) {
      URL.revokeObjectURL(exportUrlRef.current);
      exportUrlRef.current = null;
    }
    setExportState(INITIAL_EXPORT_STATE);
  };

  const handleStartExport = async () => {
    if (!videoSource || coopPhotos.length === 0) {
      const targetEl = document.getElementById('medias-cooperation');
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    handleResetExport();
    const controller = new AbortController();
    abortRef.current = controller;

    setExportState({
      ...INITIAL_EXPORT_STATE,
      status: 'preparing',
      estimatedTotalSec: config.introDurationSec + videoSource.duration,
    });

    const exportEl = document.getElementById('export-video');
    exportEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    try {
      const result = await exportBrandedVideo(
        videoSource,
        coopPhotos,
        config,
        {
          onProgress: (info) => {
            setExportState((prev) => ({
              ...prev,
              status: 'rendering',
              phase: info.phase,
              progress: info.progress,
              elapsedSec: info.elapsedSec,
              estimatedTotalSec: info.estimatedTotalSec,
            }));
          },
        },
        controller.signal
      );

      exportUrlRef.current = result.url;
      setExportState({
        status: 'complete',
        phase: 'finalizing',
        progress: 100,
        elapsedSec: config.introDurationSec + videoSource.duration,
        estimatedTotalSec: config.introDurationSec + videoSource.duration,
        downloadUrl: result.url,
        outputBlob: result.blob,
        mimeType: result.mimeType,
        fileExtension: result.fileExtension,
        outputSizeBytes: result.blob.size,
        errorMessage: null,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setExportState(INITIAL_EXPORT_STATE);
        return;
      }
      setExportState({
        ...INITIAL_EXPORT_STATE,
        status: 'error',
        errorMessage:
          err instanceof Error
            ? err.message
            : 'Une erreur est survenue pendant la génération vidéo.',
      });
    } finally {
      abortRef.current = null;
    }
  };

  const handleCancelExport = () => {
    abortRef.current?.abort();
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const canGenerate = Boolean(videoSource && coopPhotos.length > 0);
  const isExporting =
    exportState.status === 'preparing' || exportState.status === 'rendering';

  return (
    <div id="top" className="min-h-screen w-full overflow-x-hidden flex flex-col bg-[#F4F7FA]">
      <TopBar
        onGenerateClick={handleStartExport}
        canGenerate={canGenerate}
        isExporting={isExporting}
      />

      {/* Mobile horizontal scrollable quick navigation strip (matches screenshot tabs) */}
      <div className="md:hidden bg-white border-b border-slate-200 px-3">
        <div className="flex items-center gap-5 overflow-x-auto py-2.5 text-xs font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => scrollToSection('apercu-studio')}
            className="whitespace-nowrap shrink-0 text-[#0052CC] cursor-pointer"
          >
            Aperçu Studio
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('medias-cooperation')}
            className="whitespace-nowrap shrink-0 hover:text-[#0F2942] cursor-pointer"
          >
            Vidéo & Coopération
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('configuration-studio')}
            className="whitespace-nowrap shrink-0 hover:text-[#0F2942] cursor-pointer"
          >
            Crédits & Ambiance
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('export-video')}
            className="whitespace-nowrap shrink-0 hover:text-[#0F2942] cursor-pointer"
          >
            Export & Téléchargement
          </button>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Academic Banner Card matching olympiade-3.vercel.app */}
        <section className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-4 sm:p-7">
          <div className="max-w-3xl">
            <h1 className="text-lg sm:text-2xl font-extrabold text-[#0F2942] tracking-tight text-balance">
              Studio Vidéo Officiel MK Olympiades
            </h1>
            <p className="text-xs sm:text-base text-slate-600 mt-1.5 leading-relaxed">
              Importez une vidéo depuis votre galerie et vos photos de coopération
              obligatoires pour générer automatiquement votre vidéo avec l’entrée
              animée <span className="font-semibold text-[#0F2942]">MK Olympiades présente · {config.presenterName}</span> et
              le branding <span className="font-semibold text-[#0052CC]">MK</span> en haut durant toute la diffusion.
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
              <span className="font-medium text-[#0F2942]">Esthétique Académique Épurée</span>
              <span aria-hidden="true">·</span>
              <span>Présentateur : {config.presenterName}</span>
              <span aria-hidden="true">·</span>
              <span>Coopération requise</span>
              <span aria-hidden="true">·</span>
              <span>Export Haute Qualité</span>
            </div>
          </div>
        </section>

        {/* Two-Zone Academic Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left / Primary Interactive Stage (7 cols) */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
            <StudioPreview
              videoSource={videoSource}
              coopPhotos={coopPhotos}
              config={config}
            />

            <ExportCard
              videoSource={videoSource}
              coopCount={coopPhotos.length}
              config={config}
              exportState={exportState}
              onStartExport={handleStartExport}
              onCancelExport={handleCancelExport}
              onResetExport={handleResetExport}
            />
          </div>

          {/* Right / Media & Configuration Deck (5 cols) */}
          <div className="lg:col-span-5 space-y-5 sm:space-y-6 min-w-0">
            <MediaInputsCard
              videoSource={videoSource}
              onVideoSelected={handleVideoSelected}
              onVideoCleared={handleVideoCleared}
              coopPhotos={coopPhotos}
              onAddCoopPhotos={handleAddCoopPhotos}
              onRemoveCoopPhoto={handleRemoveCoopPhoto}
              onMoveCoopPhoto={handleMoveCoopPhoto}
              onUpdateCoopLabel={handleUpdateCoopLabel}
            />

            <ConfigurationCard config={config} onChange={handleConfigChange} />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>MK Olympiades · Portail des Mathématiques Avancées</span>
          <span>Traitement vidéo local haute qualité · Med Rayen Bouazizi</span>
        </div>
      </footer>
    </div>
  );
}
