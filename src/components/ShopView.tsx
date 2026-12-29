import { ArrowLeft, Check, Coins, Flame, Heart, Zap } from "lucide-react";
import {
  GLOVE_SKINS,
  MAX_UPGRADE_LEVEL,
  getPlayerStatBonus,
  getUpgradeCost,
  type GloveSkinId,
  type PlayerProgress,
  type UpgradeKey,
} from "../game/progression";

interface ShopViewProps {
  progress: PlayerProgress;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onBuyOrEquipSkin: (id: GloveSkinId) => void;
  onBack: () => void;
}

export function ShopView({
  progress,
  onBuyUpgrade,
  onBuyOrEquipSkin,
  onBack,
}: ShopViewProps) {
  const bonus = getPlayerStatBonus(progress.upgrades);

  const upgradeRows: Array<{
    key: UpgradeKey;
    title: string;
    desc: string;
    statText: string;
    color: string;
    icon: typeof Flame;
  }> = [
    {
      key: "power",
      title: "Punch Power",
      desc: "Hit harder with Jabs, Heavy Hooks, and Overdrive",
      statText: `${Math.round(bonus.damageMult * 100)}% DMG`,
      color: "text-[#FBBF24]",
      icon: Flame,
    },
    {
      key: "health",
      title: "Max Health",
      desc: "Absorb more punishment in tough Boss Fights",
      statText: `${bonus.maxHp} HP`,
      color: "text-[#F87171]",
      icon: Heart,
    },
    {
      key: "stamina",
      title: "Stamina Speed",
      desc: "Recover stamina faster between rapid combos",
      statText: `${Math.round(bonus.staminaRegenMult * 100)}% REGEN`,
      color: "text-[#34D399]",
      icon: Zap,
    },
  ];

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#090D14] text-[#F1F5F9]">
      {/* Sticky Top Bar */}
      <header className="shrink-0 border-b border-[#1E293B] bg-[#0B101A]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#233044] bg-[#111824] text-[#CBD5E1] hover:bg-[#182131] hover:text-white"
              aria-label="Back to main menu"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-xl font-bold tracking-wide text-[#F1F5F9] sm:text-2xl">
                GYM &amp; UPGRADE SHOP
              </h1>
              <div className="text-xs text-[#94A3B8]">
                Permanent stat boosts &amp; championship glove skins
              </div>
            </div>
          </div>

          <div className="flex h-10 items-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#271B0A] px-3.5 font-mono text-sm font-semibold tabular-nums text-[#FDE68A]">
            <Coins className="h-4 w-4 text-[#FBBF24]" />
            <span>{progress.coins.toLocaleString()}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-5 pb-10">
        <div className="mx-auto max-w-3xl space-y-7">
          {/* Stat Upgrades */}
          <section>
            <h2 className="mb-3 font-display text-lg font-bold tracking-wide text-[#F1F5F9]">
              Fighter Upgrades
            </h2>
            <div className="divide-y divide-[#1E293B] overflow-hidden rounded-2xl border border-[#1E293B] bg-[#111824]">
              {upgradeRows.map((row) => {
                const Icon = row.icon;
                const level = progress.upgrades[row.key];
                const isMax = level >= MAX_UPGRADE_LEVEL;
                const cost = getUpgradeCost(level);
                const canAfford = !isMax && progress.coins >= cost;

                return (
                  <div
                    key={row.key}
                    className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
                  >
                    <div className="min-w-[200px] flex-1">
                      <div className="flex items-center gap-2">
                        <Icon className={`h-4 w-4 ${row.color}`} />
                        <span className="font-display text-base font-bold tracking-wide text-[#F1F5F9]">
                          {row.title}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[#94A3B8]">
                          Lv {level}/{MAX_UPGRADE_LEVEL}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#94A3B8]">{row.desc}</p>

                      {/* Progress track */}
                      <div className="mt-2.5 flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#090D14]">
                          <div
                            className="h-full rounded-full bg-[#3B82F6] transition-all duration-200"
                            style={{ width: `${(level / MAX_UPGRADE_LEVEL) * 100}%` }}
                          />
                        </div>
                        <span className={`font-mono text-[11px] font-semibold tabular-nums ${row.color}`}>
                          {row.statText}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(row.key)}
                      className={`inline-flex h-11 min-w-[116px] items-center justify-center gap-1.5 rounded-xl px-4 font-mono text-xs font-semibold tabular-nums transition-transform duration-100 active:scale-[0.96] ${
                        isMax
                          ? "border border-[#10B981]/30 bg-[#0D211B] text-[#34D399]"
                          : canAfford
                          ? "bg-[#3B82F6] text-white hover:bg-[#2563EB]"
                          : "border border-[#233044] bg-[#0B101A] text-[#475569]"
                      }`}
                    >
                      {isMax ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>MAXED</span>
                        </>
                      ) : (
                        <>
                          <Coins className="h-3.5 w-3.5 text-[#FDE68A]" />
                          <span>{cost.toLocaleString()}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Glove Skins */}
          <section>
            <h2 className="mb-3 font-display text-lg font-bold tracking-wide text-[#F1F5F9]">
              Glove Skins
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {GLOVE_SKINS.map((skin) => {
                const owned = progress.ownedSkins.includes(skin.id);
                const equipped = progress.equippedSkin === skin.id;
                const canAfford = !owned && progress.coins >= skin.cost;

                return (
                  <div
                    key={skin.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-4 ${
                      equipped
                        ? "border-[#3B82F6] bg-[#132038]"
                        : "border-[#1E293B] bg-[#111824]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      {/* Crisp vector glove swatch */}
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#090D14]"
                        style={{ boxShadow: `0 0 18px ${skin.glow}` }}
                      >
                        <svg width="32" height="32" viewBox="0 0 36 36" fill="none">
                          <rect x="11" y="24" width="14" height="7" rx="2.5" fill="#0F172A" />
                          <rect x="12" y="25.5" width="12" height="2.5" rx="1" fill={skin.trim} />
                          <circle cx="18" cy="16" r="10.5" fill={skin.fill} />
                          <ellipse cx="26" cy="18.5" rx="3.5" ry="5" transform="rotate(-18 26 18.5)" fill={skin.fill} />
                          <ellipse cx="14.5" cy="12.5" rx="3.5" ry="2" transform="rotate(-25 14.5 12.5)" fill="#FFFFFF" fillOpacity="0.35" />
                        </svg>
                      </div>

                      <div className="min-w-0">
                        <div className="truncate font-display text-base font-bold tracking-wide text-[#F1F5F9]">
                          {skin.name}
                        </div>
                        <div className="truncate text-xs text-[#94A3B8]">
                          {skin.description}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => onBuyOrEquipSkin(skin.id)}
                      className={`inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-3.5 font-mono text-xs font-semibold tabular-nums transition-transform duration-100 active:scale-[0.95] whitespace-nowrap ${
                        equipped
                          ? "border border-[#10B981]/40 bg-[#0D211B] text-[#34D399]"
                          : owned
                          ? "border border-[#3B82F6]/50 bg-[#182B4D] text-[#93C5FD] hover:bg-[#1E3560]"
                          : canAfford
                          ? "bg-[#F59E0B] text-[#090D14] hover:bg-[#FBBF24]"
                          : "border border-[#233044] bg-[#0B101A] text-[#475569]"
                      }`}
                    >
                      {equipped ? (
                        "EQUIPPED"
                      ) : owned ? (
                        "EQUIP"
                      ) : (
                        <>
                          <Coins className="h-3.5 w-3.5" />
                          <span>{skin.cost.toLocaleString()}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
