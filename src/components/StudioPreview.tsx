import React, { useEffect, useRef, useState } from 'react';
import { Film, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { CooperationPhoto, StudioConfig, VideoSource } from '../types/studio';
import {
  computeTargetDimensions,
  drawIntroFrame,
  drawVideoBrandedFrame,
} from '../utils/canvasRenderer';

interface StudioPreviewProps {
  videoSource: VideoSource | null;
  coopPhotos: CooperationPhoto[];
  config: StudioConfig;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00.0';
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${mins}:${whole.toString().padStart(2, '0')}.${tenths}`;
}

export const StudioPreview: React.FC<StudioPreviewProps> = ({
  videoSource,
  coopPhotos,
  config,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(2.8); // Start preview mid-intro so user sees full design immediately
  const timeRef = useRef(2.8);
  const isPlayingRef = useRef(false);

  const introDuration = Math.max(3.5, config.introDurationSec);
  const videoDuration = videoSource ? Math.max(0.5, videoSource.duration) : 0;
  const totalDuration = introDuration + videoDuration;

  const targetDims = videoSource
    ? computeTargetDimensions(videoSource.width, videoSource.height, config.exportQuality)
    : { width: 1280, height: 720 };

  const previewScale = Math.min(1, 960 / Math.max(targetDims.width, targetDims.height));
  const canvasW = Math.max(320, Math.round(targetDims.width * previewScale));
  const canvasH = Math.max(240, Math.round(targetDims.height * previewScale));

  const isPortrait = canvasH > canvasW;

  // Keep refs synced
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Reset preview nicely when video changes
  useEffect(() => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    const startT = videoSource ? 0 : 2.8;
    timeRef.current = startT;
    setCurrentTime(startT);
    if (previewVideoRef.current) {
      previewVideoRef.current.pause();
      previewVideoRef.current.currentTime = 0;
    }
  }, [videoSource?.url]);

  // Draw frame at arbitrary timeline timestamp
  const renderAtTime = (t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (t < introDuration || !videoSource || !previewVideoRef.current) {
      if (
        videoSource &&
        previewVideoRef.current &&
        t > introDuration - 0.45 &&
        previewVideoRef.current.readyState >= 2
      ) {
        drawVideoBrandedFrame(
          ctx,
          canvas.width,
          canvas.height,
          previewVideoRef.current,
          0,
          config,
          coopPhotos
        );
      }
      drawIntroFrame(ctx, canvas.width, canvas.height, Math.min(t, introDuration), config, coopPhotos);
    } else {
      const vEl = previewVideoRef.current;
      const vTime = Math.max(0, t - introDuration);
      if (vEl.readyState >= 2) {
        drawVideoBrandedFrame(
          ctx,
          canvas.width,
          canvas.height,
          vEl,
          vTime,
          config,
          coopPhotos
        );
      }
    }
  };

  // Re-render static frame when config, photos, or dimensions change while paused
  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      if (!cancelled) renderAtTime(timeRef.current);
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(draw);
    } else {
      draw();
    }
    return () => {
      cancelled = true;
    };
  });

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (previewVideoRef.current && !previewVideoRef.current.paused) {
        previewVideoRef.current.pause();
      }
      return;
    }

    let rafId = 0;
    let lastPerf = performance.now();

    const tick = (now: number) => {
      if (!isPlayingRef.current) return;
      const dt = Math.min(0.1, (now - lastPerf) / 1000);
      lastPerf = now;

      let nextT = timeRef.current + dt;
      const vEl = previewVideoRef.current;

      if (nextT >= introDuration && videoSource && vEl) {
        if (vEl.paused && nextT < totalDuration - 0.05) {
          const targetV = Math.max(0, nextT - introDuration);
          if (Math.abs(vEl.currentTime - targetV) > 0.15) {
            vEl.currentTime = targetV;
          }
          vEl.play().catch(() => {
            // ignore autoplay error
          });
        }
        nextT = introDuration + vEl.currentTime;
      }

      if (nextT >= totalDuration) {
        timeRef.current = 0;
        setCurrentTime(0);
        setIsPlaying(false);
        isPlayingRef.current = false;
        if (vEl) {
          vEl.pause();
          vEl.currentTime = 0;
        }
        renderAtTime(0);
        return;
      }

      timeRef.current = nextT;
      setCurrentTime(nextT);
      renderAtTime(nextT);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying, introDuration, totalDuration, videoSource, config, coopPhotos]);

  const seekTo = (newT: number) => {
    const clamped = Math.max(0, Math.min(totalDuration, newT));
    timeRef.current = clamped;
    setCurrentTime(clamped);

    const vEl = previewVideoRef.current;
    if (vEl && videoSource) {
      if (clamped < introDuration) {
        if (!vEl.paused) vEl.pause();
        vEl.currentTime = 0;
      } else {
        vEl.currentTime = Math.max(0, clamped - introDuration);
      }
    }
    renderAtTime(clamped);
  };

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (timeRef.current >= totalDuration - 0.05) {
        seekTo(0);
      }
      setIsPlaying(true);
    }
  };

  const inIntroPhase = currentTime < introDuration;
  const introPercent = totalDuration > 0 ? (introDuration / totalDuration) * 100 : 100;

  return (
    <section
      id="apercu-studio"
      className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden min-w-0"
    >
      {/* Card Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-[#0F2942]">
            Aperçu du Montage & Design MK
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {inIntroPhase
              ? 'Phase active : Animation d’entrée MK Olympiades & Coopération'
              : 'Phase active : Vidéo avec branding MK permanent en haut'}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 font-mono-num shrink-0">
          <span>
            {targetDims.width}×{targetDims.height}
          </span>
          <span aria-hidden="true">·</span>
          <span>{config.exportFps} ips</span>
        </div>
      </div>

      {/* Hidden source video element driving preview */}
      {videoSource && (
        <video
          ref={previewVideoRef}
          src={videoSource.url}
          playsInline
          preload="auto"
          className="hidden"
          onSeeked={() => {
            if (!isPlayingRef.current) {
              renderAtTime(timeRef.current);
            }
          }}
        />
      )}

      {/* Stage Area */}
      <div className="bg-[#EEF3F9] p-3 sm:p-6 flex items-center justify-center min-h-[240px] sm:min-h-[380px] overflow-hidden">
        <div
          className={`relative rounded-xl overflow-hidden shadow-md border border-slate-200 bg-white max-w-full ${
            isPortrait ? 'max-h-[480px] sm:max-h-[540px] w-auto' : 'w-full max-w-4xl'
          }`}
          style={{
            aspectRatio: `${canvasW} / ${canvasH}`,
          }}
        >
          <canvas
            ref={canvasRef}
            width={canvasW}
            height={canvasH}
            className="w-full h-full block"
          />

          {!videoSource && (
            <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg px-3 py-2 flex items-center gap-2 text-xs text-slate-600 shadow-xs">
              <Film className="w-4 h-4 text-[#0052CC] shrink-0" aria-hidden="true" />
              <span>
                Importez votre vidéo pour prévisualiser la suite avec le logo MK en haut.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Playback & Timeline Controls */}
      <div className="px-5 sm:px-6 py-4 bg-white border-t border-slate-100 space-y-3">
        {/* Timeline Scrubber with Intro/Video indicator */}
        <div className="space-y-1.5">
          <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-[#0052CC]/20 border-r-2 border-[#0052CC]"
              style={{ width: `${introPercent}%` }}
              title="Durée de l'entrée animée MK"
            />
            <div
              className="absolute inset-y-0 left-0 bg-[#0052CC] transition-[width] duration-75"
              style={{
                width: `${totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0}%`,
              }}
            />
          </div>
          <input
            type="range"
            aria-label="Position de lecture"
            min={0}
            max={totalDuration}
            step={0.05}
            value={currentTime}
            onChange={(e) => seekTo(parseFloat(e.target.value))}
            className="mk-slider w-full block"
          />
        </div>

        {/* Action buttons row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0052CC] hover:bg-[#0043A8] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>Lire l’aperçu</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                seekTo(0);
                setIsPlaying(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-[#0F2942] text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Revoir l’entrée</span>
            </button>

            {videoSource && (
              <button
                type="button"
                onClick={() => {
                  seekTo(introDuration + 0.05);
                  setIsPlaying(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-[#0F2942] text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Voir vidéo + MK</span>
              </button>
            )}
          </div>

          <div className="text-xs sm:text-sm font-mono-num text-slate-600">
            <span className="font-semibold text-[#0F2942]">{formatTime(currentTime)}</span>
            <span className="mx-1 text-slate-400">/</span>
            <span>{formatTime(totalDuration)}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
