import { CooperationPhoto, StudioConfig } from '../types/studio';

// Easing functions for crisp, natural motion
function easeOutExpo(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function segmentProgress(time: number, start: number, duration: number): number {
  return clamp01((time - start) / Math.max(0.001, duration));
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawMKBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  text: string,
  sheenProgress = -1
) {
  ctx.save();
  // Soft elevation shadow matching MK Olympiades cobalt badge
  ctx.shadowColor = 'rgba(0, 82, 204, 0.28)';
  ctx.shadowBlur = h * 0.45;
  ctx.shadowOffsetY = h * 0.14;

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#005CE6');
  grad.addColorStop(1, '#0047B3');

  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = grad;
  ctx.fill();

  // Reset shadow for crisp text and specular sweep
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  if (sheenProgress >= 0 && sheenProgress <= 1) {
    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    const sheenX = x - w * 0.6 + sheenProgress * (w * 2.2);
    const sheenGrad = ctx.createLinearGradient(sheenX, y, sheenX + w * 0.45, y + h);
    sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sheenGrad.addColorStop(0.5, 'rgba(255,255,255,0.32)');
    sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Subtle top highlight border
  drawRoundedRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.max(2, radius - 0.5));
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = Math.max(1, h * 0.025);
  ctx.stroke();

  // Crisp bold "MK" typography
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(h * 0.54)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + h * 0.025);
  ctx.restore();
}

interface FloatingMathItem {
  symbol: string;
  rx: number;
  ry: number;
  sizeFactor: number;
  driftX: number;
  driftY: number;
  isSerif?: boolean;
}

const MATH_SYMBOLS: FloatingMathItem[] = [
  { symbol: '∀ n ∈ ℕ', rx: 0.11, ry: 0.18, sizeFactor: 1.0, driftX: 12, driftY: -10, isSerif: true },
  { symbol: '21n + 4', rx: 0.87, ry: 0.21, sizeFactor: 0.95, driftX: -14, driftY: 8, isSerif: true },
  { symbol: '∑ k²', rx: 0.14, ry: 0.81, sizeFactor: 1.15, driftX: 10, driftY: 12, isSerif: true },
  { symbol: 'a ≡ b (mod p)', rx: 0.84, ry: 0.79, sizeFactor: 0.9, driftX: -12, driftY: -12, isSerif: true },
  { symbol: 'π · φ', rx: 0.08, ry: 0.5, sizeFactor: 1.1, driftX: 8, driftY: -8, isSerif: true },
  { symbol: '∫ f(x) dx', rx: 0.91, ry: 0.52, sizeFactor: 1.0, driftX: -10, driftY: 10, isSerif: true },
];

function drawAcademicBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  u: number,
  timeSec: number,
  introDuration: number
) {
  // Base clean off-white canvas matching the screenshots (#F4F7FA)
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  bgGrad.addColorStop(0, '#FFFFFF');
  bgGrad.addColorStop(0.55, '#F5F8FC');
  bgGrad.addColorStop(1, '#EBF1F8');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Precision mathematical grid
  const gridOpacity = easeOutCubic(segmentProgress(timeSec, 0, 0.8)) * 0.55;
  const gridSpacing = Math.max(44, Math.round(72 * u));
  ctx.save();
  ctx.strokeStyle = `rgba(15, 41, 66, ${0.035 * gridOpacity})`;
  ctx.lineWidth = Math.max(1, 1 * u);

  const offsetX = (w % gridSpacing) / 2;
  const offsetY = (h % gridSpacing) / 2;

  ctx.beginPath();
  for (let gx = offsetX; gx < w; gx += gridSpacing) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
  }
  for (let gy = offsetY; gy < h; gy += gridSpacing) {
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
  }
  ctx.stroke();

  // Subtle geometric compass circles in center
  const circleProgress = easeOutExpo(segmentProgress(timeSec, 0.05, 1.4));
  const r1 = Math.min(w, h) * 0.34;
  const r2 = Math.min(w, h) * 0.46;

  ctx.strokeStyle = `rgba(0, 82, 204, ${0.07 * circleProgress})`;
  ctx.lineWidth = Math.max(1.2, 1.5 * u);
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.48, r1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * circleProgress);
  ctx.stroke();

  ctx.strokeStyle = `rgba(15, 41, 66, ${0.045 * circleProgress})`;
  ctx.setLineDash([6 * u, 8 * u]);
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.48, r2, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * circleProgress);
  ctx.stroke();
  ctx.setLineDash([]);

  // Delicate floating mathematical symbols
  const symAlpha = easeOutCubic(segmentProgress(timeSec, 0.3, 1.0)) * (1 - segmentProgress(timeSec, introDuration - 0.55, 0.55));
  if (symAlpha > 0.01) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const driftFactor = timeSec / Math.max(1, introDuration);
    for (const item of MATH_SYMBOLS) {
      const px = item.rx * w + item.driftX * u * driftFactor;
      const py = item.ry * h + item.driftY * u * driftFactor;
      ctx.fillStyle = `rgba(15, 41, 66, ${0.095 * symAlpha})`;
      ctx.font = `italic 500 ${Math.round(24 * u * item.sizeFactor)}px "Source Serif 4", Georgia, serif`;
      ctx.fillText(item.symbol, px, py);
    }
  }

  // Crisp subtle outer academic margin frame
  const margin = Math.round(24 * u);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = Math.max(1, 1.2 * u);
  drawRoundedRectPath(ctx, margin, margin, w - margin * 2, h - margin * 2, 18 * u);
  ctx.stroke();

  ctx.restore();
}

