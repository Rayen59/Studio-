import { CooperationPhoto, ExportPhase, StudioConfig, VideoSource } from '../types/studio';
import {
  computeTargetDimensions,
  drawIntroFrame,
  drawVideoBrandedFrame,
} from './canvasRenderer';

export interface ExportCallbacks {
  onProgress: (info: {
    phase: ExportPhase;
    progress: number;
    elapsedSec: number;
    estimatedTotalSec: number;
  }) => void;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  mimeType: string;
  fileExtension: string;
}

function getSupportedMimeCandidates(): Array<{ mimeType: string; extension: string }> {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', extension: 'mp4' },
    { mimeType: 'video/mp4', extension: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' },
    { mimeType: 'video/webm', extension: 'webm' },
  ];

  const supported = candidates.filter(
    (c) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)
  );
  return supported.length > 0 ? supported : [{ mimeType: 'video/webm', extension: 'webm' }];
}

function createBestRecorder(
  stream: MediaStream,
  videoBitrate: number
): { recorder: MediaRecorder; mimeType: string; extension: string } {
  const candidates = getSupportedMimeCandidates();

  for (const candidate of candidates) {
    try {
      const recorder = new MediaRecorder(stream, {
        mimeType: candidate.mimeType,
        videoBitsPerSecond: videoBitrate,
        audioBitsPerSecond: 160_000,
      });
      return {
        recorder,
        mimeType: candidate.mimeType,
        extension: candidate.extension,
      };
    } catch {
      // Try next supported MIME type
    }
  }

  const fallbackRecorder = new MediaRecorder(stream);
  const actualMime = fallbackRecorder.mimeType || 'video/webm';
  return {
    recorder: fallbackRecorder,
    mimeType: actualMime,
    extension: actualMime.includes('mp4') ? 'mp4' : 'webm',
  };
}

function scheduleAcademicIntroChime(
  audioCtx: AudioContext,
  destination: AudioNode,
  introDuration: number
) {
  const now = audioCtx.currentTime;
  const master = audioCtx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.18, now + 0.35);
  master.gain.setValueAtTime(0.18, now + Math.max(0.6, introDuration - 1.0));
  master.gain.exponentialRampToValueAtTime(0.0001, now + introDuration);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1600, now);

  master.connect(filter);
  filter.connect(destination);

  const notes = [
    { freq: 293.66, start: 0.08, dur: introDuration - 0.2 },
    { freq: 440.0, start: 0.25, dur: introDuration - 0.4 },
    { freq: 554.37, start: 0.55, dur: introDuration - 0.7 },
    { freq: 659.25, start: 0.9, dur: introDuration - 1.0 },
  ];

  for (const n of notes) {
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, now + n.start);

    env.gain.setValueAtTime(0.0001, now + n.start);
    env.gain.linearRampToValueAtTime(0.24, now + n.start + 0.18);
    env.gain.exponentialRampToValueAtTime(0.001, now + n.start + Math.max(0.5, n.dur));

    osc.connect(env);
    env.connect(master);
    osc.start(now + n.start);
    osc.stop(now + n.start + Math.max(0.6, n.dur) + 0.05);
  }
}

