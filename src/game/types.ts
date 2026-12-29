import type { BotTierId, GloveSkinId } from "./progression";

export type GameMode = "AI" | "VERSUS";

export type ScreenView = "MENU" | "LEVEL_SELECT" | "SHOP" | "ARENA";

export type GamePhase = "TITLE" | "ROUND_INTRO" | "FIGHTING" | "PAUSED" | "KO_ANIM" | "GAME_OVER";

export type MoveType = "jab" | "hook" | "block" | "dodge";

export type FighterAction =
  | "idle"
  | "jab_windup"
  | "jab_strike"
  | "hook_windup"
  | "hook_strike"
  | "overdrive_windup"
  | "overdrive_strike"
  | "counter_windup"
  | "counter_strike"
  | "boss_special_windup"
  | "boss_special_strike"
  | "block"
  | "dodge_left"
  | "dodge_right"
  | "hit"
  | "stunned"
  | "ko";

export interface FighterState {
  hp: number;
  maxHp: number;
  delayedHp: number;
  stamina: number;
  maxStamina: number;
  overdrive: number; // 0..100
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  hasDealtHit: boolean;
  flashTimer: number;
  guardHealth: number;
  handSide: "left" | "right";
  slipWindow: number;
  koFallProgress: number;
}

export interface AIReadout {
  adaptPercent: number;
  habitLabel: string;
  alertText: string;
  alertTone: "neutral" | "amber" | "crimson" | "emerald";
  jabShare: number;
  hookShare: number;
  spamStreak: number;
  spamMove: "jab" | "hook" | null;
}

export interface MatchStats {
  mode: GameMode;
  level: number;
  botName: string;
  botTierId: BotTierId;
  isBoss: boolean;
  elapsedSec: number;
  round: number;
  punchesThrown: number;
  punchesLanded: number;
  blockedByPlayer: number;
  blockedByAI: number;
  slips: number;
  countersLanded: number;
  aiCountersLanded: number;
  maxCombo: number;
  p2PunchesThrown: number;
  p2PunchesLanded: number;
  p2Slips: number;
  p2MaxCombo: number;
  aiPeakAdapt: number;
  overdrivesUsed: number;
  coinsEarned: number;
  firstClearBonus: number;
  koBonus: number;
  unlockedNextLevel: boolean;
  winner: "player" | "ai" | "draw" | null;
  finishType: "KO" | "DECISION" | null;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: "spark" | "sweat" | "ring";
}

export interface FloatingCallout {
  id: number;
  text: string;
  subtext?: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  scale: number;
}

export interface HudSnapshot {
  mode: GameMode;
  phase: GamePhase;
  level: number;
  botName: string;
  botTierId: BotTierId;
  isBoss: boolean;
  equippedSkin: GloveSkinId;
  round: number;
  roundTimeLeft: number;
  playerHp: number;
  playerMaxHp: number;
  playerDelayedHp: number;
  playerStamina: number;
  playerMaxStamina: number;
  playerOverdrive: number;
  aiHp: number;
  aiMaxHp: number;
  aiDelayedHp: number;
  aiStamina: number;
  aiMaxStamina: number;
  combo: number;
  p2Combo: number;
  slipReady: boolean;
  p2SlipReady: boolean;
  playerAction: FighterAction;
  aiAction: FighterAction;
  aiRead: AIReadout;
  stats: MatchStats;
  koCountdown: number;
  bannerText: string;
  muted: boolean;
}
