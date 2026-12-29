export type BotTierId =
  | "scrap"
  | "volt"
  | "crimson"
  | "viper"
  | "solar"
  | "void"
  | "omega";

export type GloveSkinId = "classic" | "fire" | "lightning" | "diamond";

export interface BotTier {
  id: BotTierId;
  name: string;
  minLevel: number;
  maxLevel: number;
  bossLevel: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  visorColor: string;
  spotlightColor: string;
  traitLabel: string;
}

export const BOT_TIERS: BotTier[] = [
  {
    id: "scrap",
    name: "ScrapBot",
    minLevel: 1,
    maxLevel: 15,
    bossLevel: 15,
    primaryColor: "#78350F",
    secondaryColor: "#B45309",
    accentColor: "#D97706",
    visorColor: "#F59E0B",
    spotlightColor: "rgba(217, 119, 6, 0.16)",
    traitLabel: "Rusty bronze rookie · basic punches",
  },
  {
    id: "volt",
    name: "VoltStriker",
    minLevel: 16,
    maxLevel: 30,
    bossLevel: 30,
    primaryColor: "#0C4A6E",
    secondaryColor: "#0284C7",
    accentColor: "#38BDF8",
    visorColor: "#7DD3FC",
    spotlightColor: "rgba(56, 189, 248, 0.18)",
    traitLabel: "Electric armor · dodges heavy hooks",
  },
  {
    id: "crimson",
    name: "CrimsonTank",
    minLevel: 31,
    maxLevel: 45,
    bossLevel: 45,
    primaryColor: "#475569",
    secondaryColor: "#991B1B",
    accentColor: "#EF4444",
    visorColor: "#FCA5A5",
    spotlightColor: "rgba(239, 68, 68, 0.18)",
    traitLabel: "Heavy steel mech · high HP & guard",
  },
  {
    id: "viper",
    name: "ShadowViper",
    minLevel: 46,
    maxLevel: 60,
    bossLevel: 60,
    primaryColor: "#1E1B2E",
    secondaryColor: "#5B21B6",
    accentColor: "#A855F7",
    visorColor: "#E879F9",
    spotlightColor: "rgba(168, 85, 247, 0.19)",
    traitLabel: "Stealth ninja suit · rapid combos",
  },
  {
    id: "solar",
    name: "SolarTitan",
    minLevel: 61,
    maxLevel: 75,
    bossLevel: 75,
    primaryColor: "#E2E8F0",
    secondaryColor: "#B45309",
    accentColor: "#FACC15",
    visorColor: "#FEF08A",
    spotlightColor: "rgba(250, 204, 21, 0.2)",
    traitLabel: "Gold & white armor · sharp counters",
  },
  {
    id: "void",
    name: "VoidReaper",
    minLevel: 76,
    maxLevel: 90,
    bossLevel: 90,
    primaryColor: "#0B1218",
    secondaryColor: "#065F46",
    accentColor: "#10B981",
    visorColor: "#4ADE80",
    spotlightColor: "rgba(16, 185, 129, 0.2)",
    traitLabel: "Glitch armor · predicts your moves",
  },
  {
    id: "omega",
    name: "Omega Prime",
    minLevel: 91,
    maxLevel: 100,
    bossLevel: 100,
    primaryColor: "#1E293B",
    secondaryColor: "#F8FAFC",
    accentColor: "#38BDF8",
    visorColor: "#FFFFFF",
    spotlightColor: "rgba(192, 132, 252, 0.24)",
    traitLabel: "Holographic boss · extreme speed",
  },
];

export const BOSS_LEVELS = new Set([15, 30, 45, 60, 75, 90, 100]);

export function isBossLevel(level: number): boolean {
  return BOSS_LEVELS.has(level);
}

export function getTierForLevel(level: number): BotTier {
  const clamped = Math.max(1, Math.min(100, Math.round(level)));
  return (
    BOT_TIERS.find((t) => clamped >= t.minLevel && clamped <= t.maxLevel) ??
    BOT_TIERS[0]
  );
}

export interface LevelConfig {
  level: number;
  tier: BotTier;
  botName: string;
  isBoss: boolean;
  aiMaxHp: number;
  damageScale: number;
  learnRate: number;
  baseBlockChance: number;
  spamBlockBonus: number;
  baseCounterChance: number;
  dodgeHookChance: number;
  attackCooldownMin: number;
  attackCooldownMax: number;
  comboChance: number;
  specialChance: number;
  coinReward: number;
}

