export interface CooperationPhoto {
  id: string;
  file: File;
  url: string;
  image: HTMLImageElement;
  label: string;
}

export interface VideoSource {
  file: File;
  url: string;
  name: string;
  duration: number;
  width: number;
  height: number;
  sizeBytes: number;
}

export type VideoAmbiance = 'academic_clean' | 'board_clarity' | 'original_branded';

export type ExportQuality = '1080p' | 'native' | '720p';

export interface StudioConfig {
  channelName: string;
  badgeCode: string;
  presenteText: string;
  presenterName: string;
  cooperationLabel: string;
  topicTitle: string;
  problemTag: string;
  introDurationSec: number;
  videoAmbiance: VideoAmbiance;
  exportQuality: ExportQuality;
  exportFps: 30 | 60;
  includeIntroAudio: boolean;
  showBottomMonogram: boolean;
}

export type ExportStatus = 'idle' | 'preparing' | 'rendering' | 'complete' | 'error';

export type ExportPhase = 'intro' | 'video' | 'finalizing';

export interface ExportState {
  status: ExportStatus;
  phase: ExportPhase;
  progress: number;
  elapsedSec: number;
  estimatedTotalSec: number;
  downloadUrl: string | null;
  outputBlob: Blob | null;
  mimeType: string;
  fileExtension: string;
  outputSizeBytes: number;
  errorMessage: string | null;
}

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  channelName: 'MK Olympiades',
  badgeCode: 'MK',
  presenteText: 'présente',
  presenterName: 'Med Rayen Bouazizi',
  cooperationLabel: 'En coopération avec',
  topicTitle: 'Séance Officielle de Préparation Olympique',
  problemTag: 'Théorie des Nombres',
  introDurationSec: 5.0,
  videoAmbiance: 'academic_clean',
  exportQuality: '1080p',
  exportFps: 30,
  includeIntroAudio: true,
  showBottomMonogram: true,
};
