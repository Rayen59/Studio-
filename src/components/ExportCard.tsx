import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  RotateCcw,
  Share2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ExportState, StudioConfig, VideoSource } from '../types/studio';

interface ExportCardProps {
  videoSource: VideoSource | null;
  coopCount: number;
  config: StudioConfig;
  exportState: ExportState;
  onStartExport: () => void;
  onCancelExport: () => void;
  onResetExport: () => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const ExportCard: React.FC<ExportCardProps> = ({
  videoSource,
  coopCount,
  config,
  exportState,
  onStartExport,
  onCancelExport,
  onResetExport,
}) => {
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const hasVideo = Boolean(videoSource);
  const hasCoop = coopCount > 0;
  const canExport = hasVideo && hasCoop;
  const isBusy = exportState.status === 'preparing' || exportState.status === 'rendering';

  const sanitizedPresenter = (config.presenterName || 'Med_Rayen_Bouazizi')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_');
  const ext = exportState.fileExtension || 'mp4';
  const downloadFilename = `MK_Olympiades_${sanitizedPresenter}.${ext}`;

  const phaseLabel =
    exportState.phase === 'intro'
      ? 'Phase 1/3 · Rendu de l’animation d’entrée MK Olympiades'
      : exportState.phase === 'video'
      ? 'Phase 2/3 · Incrustation du logo MK en haut & montage vidéo'
      : 'Phase 3/3 · Finalisation du fichier haute qualité';

  const triggerDownload = () => {
    if (!exportState.downloadUrl && !exportState.outputBlob) return;
    setDownloadNotice(null);

    const url =
      exportState.downloadUrl ||
      (exportState.outputBlob ? URL.createObjectURL(exportState.outputBlob) : '');

    if (!url) return;

    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFilename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1000);

    setDownloadNotice(
      'Téléchargement lancé. Sur téléphone, vérifiez vos Téléchargements ou utilisez « Enregistrer / Partager ».'
    );
  };

  const canWebShareFiles = (() => {
    if (!exportState.outputBlob || typeof navigator === 'undefined' || !navigator.share) {
      return false;
    }
    try {
      const file = new File([exportState.outputBlob], downloadFilename, {
        type: exportState.mimeType || 'video/mp4',
      });
      return Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
    } catch {
      return false;
    }
  })();

  const handleMobileShareSave = async () => {
    if (!exportState.outputBlob || !navigator.share) return;
    setDownloadNotice(null);
    try {
      const file = new File([exportState.outputBlob], downloadFilename, {
        type: exportState.mimeType || 'video/mp4',
      });
      await navigator.share({
        files: [file],
        title: `${config.channelName} · ${config.presenterName}`,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      triggerDownload();
    }
  };

  return (
    <section
      id="export-video"
      className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-5 min-w-0"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-[#0F2942]">
            Exportation & Téléchargement Haute Qualité
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Assemble automatiquement l’entrée animée MK, les photos de coopération et votre vidéo avec le logo MK en haut.
          </p>
        </div>

        <div className="text-xs font-mono-num text-slate-500 shrink-0">
          {config.exportQuality === 'native'
            ? 'Qualité Native Max'
            : config.exportQuality === '1080p'
            ? '1080p HD · 10 Mbps'
            : '720p · 5.5 Mbps'}
        </div>
      </div>

      {/* Readiness checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          className={`min-w-0 rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm ${
            hasVideo
              ? 'border-emerald-200 bg-emerald-50/50 text-[#0F2942]'
              : 'border-slate-200 bg-[#F8FAFC] text-slate-600'
          }`}
        >
          {hasVideo ? (
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          )}
          <span className="font-medium truncate">
            {hasVideo ? `Vidéo prête (${videoSource?.name})` : '1. Vidéo depuis la galerie requise'}
          </span>
        </div>

        <div
          className={`min-w-0 rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm ${
            hasCoop
              ? 'border-emerald-200 bg-emerald-50/50 text-[#0F2942]'
              : 'border-amber-200 bg-amber-50/60 text-amber-900'
          }`}
        >
          {hasCoop ? (
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          )}
          <span className="font-medium truncate">
            {hasCoop
              ? `${coopCount} photo(s) de coopération prête(s)`
              : '2. Photo(s) de coopération obligatoire(s)'}
          </span>
        </div>
      </div>

      {/* Idle or Error state action */}
      {exportState.status === 'idle' || exportState.status === 'error' ? (
        <div className="space-y-3">
          {exportState.status === 'error' && exportState.errorMessage && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-red-800">
              <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{exportState.errorMessage}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!canExport}
            onClick={onStartExport}
            className={`w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl text-sm sm:text-base font-bold transition-colors ${
              canExport
                ? 'bg-[#0052CC] hover:bg-[#0043A8] text-white cursor-pointer shadow-xs'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {canExport
                ? 'Transformer & Générer la Vidéo HD'
                : 'Ajoutez une vidéo et une photo de coopération'}
            </span>
          </button>
        </div>
      ) : null}

      {/* Preparing / Rendering Progress */}
      {isBusy && (
        <div className="bg-[#F0F6FF] border border-[#DCE8F8] rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-sm font-bold text-[#0F2942] min-w-0">
              <Loader2 className="w-4 h-4 text-[#0052CC] animate-spin shrink-0" aria-hidden="true" />
              <span className="truncate">{phaseLabel}</span>
            </div>
            <span className="text-sm font-bold font-mono-num text-[#0052CC] shrink-0">
              {Math.round(exportState.progress)}%
            </span>
          </div>

          <div className="h-2.5 bg-white border border-[#DCE8F8] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0052CC] transition-[width] duration-150"
              style={{ width: `${Math.min(100, Math.max(2, exportState.progress))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-mono-num">
              {formatSec(exportState.elapsedSec)} / {formatSec(exportState.estimatedTotalSec)}
            </span>
            <button
              type="button"
              onClick={onCancelExport}
              className="font-semibold text-slate-600 hover:text-red-600 transition-colors cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {/* Complete State: Final Player & Download */}
      {exportState.status === 'complete' && exportState.downloadUrl && (
        <div className="space-y-4 pt-1">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0" aria-hidden="true" />
              <span>Vidéo MK Olympiades générée avec succès</span>
            </div>
            <span className="text-xs font-mono-num text-emerald-800">
              {ext.toUpperCase()} · {formatSize(exportState.outputSizeBytes)}
            </span>
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
            <video
              src={exportState.downloadUrl}
              controls
              playsInline
              className="w-full max-h-[420px] mx-auto block"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={triggerDownload}
              className="flex-1 inline-flex items-center justify-center gap-2.5 px-5 py-3.5 bg-[#059669] hover:bg-[#047857] text-white text-sm sm:text-base font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Télécharger / Installer ({ext.toUpperCase()})</span>
            </button>

            {canWebShareFiles && (
              <button
                type="button"
                onClick={handleMobileShareSave}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 bg-[#0052CC] hover:bg-[#0043A8] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Enregistrer / Partager</span>
              </button>
            )}

            <button
              type="button"
              onClick={onResetExport}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-[#0F2942] text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Nouveau</span>
            </button>
          </div>

          {downloadNotice && (
            <p className="text-xs text-[#0052CC] bg-[#F0F6FF] border border-[#DCE8F8] rounded-lg px-3.5 py-2.5">
              {downloadNotice}
            </p>
          )}
        </div>
      )}
    </section>
  );
};