export function getLevelConfig(level: number): LevelConfig {
  const lv = Math.max(1, Math.min(100, Math.round(level)));
  const tier = getTierForLevel(lv);
  const boss = isBossLevel(lv);
  const t = (lv - 1) / 99; // 0..1 across full 100-level climb
  const tierIndex = BOT_TIERS.findIndex((b) => b.id === tier.id);

  // Per-tier baseline tuning for distinct fight feel
  let hpBonus = 0;
  let blockBonus = 0;
  let dodgeHook = 0.04;
  let comboChance = 0.06;
  let counterBonus = 0;
  let specialChance = boss ? 0.24 : 0;

  if (tier.id === "scrap") {
    hpBonus = -8;
    dodgeHook = 0.02;
    comboChance = 0.04;
  } else if (tier.id === "volt") {
    dodgeHook = 0.28;
    comboChance = 0.16;
  } else if (tier.id === "crimson") {
    hpBonus = 48;
    blockBonus = 0.16;
    dodgeHook = 0.12;
    comboChance = 0.14;
  } else if (tier.id === "viper") {
    dodgeHook = 0.34;
    comboChance = 0.42;
    specialChance = boss ? 0.32 : 0.1;
  } else if (tier.id === "solar") {
    hpBonus = 26;
    counterBonus = 0.18;
    dodgeHook = 0.26;
    comboChance = 0.28;
    specialChance = boss ? 0.34 : 0.14;
  } else if (tier.id === "void") {
    hpBonus = 34;
    blockBonus = 0.12;
    counterBonus = 0.24;
    dodgeHook = 0.36;
    comboChance = 0.36;
    specialChance = boss ? 0.38 : 0.18;
  } else if (tier.id === "omega") {
    hpBonus = 62;
    blockBonus = 0.16;
    counterBonus = 0.28;
    dodgeHook = 0.4;
    comboChance = 0.5;
    specialChance = boss ? 0.46 : 0.28;
  }

  const rawHp = 85 + t * 145 + hpBonus;
  const aiMaxHp = Math.round(boss ? rawHp * 1.28 : rawHp);

  const damageScale = +(0.68 + t * 1.05 + (boss ? 0.16 : 0)).toFixed(2);
  const learnRate = +(0.52 + t * 1.05 + (boss ? 0.18 : 0)).toFixed(2);
  const baseBlockChance = Math.min(0.56, +(0.1 + tierIndex * 0.045 + blockBonus + (boss ? 0.06 : 0)).toFixed(2));
  const spamBlockBonus = Math.min(0.62, +(0.26 + t * 0.32).toFixed(2));
  const baseCounterChance = Math.min(0.84, +(0.16 + t * 0.5 + counterBonus + (boss ? 0.1 : 0)).toFixed(2));

  const attackCooldownMin = Math.max(0.46, +(1.82 - t * 1.18 - (boss ? 0.1 : 0)).toFixed(2));
  const attackCooldownMax = Math.max(0.74, +(2.55 - t * 1.5 - (boss ? 0.12 : 0)).toFixed(2));

  const baseReward = 40 + lv * 9 + tierIndex * 25;
  const coinReward = Math.round(boss ? baseReward * 2.5 : baseReward);

  const botName = boss
    ? lv === 100
      ? "OMEGA PRIME EX"
      : `${tier.name} BOSS`
    : `${tier.name}`;

  return {
    level: lv,
    tier,
    botName,
    isBoss: boss,
    aiMaxHp,
    damageScale,
    learnRate,
    baseBlockChance,
    spamBlockBonus,
    baseCounterChance,
    dodgeHookChance: Math.min(0.52, dodgeHook + (boss ? 0.08 : 0)),
    attackCooldownMin,
    attackCooldownMax,
    comboChance: Math.min(0.68, comboChance + (boss ? 0.12 : 0)),
    specialChance,
    coinReward,
  };
}

export interface GloveSkin {
  id: GloveSkinId;
  name: string;
  cost: number;
  description: string;
  fill: string;
  trim: string;
  spark: string;
  glow: string;
}

