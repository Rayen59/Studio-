import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { CooperationPhoto, VideoSource } from '../types/studio';

interface MediaInputsCardProps {
  videoSource: VideoSource | null;
  onVideoSelected: (video: VideoSource) => void;
  onVideoCleared: () => void;
  coopPhotos: CooperationPhoto[];
  onAddCoopPhotos: (photos: CooperationPhoto[]) => void;
  onRemoveCoopPhoto: (id: string) => void;
  onMoveCoopPhoto: (id: string, dir: -1 | 1) => void;
  onUpdateCoopLabel: (id: string, label: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const MediaInputsCard: React.FC<MediaInputsCardProps> = ({
  videoSource,
  onVideoSelected,
  onVideoCleared,
  coopPhotos,
  onAddCoopPhotos,
  onRemoveCoopPhoto,
  onMoveCoopPhoto,
  onUpdateCoopLabel,
}) => {
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const handleVideoFile = async (file: File | undefined) => {
    if (!file) return;
    setMediaError(null);
    setVideoLoading(true);

    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;

    try {
      await new Promise<void>((resolve, reject) => {
        const onLoaded = () => {
          cleanup();
          resolve();
        };
        const onErr = () => {
          cleanup();
          reject(new Error('Format vidéo non reconnu par ce navigateur.'));
        };
        const cleanup = () => {
          probe.removeEventListener('loadedmetadata', onLoaded);
          probe.removeEventListener('error', onErr);
        };
        probe.addEventListener('loadedmetadata', onLoaded, { once: true });
        probe.addEventListener('error', onErr, { once: true });
      });

      onVideoSelected({
        file,
        url,
        name: file.name,
        duration: Number.isFinite(probe.duration) ? probe.duration : 10,
        width: probe.videoWidth || 1280,
        height: probe.videoHeight || 720,
        sizeBytes: file.size,
      });
    } catch (err) {
      URL.revokeObjectURL(url);
      setMediaError(
        err instanceof Error ? err.message : 'Impossible de lire cette vidéo.'
      );
    } finally {
      setVideoLoading(false);
      if (videoInputRef.current) videoInputRef.current.value = '';
    }
  };

  const handlePhotoFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setMediaError(null);

    const loaded: CooperationPhoto[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image invalide'));
          el.src = url;
        });

        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          url,
          image: img,
          label: '',
        });
      } catch {
        URL.revokeObjectURL(url);
      }
    }

    if (loaded.length > 0) {
      onAddCoopPhotos(loaded);
    } else {
      setMediaError('Aucune image valide détectée dans votre sélection.');
    }

    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  return (
    <section
      id="medias-cooperation"
      className="bg-white border border-slate-200/90 rounded-2xl shadow-xs p-5 sm:p-6 space-y-6"
    >
      {/* Part 1: Video Upload from Gallery */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F2942]">
              1. Vidéo depuis votre galerie
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              MP4, MOV ou WebM enregistré sur votre téléphone ou ordinateur
            </p>
          </div>
          {videoSource && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Prête</span>
            </span>
          )}
        </div>

        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => handleVideoFile(e.target.files?.[0])}
        />

        {!videoSource ? (
          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleVideoFile(e.dataTransfer.files?.[0]);
            }}
            disabled={videoLoading}
            className="w-full border-2 border-dashed border-slate-300 hover:border-[#0052CC] hover:bg-[#F0F6FF]/50 rounded-xl p-6 text-center transition-colors cursor-pointer group"
          >
            <div className="mx-auto w-11 h-11 rounded-xl bg-[#F0F6FF] text-[#0052CC] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <Video className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-[#0F2942]">
              {videoLoading
                ? 'Analyse de la vidéo en cours...'
                : 'Choisir une vidéo depuis la galerie'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Touchez ici ou glissez-déposez votre fichier vidéo
            </p>
          </button>
        ) : (
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F2942] truncate">
                {videoSource.name}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-num mt-1">
                <span>
                  {videoSource.width}×{videoSource.height}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatDuration(videoSource.duration)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(videoSource.sizeBytes)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-semibold text-[#0052CC] bg-white border border-slate-200 hover:border-[#0052CC] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Changer
              </button>
              <button
                type="button"
                onClick={onVideoCleared}
                aria-label="Supprimer la vidéo"
                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <hr className="border-slate-100" />

      {/* Part 2: Mandatory Cooperation Photos */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F2942]">
              2. Photos de Coopération (Obligatoire)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Logos partenaires, établissements ou co-présentateurs affichés dans l’entrée MK
            </p>
          </div>
          {coopPhotos.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] font-mono-num">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{coopPhotos.length} ajoutée(s)</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Requis</span>
            </span>
          )}
        </div>

        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handlePhotoFiles(e.target.files)}
        />

        {coopPhotos.length === 0 && (
          <div className="bg-[#F0F6FF] border border-[#DCE8F8] rounded-xl p-3.5 text-xs text-[#0F2942] flex items-start gap-2.5">
            <AlertCircle
              className="w-4 h-4 text-[#0052CC] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              L’ajout d’au moins une photo de coopération est obligatoire pour générer
              la vidéo officielle MK Olympiades.
            </span>
          </div>
        )}

        {coopPhotos.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {coopPhotos.map((photo, index) => (
              <div
                key={photo.id}
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-2 flex flex-col gap-2"
              >
                <div className="relative aspect-[4/3] bg-white rounded-lg border border-slate-200/70 overflow-hidden flex items-center justify-center p-1">
                  <img
                    src={photo.url}
                    alt={photo.label || `Coopération ${index + 1}`}
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveCoopPhoto(photo.id)}
                    aria-label="Retirer cette photo"
                    className="absolute top-1 right-1 p-1 bg-white/90 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded-md border border-slate-200 shadow-xs cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <input
                  type="text"
                  value={photo.label}
                  onChange={(e) => onUpdateCoopLabel(photo.id, e.target.value)}
                  placeholder={`Partenaire ${index + 1}`}
                  maxLength={24}
                  className="w-full px-2 py-1 text-xs bg-white border border-slate-200 rounded-md text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:border-[#0052CC]"
                />

                {coopPhotos.length > 1 && (
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onMoveCoopPhoto(photo.id, -1)}
                      aria-label="Déplacer à gauche"
                      className="p-1 text-slate-500 hover:text-[#0052CC] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="text-[11px] text-slate-400 font-mono-num">
                      #{index + 1}
                    </span>
                    <button
                      type="button"
                      disabled={index === coopPhotos.length - 1}
                      onClick={() => onMoveCoopPhoto(photo.id, 1)}
                      aria-label="Déplacer à droite"
                      className="p-1 text-slate-500 hover:text-[#0052CC] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
        >
          {coopPhotos.length === 0 ? (
            <>
              <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ajouter les photos de coopération</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ajouter d’autres photos ({coopPhotos.length}/6)</span>
            </>
          )}
        </button>

        {mediaError && (
          <p className="text-xs text-red-600 font-medium">{mediaError}</p>
        )}
      </div>
    </section>
  );
};
