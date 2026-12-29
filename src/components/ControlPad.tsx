import { Shield, Sparkles, Zap, Flame } from "lucide-react";
import type { FighterAction } from "../game/types";

interface ControlPadProps {
  playerLabel?: string;
  stamina: number;
  action: FighterAction;
  disabled: boolean;
  inverted?: boolean;
  compact?: boolean;
  accent?: "blue" | "red";
  hp?: number;
  maxHp?: number;
  delayedHp?: number;
  combo?: number;
  slipReady?: boolean;
  overdrive?: number;
  onOverdrive?: () => void;
  keys?: { jab: string; guard: string; hook: string };
  onJab: () => void;
  onHook: () => void;
  onGuardDown: () => void;
  onGuardUp: () => void;
}

const JAB_COST = 11;
const HOOK_COST = 26;

export function ControlPad({
  playerLabel,
  stamina,
  action,
  disabled,
  inverted = false,
  compact = false,
  accent = "blue",
  hp,
  maxHp,
  delayedHp,
  combo = 0,
  slipReady = false,
  overdrive,
  onOverdrive,
  keys = { jab: "A", guard: "SPC", hook: "D" },
  onJab,
  onHook,
  onGuardDown,
  onGuardUp,
}: ControlPadProps) {
  const canJab = !disabled && stamina >= JAB_COST;
  const canHook = !disabled && stamina >= HOOK_COST;
  const isGuarding = action === "block";
  const isDodging = action === "dodge_left" || action === "dodge_right";

  const showInlineMeters = typeof hp === "number" && typeof maxHp === "number" && maxHp > 0;
  const hpPct = showInlineMeters ? Math.max(0, (hp / maxHp) * 100) : 0;
  const trailPct = showInlineMeters
    ? Math.max(hpPct, ((delayedHp ?? hp) / maxHp) * 100)
    : 0;
  const stamPct = Math.max(0, Math.min(100, stamina));

  const showOverdrive = typeof overdrive === "number" && !!onOverdrive;
  const odPct = showOverdrive ? Math.max(0, Math.min(100, overdrive)) : 0;
  const odReady = showOverdrive && odPct >= 100 && !disabled;

  const isRed = accent === "red";
  const jabPalette = isRed
    ? "border-[#EF4444]/50 bg-[#32151B] active:bg-[#4A1C24]"
    : "border-[#3B82F6]/45 bg-[#12213D] active:bg-[#1D3562]";
  const jabIconColor = isRed ? "text-[#F87171]" : "text-[#60A5FA]";
  const jabSubColor = isRed ? "text-[#FCA5A5]" : "text-[#93C5FD]";
  const jabFill = isRed ? "bg-[#EF4444]" : "bg-[#3B82F6]";

  const btnHeight = compact ? "min-h-[68px] sm:min-h-[76px]" : "min-h-[74px] sm:min-h-[82px]";

  return (
    <div
      className={`relative z-20 shrink-0 bg-[#0B101A]/95 px-2.5 backdrop-blur-md sm:px-5 ${
        inverted
          ? "rotate-180 border-t border-[#1E293B] pt-2 pb-[max(0.5rem,env(safe-area-inset-top))]"
          : "border-t border-[#1E293B] pt-2 safe-pb"
      }`}
      aria-label={playerLabel ? `${playerLabel} touch controls` : "Boxing touch controls"}
    >
      <div className="mx-auto max-w-4xl">
        {/* Super Overdrive Meter / Glowing Uppercut Button (AI Campaign Mode) */}
        {showOverdrive && (
          <div className="mb-2">
            {odReady ? (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onOverdrive();
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#FDE047] bg-gradient-to-r from-[#EA580C] via-[#F59E0B] to-[#EAB308] font-display text-base font-bold tracking-wider text-[#090D14] shadow-[0_0_24px_rgba(245,158,11,0.6)] transition-transform duration-100 active:scale-[0.96] sm:text-lg touch-manipulation"
              >
                <Sparkles className="h-4 w-4 fill-current" />
                <span>OVERDRIVE UPPERCUT</span>
                <span className="hidden rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px] md:inline">
                  U
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-lg bg-[#111824] px-2.5 py-1.5">
                <span className="font-display text-[11px] font-semibold tracking-wider text-[#FBBF24] shrink-0">
                  OVERDRIVE
                </span>
                <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#090D14]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-[#FDE047] transition-[width] duration-150"
                    style={{ width: `${odPct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono text-[10px] font-semibold tabular-nums text-[#FDE68A]">
                  {Math.round(odPct)}%
                </span>
              </div>
            )}
          </div>
        )}

        {/* Inline Health + Stamina strip for Versus Mode */}
        {showInlineMeters && (
          <div className="mb-2 flex items-center gap-2.5">
            <span
              className={`font-display text-xs font-bold tracking-wider shrink-0 ${
                isRed ? "text-[#F87171]" : "text-[#60A5FA]"
              }`}
            >
              {playerLabel}
            </span>

            <div className="relative h-3 flex-1 overflow-hidden rounded-[4px] bg-[#162032]">
              <div
                className="absolute inset-y-0 left-0 bg-[#FDE68A]/70 transition-[width] duration-300 ease-out"
                style={{ width: `${trailPct}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                  hpPct <= 25
                    ? "bg-[#EF4444]"
                    : isRed
                    ? "bg-[#DC2626]"
                    : "bg-[#3B82F6]"
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>

            <span className="w-7 text-right font-mono text-xs font-semibold tabular-nums text-[#F1F5F9] shrink-0">
              {Math.ceil(hp)}
            </span>

            <div className="relative h-2 w-16 overflow-hidden rounded-[3px] bg-[#131C2B] sm:w-24 shrink-0">
              <div
                className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                  stamPct < 22 ? "bg-[#F97316]" : "bg-[#10B981]"
                }`}
                style={{ width: `${stamPct}%` }}
              />
            </div>

            {combo >= 2 ? (
              <span className="font-mono text-[10px] font-semibold tabular-nums text-[#60A5FA] shrink-0">
                {combo}x
              </span>
            ) : slipReady ? (
              <span className="font-mono text-[10px] font-semibold text-[#34D399] shrink-0">
                CTR!
              </span>
            ) : null}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {/* JAB */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onJab();
            }}
            disabled={!canJab}
            className={`group relative flex ${btnHeight} flex-col items-center justify-center overflow-hidden rounded-2xl border px-2 text-center transition-transform duration-75 active:scale-[0.94] disabled:cursor-not-allowed disabled:border-[#1E293B] disabled:bg-[#101724] disabled:opacity-45 touch-manipulation ${jabPalette}`}
          >
            <Zap className={`mb-0.5 h-5 w-5 ${jabIconColor} sm:h-6 sm:w-6`} />
            <span className="font-display text-base font-bold leading-none tracking-wide text-[#F1F5F9] sm:text-xl">
              JAB
            </span>
            <span className={`mt-1 font-mono text-[10px] font-medium tabular-nums ${jabSubColor}`}>
              Fast · -{JAB_COST}
            </span>
            <span className="absolute right-2 top-1.5 hidden rounded border border-white/15 px-1 font-mono text-[9px] text-[#CBD5E1] md:inline">
              {keys.jab}
            </span>
            <div className="absolute inset-x-0 bottom-0 h-1 bg-[#0A111F]">
              <div
                className={`h-full transition-[width] duration-75 ${jabFill}`}
                style={{ width: `${Math.min(100, (stamina / JAB_COST) * 100)}%` }}
              />
            </div>
          </button>

          {/* BLOCK / DODGE */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onGuardDown();
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              onGuardUp();
            }}
            onPointerCancel={onGuardUp}
            onPointerLeave={onGuardUp}
            disabled={disabled}
            className={`group relative flex ${btnHeight} flex-col items-center justify-center overflow-hidden rounded-2xl border px-2 text-center transition-transform duration-75 active:scale-[0.95] disabled:cursor-not-allowed disabled:border-[#1E293B] disabled:bg-[#101724] disabled:opacity-45 touch-manipulation ${
              isGuarding || isDodging
                ? "border-[#10B981] bg-[#0E3629]"
                : "border-[#10B981]/45 bg-[#0D2621]"
            }`}
          >
            <Shield className="mb-0.5 h-5 w-5 text-[#34D399] sm:h-6 sm:w-6" />
            <span className="font-display text-sm font-bold leading-none tracking-wide text-[#F1F5F9] sm:text-lg">
              {isDodging ? "SLIP!" : isGuarding ? "GUARD" : "BLOCK / DODGE"}
            </span>
            <span className="mt-1 font-mono text-[10px] font-medium text-[#6EE7B7]">
              Tap Slip · Hold
            </span>
            <span className="absolute right-2 top-1.5 hidden rounded border border-[#10B981]/30 px-1 font-mono text-[9px] text-[#6EE7B7] md:inline">
              {keys.guard}
            </span>
          </button>

          {/* HEAVY HOOK */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onHook();
            }}
            disabled={!canHook}
            className={`group relative flex ${btnHeight} flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#F59E0B]/50 bg-[#2E1E0B] px-2 text-center transition-transform duration-75 active:scale-[0.94] active:bg-[#472D0D] disabled:cursor-not-allowed disabled:border-[#1E293B] disabled:bg-[#101724] disabled:opacity-45 touch-manipulation`}
          >
            <Flame className="mb-0.5 h-5 w-5 text-[#FBBF24] sm:h-6 sm:w-6" />
            <span className="font-display text-base font-bold leading-none tracking-wide text-[#F1F5F9] sm:text-xl">
              HEAVY HOOK
            </span>
            <span className="mt-1 font-mono text-[10px] font-medium text-[#FCD34D] tabular-nums">
              Power · -{HOOK_COST}
            </span>
            <span className="absolute right-2 top-1.5 hidden rounded border border-[#F59E0B]/30 px-1 font-mono text-[9px] text-[#FCD34D] md:inline">
              {keys.hook}
            </span>
            <div className="absolute inset-x-0 bottom-0 h-1 bg-[#140E06]">
              <div
                className="h-full bg-[#F59E0B] transition-[width] duration-75"
                style={{ width: `${Math.min(100, (stamina / HOOK_COST) * 100)}%` }}
              />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