export async function exportBrandedVideo(
  videoSource: VideoSource,
  coopPhotos: CooperationPhoto[],
  config: StudioConfig,
  callbacks: ExportCallbacks,
  signal?: AbortSignal
): Promise<ExportResult> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  if (signal?.aborted) {
    throw new DOMException('Export annulé', 'AbortError');
  }

  const { width, height } = computeTargetDimensions(
    videoSource.width,
    videoSource.height,
    config.exportQuality
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Impossible d’initialiser le contexte graphique Canvas.');
  }

  // Mount hidden export video into DOM so Android/mobile Chrome keeps hardware decoding active
  const videoEl = document.createElement('video');
  videoEl.src = videoSource.url;
  videoEl.playsInline = true;
  videoEl.setAttribute('playsinline', '');
  videoEl.setAttribute('webkit-playsinline', '');
  videoEl.preload = 'auto';
  videoEl.muted = false;
  videoEl.volume = 1.0;
  videoEl.style.position = 'fixed';
  videoEl.style.left = '-9999px';
  videoEl.style.top = '0';
  videoEl.style.width = '2px';
  videoEl.style.height = '2px';
  videoEl.style.opacity = '0.001';
  videoEl.style.pointerEvents = 'none';
  document.body.appendChild(videoEl);

  const removeVideoEl = () => {
    try {
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.load();
      if (videoEl.parentNode) {
        videoEl.parentNode.removeChild(videoEl);
      }
    } catch {
      // ignore
    }
  };

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      };
      const onErr = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('Erreur lors du chargement du flux vidéo source.'));
      };
      const timer = window.setTimeout(() => {
        if (videoEl.readyState >= 1) done();
      }, 3500);

      const cleanup = () => {
        window.clearTimeout(timer);
        videoEl.removeEventListener('canplaythrough', done);
        videoEl.removeEventListener('canplay', done);
        videoEl.removeEventListener('loadeddata', done);
        videoEl.removeEventListener('error', onErr);
      };

      videoEl.addEventListener('canplaythrough', done, { once: true });
      videoEl.addEventListener('canplay', done, { once: true });
      videoEl.addEventListener('loadeddata', done, { once: true });
      videoEl.addEventListener('error', onErr, { once: true });
      videoEl.load();
    });
  } catch (err) {
    removeVideoEl();
    throw err;
  }

  videoEl.currentTime = 0;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const mediaDest = audioCtx.createMediaStreamDestination();

  // Keep-alive silent oscillator so MediaRecorder audio track stays continuous
  const keepAliveOsc = audioCtx.createOscillator();
  const keepAliveGain = audioCtx.createGain();
  keepAliveGain.gain.value = 0.00001;
  keepAliveOsc.connect(keepAliveGain);
  keepAliveGain.connect(mediaDest);
  keepAliveOsc.start();

  const silentMonitor = audioCtx.createGain();
  silentMonitor.gain.value = 0;
  keepAliveGain.connect(silentMonitor);
  silentMonitor.connect(audioCtx.destination);

  try {
    const videoAudioSource = audioCtx.createMediaElementSource(videoEl);
    videoAudioSource.connect(mediaDest);
  } catch {
    // Video has no audio or element capture unavailable
  }

  const fps = config.exportFps;
  const canvasStream = canvas.captureStream(fps);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...mediaDest.stream.getAudioTracks(),
  ]);

  const videoBitrate =
    config.exportQuality === 'native'
      ? 14_000_000
      : config.exportQuality === '1080p'
      ? 10_000_000
      : 5_500_000;

  const { recorder, mimeType, extension } = createBestRecorder(
    combinedStream,
    videoBitrate
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const introDuration = Math.max(3.5, config.introDurationSec);
  const videoDuration = Math.max(0.5, videoEl.duration || videoSource.duration || 1);
  const totalDuration = introDuration + videoDuration;

  drawIntroFrame(ctx, width, height, 0, config, coopPhotos);

  if (config.includeIntroAudio) {
    scheduleAcademicIntroChime(audioCtx, mediaDest, introDuration);
  }

  return await new Promise<ExportResult>((resolve, reject) => {
    let rafId = 0;
    let fallbackTimer = 0;
    let finished = false;
    let videoStarted = false;

    const cleanupAll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (fallbackTimer) window.clearInterval(fallbackTimer);
      removeVideoEl();
      try {
        keepAliveOsc.stop();
        audioCtx.close();
      } catch {
        // ignore
      }
      combinedStream.getTracks().forEach((t) => t.stop());
    };

    const handleAbort = () => {
      if (finished) return;
      finished = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // ignore
      }
      cleanupAll();
      reject(new DOMException('Export annulé par l’utilisateur', 'AbortError'));
    };

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      cleanupAll();
      reject(new Error('Erreur pendant l’encodage vidéo. Essayez une qualité 720p ou 1080p.'));
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      if (signal) signal.removeEventListener('abort', handleAbort);
      cleanupAll();
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size === 0) {
        reject(new Error('Le fichier généré est vide. Réessayez en mode 720p ou 30 ips.'));
        return;
      }
      const url = URL.createObjectURL(blob);
      callbacks.onProgress({
        phase: 'finalizing',
        progress: 100,
        elapsedSec: totalDuration,
        estimatedTotalSec: totalDuration,
      });
      resolve({
        blob,
        url,
        mimeType,
        fileExtension: extension,
      });
    };

    recorder.start(250);
    const exportStartPerf = performance.now();

    const finishRecording = () => {
      if (recorder.state !== 'inactive') {
        callbacks.onProgress({
          phase: 'finalizing',
          progress: 99,
          elapsedSec: totalDuration,
          estimatedTotalSec: totalDuration,
        });
        recorder.stop();
      }
    };

    const renderTick = () => {
      if (finished) return;

      const elapsed = (performance.now() - exportStartPerf) / 1000;

      if (elapsed < introDuration) {
        if (elapsed > introDuration - 0.45 && videoEl.readyState >= 2) {
          drawVideoBrandedFrame(ctx, width, height, videoEl, 0, config, coopPhotos);
        }
        drawIntroFrame(ctx, width, height, elapsed, config, coopPhotos);
        callbacks.onProgress({
          phase: 'intro',
          progress: Math.min(98, (elapsed / totalDuration) * 100),
          elapsedSec: elapsed,
          estimatedTotalSec: totalDuration,
        });
      } else {
        if (!videoStarted) {
          videoStarted = true;
          videoEl.play().catch(() => {
            // ignore
          });
        }

        const vTime = videoEl.currentTime;
        drawVideoBrandedFrame(ctx, width, height, videoEl, vTime, config, coopPhotos);

        const totalElapsed = introDuration + vTime;
        callbacks.onProgress({
          phase: 'video',
          progress: Math.min(98, (totalElapsed / totalDuration) * 100),
          elapsedSec: totalElapsed,
          estimatedTotalSec: totalDuration,
        });

        if (
          videoEl.ended ||
          (videoDuration > 0 && vTime >= videoDuration - 0.04) ||
          elapsed > totalDuration + 2.5
        ) {
          finishRecording();
          return;
        }
      }

      rafId = requestAnimationFrame(renderTick);
    };

    rafId = requestAnimationFrame(renderTick);
    fallbackTimer = window.setInterval(() => {
      if (!finished && document.hidden) {
        renderTick();
      }
    }, Math.round(1000 / fps));
  });
}
