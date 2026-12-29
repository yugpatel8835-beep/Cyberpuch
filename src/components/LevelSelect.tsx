import { useRef } from "react";
import { ArrowLeft, Check, Coins, Crown, Lock } from "lucide-react";
import {
  BOT_TIERS,
  getLevelConfig,
  isBossLevel,
  type PlayerProgress,
} from "../game/progression";

interface LevelSelectProps {
  progress: PlayerProgress;
  onSelectLevel: (level: number) => void;
  onOpenShop: () => void;
  onBack: () => void;
}

export function LevelSelect({
  progress,
  onSelectLevel,
  onOpenShop,
  onBack,
}: LevelSelectProps) {
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const jumpToTier = (tierId: string) => {
    const el = sectionRefs.current[tierId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#090D14] text-[#F1F5F9]">
      {/* Sticky Header */}
      <header className="shrink-0 border-b border-[#1E293B] bg-[#0B101A]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#233044] bg-[#111824] text-[#CBD5E1] hover:bg-[#182131] hover:text-white"
              aria-label="Back to main menu"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold tracking-wide text-[#F1F5F9] sm:text-2xl">
                100-LEVEL CHAMPIONSHIP
              </h1>
              <div className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                Unlocked {progress.highestUnlocked}/100 · {progress.clearedLevels.length} cleared
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenShop}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#271B0A] px-3 font-mono text-xs font-semibold tabular-nums text-[#FDE68A] hover:bg-[#35240E]"
          >
            <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
            <span>{progress.coins.toLocaleString()}</span>
          </button>
        </div>

        {/* Tier Quick-Jump Strip */}
        <div className="mx-auto mt-2.5 flex max-w-4xl gap-1.5 overflow-x-auto pb-0.5">
          {BOT_TIERS.map((tier) => (
            <button
              key={tier.id}
              type="button"
              onClick={() => jumpToTier(tier.id)}
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#111824] px-2.5 text-xs font-medium text-[#CBD5E1] hover:border-[#334155] hover:text-white whitespace-nowrap"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: tier.accentColor }}
                aria-hidden="true"
              />
              <span>{tier.name}</span>
              <span className="font-mono text-[10px] text-[#64748B]">
                {tier.minLevel}–{tier.maxLevel}
              </span>
            </button>
          ))}
        </div>
      </header>

      {/* Scrollable Level Grid */}
      <main className="flex-1 overflow-y-auto px-4 py-5 pb-10">
        <div className="mx-auto max-w-4xl space-y-7">
          {BOT_TIERS.map((tier) => {
            const levels: number[] = [];
            for (let lv = tier.minLevel; lv <= tier.maxLevel; lv++) levels.push(lv);

            return (
              <section
                key={tier.id}
                ref={(el) => {
                  sectionRefs.current[tier.id] = el;
                }}
              >
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1E293B] pb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-sm"
                      style={{ backgroundColor: tier.accentColor }}
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-lg font-bold tracking-wide text-[#F1F5F9]">
                      {tier.name}
                    </h2>
                    <span className="font-mono text-xs text-[#64748B]">
                      Lv {tier.minLevel}–{tier.maxLevel}
                    </span>
                  </div>
                  <span className="text-xs text-[#94A3B8]">{tier.traitLabel}</span>
                </div>

                <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
                  {levels.map((lv) => {
                    const unlocked = lv <= progress.highestUnlocked;
                    const cleared = progress.clearedLevels.includes(lv);
                    const boss = isBossLevel(lv);
                    const isNext = lv === progress.highestUnlocked && !cleared;
                    const cfg = getLevelConfig(lv);

                    return (
                      <button
                        key={lv}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectLevel(lv)}
                        className={`relative flex aspect-square min-h-[54px] flex-col items-center justify-center rounded-xl border p-1 transition-transform duration-100 active:scale-[0.94] disabled:cursor-not-allowed ${
                          !unlocked
                            ? "border-[#161F2E] bg-[#0C111B] text-[#475569]"
                            : boss
                            ? "border-[#F59E0B]/70 bg-[#2B1C0B] text-[#FEF3C7] hover:bg-[#3A250E]"
                            : isNext
                            ? "border-[#3B82F6] bg-[#142544] text-white hover:bg-[#1A315A]"
                            : cleared
                            ? "border-[#10B981]/40 bg-[#0D211B] text-[#D1FAE5] hover:bg-[#122D25]"
                            : "border-[#233044] bg-[#111824] text-[#F1F5F9] hover:bg-[#182233]"
                        }`}
                        title={
                          unlocked
                            ? `Lv ${lv} · ${cfg.botName} · Reward: ${cfg.coinReward} coins`
                            : `Clear Lv ${lv - 1} to unlock`
                        }
                      >
                        {boss && (
                          <Crown
                            className={`absolute right-1 top-1 h-3 w-3 ${
                              unlocked ? "text-[#FBBF24]" : "text-[#475569]"
                            }`}
                          />
                        )}
                        {cleared && !boss && (
                          <Check className="absolute right-1 top-1 h-3 w-3 text-[#34D399]" />
                        )}
                        {!unlocked && (
                          <Lock className="absolute right-1 top-1 h-2.5 w-2.5 text-[#334155]" />
                        )}

                        <span className="font-display text-lg font-bold leading-none tabular-nums">
                          {lv}
                        </span>
                        <span
                          className={`mt-1 font-mono text-[9px] tabular-nums ${
                            !unlocked
                              ? "text-[#334155]"
                              : boss
                              ? "text-[#FCD34D]"
                              : "text-[#64748B]"
                          }`}
                        >
                          {boss ? "BOSS" : `${cfg.coinReward}c`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
