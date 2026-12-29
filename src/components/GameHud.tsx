import { Crown, Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { HudSnapshot } from "../game/types";

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

export function GameHud({ hud, onToggleMute, onTogglePause }: GameHudProps) {
  const playerHpPct = Math.max(0, (hud.playerHp / hud.playerMaxHp) * 100);
  const playerTrailPct = Math.max(playerHpPct, (hud.playerDelayedHp / hud.playerMaxHp) * 100);
  const playerStamPct = Math.max(0, (hud.playerStamina / hud.playerMaxStamina) * 100);

  const aiHpPct = Math.max(0, (hud.aiHp / hud.aiMaxHp) * 100);
  const aiTrailPct = Math.max(aiHpPct, (hud.aiDelayedHp / hud.aiMaxHp) * 100);
  const aiStamPct = Math.max(0, (hud.aiStamina / hud.aiMaxStamina) * 100);

  const toneColor =
    hud.aiRead.alertTone === "crimson"
      ? "text-[#F87171]"
      : hud.aiRead.alertTone === "amber"
      ? "text-[#FBBF24]"
      : hud.aiRead.alertTone === "emerald"
      ? "text-[#34D399]"
      : "text-[#94A3B8]";

  const canPause = hud.phase === "FIGHTING" || hud.phase === "PAUSED" || hud.phase === "ROUND_INTRO";

  return (
    <header
      className={`relative z-20 shrink-0 border-b px-3 pt-2.5 pb-2 backdrop-blur-md sm:px-5 ${
        hud.isBoss
          ? "border-[#F59E0B]/40 bg-[#120D14]/95"
          : "border-[#1E293B] bg-[#0B101A]/95"
      }`}
    >
      <div className="mx-auto max-w-4xl">
        {/* Main Health + Clock Row */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2.5 sm:gap-4">
          {/* Player Bars */}
          <div className="min-w-0">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="font-display text-xs font-semibold tracking-wider text-[#60A5FA] sm:text-sm">
                YOU
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#F1F5F9]">
                {Math.ceil(hud.playerHp)}
              </span>
            </div>

            <div className="relative h-3.5 w-full overflow-hidden rounded-[4px] bg-[#162032] sm:h-4">
              <div
                className="absolute inset-y-0 left-0 bg-[#FDE68A]/70 transition-[width] duration-300 ease-out"
                style={{ width: `${playerTrailPct}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                  playerHpPct <= 25
                    ? "bg-[#EF4444]"
                    : playerHpPct <= 50
                    ? "bg-[#F59E0B]"
                    : "bg-[#3B82F6]"
                }`}
                style={{ width: `${playerHpPct}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center gap-1.5">
              <div className="relative h-2 flex-1 overflow-hidden rounded-[3px] bg-[#131C2B]">
                <div
                  className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                    playerStamPct < 22 ? "bg-[#F97316]" : "bg-[#10B981]"
                  }`}
                  style={{ width: `${playerStamPct}%` }}
                />
              </div>
              <span className="w-8 text-right font-mono text-[10px] tabular-nums text-[#94A3B8]">
                {Math.round(playerStamPct)}%
              </span>
            </div>
          </div>

          {/* Center Level / Clock & Utility Icons */}
          <div className="flex flex-col items-center gap-1 px-1">
            <div className="flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-[#F1F5F9] sm:text-sm">
              <span className="font-display text-[#F59E0B]">LV{hud.level}</span>
              <span className="text-[#475569]">·</span>
              <span>{formatClock(hud.roundTimeLeft)}</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleMute}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F1F5F9]"
                aria-label={hud.muted ? "Unmute sound effects" : "Mute sound effects"}
              >
                {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              {canPause && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#1E293B] hover:text-[#F1F5F9]"
                  aria-label={hud.phase === "PAUSED" ? "Resume fight" : "Pause fight"}
                >
                  {hud.phase === "PAUSED" ? (
                    <Play className="h-3.5 w-3.5" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* AI Opponent Bars (Mirrored) */}
          <div className="min-w-0">
            <div className="mb-1 flex items-baseline justify-between gap-1.5">
              <span className="font-mono text-xs font-semibold tabular-nums text-[#F1F5F9]">
                {Math.ceil(hud.aiHp)}
              </span>
              <span
                className={`flex items-center gap-1 truncate font-display text-xs font-semibold tracking-wider sm:text-sm ${
                  hud.isBoss ? "text-[#FBBF24]" : "text-[#F87171]"
                }`}
              >
                {hud.isBoss && <Crown className="h-3 w-3 shrink-0" />}
                <span className="truncate">{hud.botName}</span>
              </span>
            </div>

            <div className="relative h-3.5 w-full overflow-hidden rounded-[4px] bg-[#162032] sm:h-4">
              <div
                className="absolute inset-y-0 right-0 bg-[#FDE68A]/70 transition-[width] duration-300 ease-out"
                style={{ width: `${aiTrailPct}%` }}
              />
              <div
                className={`absolute inset-y-0 right-0 transition-[width] duration-75 ${
                  hud.isBoss ? "bg-gradient-to-l from-[#F59E0B] to-[#EF4444]" : "bg-[#EF4444]"
                }`}
                style={{ width: `${aiHpPct}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="w-8 font-mono text-[10px] tabular-nums text-[#94A3B8]">
                {Math.round(aiStamPct)}%
              </span>
              <div className="relative h-2 flex-1 overflow-hidden rounded-[3px] bg-[#131C2B]">
                <div
                  className="absolute inset-y-0 right-0 bg-[#F59E0B] transition-[width] duration-75"
                  style={{ width: `${aiStamPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live AI Pattern Readout Strip */}
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#1A2436] pt-1.5 text-[11px] sm:text-xs">
          <div className="flex min-w-0 items-center gap-2 truncate">
            <span className="text-[#64748B] shrink-0">
              {hud.isBoss ? "Boss read" : "AI read"}
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#F59E0B] shrink-0">
              {hud.aiRead.adaptPercent}%
            </span>
            <span className="text-[#334155] shrink-0" aria-hidden="true">·</span>
            <span className="truncate font-medium text-[#CBD5E1]">{hud.aiRead.habitLabel}</span>
          </div>

          <div className={`truncate text-right font-medium ${toneColor}`}>
            {hud.combo >= 2 ? (
              <span className="font-mono font-semibold tabular-nums text-[#60A5FA]">
                {hud.combo} HIT COMBO
              </span>
            ) : hud.slipReady ? (
              <span className="font-mono font-semibold text-[#34D399]">
                COUNTER READY!
              </span>
            ) : (
              hud.aiRead.alertText
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
