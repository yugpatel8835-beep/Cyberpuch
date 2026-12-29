import type { FighterState, FloatingCallout, Particle } from "./types";
import { getGloveSkin, getTierForLevel, type BotTierId, type GloveSkinId } from "./progression";

interface RenderContextState {
  mode?: "AI" | "VERSUS";
  level?: number;
  botTierId?: BotTierId;
  isBoss?: boolean;
  equippedSkin?: GloveSkinId;
  player: FighterState;
  ai: FighterState;
  time: number;
  shakeX: number;
  shakeY: number;
  hitFlash: number;
  koZoom: number;
  overdriveFlash?: number;
  aiReadPercent: number;
  particles: Particle[];
  callouts: FloatingCallout[];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function rainbowHex(time: number, offsetDeg = 0): string {
  const hue = (time * 120 + offsetDeg) % 360;
  return `hsl(${hue}, 95%, 64%)`;
}

export function renderArena(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderContextState
) {
  const {
    player,
    ai,
    time,
    shakeX,
    shakeY,
    hitFlash,
    koZoom,
    overdriveFlash = 0,
    aiReadPercent,
    particles,
    callouts,
    isBoss = false,
    level = 1,
    equippedSkin = "classic",
  } = state;

  const mode = state.mode ?? "AI";
  const tier = getTierForLevel(level);
  const tierId = state.botTierId ?? tier.id;
  const skin = getGloveSkin(equippedSkin);

  ctx.save();
  const zoom = 1 + koZoom * 0.14 + overdriveFlash * 0.06;
  ctx.translate(width / 2 + shakeX, height * 0.45 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-width / 2, -height * 0.45);

  const cx = width / 2;
  const horizonY = height * 0.42;
  const matTopW = Math.min(width * 0.72, 680);
  const matBotW = Math.max(width * 1.15, 760);

  // 1. Arena Background & Rafters
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, isBoss ? "#06050D" : "#070B12");
  bgGrad.addColorStop(0.45, "#0E1624");
  bgGrad.addColorStop(1, "#0B111C");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-60, -60, width + 120, height + 120);

  // Dramatic Overhead Spotlight Cone (tinted by Bot Tier & intensified on Boss Fights!)
  const spotColor =
    mode === "VERSUS"
      ? "rgba(59, 130, 246, 0.11)"
      : tierId === "omega"
      ? `hsla(${(time * 90) % 360}, 90%, 62%, ${isBoss ? 0.25 : 0.17})`
      : tier.spotlightColor;

  const spotGrad = ctx.createRadialGradient(
    cx,
    -height * 0.06,
    12,
    cx,
    horizonY + height * 0.08,
    Math.max(width, height) * (isBoss ? 0.66 : 0.56)
  );
  spotGrad.addColorStop(0, isBoss ? "rgba(255, 255, 255, 0.28)" : "rgba(226, 232, 240, 0.18)");
  spotGrad.addColorStop(0.38, spotColor);
  spotGrad.addColorStop(1, "rgba(9, 13, 20, 0)");
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, width, height);

  // Boss Diagonal Light Beams
  if (isBoss && mode === "AI") {
    const beamAlpha = 0.07 + 0.03 * Math.sin(time * 2.4);
    const beamColor = tierId === "omega" ? rainbowHex(time, 30) : tier.accentColor;
    ctx.save();
    ctx.globalAlpha = beamAlpha;
    ctx.fillStyle = beamColor;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(cx + side * width * 0.36, -20);
      ctx.lineTo(cx + side * width * 0.44, -20);
      ctx.lineTo(cx - side * 40, horizonY + 80);
      ctx.lineTo(cx - side * 120, horizonY + 80);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  // Subtle Crowd Silhouette Band
  ctx.fillStyle = "rgba(15, 23, 38, 0.9)";
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 12);
  const crowdCols = Math.max(18, Math.floor(width / 28));
  for (let i = 0; i <= crowdCols; i++) {
    const px = (i / crowdCols) * width;
    const bob = Math.sin(time * (isBoss ? 4.2 : 3.1) + i * 1.7) * (koZoom > 0 ? 5.5 : isBoss ? 2.6 : 1.5);
    const headH = 18 + ((i * 37) % 18) + bob;
    ctx.lineTo(px, horizonY - headH);
  }
  ctx.lineTo(width, horizonY + 12);
  ctx.closePath();
  ctx.fill();

  // Warm ambient arena rim lights in the rafters
  const lampCount = 5;
  for (let i = 0; i < lampCount; i++) {
    const lx = width * (0.16 + (i / (lampCount - 1)) * 0.68);
    const ly = height * 0.07;
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, isBoss ? 54 : 42);
    const lampTint =
      isBoss && mode === "AI"
        ? tierId === "omega"
          ? rainbowHex(time, i * 65)
          : tier.accentColor
        : i === 2
        ? "#F8FAFC"
        : "#60A5FA";
    lg.addColorStop(0, lampTint);
    lg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalAlpha = isBoss ? 0.36 : 0.25;
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, isBoss ? 54 : 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Ring Canvas Mat (Perspective Trapezoid)
  const matGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  matGrad.addColorStop(0, isBoss ? "#1D2437" : "#192538");
  matGrad.addColorStop(0.5, "#151F30");
  matGrad.addColorStop(1, "#0D1421");
  ctx.fillStyle = matGrad;
  ctx.beginPath();
  ctx.moveTo(cx - matTopW / 2, horizonY);
  ctx.lineTo(cx + matTopW / 2, horizonY);
  ctx.lineTo(cx + matBotW / 2, height + 30);
  ctx.lineTo(cx - matBotW / 2, height + 30);
  ctx.closePath();
  ctx.fill();

  // Mat Border Stripe
  ctx.strokeStyle =
    mode === "AI" && isBoss
      ? tierId === "omega"
        ? rainbowHex(time)
        : tier.accentColor
      : "rgba(59, 130, 246, 0.28)";
  ctx.lineWidth = isBoss ? 4 : 3;
  ctx.globalAlpha = isBoss ? 0.65 : 1;
  ctx.beginPath();
  ctx.moveTo(cx - matTopW / 2, horizonY + 2);
  ctx.lineTo(cx + matTopW / 2, horizonY + 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Center Ring Circle (Perspective Ellipse)
  ctx.save();
  ctx.translate(cx, horizonY + (height - horizonY) * 0.34);
  ctx.scale(1, 0.26);
  ctx.strokeStyle =
    mode === "AI" && isBoss
      ? tierId === "omega"
        ? rainbowHex(time, 120)
        : tier.accentColor
      : "rgba(148, 163, 184, 0.14)";
  ctx.globalAlpha = isBoss ? 0.38 : 1;
  ctx.lineWidth = isBoss ? 5 : 4;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(width * 0.32, 185), 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(245, 158, 11, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(width * 0.21, 120), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3. Corner Posts & Taut Ring Ropes
  const leftPostX = cx - matTopW / 2;
  const rightPostX = cx + matTopW / 2;
  const postTopY = horizonY - Math.min(height * 0.26, 130);

  const ropeOffsets = [0.22, 0.52, 0.82];
  ropeOffsets.forEach((ratio, idx) => {
    const ry = postTopY + (horizonY - postTopY) * ratio;
    const ropeColor =
      mode === "AI" && isBoss && idx === 1
        ? tierId === "omega"
          ? rainbowHex(time, 60)
          : tier.accentColor
        : idx === 0
        ? "#3B82F6"
        : idx === 1
        ? "#64748B"
        : "#EF4444";
    ctx.strokeStyle = ropeColor;
    ctx.globalAlpha = isBoss ? 0.78 : 0.58;
    ctx.lineWidth = idx === 1 ? (isBoss ? 3.5 : 2.5) : 3;
    ctx.beginPath();
    ctx.moveTo(-20, ry + 12);
    ctx.lineTo(leftPostX, ry);
    ctx.lineTo(rightPostX, ry);
    ctx.lineTo(width + 20, ry + 12);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  [
    { x: leftPostX, color: "#2563EB" },
    { x: rightPostX, color: mode === "AI" ? (tierId === "omega" ? rainbowHex(time) : tier.accentColor) : "#DC2626" },
  ].forEach((post) => {
    ctx.fillStyle = "#1E293B";
    drawRoundedRect(ctx, post.x - 8, postTopY - 8, 16, horizonY - postTopY + 12, 4);
    ctx.fill();
    ctx.fillStyle = post.color;
    drawRoundedRect(ctx, post.x - 10, postTopY + 8, 20, 22, 5);
    ctx.fill();
    drawRoundedRect(ctx, post.x - 10, postTopY + (horizonY - postTopY) * 0.58, 20, 22, 5);
    ctx.fill();
  });

  // 4. Compute Character Scales
  const unit = Math.min(width, height * 1.15);
  const aiScale = Math.max(0.72, Math.min(1.28, unit / 420));

  if (mode === "VERSUS") {
    const sideScale = Math.max(0.68, Math.min(1.24, Math.min(width / 370, height / 280)));
    const ringFloorY = horizonY + (height - horizonY) * 0.62;
    const gap = Math.max(66, Math.min(108, width * 0.21));
    const p1X = cx - gap;
    const p2X = cx + gap;

    ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
    ctx.beginPath();
    ctx.ellipse(p1X, ringFloorY + 6 * sideScale, 52 * sideScale, 11 * sideScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p2X, ringFloorY + 6 * sideScale, 52 * sideScale, 11 * sideScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, horizonY + 8);
    ctx.lineTo(cx, ringFloorY + 28 * sideScale);
    ctx.stroke();
    ctx.setLineDash([]);

    const p1Attacking =
      player.action === "jab_strike" ||
      player.action === "hook_strike" ||
      player.action === "overdrive_strike";
    if (p1Attacking) {
      drawSideBoxer(ctx, p2X, ringFloorY, sideScale, -1, ai, time, "P2", "#DC2626", "#F59E0B");
      drawSideBoxer(ctx, p1X, ringFloorY, sideScale, 1, player, time, "P1", skin.fill, skin.trim);
    } else {
      drawSideBoxer(ctx, p1X, ringFloorY, sideScale, 1, player, time, "P1", skin.fill, skin.trim);
      drawSideBoxer(ctx, p2X, ringFloorY, sideScale, -1, ai, time, "P2", "#DC2626", "#F59E0B");
    }
  } else {
    const aiBaseY = horizonY + (height - horizonY) * 0.36;

    ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
    ctx.beginPath();
    ctx.ellipse(cx, aiBaseY + 16 * aiScale, (isBoss ? 86 : 74) * aiScale, 16 * aiScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss floor aura ring
    if (isBoss && ai.action !== "ko") {
      ctx.save();
      ctx.strokeStyle = tierId === "omega" ? rainbowHex(time) : tier.accentColor;
      ctx.globalAlpha = 0.45 + 0.2 * Math.sin(time * 5);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, aiBaseY + 16 * aiScale, 92 * aiScale, 20 * aiScale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawAIOpponent(ctx, cx, aiBaseY, aiScale, ai, time, aiReadPercent, tierId, isBoss);

    const playerBaseY = height - 4;
    const playerScale = Math.max(0.78, Math.min(1.32, unit / 390));
    drawPlayerBoxer(ctx, cx, playerBaseY, playerScale, player, time, skin.fill, skin.trim, skin.glow);
  }

  // 7. Particles
  particles.forEach((p) => {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === "ring") {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4 * alpha + 1;
      const radius = p.size * (2.0 - alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === "spark") {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.6, p.size * 1.1, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 8. Floating Arcade Impact Callouts
  callouts.forEach((c) => {
    const t = c.life / c.maxLife;
    const alpha = t > 0.7 ? 1 : t / 0.7;
    const pop = t > 0.85 ? 1 + (t - 0.85) * 1.8 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale * pop, c.scale * pop);
    ctx.font = `700 ${Math.round(28 * Math.max(0.85, aiScale * 0.92))}px "Oswald", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#090D14";
    ctx.strokeText(c.text, 0, 0);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);

    if (c.subtext) {
      ctx.font = `600 13px "JetBrains Mono", monospace`;
      ctx.lineWidth = 3;
      ctx.strokeText(c.subtext, 0, 24);
      ctx.fillStyle = "#F1F5F9";
      ctx.fillText(c.subtext, 0, 24);
    }
    ctx.restore();
  });

  // Overdrive golden screen vignette
  if (overdriveFlash > 0) {
    ctx.fillStyle = `rgba(250, 204, 21, ${overdriveFlash * 0.2})`;
    ctx.fillRect(-60, -60, width + 120, height + 120);
  }

  // Hit impact flash overlay
  if (hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 244, 214, ${hitFlash * 0.24})`;
    ctx.fillRect(-60, -60, width + 120, height + 120);
  }

  ctx.restore();
}

function getSuitPalette(tierId: BotTierId, time: number) {
  switch (tierId) {
    case "scrap":
      return {
        legs: "#3D2B1F",
        shorts: "#2B1E14",
        belt: "#D97706",
        torso: "#78350F",
        shoulder: "#92400E",
        trim: "#F59E0B",
        head: "#5C2F16",
        glove: "#B45309",
        gloveTrim: "#FCD34D",
        visor: "#F59E0B",
      };
    case "volt":
      return {
        legs: "#0F2942",
        shorts: "#082F49",
        belt: "#38BDF8",
        torso: "#0C4A6E",
        shoulder: "#0284C7",
        trim: "#7DD3FC",
        head: "#0E3B5C",
        glove: "#0284C7",
        gloveTrim: "#A5F3FC",
        visor: "#38BDF8",
      };
    case "crimson":
      return {
        legs: "#334155",
        shorts: "#1E293B",
        belt: "#EF4444",
        torso: "#7F1D1D",
        shoulder: "#475569",
        trim: "#F87171",
        head: "#475569",
        glove: "#991B1B",
        gloveTrim: "#FCA5A5",
        visor: "#EF4444",
      };
    case "viper":
      return {
        legs: "#110E1F",
        shorts: "#090711",
        belt: "#A855F7",
        torso: "#1E1635",
        shoulder: "#3B0764",
        trim: "#C084FC",
        head: "#140F24",
        glove: "#6B21A8",
        gloveTrim: "#E879F9",
        visor: "#D946EF",
      };
    case "solar":
      return {
        legs: "#CBD5E1",
        shorts: "#B45309",
        belt: "#FACC15",
        torso: "#F8FAFC",
        shoulder: "#E2E8F0",
        trim: "#F59E0B",
        head: "#F8FAFC",
        glove: "#D97706",
        gloveTrim: "#FEF08A",
        visor: "#FACC15",
      };
    case "void":
      return {
        legs: "#090D12",
        shorts: "#052E16",
        belt: "#10B981",
        torso: "#0F171A",
        shoulder: "#064E3B",
        trim: "#34D399",
        head: "#090D12",
        glove: "#065F46",
        gloveTrim: "#4ADE80",
        visor: "#4ADE80",
      };
    case "omega": {
      const r1 = rainbowHex(time, 0);
      const r2 = rainbowHex(time, 120);
      const r3 = rainbowHex(time, 240);
      return {
        legs: "#1E293B",
        shorts: "#0F172A",
        belt: r1,
        torso: "#F1F5F9",
        shoulder: "#1E293B",
        trim: r2,
        head: "#F8FAFC",
        glove: "#0F172A",
        gloveTrim: r3,
        visor: r1,
      };
    }
  }
}

function drawAIOpponent(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  s: number,
  ai: FighterState,
  time: number,
  aiReadPercent: number,
  tierId: BotTierId,
  isBoss: boolean
) {
  const pal = getSuitPalette(tierId, time);
  const prog = ai.actionDuration > 0 ? 1 - ai.actionTimer / ai.actionDuration : 0;
  const idleBob = Math.sin(time * (tierId === "viper" || tierId === "omega" ? 5.6 : 4.2)) * 5;
  const idleSway = Math.sin(time * 2.2) * (tierId === "viper" ? 11 : 7);
  const sizeBoost = isBoss ? 1.07 : tierId === "crimson" ? 1.06 : tierId === "viper" ? 0.96 : 1;

  let offsetX = idleSway;
  let offsetY = idleBob;
  let tilt = Math.sin(time * 2.2) * 0.035;
  let headTilt = 0;

  let leftGloveX = -56;
  let leftGloveY = -126 + idleBob * 0.6;
  let leftGloveScale = 1;

  let rightGloveX = 56;
  let rightGloveY = -126 + idleBob * 0.6;
  let rightGloveScale = 1;

  const isRight = ai.handSide === "right";
  const sign = isRight ? 1 : -1;

  let visorColor = aiReadPercent >= 65 ? "#F59E0B" : pal.visor;
  let showDangerHalo = false;
  let isSpecial = false;

  if (ai.action === "block") {
    offsetY += 10;
    leftGloveX = -26;
    leftGloveY = -148;
    rightGloveX = 26;
    rightGloveY = -148;
    leftGloveScale = 1.18;
    rightGloveScale = 1.18;
    visorColor = "#FBBF24";
  } else if (ai.action === "dodge_left" || ai.action === "dodge_right") {
    const dir = ai.action === "dodge_left" ? -1 : 1;
    const slipCurve = Math.sin(prog * Math.PI);
    offsetX = dir * 74 * slipCurve;
    offsetY = 14 * slipCurve;
    tilt = dir * 0.26 * slipCurve;
  } else if (ai.action === "jab_windup") {
    const k = easeOutCubic(prog);
    offsetX = sign * -16 * k;
    offsetY = -6 * k;
    tilt = sign * -0.09 * k;
    visorColor = "#F59E0B";
    showDangerHalo = true;
    if (isRight) {
      rightGloveX = 76;
      rightGloveY = -132 - 14 * k;
      rightGloveScale = 1.12;
    } else {
      leftGloveX = -76;
      leftGloveY = -132 - 14 * k;
      leftGloveScale = 1.12;
    }
  } else if (ai.action === "jab_strike") {
    const punch = Math.sin(Math.min(1, prog * 1.4) * Math.PI);
    offsetY = 8 * punch;
    tilt = sign * 0.1 * punch;
    visorColor = "#EF4444";
    if (isRight) {
      rightGloveX = 56 - 44 * punch;
      rightGloveY = -126 + 74 * punch;
      rightGloveScale = 1 + 0.95 * punch;
    } else {
      leftGloveX = -56 + 44 * punch;
      leftGloveY = -126 + 74 * punch;
      leftGloveScale = 1 + 0.95 * punch;
    }
  } else if (ai.action === "hook_windup" || ai.action === "counter_windup" || ai.action === "boss_special_windup") {
    const k = easeOutCubic(prog);
    isSpecial = ai.action === "boss_special_windup";
    offsetX = sign * -38 * k;
    offsetY = isSpecial ? -18 * k : 6 * k;
    tilt = isSpecial ? 0 : sign * -0.22 * k;
    visorColor = isSpecial ? "#FFFFFF" : ai.action === "counter_windup" ? "#FF3B30" : "#F97316";
    showDangerHalo = true;
    if (isSpecial) {
      leftGloveX = -104;
      rightGloveX = 104;
      leftGloveY = -148 - 22 * k;
      rightGloveY = -148 - 22 * k;
      leftGloveScale = 1.35;
      rightGloveScale = 1.35;
    } else if (isRight) {
      rightGloveX = 96 + 24 * k;
      rightGloveY = -112 - 22 * k;
      rightGloveScale = 1.25 + 0.15 * k;
    } else {
      leftGloveX = -96 - 24 * k;
      leftGloveY = -112 - 22 * k;
      leftGloveScale = 1.25 + 0.15 * k;
    }
  } else if (ai.action === "hook_strike" || ai.action === "counter_strike" || ai.action === "boss_special_strike") {
    const punch = Math.sin(Math.min(1, prog * 1.35) * Math.PI);
    isSpecial = ai.action === "boss_special_strike";
    offsetY = (isSpecial ? 32 : 18) * punch;
    tilt = isSpecial ? 0 : sign * 0.25 * punch;
    visorColor = "#EF4444";
    if (isSpecial) {
      leftGloveX = -90 + 68 * punch;
      rightGloveX = 90 - 68 * punch;
      leftGloveY = -142 + 106 * punch;
      rightGloveY = -142 + 106 * punch;
      leftGloveScale = 1.3 + 0.9 * punch;
      rightGloveScale = 1.3 + 0.9 * punch;
    } else if (isRight) {
      rightGloveX = 110 - 122 * easeInOutQuad(Math.min(1, prog * 1.4));
      rightGloveY = -118 + 78 * punch;
      rightGloveScale = 1.15 + 1.05 * punch;
    } else {
      leftGloveX = -110 + 122 * easeInOutQuad(Math.min(1, prog * 1.4));
      leftGloveY = -118 + 78 * punch;
      leftGloveScale = 1.15 + 1.05 * punch;
    }
  } else if (ai.action === "hit") {
    const recoil = Math.sin(prog * Math.PI);
    offsetX = sign * 22 * recoil;
    offsetY = -10 * recoil;
    tilt = sign * 0.19 * recoil;
    headTilt = sign * 0.28 * recoil;
    leftGloveX = -68;
    rightGloveX = 68;
    leftGloveY = -106;
    rightGloveY = -106;
    visorColor = "#FFFFFF";
  } else if (ai.action === "stunned") {
    offsetX = Math.sin(time * 18) * 14;
    tilt = Math.sin(time * 12) * 0.16;
    headTilt = Math.sin(time * 14) * 0.22;
    leftGloveY = -98;
    rightGloveY = -98;
    visorColor = "#FACC15";
  } else if (ai.action === "ko") {
    const fall = easeOutCubic(ai.koFallProgress);
    offsetY = fall * 92;
    offsetX = fall * 26;
    tilt = fall * 0.95;
    leftGloveX = -78 - fall * 20;
    rightGloveX = 78 + fall * 15;
    leftGloveY = -90 + fall * 45;
    rightGloveY = -90 + fall * 50;
    visorColor = "#475569";
  }

  ctx.save();
  ctx.translate(baseX + offsetX * s, baseY + offsetY * s);
  ctx.scale(s * sizeBoost, s * sizeBoost);
  ctx.rotate(tilt);

  // Back ornaments per suit tier!
  if (tierId === "solar" || tierId === "omega") {
    // Solar Halo / Holographic God-Tier Wing Halo
    ctx.save();
    ctx.translate(0, -172);
    ctx.strokeStyle = tierId === "omega" ? rainbowHex(time, 45) : "#FACC15";
    ctx.lineWidth = isBoss ? 5 : 4;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, tierId === "omega" ? 72 : 62, 0, Math.PI * 2);
    ctx.stroke();

    if (tierId === "omega") {
      // Twin prismatic halo wing fins
      [-1, 1].forEach((side) => {
        ctx.fillStyle = rainbowHex(time, side > 0 ? 180 : 90);
        ctx.beginPath();
        ctx.moveTo(side * 46, 8);
        ctx.lineTo(side * 108, -32);
        ctx.lineTo(side * 86, 26);
        ctx.lineTo(side * 44, 34);
        ctx.closePath();
        ctx.fill();
      });
    }
    ctx.restore();
  } else if (tierId === "viper") {
    // Flowing stealth ninja sash tails
    ctx.save();
    ctx.fillStyle = "#7C3AED";
    ctx.globalAlpha = 0.85;
    const wave = Math.sin(time * 9) * 14;
    ctx.beginPath();
    ctx.moveTo(-14, -158);
    ctx.quadraticCurveTo(-56, -138 + wave, -78, -98 + wave * 0.7);
    ctx.lineTo(-62, -92 + wave * 0.7);
    ctx.quadraticCurveTo(-40, -128 + wave, -10, -148);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (tierId === "void") {
    // Dark matter floating glitch shards
    ctx.save();
    ctx.fillStyle = "#4ADE80";
    for (let i = 0; i < 4; i++) {
      const jitter = Math.sin(time * 18 + i * 3.1) * 10;
      const gx = (i % 2 === 0 ? -74 : 62) + jitter * 0.5;
      const gy = -170 + i * 24 + jitter * 0.3;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(gx, gy, 18, 3);
    }
    ctx.restore();
  }

  // Telegraph danger halo
  if (showDangerHalo) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 28);
    const hg = ctx.createRadialGradient(0, -148, 8, 0, -148, isSpecial ? 128 : 94);
    hg.addColorStop(
      0,
      isSpecial
        ? tierId === "omega"
          ? `hsla(${(time * 220) % 360}, 95%, 65%, ${0.6 * pulse})`
          : `rgba(239, 68, 68, ${0.62 * pulse})`
        : `rgba(239, 68, 68, ${0.44 * pulse})`
    );
    hg.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, -148, isSpecial ? 128 : 94, 0, Math.PI * 2);
    ctx.fill();
  }

  const isFlashing = ai.flashTimer > 0;

  // Legs
  ctx.fillStyle = pal.legs;
  drawRoundedRect(ctx, -40, -56, 32, 62, 10);
  ctx.fill();
  drawRoundedRect(ctx, 8, -56, 32, 62, 10);
  ctx.fill();

  // Shorts
  ctx.fillStyle = pal.shorts;
  drawRoundedRect(ctx, -46, -84, 92, 42, 10);
  ctx.fill();
  ctx.fillStyle = pal.belt;
  drawRoundedRect(ctx, -46, -84, 92, 11, 5);
  ctx.fill();

  // Torso (wider heavy chest for CrimsonTank!)
  const chestW = tierId === "crimson" ? 68 : tierId === "viper" ? 50 : 58;
  ctx.fillStyle = isFlashing ? "#FFFFFF" : pal.torso;
  ctx.beginPath();
  ctx.moveTo(-chestW, -146);
  ctx.quadraticCurveTo(0, -162, chestW, -146);
  ctx.lineTo(42, -78);
  ctx.lineTo(-42, -78);
  ctx.closePath();
  ctx.fill();

  // Suit Chest Accent Lines
  ctx.strokeStyle = isFlashing ? "#FFFFFF" : pal.trim;
  ctx.lineWidth = tierId === "crimson" ? 3.5 : 2.5;
  ctx.beginPath();
  ctx.moveTo(-chestW * 0.62, -138);
  ctx.lineTo(-22, -96);
  ctx.lineTo(22, -96);
  ctx.lineTo(chestW * 0.62, -138);
  ctx.stroke();

  // Core Gem / Reactor
  ctx.fillStyle = isFlashing ? "#FFFFFF" : visorColor;
  if (tierId === "omega" || tierId === "solar") {
    ctx.beginPath();
    ctx.moveTo(0, -132);
    ctx.lineTo(14, -118);
    ctx.lineTo(0, -104);
    ctx.lineTo(-14, -118);
    ctx.closePath();
    ctx.fill();
  } else {
    drawRoundedRect(ctx, -13, -124, 26, 9, 4);
    ctx.fill();
  }

  // Shoulders (unique silhouette per suit!)
  ctx.fillStyle = isFlashing ? "#FFFFFF" : pal.shoulder;
  if (tierId === "crimson") {
    drawRoundedRect(ctx, -78, -160, 34, 34, 9);
    ctx.fill();
    drawRoundedRect(ctx, 44, -160, 34, 34, 9);
    ctx.fill();
  } else if (tierId === "volt" || tierId === "solar" || tierId === "omega") {
    ctx.beginPath();
    ctx.arc(-52, -138, 22, 0, Math.PI * 2);
    ctx.arc(52, -138, 22, 0, Math.PI * 2);
    ctx.fill();
    // Shoulder crest spikes
    ctx.fillStyle = pal.trim;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 46, -154);
      ctx.lineTo(side * 74, -168);
      ctx.lineTo(side * 66, -142);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    ctx.beginPath();
    ctx.arc(-52, -138, 20, 0, Math.PI * 2);
    ctx.arc(52, -138, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = "#1E293B";
  drawRoundedRect(ctx, -14, -166, 28, 20, 6);
  ctx.fill();

  // Head + Unique Helmet/Visor
  ctx.save();
  ctx.translate(0, -184);
  ctx.rotate(headTilt);

  // VoltStriker lightning antenna fins
  if (tierId === "volt") {
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 3.5;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 18, -32);
      ctx.lineTo(side * 28, -50);
      ctx.stroke();
    });
  }

  // Omega Prime crown crest
  if (isBoss || tierId === "omega") {
    ctx.fillStyle = tierId === "omega" ? rainbowHex(time, 90) : "#FACC15";
    ctx.beginPath();
    ctx.moveTo(-20, -32);
    ctx.lineTo(-14, -48);
    ctx.lineTo(-5, -36);
    ctx.lineTo(0, -54);
    ctx.lineTo(5, -36);
    ctx.lineTo(14, -48);
    ctx.lineTo(20, -32);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = isFlashing ? "#FFFFFF" : pal.head;
  drawRoundedRect(ctx, -30, -34, 60, 60, tierId === "crimson" ? 10 : 18);
  ctx.fill();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Chin guard
  ctx.fillStyle = "#090D14";
  drawRoundedRect(ctx, -20, 6, 40, 18, 8);
  ctx.fill();

  // Visor Screen
  ctx.fillStyle = "#05070B";
  drawRoundedRect(ctx, -24, -16, 48, 20, 7);
  ctx.fill();

  if (ai.action === "ko") {
    ctx.fillStyle = "#334155";
    ctx.fillRect(-16, -7, 32, 3);
  } else if (ai.action === "stunned") {
    ctx.strokeStyle = "#FACC15";
    ctx.lineWidth = 2.5;
    [-11, 11].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex, -6, 5, time * 10, time * 10 + Math.PI * 1.4);
      ctx.stroke();
    });
  } else if (tierId === "scrap") {
    // ScrapBot single retro glowing eye lens
    ctx.fillStyle = visorColor;
    ctx.beginPath();
    ctx.arc(0, -6, 7.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tierId === "crimson") {
    // Heavy steel visor slit
    ctx.fillStyle = visorColor;
    ctx.shadowColor = visorColor;
    ctx.shadowBlur = 10;
    ctx.fillRect(-20, -9, 40, 6);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = visorColor;
    ctx.shadowColor = visorColor;
    ctx.shadowBlur = showDangerHalo ? 14 : 9;
    drawRoundedRect(ctx, -18, -9, 13, showDangerHalo ? 7 : 6, 2.5);
    ctx.fill();
    drawRoundedRect(ctx, 5, -9, 13, showDangerHalo ? 7 : 6, 2.5);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Spinning stun stars
  if (ai.action === "stunned") {
    for (let i = 0; i < 3; i++) {
      const ang = time * 6 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 32, -42 + Math.sin(ang) * 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Connecting Forearms
  ctx.strokeStyle = isFlashing ? "#FFFFFF" : pal.shoulder;
  ctx.lineWidth = tierId === "crimson" ? 21 : 18;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-52, -138);
  ctx.lineTo(leftGloveX, leftGloveY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(52, -138);
  ctx.lineTo(rightGloveX, rightGloveY);
  ctx.stroke();

  // AI Boxing Gloves
  drawBoxingGlove(ctx, leftGloveX, leftGloveY, 24 * leftGloveScale, pal.glove, pal.gloveTrim, false);
  drawBoxingGlove(ctx, rightGloveX, rightGloveY, 24 * rightGloveScale, pal.glove, pal.gloveTrim, true);

  // Shield Arc when AI blocks
  if (ai.action === "block") {
    ctx.strokeStyle = tierId === "omega" ? rainbowHex(time) : pal.trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -148, 58, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayerBoxer(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  s: number,
  player: FighterState,
  time: number,
  gloveFill: string,
  gloveTrim: string,
  gloveGlow: string
) {
  const prog = player.actionDuration > 0 ? 1 - player.actionTimer / player.actionDuration : 0;
  const idleBob = Math.sin(time * 4.1 + 1.2) * 4;

  let bodyX = 0;
  let bodyY = idleBob;
  let bodyTilt = 0;

  let lGloveX = -68;
  let lGloveY = -102 + idleBob * 0.5;
  let lScale = 1.05;

  let rGloveX = 68;
  let rGloveY = -102 + idleBob * 0.5;
  let rScale = 1.05;

  const isRight = player.handSide === "right";
  const sign = isRight ? 1 : -1;

  if (player.action === "block") {
    bodyY += 12;
    lGloveX = -32;
    lGloveY = -132;
    rGloveX = 32;
    rGloveY = -132;
    lScale = 1.22;
    rScale = 1.22;
  } else if (player.action === "dodge_left" || player.action === "dodge_right") {
    const dir = player.action === "dodge_left" ? -1 : 1;
    const slip = Math.sin(prog * Math.PI);
    bodyX = dir * 92 * slip;
    bodyY = 20 * slip;
    bodyTilt = dir * 0.24 * slip;
    lGloveY = -114 + 12 * slip;
    rGloveY = -114 + 12 * slip;
  } else if (player.action === "jab_windup") {
    const k = easeOutCubic(prog);
    if (isRight) {
      rGloveY = -92 + 12 * k;
      rGloveX = 72;
    } else {
      lGloveY = -92 + 12 * k;
      lGloveX = -72;
    }
  } else if (player.action === "jab_strike") {
    const p = Math.sin(Math.min(1, prog * 1.45) * Math.PI);
    bodyY = -12 * p;
    bodyTilt = sign * -0.07 * p;
    if (isRight) {
      rGloveX = 68 - 54 * p;
      rGloveY = -102 - 118 * p;
      rScale = 1.05 - 0.34 * p;
    } else {
      lGloveX = -68 + 54 * p;
      lGloveY = -102 - 118 * p;
      lScale = 1.05 - 0.34 * p;
    }
  } else if (player.action === "hook_windup") {
    const k = easeOutCubic(prog);
    bodyX = sign * 24 * k;
    bodyTilt = sign * 0.12 * k;
    if (isRight) {
      rGloveX = 96 + 34 * k;
      rGloveY = -74;
      rScale = 1.18;
    } else {
      lGloveX = -96 - 34 * k;
      lGloveY = -74;
      lScale = 1.18;
    }
  } else if (player.action === "hook_strike") {
    const arc = easeOutCubic(Math.min(1, prog * 1.45));
    const retract = prog > 0.72 ? (prog - 0.72) / 0.28 : 0;
    const f = arc * (1 - retract * 0.7);
    bodyX = sign * -22 * f;
    bodyTilt = sign * -0.16 * f;
    if (isRight) {
      rGloveX = 126 - 148 * f;
      rGloveY = -88 - 134 * Math.sin(f * Math.PI * 0.62);
      rScale = 1.24 - 0.42 * f;
    } else {
      lGloveX = -126 + 148 * f;
      lGloveY = -88 - 134 * Math.sin(f * Math.PI * 0.62);
      lScale = 1.24 - 0.42 * f;
    }
  } else if (player.action === "overdrive_windup") {
    const k = easeOutCubic(prog);
    bodyY = 34 * k;
    rGloveX = 28;
    rGloveY = -36 + 22 * k;
    rScale = 1.4;
  } else if (player.action === "overdrive_strike") {
    const soar = easeOutCubic(Math.min(1, prog * 1.4));
    bodyY = 18 - 44 * soar;
    rGloveX = 24 - 24 * soar;
    rGloveY = -20 - 255 * soar;
    rScale = 1.5 - 0.35 * soar;
  } else if (player.action === "hit") {
    const recoil = Math.sin(prog * Math.PI);
    bodyY = 26 * recoil;
    bodyTilt = sign * 0.14 * recoil;
    lGloveY = -82;
    rGloveY = -82;
  } else if (player.action === "ko") {
    bodyY = easeOutCubic(player.koFallProgress) * 140;
  }

  ctx.save();
  ctx.translate(baseX + bodyX * s, baseY + bodyY * s);
  ctx.scale(s, s);
  ctx.rotate(bodyTilt);

  // Slip-window counter aura
  if (player.slipWindow > 0 && player.action !== "ko") {
    ctx.strokeStyle = "rgba(16, 185, 129, 0.72)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -68, 72, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Overdrive Uppercut rising golden beam!
  if (player.action === "overdrive_strike" || player.action === "overdrive_windup") {
    const og = ctx.createLinearGradient(0, 0, 0, -290);
    og.addColorStop(0, "rgba(250, 204, 21, 0.7)");
    og.addColorStop(0.55, "rgba(249, 115, 22, 0.42)");
    og.addColorStop(1, "rgba(250, 204, 21, 0)");
    ctx.fillStyle = og;
    drawRoundedRect(ctx, -38, -290, 76, 290, 28);
    ctx.fill();
  }

  // Hook motion smear arc
  if (player.action === "hook_strike") {
    ctx.strokeStyle = gloveGlow;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (isRight) {
      ctx.arc(20, -110, 96, -0.15, -Math.PI * 0.56, true);
    } else {
      ctx.arc(-20, -110, 96, Math.PI + 0.15, -Math.PI * 0.44, false);
    }
    ctx.stroke();
  }

  // Back of shoulders & jersey
  ctx.fillStyle = player.flashTimer > 0 ? "#FCA5A5" : "#1D4ED8";
  ctx.beginPath();
  ctx.moveTo(-78, 18);
  ctx.quadraticCurveTo(-84, -44, -48, -58);
  ctx.lineTo(48, -58);
  ctx.quadraticCurveTo(84, -44, 78, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#60A5FA";
  ctx.globalAlpha = 0.25;
  drawRoundedRect(ctx, -62, -52, 16, 62, 6);
  ctx.fill();
  drawRoundedRect(ctx, 46, -52, 16, 62, 6);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Back of head
  ctx.fillStyle = "#172033";
  ctx.beginPath();
  ctx.arc(0, -76, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3B82F6";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -76, 30, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Forearms
  ctx.strokeStyle = "#1E3A8A";
  ctx.lineWidth = 20;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-62, -46);
  ctx.lineTo(lGloveX, lGloveY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(62, -46);
  ctx.lineTo(rGloveX, rGloveY);
  ctx.stroke();

  // Player Equipped Glove Skins with subtle glow!
  const isOD = player.action === "overdrive_strike" || player.action === "overdrive_windup";
  const effectiveFill = isOD ? "#FACC15" : gloveFill;
  const effectiveTrim = isOD ? "#FFFFFF" : gloveTrim;
  ctx.save();
  ctx.shadowColor = isOD ? "#FACC15" : gloveGlow;
  ctx.shadowBlur = isOD ? 26 : 12;
  drawBoxingGlove(ctx, lGloveX, lGloveY, 29 * lScale, effectiveFill, effectiveTrim, false);
  drawBoxingGlove(ctx, rGloveX, rGloveY, 29 * rScale, effectiveFill, effectiveTrim, true);
  ctx.restore();

  if (player.action === "block") {
    ctx.strokeStyle = "rgba(16, 185, 129, 0.72)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -132, 62, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBoxingGlove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  accent: string,
  flipThumb: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "#0F172A";
  drawRoundedRect(ctx, -r * 0.56, r * 0.44, r * 1.12, r * 0.46, r * 0.18);
  ctx.fill();
  ctx.fillStyle = accent;
  drawRoundedRect(ctx, -r * 0.52, r * 0.52, r * 1.04, r * 0.16, 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  const thumbX = flipThumb ? -r * 0.62 : r * 0.62;
  ctx.beginPath();
  ctx.ellipse(thumbX, r * 0.16, r * 0.34, r * 0.5, flipThumb ? -0.35 : 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.32, r * 0.34, r * 0.2, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(9, 13, 20, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawSideBoxer(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  s: number,
  facing: 1 | -1,
  fighter: FighterState,
  time: number,
  label: "P1" | "P2",
  gloveColor: string,
  gloveTrim: string
) {
  const isP1 = label === "P1";
  const bodyColor = isP1 ? "#1E3A8A" : "#334155";
  const trunkColor = isP1 ? "#0F172A" : "#1E293B";
  const accentColor = isP1 ? "#3B82F6" : "#EF4444";
  const visorColor = isP1 ? "#60A5FA" : "#F59E0B";

  const prog = fighter.actionDuration > 0 ? 1 - fighter.actionTimer / fighter.actionDuration : 0;
  const bob = Math.sin(time * 4.2 + (isP1 ? 0 : 1.8)) * 4;

  let offsetX = 0;
  let offsetY = bob;
  let torsoTilt = 0.08;
  let headTilt = 0;

  let leadGloveX = 48;
  let leadGloveY = -114 + bob * 0.6;
  let leadScale = 1;

  let rearGloveX = 20;
  let rearGloveY = -104 + bob * 0.5;
  let rearScale = 0.96;

  let showTelegraph = false;

  if (fighter.action === "block") {
    offsetX = -10;
    offsetY += 6;
    torsoTilt = -0.06;
    leadGloveX = 34;
    leadGloveY = -132;
    rearGloveX = 16;
    rearGloveY = -124;
    leadScale = 1.12;
    rearScale = 1.08;
  } else if (fighter.action === "dodge_left" || fighter.action === "dodge_right") {
    const slip = Math.sin(prog * Math.PI);
    offsetX = -44 * slip;
    offsetY += 18 * slip;
    torsoTilt = -0.28 * slip;
    leadGloveX = 30;
    leadGloveY = -98 + 10 * slip;
  } else if (fighter.action === "jab_windup") {
    const k = easeOutCubic(prog);
    offsetX = -10 * k;
    leadGloveX = 30 - 12 * k;
    leadGloveY = -118;
    showTelegraph = true;
  } else if (fighter.action === "jab_strike") {
    const p = Math.sin(Math.min(1, prog * 1.45) * Math.PI);
    offsetX = 24 * p;
    torsoTilt = 0.2 * p;
    leadGloveX = 48 + 92 * p;
    leadGloveY = -126 - 8 * p;
    leadScale = 1 + 0.18 * p;
  } else if (fighter.action === "hook_windup") {
    const k = easeOutCubic(prog);
    offsetX = -22 * k;
    torsoTilt = -0.22 * k;
    rearGloveX = -26 - 18 * k;
    rearGloveY = -118 - 10 * k;
    rearScale = 1.14;
    showTelegraph = true;
  } else if (fighter.action === "hook_strike") {
    const arc = Math.sin(Math.min(1, prog * 1.35) * Math.PI);
    offsetX = 32 * arc;
    torsoTilt = 0.28 * arc;
    rearGloveX = -18 + 162 * easeOutCubic(Math.min(1, prog * 1.4));
    rearGloveY = -126 + 18 * (1 - arc);
    rearScale = 1.18 + 0.16 * arc;
  } else if (fighter.action === "hit") {
    const recoil = Math.sin(prog * Math.PI);
    offsetX = -26 * recoil;
    offsetY -= 6 * recoil;
    torsoTilt = -0.28 * recoil;
    headTilt = -0.26 * recoil;
    leadGloveX = 24;
    leadGloveY = -92;
  } else if (fighter.action === "stunned") {
    offsetX = Math.sin(time * 18) * 10;
    torsoTilt = Math.sin(time * 12) * 0.14;
    headTilt = Math.sin(time * 14) * 0.18;
    leadGloveY = -90;
    rearGloveY = -88;
  } else if (fighter.action === "ko") {
    const fall = easeOutCubic(fighter.koFallProgress);
    offsetX = -fall * 58;
    offsetY = fall * 64;
    torsoTilt = -fall * 1.38;
    leadGloveX = 26;
    leadGloveY = -86;
    rearGloveX = -10;
    rearGloveY = -84;
  }

  ctx.save();
  ctx.translate(baseX + offsetX * facing * s, baseY + offsetY * s);
  ctx.scale(facing * s, s);
  ctx.rotate(torsoTilt);

  const isFlashing = fighter.flashTimer > 0;

  if (fighter.slipWindow > 0 && fighter.action !== "ko") {
    ctx.strokeStyle = "rgba(16, 185, 129, 0.78)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(4, -108, 66, -Math.PI * 0.85, Math.PI * 0.35);
    ctx.stroke();
  }

  if (showTelegraph) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 28);
    const hg = ctx.createRadialGradient(8, -148, 6, 8, -148, 56);
    hg.addColorStop(0, `rgba(245, 158, 11, ${0.42 * pulse})`);
    hg.addColorStop(1, "rgba(245, 158, 11, 0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(8, -148, 56, 0, Math.PI * 2);
    ctx.fill();
  }

  if (fighter.action === "hook_strike") {
    ctx.strokeStyle = isP1 ? "rgba(96, 165, 250, 0.45)" : "rgba(245, 158, 11, 0.48)";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(48, -124, 62, Math.PI * 0.88, -Math.PI * 0.08, false);
    ctx.stroke();
  }

  ctx.fillStyle = "#0F172A";
  ctx.save();
  ctx.translate(-22, -52);
  ctx.rotate(-0.18);
  drawRoundedRect(ctx, -11, 0, 22, 56, 8);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#1E293B";
  ctx.save();
  ctx.translate(16, -52);
  ctx.rotate(0.14);
  drawRoundedRect(ctx, -11, 0, 22, 56, 8);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = accentColor;
  drawRoundedRect(ctx, -40, -10, 28, 12, 5);
  ctx.fill();
  drawRoundedRect(ctx, 10, -10, 30, 12, 5);
  ctx.fill();

  ctx.fillStyle = trunkColor;
  drawRoundedRect(ctx, -30, -82, 58, 36, 9);
  ctx.fill();
  ctx.fillStyle = accentColor;
  drawRoundedRect(ctx, -30, -82, 58, 10, 4);
  ctx.fill();

  ctx.strokeStyle = isFlashing ? "#FFFFFF" : bodyColor;
  ctx.lineWidth = 15;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-6, -124);
  ctx.lineTo(rearGloveX, rearGloveY);
  ctx.stroke();

  drawBoxingGlove(ctx, rearGloveX, rearGloveY, 20 * rearScale, fighter.action === "hook_strike" ? "#F59E0B" : gloveColor, gloveTrim, false);

  ctx.fillStyle = isFlashing ? "#FFFFFF" : bodyColor;
  ctx.beginPath();
  ctx.moveTo(-28, -138);
  ctx.lineTo(28, -138);
  ctx.lineTo(22, -76);
  ctx.lineTo(-22, -76);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = accentColor;
  drawRoundedRect(ctx, -8, -128, 22, 10, 4);
  ctx.fill();

  ctx.fillStyle = "#1E293B";
  drawRoundedRect(ctx, -9, -154, 18, 18, 5);
  ctx.fill();

  ctx.save();
  ctx.translate(4, -170);
  ctx.rotate(headTilt);

  ctx.fillStyle = isFlashing ? "#FFFFFF" : "#1E293B";
  drawRoundedRect(ctx, -23, -25, 46, 48, 16);
  ctx.fill();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#090D14";
  drawRoundedRect(ctx, 2, -10, 21, 14, 5);
  ctx.fill();

  if (fighter.action === "ko") {
    ctx.fillStyle = "#475569";
    ctx.fillRect(6, -4, 14, 3);
  } else {
    ctx.fillStyle = fighter.action === "stunned" ? "#FACC15" : visorColor;
    ctx.shadowColor = visorColor;
    ctx.shadowBlur = 8;
    drawRoundedRect(ctx, 6, -6, 14, 5, 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  if (fighter.action === "stunned") {
    for (let i = 0; i < 3; i++) {
      const ang = time * 6 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 24, -34 + Math.sin(ang) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.strokeStyle = isFlashing ? "#FFFFFF" : isP1 ? "#2563EB" : "#475569";
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(8, -124);
  ctx.lineTo(leadGloveX, leadGloveY);
  ctx.stroke();

  drawBoxingGlove(ctx, leadGloveX, leadGloveY, 21 * leadScale, gloveColor, gloveTrim, true);

  if (fighter.action === "block") {
    ctx.strokeStyle = "rgba(16, 185, 129, 0.78)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(28, -126, 42, -Math.PI * 0.45, Math.PI * 0.42);
    ctx.stroke();
  }

  ctx.restore();

  if (fighter.action !== "ko") {
    ctx.save();
    ctx.font = `700 ${Math.round(12 * Math.max(0.85, s))}px "Oswald", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = isP1 ? "#60A5FA" : "#F87171";
    ctx.fillText(label, baseX + offsetX * facing * s, baseY + (offsetY - 210) * s);
    ctx.restore();
  }
}