export const GLOVE_SKINS: GloveSkin[] = [
  {
    id: "classic",
    name: "Pro Cobalt",
    cost: 0,
    description: "Balanced championship gloves",
    fill: "#2563EB",
    trim: "#93C5FD",
    spark: "#60A5FA",
    glow: "rgba(59, 130, 246, 0.35)",
  },
  {
    id: "fire",
    name: "Fire Gloves",
    cost: 350,
    description: "Molten wraps with ember impact bursts",
    fill: "#EA580C",
    trim: "#FDE047",
    spark: "#FB923C",
    glow: "rgba(249, 115, 22, 0.52)",
  },
  {
    id: "lightning",
    name: "Lightning Gloves",
    cost: 700,
    description: "High-voltage gloves with electric sparks",
    fill: "#0284C7",
    trim: "#A5F3FC",
    spark: "#22D3EE",
    glow: "rgba(34, 211, 238, 0.52)",
  },
  {
    id: "diamond",
    name: "Diamond Gloves",
    cost: 1250,
    description: "Crystalline championship wraps with prism flash",
    fill: "#E0F2FE",
    trim: "#C4B5FD",
    spark: "#E879F9",
    glow: "rgba(196, 181, 253, 0.58)",
  },
];

export function getGloveSkin(id: GloveSkinId): GloveSkin {
  return GLOVE_SKINS.find((s) => s.id === id) ?? GLOVE_SKINS[0];
}

export type UpgradeKey = "power" | "health" | "stamina";

export interface PlayerUpgrades {
  power: number;   // 0..10 (+9% damage per level)
  health: number;  // 0..10 (+14 Max HP per level)
  stamina: number; // 0..10 (+12% regen speed per level)
}

export const MAX_UPGRADE_LEVEL = 10;

export function getUpgradeCost(currentLevel: number): number {
  return Math.round(90 + currentLevel * 75 + currentLevel * currentLevel * 22);
}

export function getPlayerStatBonus(upgrades: PlayerUpgrades) {
  return {
    damageMult: +(1 + upgrades.power * 0.09).toFixed(2),
    maxHp: 100 + upgrades.health * 14,
    staminaRegenMult: +(1 + upgrades.stamina * 0.12).toFixed(2),
  };
}

export interface PlayerProgress {
  highestUnlocked: number;
  clearedLevels: number[];
  coins: number;
  upgrades: PlayerUpgrades;
  ownedSkins: GloveSkinId[];
  equippedSkin: GloveSkinId;
  wins: number;
  losses: number;
  bestStreak: number;
  currentStreak: number;
  fastestKoSec: number | null;
}

const PROGRESS_KEY = "cyberpunch_campaign_v1";

export function defaultProgress(): PlayerProgress {
  return {
    highestUnlocked: 1,
    clearedLevels: [],
    coins: 0,
    upgrades: { power: 0, health: 0, stamina: 0 },
    ownedSkins: ["classic"],
    equippedSkin: "classic",
    wins: 0,
    losses: 0,
    bestStreak: 0,
    currentStreak: 0,
    fastestKoSec: null,
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return defaultProgress();
    const p = JSON.parse(raw);
    const owned = Array.isArray(p.ownedSkins)
      ? (p.ownedSkins.filter((x: string) =>
          GLOVE_SKINS.some((s) => s.id === x)
        ) as GloveSkinId[])
      : (["classic"] as GloveSkinId[]);
    if (!owned.includes("classic")) owned.unshift("classic");
    const equipped = owned.includes(p.equippedSkin) ? p.equippedSkin : "classic";

    return {
      highestUnlocked: Math.max(1, Math.min(100, Number(p.highestUnlocked) || 1)),
      clearedLevels: Array.isArray(p.clearedLevels)
        ? p.clearedLevels.filter((n: unknown) => typeof n === "number" && n >= 1 && n <= 100)
        : [],
      coins: Math.max(0, Math.round(Number(p.coins) || 0)),
      upgrades: {
        power: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Number(p.upgrades?.power) || 0)),
        health: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Number(p.upgrades?.health) || 0)),
        stamina: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Number(p.upgrades?.stamina) || 0)),
      },
      ownedSkins: owned,
      equippedSkin: equipped,
      wins: Number(p.wins) || 0,
      losses: Number(p.losses) || 0,
      bestStreak: Number(p.bestStreak) || 0,
      currentStreak: Number(p.currentStreak) || 0,
      fastestKoSec: typeof p.fastestKoSec === "number" ? p.fastestKoSec : null,
    };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
}
