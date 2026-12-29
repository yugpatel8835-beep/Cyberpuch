import {
  ArrowRight,
  Coins,
  Crown,
  Dumbbell,
  Grid3X3,
  Play,
  RotateCcw,
  Trophy,
  Users,
} from "lucide-react";
import { getLevelConfig, type PlayerProgress } from "../game/progression";
import type { MatchStats } from "../game/types";

interface TitleOverlayProps {
  progress: PlayerProgress;
  onPlayCampaign: () => void;
  onOpenLevels: () => void;
  onOpenShop: () => void;
  onStartVersus: () => void;
}

export function TitleOverlay({
  progress,
  onPlayCampaign,
  onOpenLevels,
  onOpenShop,
  onStartVersus,
}: TitleOverlayProps) {
  const nextLv = progress.highestUnlocked;
  const nextCfg = getLevelConfig(nextLv);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090D14]/84 px-4 backdrop-blur-[3px]">
      <div className="w-full max-w-md rounded-2xl border border-[#233044] bg-[#0F1623]/96 p-5 text-center shadow-2xl sm:p-6">
        <div className="text-[11px] font-medium tracking-wider text-[#F59E0B]">
          100-LEVEL CHAMPIONSHIP BOXING
        </div>
        <h1 className="mt-1 font-display text-5xl font-bold leading-none tracking-tight text-[#F1F5F9] sm:text-6xl">
          CYBERPUNCH <span className="text-[#3B82F6]">AI</span>
        </h1>

        {/* Compact Progress & Coins Summary */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 text-xs font-mono tabular-nums text-[#94A3B8]">
          <span>
            LV <strong className="text-[#F1F5F9]">{nextLv}/100</strong>
          </span>
          <span className="text-[#334155]">·</span>
          <span className="inline-flex items-center gap-1 text-[#FDE68A]">
            <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
            <strong>{progress.coins.toLocaleString()}</strong>
          </span>
          {progress.wins > 0 && (
            <>
              <span className="text-[#334155]">·</span>
              <span>
                W-L <strong className="text-[#F1F5F9]">{progress.wins}-{progress.losses}</strong>
              </span>
            </>
          )}
        </div>

        {/* Next opponent preview line */}
        <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-[#1E293B] bg-[#0B101A] px-3 py-2 text-xs">
          <span
            className="h-2.5 w-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: nextCfg.tier.accentColor }}
            aria-hidden="true"
          />
          <span className="font-display font-semibold tracking-wide text-[#F1F5F9]">
            NEXT: LV {nextLv} {nextCfg.botName}
          </span>
          {nextCfg.isBoss && <Crown className="h-3.5 w-3.5 text-[#FBBF24]" />}
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          {/* Primary Play Highest Unlocked Level */}
          <button
            type="button"
            onClick={onPlayCampaign}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] font-display text-xl font-bold tracking-wider text-white transition-transform duration-100 hover:bg-[#2563EB] active:scale-[0.97]"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>PLAY LEVEL {nextLv}</span>
          </button>

          {/* Level Select + Gym / Upgrade Shop */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenLevels}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#26354B] bg-[#131C2B] px-3 font-display text-sm font-bold tracking-wide text-[#F1F5F9] transition-transform duration-100 hover:bg-[#1A263A] active:scale-[0.96] whitespace-nowrap"
            >
              <Grid3X3 className="h-4 w-4 text-[#60A5FA] shrink-0" />
              <span>LEVEL SELECT</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#24190A] px-3 font-display text-sm font-bold tracking-wide text-[#FDE68A] transition-transform duration-100 hover:bg-[#32220D] active:scale-[0.96] whitespace-nowrap"
            >
              <Dumbbell className="h-4 w-4 text-[#FBBF24] shrink-0" />
              <span>GYM / SHOP</span>
            </button>
          </div>

          {/* 2-Player Versus Mode */}
          <button
            type="button"
            onClick={onStartVersus}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#EF4444]/40 bg-[#261318] px-4 font-display text-base font-bold tracking-wide text-[#FECACA] transition-transform duration-100 hover:border-[#EF4444]/65 hover:bg-[#331920] active:scale-[0.97]"
          >
            <Users className="h-4 w-4 text-[#F87171] shrink-0" />
            <span>2-PLAYER VERSUS MODE</span>
          </button>
          <div className="text-[11px] text-[#64748B]">
            Same phone · P1 bottom vs P2 upside-down top
          </div>
        </div>
      </div>
    </div>
  );
}

interface PauseOverlayProps {
  isVersus: boolean;
  onResume: () => void;
  onRestart: () => void;
  onLevels: () => void;
  onMenu: () => void;
}

export function PauseOverlay({
  isVersus,
  onResume,
  onRestart,
  onLevels,
  onMenu,
}: PauseOverlayProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090D14]/78 px-5 backdrop-blur-[3px]">
      <div className="w-full max-w-xs rounded-2xl border border-[#233044] bg-[#0F1623] p-6 text-center shadow-2xl">
        <h2 className="font-display text-4xl font-bold tracking-wide text-[#F1F5F9]">
          PAUSED
        </h2>
        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] font-display text-lg font-bold tracking-wide text-white hover:bg-[#2563EB]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>RESUME</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#2A394F] bg-[#162032] font-display text-base font-semibold tracking-wide text-[#F1F5F9] hover:bg-[#1E2B42]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>RESTART FIGHT</span>
          </button>
          {!isVersus && (
            <button
              type="button"
              onClick={onLevels}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#233044] bg-[#111824] text-sm font-medium text-[#CBD5E1] hover:bg-[#1A2538]"
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span>Level Select</span>
            </button>
          )}
          <button
            type="button"
            onClick={onMenu}
            className="h-9 w-full rounded-xl text-sm font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

interface KnockoutOverlayProps {
  stats: MatchStats;
  progress: PlayerProgress;
  onNextLevel: () => void;
  onRematch: () => void;
  onOpenLevels: () => void;
  onOpenShop: () => void;
  onMenu: () => void;
}

export function KnockoutOverlay({
  stats,
  progress,
  onNextLevel,
  onRematch,
  onOpenLevels,
  onOpenShop,
  onMenu,
}: KnockoutOverlayProps) {
  const isVersus = stats.mode === "VERSUS";
  const playerWon = stats.winner === "player";
  const isDraw = stats.winner === "draw";
  const accuracy =
    stats.punchesThrown > 0
      ? Math.round((stats.punchesLanded / stats.punchesThrown) * 100)
      : 0;
  const p2Accuracy =
    stats.p2PunchesThrown > 0
      ? Math.round((stats.p2PunchesLanded / stats.p2PunchesThrown) * 100)
      : 0;

  const canAdvance = !isVersus && playerWon && stats.level < 100;

  const title = isVersus
    ? isDraw
      ? "DRAW"
      : playerWon
      ? "PLAYER 1 WINS"
      : "PLAYER 2 WINS"
    : stats.finishType === "KO"
    ? playerWon
      ? stats.isBoss
        ? "BOSS K.O.!"
        : "K.O. VICTORY"
      : "KNOCKED OUT"
    : isDraw
    ? "DRAW"
    : playerWon
    ? "DECISION WIN"
    : "AI DECISION";

  const accentText = isVersus
    ? isDraw
      ? "text-[#FBBF24]"
      : playerWon
      ? "text-[#60A5FA]"
      : "text-[#F87171]"
    : playerWon
    ? "text-[#34D399]"
    : isDraw
    ? "text-[#FBBF24]"
    : "text-[#F87171]";

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090D14]/86 px-4 backdrop-blur-[4px]">
      <div className="w-full max-w-md rounded-2xl border border-[#233044] bg-[#0F1623] p-5 text-center shadow-2xl sm:p-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#94A3B8]">
          {!isDraw && <Trophy className="h-3.5 w-3.5 text-[#FBBF24]" />}
          <span>
            {isVersus
              ? `ROUND ${stats.round} · ${stats.finishType === "KO" ? "KNOCKOUT" : "FINAL BELL"}`
              : `LV ${stats.level} ${stats.botName} · ${Math.round(stats.elapsedSec)}s`}
          </span>
        </div>

        <h2 className={`mt-1 font-display text-4xl font-bold leading-none tracking-tight sm:text-5xl ${accentText}`}>
          {title}
        </h2>

        {/* Cyber-Coins Earned Reward Banner (AI Campaign Victory) */}
        {!isVersus && stats.coinsEarned > 0 && (
          <div className="mt-3.5 rounded-xl border border-[#F59E0B]/40 bg-[#271B0A] px-4 py-2.5">
            <div className="flex items-center justify-center gap-2 font-mono text-lg font-bold tabular-nums text-[#FDE047]">
              <Coins className="h-5 w-5 text-[#FBBF24]" />
              <span>+{stats.coinsEarned.toLocaleString()} Cyber-Coins</span>
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-2 font-mono text-[10px] text-[#FCD34D]/80 tabular-nums">
              {stats.koBonus > 0 && <span>KO +{stats.koBonus}</span>}
              {stats.firstClearBonus > 0 && <span>First Clear +{stats.firstClearBonus}</span>}
              {stats.unlockedNextLevel && <span className="text-[#34D399]">Lv {stats.level + 1} Unlocked!</span>}
            </div>
          </div>
        )}

        {isVersus ? (
          <div className="mt-4 overflow-hidden rounded-xl border border-[#1E293B] bg-[#0B101A]">
            <div className="grid grid-cols-3 border-b border-[#1E293B] px-3 py-2 text-[11px] font-semibold">
              <span className="text-left text-[#60A5FA]">P1 (Left)</span>
              <span className="text-center text-[#64748B]">Stat</span>
              <span className="text-right text-[#F87171]">P2 (Right)</span>
            </div>
            <div className="divide-y divide-[#1A2436] font-mono text-xs tabular-nums">
              <div className="grid grid-cols-3 px-3 py-2">
                <span className="text-left text-[#F1F5F9]">{stats.punchesLanded}/{stats.punchesThrown} ({accuracy}%)</span>
                <span className="text-center font-sans text-[#64748B]">Landed</span>
                <span className="text-right text-[#F1F5F9]">{stats.p2PunchesLanded}/{stats.p2PunchesThrown} ({p2Accuracy}%)</span>
              </div>
              <div className="grid grid-cols-3 px-3 py-2">
                <span className="text-left text-[#34D399]">{stats.countersLanded}</span>
                <span className="text-center font-sans text-[#64748B]">Counters</span>
                <span className="text-right text-[#34D399]">{stats.aiCountersLanded}</span>
              </div>
              <div className="grid grid-cols-3 px-3 py-2">
                <span className="text-left text-[#F1F5F9]">{stats.slips}</span>
                <span className="text-center font-sans text-[#64748B]">Slips</span>
                <span className="text-right text-[#F1F5F9]">{stats.p2Slips}</span>
              </div>
              <div className="grid grid-cols-3 px-3 py-2">
                <span className="text-left text-[#60A5FA]">{stats.maxCombo}</span>
                <span className="text-center font-sans text-[#64748B]">Max Combo</span>
                <span className="text-right text-[#F87171]">{stats.p2MaxCombo}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#1E293B] py-3.5 font-mono tabular-nums">
            <div>
              <div className="text-[10px] text-[#64748B]">ACCURACY</div>
              <div className="mt-0.5 text-lg font-semibold text-[#F1F5F9]">
                {accuracy}%
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">MAX COMBO</div>
              <div className="mt-0.5 text-lg font-semibold text-[#60A5FA]">
                {stats.maxCombo}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">COUNTERS</div>
              <div className="mt-0.5 text-lg font-semibold text-[#34D399]">
                {stats.countersLanded}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">SLIPS</div>
              <div className="mt-0.5 text-lg font-semibold text-[#34D399]">
                {stats.slips}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">OVERDRIVE</div>
              <div className="mt-0.5 text-lg font-semibold text-[#FBBF24]">
                {stats.overdrivesUsed}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">COINS</div>
              <div className="mt-0.5 text-lg font-semibold text-[#FDE68A]">
                {progress.coins.toLocaleString()}
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2">
          {canAdvance ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] font-display text-xl font-bold tracking-wider text-[#04150F] transition-transform duration-100 hover:bg-[#34D399] active:scale-[0.97]"
            >
              <span>NEXT: LEVEL {stats.level + 1}</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onRematch}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] font-display text-xl font-bold tracking-wider text-white transition-transform duration-100 hover:bg-[#2563EB] active:scale-[0.97]"
            >
              <RotateCcw className="h-5 w-5" />
              <span>REMATCH</span>
            </button>
          )}

          {!isVersus && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenLevels}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#26354B] bg-[#131C2B] font-display text-sm font-semibold tracking-wide text-[#F1F5F9] hover:bg-[#1B273B]"
              >
                <Grid3X3 className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>LEVELS</span>
              </button>
              <button
                type="button"
                onClick={onOpenShop}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#24190A] font-display text-sm font-semibold tracking-wide text-[#FDE68A] hover:bg-[#32220D]"
              >
                <Dumbbell className="h-3.5 w-3.5 text-[#FBBF24]" />
                <span>GYM / SHOP</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onMenu}
            className="h-8 w-full rounded-xl text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            {canAdvance ? "Rematch or Main Menu" : "Back to Main Menu"}
          </button>
        </div>
      </div>
    </div>
  );
}
