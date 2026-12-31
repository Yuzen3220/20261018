// 세라의 공격은 발사·순간이동·연사 시작 프레임부터 재생한다.
// 이펙트 시트는 뒤, 가산광, 앞 순으로 같은 배열을 세로로 쌓았다.
import { HERO_SHEETS } from './data.js';

const { cell, feet, scale } = HERO_SHEETS.archer;
const clips = [
  { key: 'J', cols: 5, frames: 13 },
  { key: 'Q', cols: 5, frames: 19 },
  { key: 'E', cols: 6, frames: 27, lift: [16,29,42,55,58.5,62,57.67,53.33,49,38,27,16,8] },
  { key: 'R', cols: 10, frames: 70 },
];
const ready = image => image.complete && image.naturalWidth > 0;
let thunder;

export function loadSera(img) {
  if (thunder) return;
  for (const clip of clips) {
    clip.body = img('hero_archer_' + clip.key + '.webp');
    clip.fx = img('effects/archer/' + clip.key + '.webp');
  }
  thunder = img('effects/archer/thunder.webp');
}

export function seraPose(h, cast, now) {
  if (h.ro || h.fl || h.fa) return;
  // 대시 중에는 연사가 잠시 멈추므로 복귀 시 시뮬레이션에 맞춰 이어 그린다.
  if (h.ch && Number.isFinite(h.streamMs) && ready(clips[3].body)) {
    return { clip: clips[3], frame: Math.min(54, Math.floor(h.streamMs / 20)), angle: h.a };
  }
  if (!cast) return;
  const clip = clips[cast.i];
  if (!clip || !ready(clip.body)) return;
  const frame = Math.max(0, Math.floor((now - cast.t) / 20));
  if (frame >= clip.frames) return;
  return { clip, frame, angle: cast.i === 3 ? h.a : cast.a };
}

export function drawSera(ctx, pose, x, y, size, alpha) {
  const { clip, frame, angle } = pose;
  const col = frame % clip.cols, row = Math.floor(frame / clip.cols);
  const rows = Math.ceil(clip.frames / clip.cols);
  const lift = (clip.lift?.[frame] || 0) / 2;
  ctx.save();
  ctx.translate(x, y + 12 * size);
  ctx.scale((Math.cos(angle) < 0 ? -1 : 1) * size * scale, size * scale);
  ctx.imageSmoothingEnabled = true;
  function layer(index) {
    if (!ready(clip.fx)) return;
    ctx.globalCompositeOperation = index === 1 ? 'lighter' : 'source-over';
    ctx.drawImage(clip.fx, col * 180, (row + index * rows) * 120, 180, 120, -96, -feet, 240, 160);
  }
  layer(0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(clip.body, col * cell, row * cell, cell, cell, -cell / 2, -feet - lift, cell, cell);
  ctx.globalAlpha = 1;
  layer(1);
  layer(2);
  ctx.restore();
}

// 섬광 도약은 이동·후속 시전과 무관하게 실제 범위 공격이 발생한 좌표에 그린다.
export function drawSeraThunder(ctx, f) {
  if (!thunder || !ready(thunder)) return false;
  const frame = Math.max(0, Math.floor((f.life - f.t) * 50));
  if (frame < 12) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(thunder, frame % 4 * 144, Math.floor(frame / 4) * 144, 144, 144,
      f.x - f.r, f.y - f.r * 1.75, f.r * 2, f.r * 2);
    ctx.restore();
  }
  return true;
}