export function drawIntroFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  config: StudioConfig,
  coopPhotos: CooperationPhoto[]
) {
  const isPortrait = h > w;
  const u = isPortrait ? w / 1080 : Math.min(w / 1920, h / 1080);
  const introDur = Math.max(3.5, config.introDurationSec);

  drawAcademicBackdrop(ctx, w, h, u, timeSec, introDur);

  // Choreography timeline (normalized to introDur ~5.0s)
  const tBadgeIn = easeOutExpo(segmentProgress(timeSec, 0.08, 0.75));
  const tSheen = segmentProgress(timeSec, 0.55, 0.7);
  const tTitleIn = easeOutExpo(segmentProgress(timeSec, 0.55, 0.75));
  const tPresenteIn = easeOutCubic(segmentProgress(timeSec, 0.9, 0.6));
  const tPresenterIn = easeOutExpo(segmentProgress(timeSec, 1.15, 0.75));

  // Shift header block gracefully upward when Cooperation card enters
  const coopStart = Math.min(2.05, introDur * 0.41);
  const tShiftUp = coopPhotos.length > 0 ? easeInOutCubic(segmentProgress(timeSec, coopStart, 0.75)) : 0;
  const tCoopCardIn = easeOutExpo(segmentProgress(timeSec, coopStart + 0.18, 0.8));

  // Exit fade/dissolve at very end of intro (last 0.45s)
  const exitProgress = segmentProgress(timeSec, introDur - 0.45, 0.45);
  const globalAlpha = 1 - easeInOutCubic(exitProgress);

  ctx.save();
  ctx.globalAlpha = globalAlpha;

  // Vertical anchor moves from centered (0.46) to upper-middle (0.27 / 0.24) when cooperation card appears
  const baseCenterY = isPortrait ? h * 0.44 : h * 0.45;
  const shiftAmount = isPortrait ? h * 0.165 : h * 0.185;
  const lockupCenterY = baseCenterY - shiftAmount * tShiftUp;

  // 1. Central Lockup: [MK] Badge + "MK Olympiades"
  const badgeH = Math.round((isPortrait ? 86 : 92) * u);
  const badgeW = Math.round(badgeH * 1.48);
  const badgeRadius = Math.round(badgeH * 0.2);

  // Measure title width for balanced horizontal centering
  const titleFontSize = Math.round((isPortrait ? 58 : 66) * u);
  ctx.font = `800 ${titleFontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  const titleMetrics = ctx.measureText(config.channelName);
  const gapBetweenBadgeAndTitle = Math.round(24 * u);
  const totalLockupW = badgeW + gapBetweenBadgeAndTitle * tTitleIn + titleMetrics.width * tTitleIn;

  const lockupStartX = (w - totalLockupW) / 2;
  const badgeScale = 0.68 + 0.32 * tBadgeIn;
  const badgeDrawY = lockupCenterY - badgeH * 0.5;

  ctx.save();
  ctx.globalAlpha = globalAlpha * tBadgeIn;
  const bCx = lockupStartX + badgeW / 2;
  const bCy = lockupCenterY;
  ctx.translate(bCx, bCy);
  ctx.scale(badgeScale, badgeScale);
  ctx.translate(-bCx, -bCy);
  drawMKBadge(ctx, lockupStartX, badgeDrawY, badgeW, badgeH, badgeRadius, config.badgeCode, tSheen);
  ctx.restore();

  // Channel Title: "MK Olympiades"
  if (tTitleIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = globalAlpha * tTitleIn;
    const titleX = lockupStartX + badgeW + gapBetweenBadgeAndTitle + (1 - tTitleIn) * 24 * u;
    ctx.fillStyle = '#0F2942';
    ctx.font = `800 ${titleFontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.channelName, titleX, lockupCenterY + 3 * u);
    ctx.restore();
  }

  // 2. "présente" + Cobalt Academic Accent Rule
  const presenteY = lockupCenterY + badgeH * 0.72;
  if (tPresenteIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = globalAlpha * tPresenteIn;
    const ruleHalfW = Math.round((isPortrait ? 140 : 170) * u * tPresenteIn);
    const textGap = Math.round(78 * u);

    ctx.strokeStyle = 'rgba(0, 82, 204, 0.32)';
    ctx.lineWidth = Math.max(1.5, 2 * u);
    ctx.beginPath();
    ctx.moveTo(w / 2 - textGap - ruleHalfW, presenteY);
    ctx.lineTo(w / 2 - textGap, presenteY);
    ctx.moveTo(w / 2 + textGap, presenteY);
    ctx.lineTo(w / 2 + textGap + ruleHalfW, presenteY);
    ctx.stroke();

    ctx.fillStyle = '#0052CC';
    ctx.font = `italic 600 ${Math.round((isPortrait ? 28 : 30) * u)}px "Source Serif 4", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.presenteText || 'présente', w / 2, presenteY + (1 - tPresenteIn) * 8 * u);
    ctx.restore();
  }

  // 3. Presenter Credit: "Med Rayen Bouazizi"
  const presenterY = presenteY + Math.round((isPortrait ? 66 : 70) * u);
  if (tPresenterIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = globalAlpha * tPresenterIn;
    const slideY = (1 - tPresenterIn) * 18 * u;

    // Subtle academic label above name or clean single-line lockup
    const nameFontSize = Math.round((isPortrait ? 38 : 42) * u);
    ctx.font = `700 ${nameFontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    const nameText = config.presenterName.trim() || 'Med Rayen Bouazizi';
    const nameW = ctx.measureText(nameText).width;

    // Crisp white pill/card backing for presenter name matching screenshot style
    const pillPadX = Math.round(32 * u);
    const pillH = Math.round(64 * u);
    const pillW = Math.min(w * 0.86, nameW + pillPadX * 2);
    const pillX = (w - pillW) / 2;
    const pillY = presenterY - pillH / 2 + slideY;

    ctx.shadowColor = 'rgba(15, 41, 66, 0.07)';
    ctx.shadowBlur = 22 * u;
    ctx.shadowOffsetY = 8 * u;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 14 * u);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#DCE5F0';
    ctx.lineWidth = Math.max(1, 1.5 * u);
    ctx.stroke();

    ctx.fillStyle = '#0F2942';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nameText, w / 2, presenterY + slideY + 1 * u);
    ctx.restore();
  }

  // 4. Cooperation Photos Academic Card ("En coopération avec")
  if (coopPhotos.length > 0 && tCoopCardIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = globalAlpha * tCoopCardIn;
    const cardSlideY = (1 - tCoopCardIn) * 28 * u;

    const cardMaxW = isPortrait ? w * 0.88 : Math.min(w * 0.78, 1180 * u);
    const cardH = isPortrait ? Math.round(350 * u) : Math.round(270 * u);
    const cardX = (w - cardMaxW) / 2;
    const cardY = presenterY + Math.round((isPortrait ? 82 : 76) * u) + cardSlideY;

    // White academic card matching olympiade-3.vercel.app cards
    ctx.shadowColor = 'rgba(15, 41, 66, 0.08)';
    ctx.shadowBlur = 32 * u;
    ctx.shadowOffsetY = 12 * u;
    drawRoundedRectPath(ctx, cardX, cardY, cardMaxW, cardH, 20 * u);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = Math.max(1, 1.5 * u);
    ctx.stroke();

    // Soft light-blue top header strip inside card (mirrors screenshot's #EFF6FF info panel)
    const headerH = Math.round(52 * u);
    ctx.save();
    drawRoundedRectPath(ctx, cardX, cardY, cardMaxW, headerH, 20 * u);
    ctx.clip();
    ctx.fillStyle = '#F0F6FF';
    ctx.fillRect(cardX, cardY, cardMaxW, headerH);
    ctx.restore();

    // Clean hairline below header strip
    ctx.strokeStyle = '#DCE8F8';
    ctx.lineWidth = Math.max(1, 1 * u);
    ctx.beginPath();
    ctx.moveTo(cardX, cardY + headerH);
    ctx.lineTo(cardX + cardMaxW, cardY + headerH);
    ctx.stroke();

    // Cooperation label text
    ctx.fillStyle = '#0052CC';
    ctx.font = `700 ${Math.round(21 * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.cooperationLabel || 'En coopération avec', w / 2, cardY + headerH / 2 + 1 * u);

    // Draw Cooperation Photos inside card body
    const bodyY = cardY + headerH + Math.round(22 * u);
    const bodyH = cardH - headerH - Math.round(40 * u);
    const bodyPadX = Math.round(32 * u);
    const availW = cardMaxW - bodyPadX * 2;

    const count = Math.min(coopPhotos.length, 6);
    const cols = isPortrait && count > 2 ? Math.min(3, count) : count;
    const rows = Math.ceil(count / cols);
    const gapX = Math.round(20 * u);
    const gapY = Math.round(14 * u);
    const slotW = Math.min(Math.round(220 * u), (availW - gapX * (cols - 1)) / cols);
    const slotH = (bodyH - gapY * (rows - 1)) / rows;

    for (let i = 0; i < count; i++) {
      const photo = coopPhotos[i];
      const row = Math.floor(i / cols);
      const col = i % cols;
      const itemsInThisRow = row === rows - 1 ? count - row * cols : cols;
      const rowTotalW = itemsInThisRow * slotW + (itemsInThisRow - 1) * gapX;
      const rowStartX = cardX + (cardMaxW - rowTotalW) / 2;

      const itemProgress = easeOutExpo(segmentProgress(timeSec, coopStart + 0.25 + i * 0.1, 0.55));
      if (itemProgress <= 0.01) continue;

      const sx = rowStartX + col * (slotW + gapX);
      const sy = bodyY + row * (slotH + gapY) + (1 - itemProgress) * 14 * u;

      ctx.save();
      ctx.globalAlpha = globalAlpha * tCoopCardIn * itemProgress;

      const hasLabel = Boolean(photo.label && photo.label.trim());
      const imgAreaH = hasLabel ? slotH - Math.round(26 * u) : slotH;

      // Clean inner photo container
      drawRoundedRectPath(ctx, sx, sy, slotW, imgAreaH, 12 * u);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = Math.max(1, 1.2 * u);
      ctx.stroke();

      // Draw image preserving aspect ratio (cover or contain cleanly inside rounded frame)
      ctx.save();
      drawRoundedRectPath(ctx, sx + 2 * u, sy + 2 * u, slotW - 4 * u, imgAreaH - 4 * u, 10 * u);
      ctx.clip();

      const img = photo.image;
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const pad = 6 * u;
        const boxW = slotW - pad * 2;
        const boxH = imgAreaH - pad * 2;
        const scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const dx = sx + (slotW - drawW) / 2;
        const dy = sy + (imgAreaH - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }
      ctx.restore();

      if (hasLabel) {
        ctx.fillStyle = '#475569';
        ctx.font = `600 ${Math.round(16 * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(photo.label.trim().slice(0, 22), sx + slotW / 2, sy + imgAreaH + Math.round(16 * u));
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // 5. Optional Topic / Problem Strip near bottom of Intro
  const hasTopic = Boolean(config.topicTitle.trim() || config.problemTag.trim());
  const tTopicIn = easeOutCubic(segmentProgress(timeSec, 1.4, 0.7));
  if (hasTopic && tTopicIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = globalAlpha * tTopicIn;
    const footerY = h - Math.round((isPortrait ? 92 : 76) * u);

    const tagText = config.problemTag.trim();
    const topicText = config.topicTitle.trim();
    const combined = tagText && topicText ? `${tagText}  ·  ${topicText}` : tagText || topicText;

    ctx.fillStyle = '#475569';
    ctx.font = `600 ${Math.round(22 * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(combined, w / 2, footerY);
    ctx.restore();
  }

  ctx.restore();
}

export function drawVideoBrandedFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  videoEl: HTMLVideoElement,
  videoTimeSec: number,
  config: StudioConfig,
  coopPhotos: CooperationPhoto[]
) {
  const isPortrait = h > w;
  const u = isPortrait ? w / 1080 : Math.min(w / 1920, h / 1080);

  // Clean backdrop fill (in case source video aspect differs slightly)
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, w, h);

  // Compute video draw rect (cover or contain cleanly)
  const vw = videoEl.videoWidth || w;
  const vh = videoEl.videoHeight || h;
  const scale = Math.min(w / vw, h / vh);
  const drawW = vw * scale;
  const drawH = vh * scale;
  const dx = (w - drawW) / 2;
  const dy = (h - drawH) / 2;

  ctx.save();
  if (config.videoAmbiance === 'board_clarity') {
    ctx.filter = 'contrast(1.06) saturate(1.04) brightness(1.01)';
  }
  ctx.drawImage(videoEl, dx, dy, drawW, drawH);
  ctx.restore();

  // Ambiance subtle academic framing & gentle top legibility scrim
  if (config.videoAmbiance === 'academic_clean') {
    const topScrim = ctx.createLinearGradient(0, 0, 0, Math.round(140 * u));
    topScrim.addColorStop(0, 'rgba(15, 41, 66, 0.24)');
    topScrim.addColorStop(1, 'rgba(15, 41, 66, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, w, Math.round(140 * u));

    // Crisp hairline inner academic frame
    const pad = Math.round(10 * u);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(1, 1.5 * u);
    drawRoundedRectPath(ctx, pad, pad, w - pad * 2, h - pad * 2, 12 * u);
    ctx.stroke();
  }

  // Smooth entry animation for persistent top MK bar over the first 0.6s of the video
  const barEnter = easeOutExpo(segmentProgress(videoTimeSec, 0, 0.65));

  // PERSISTENT TOP-LEFT PROFESSIONAL MK CHANNEL HEADER (throughout entire video)
  ctx.save();
  const safeTop = Math.round((isPortrait ? 34 : 26) * u);
  const safeSide = Math.round((isPortrait ? 30 : 32) * u);
  const barOffsetY = (1 - barEnter) * -22 * u;

  ctx.globalAlpha = 0.2 + 0.8 * barEnter;

  const badgeH = Math.round((isPortrait ? 40 : 42) * u);
  const badgeW = Math.round(badgeH * 1.46);
  const barPadX = Math.round(14 * u);
  const barPadY = Math.round(10 * u);
  const barH = badgeH + barPadY * 2;

  const channelLabel = config.channelName || 'MK Olympiades';
  const presenterLabel = config.presenterName.trim();

  ctx.font = `700 ${Math.round((isPortrait ? 23 : 24) * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  const chWidth = ctx.measureText(channelLabel).width;

  ctx.font = `600 ${Math.round((isPortrait ? 18 : 19) * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  const presWidth = presenterLabel ? ctx.measureText(presenterLabel).width : 0;

  const gap1 = Math.round(14 * u);
  const dividerGap = presenterLabel ? Math.round(24 * u) : 0;
  const leftBarW = Math.min(
    w - safeSide * 2,
    barPadX * 2 + badgeW + gap1 + chWidth + dividerGap + presWidth
  );

  // Frosted white academic header card matching screenshot top bar
  ctx.shadowColor = 'rgba(15, 41, 66, 0.16)';
  ctx.shadowBlur = 18 * u;
  ctx.shadowOffsetY = 5 * u;
  drawRoundedRectPath(ctx, safeSide, safeTop + barOffsetY, leftBarW, barH, 14 * u);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.95)';
  ctx.lineWidth = Math.max(1, 1.2 * u);
  ctx.stroke();

  // [MK] Cobalt Blue Badge inside top bar
  drawMKBadge(
    ctx,
    safeSide + barPadX,
    safeTop + barPadY + barOffsetY,
    badgeW,
    badgeH,
    Math.round(badgeH * 0.2),
    config.badgeCode || 'MK'
  );

  // "MK Olympiades" navy text
  const textCenterY = safeTop + barH / 2 + barOffsetY + 1 * u;
  const chX = safeSide + barPadX + badgeW + gap1;
  ctx.fillStyle = '#0F2942';
  ctx.font = `700 ${Math.round((isPortrait ? 23 : 24) * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(channelLabel, chX, textCenterY);

  // Divider + Presenter name ("Med Rayen Bouazizi")
  if (presenterLabel) {
    const divX = chX + chWidth + Math.round(12 * u);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = Math.max(1, 1.5 * u);
    ctx.beginPath();
    ctx.moveTo(divX, safeTop + barPadY + Math.round(8 * u) + barOffsetY);
    ctx.lineTo(divX, safeTop + barH - barPadY - Math.round(8 * u) + barOffsetY);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = `600 ${Math.round((isPortrait ? 18 : 19) * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.fillText(presenterLabel, divX + Math.round(12 * u), textCenterY);
  }

  // PERSISTENT TOP-RIGHT COOPERATION / TOPIC SEAL (when space allows in landscape or compact in portrait)
  if (coopPhotos.length > 0 || config.problemTag.trim()) {
    const thumbSize = Math.round((isPortrait ? 32 : 34) * u);
    const visibleThumbs = Math.min(coopPhotos.length, isPortrait ? 2 : 3);
    const thumbOverlap = Math.round(thumbSize * 0.28);
    const thumbsClusterW =
      visibleThumbs > 0 ? thumbSize + (visibleThumbs - 1) * (thumbSize - thumbOverlap) : 0;

    const rightTag = !isPortrait && config.problemTag.trim() ? config.problemTag.trim() : 'Coopération';
    ctx.font = `600 ${Math.round((isPortrait ? 16 : 18) * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    const tagW = ctx.measureText(rightTag).width;

    const rPadX = Math.round(14 * u);
    const rGap = visibleThumbs > 0 ? Math.round(10 * u) : 0;
    const rightBarW = rPadX * 2 + thumbsClusterW + rGap + tagW;
    const rightBarX = w - safeSide - rightBarW;

    // Only render right seal if it won't collide with left bar
    if (rightBarX > safeSide + leftBarW + Math.round(20 * u)) {
      ctx.shadowColor = 'rgba(15, 41, 66, 0.14)';
      ctx.shadowBlur = 16 * u;
      ctx.shadowOffsetY = 4 * u;
      drawRoundedRectPath(ctx, rightBarX, safeTop + barOffsetY, rightBarW, barH, 14 * u);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.95)';
      ctx.lineWidth = Math.max(1, 1.2 * u);
      ctx.stroke();

      // Mini cooperation photo avatars
      for (let i = 0; i < visibleThumbs; i++) {
        const p = coopPhotos[i];
        const tx = rightBarX + rPadX + i * (thumbSize - thumbOverlap);
        const ty = safeTop + (barH - thumbSize) / 2 + barOffsetY;

        ctx.save();
        ctx.beginPath();
        ctx.arc(tx + thumbSize / 2, ty + thumbSize / 2, thumbSize / 2, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = Math.max(1, 1.5 * u);
        ctx.stroke();
        ctx.clip();

        if (p.image && p.image.naturalWidth > 0) {
          const sc = Math.max(thumbSize / p.image.naturalWidth, thumbSize / p.image.naturalHeight);
          const iw = p.image.naturalWidth * sc;
          const ih = p.image.naturalHeight * sc;
          ctx.drawImage(p.image, tx + (thumbSize - iw) / 2, ty + (thumbSize - ih) / 2, iw, ih);
        }
        ctx.restore();
      }

      ctx.fillStyle = '#0052CC';
      ctx.font = `700 ${Math.round((isPortrait ? 16 : 18) * u)}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(rightTag, rightBarX + rPadX + thumbsClusterW + rGap, textCenterY);
    }
  }

  // Optional subtle bottom-right MK monogram watermark
  if (config.showBottomMonogram) {
    const wmW = Math.round(54 * u);
    const wmH = Math.round(34 * u);
    const wmX = w - safeSide - wmW;
    const wmY = h - Math.round(24 * u) - wmH;

    ctx.save();
    ctx.globalAlpha = 0.72 * barEnter;
    drawMKBadge(ctx, wmX, wmY, wmW, wmH, 8 * u, config.badgeCode || 'MK');
    ctx.restore();
  }

  ctx.restore();
}

export function computeTargetDimensions(
  videoWidth: number,
  videoHeight: number,
  quality: StudioConfig['exportQuality']
): { width: number; height: number } {
  const vw = Math.max(2, videoWidth || 1920);
  const vh = Math.max(2, videoHeight || 1080);
  const isPortrait = vh > vw;

  if (quality === 'native') {
    // Ensure even dimensions for H.264/VP9 encoders
    return {
      width: vw % 2 === 0 ? vw : vw + 1,
      height: vh % 2 === 0 ? vh : vh + 1,
    };
  }

  const targetShortSide = quality === '720p' ? 720 : 1080;
  const currentShortSide = isPortrait ? vw : vh;
  const scale = targetShortSide / currentShortSide;

  let outW = Math.round(vw * scale);
  let outH = Math.round(vh * scale);
  if (outW % 2 !== 0) outW += 1;
  if (outH % 2 !== 0) outH += 1;

  return { width: outW, height: outH };
}
