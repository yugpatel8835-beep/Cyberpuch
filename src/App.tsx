import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { AdaptiveBoxingAI } from "./game/aiBrain";
import { sound } from "./game/audio";
import {
  GLOVE_SKINS,
  MAX_UPGRADE_LEVEL,
  getGloveSkin,
  getLevelConfig,
  getPlayerStatBonus,
  getUpgradeCost,
  loadProgress,
  saveProgress,
  type BotTierId,
  type GloveSkinId,
  type PlayerProgress,
  type UpgradeKey,
} from "./game/progression";
import { renderArena } from "./game/renderer";
import type {
  FighterAction,
  FighterState,
  FloatingCallout,
  GameMode,
  GamePhase,
  HudSnapshot,
  MatchStats,
  Particle,
  ScreenView,
} from "./game/types";
import { GameHud } from "./components/GameHud";
import { ControlPad } from "./components/ControlPad";
import { LevelSelect } from "./components/LevelSelect";
import { ShopView } from "./components/ShopView";
import { KnockoutOverlay, PauseOverlay, TitleOverlay } from "./components/Overlays";

const ROUND_SECONDS = 90;
const JAB_COST = 11;
const HOOK_COST = 26;
const DODGE_COST = 12;

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function createFighter(maxHp = 100, maxStamina = 100): FighterState {
  return {
    hp: maxHp,
    maxHp,
    delayedHp: maxHp,
    stamina: maxStamina,
    maxStamina,
    overdrive: 0,
    action: "idle",
    actionTimer: 0,
    actionDuration: 0,
    hasDealtHit: false,
    flashTimer: 0,
    guardHealth: 100,
    handSide: "right",
    slipWindow: 0,
    koFallProgress: 0,
  };
}

function createStats(
  mode: GameMode,
  level: number,
  botName: string,
  botTierId: BotTierId,
  isBoss: boolean
): MatchStats {
  return {
    mode,
    level,
    botName,
    botTierId,
    isBoss,
    elapsedSec: 0,
    round: 1,
    punchesThrown: 0,
    punchesLanded: 0,
    blockedByPlayer: 0,
    blockedByAI: 0,
    slips: 0,
    countersLanded: 0,
    aiCountersLanded: 0,
    maxCombo: 0,
    p2PunchesThrown: 0,
    p2PunchesLanded: 0,
    p2Slips: 0,
    p2MaxCombo: 0,
    aiPeakAdapt: 0,
    overdrivesUsed: 0,
    coinsEarned: 0,
    firstClearBonus: 0,
    koBonus: 0,
    unlockedNextLevel: false,
    winner: null,
    finishType: null,
  };
}

function setFighterAction(f: FighterState, action: FighterAction, duration: number) {
  f.action = action;
  f.actionTimer = duration;
  f.actionDuration = duration;
  f.hasDealtHit = false;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const aiBrainRef = useRef<AdaptiveBoxingAI>(new AdaptiveBoxingAI());

  const [screen, setScreen] = useState<ScreenView>("MENU");
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const progressRef = useRef<PlayerProgress>(progress);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    progressRef.current = progress;
    saveProgress(progress);
  }, [progress]);

  const initialCfg = getLevelConfig(progress.highestUnlocked);

  const simRef = useRef({
    mode: "AI" as GameMode,
    phase: "TITLE" as GamePhase,
    level: initialCfg.level,
    botName: initialCfg.botName,
    botTierId: initialCfg.tier.id as BotTierId,
    isBoss: initialCfg.isBoss,
    round: 1,
    roundTimeLeft: ROUND_SECONDS,
    introTimer: 0,
    koTimer: 0,
    koCountdown: 0,
    hitStop: 0,
    overdriveSlowMo: 0,
    overdriveFlash: 0,
    shakeMag: 0,
    hitFlash: 0,
    koZoom: 0,
    time: 0,
    combo: 0,
    p2Combo: 0,
    bannerText: "",
    guardHeld: false,
    p2GuardHeld: false,
    bufferedMove: null as "jab" | "hook" | null,
    bufferTimer: 0,
    p2BufferedMove: null as "jab" | "hook" | null,
    p2BufferTimer: 0,
    nextCalloutId: 1,
    player: createFighter(100, 100),
    ai: createFighter(initialCfg.aiMaxHp, 100),
    stats: createStats("AI", initialCfg.level, initialCfg.botName, initialCfg.tier.id, initialCfg.isBoss),
    particles: [] as Particle[],
    callouts: [] as FloatingCallout[],
  });

  const makeHudSnapshot = useCallback((): HudSnapshot => {
    const s = simRef.current;
    return {
      mode: s.mode,
      phase: s.phase,
      level: s.level,
      botName: s.botName,
      botTierId: s.botTierId,
      isBoss: s.isBoss,
      equippedSkin: progressRef.current.equippedSkin,
      round: s.round,
      roundTimeLeft: s.roundTimeLeft,
      playerHp: s.player.hp,
      playerMaxHp: s.player.maxHp,
      playerDelayedHp: s.player.delayedHp,
      playerStamina: s.player.stamina,
      playerMaxStamina: s.player.maxStamina,
      playerOverdrive: s.player.overdrive,
      aiHp: s.ai.hp,
      aiMaxHp: s.ai.maxHp,
      aiDelayedHp: s.ai.delayedHp,
      aiStamina: s.ai.stamina,
      aiMaxStamina: s.ai.maxStamina,
      combo: s.combo,
      p2Combo: s.p2Combo,
      slipReady: s.player.slipWindow > 0,
      p2SlipReady: s.ai.slipWindow > 0,
      playerAction: s.player.action,
      aiAction: s.ai.action,
      aiRead: aiBrainRef.current.getReadout(),
      stats: { ...s.stats },
      koCountdown: s.koCountdown,
      bannerText: s.bannerText,
      muted: sound.muted,
    };
  }, []);

  const [hud, setHud] = useState<HudSnapshot>(() => makeHudSnapshot());

  // Shop Handlers
  const handleBuyUpgrade = useCallback((key: UpgradeKey) => {
    sound.unlock();
    setProgress((prev) => {
      const currentLv = prev.upgrades[key];
      if (currentLv >= MAX_UPGRADE_LEVEL) return prev;
      const cost = getUpgradeCost(currentLv);
      if (prev.coins < cost) return prev;
      sound.playPurchase();
      return {
        ...prev,
        coins: prev.coins - cost,
        upgrades: {
          ...prev.upgrades,
          [key]: currentLv + 1,
        },
      };
    });
  }, []);

  const handleBuyOrEquipSkin = useCallback((skinId: GloveSkinId) => {
    sound.unlock();
    setProgress((prev) => {
      if (prev.ownedSkins.includes(skinId)) {
        sound.playPurchase();
        return { ...prev, equippedSkin: skinId };
      }
      const skin = GLOVE_SKINS.find((s) => s.id === skinId);
      if (!skin || prev.coins < skin.cost) return prev;
      sound.playPurchase();
      return {
        ...prev,
        coins: prev.coins - skin.cost,
        ownedSkins: [...prev.ownedSkins, skinId],
        equippedSkin: skinId,
      };
    });
  }, []);

  const spawnBurst = (
    x: number,
    y: number,
    count: number,
    color: string,
    speed: number,
    includeRing = true
  ) => {
    const s = simRef.current;
    if (includeRing) {
      s.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 36,
        life: 0.26,
        maxLife: 0.26,
        color,
        kind: "ring",
      });
    }
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.85);
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 2.5 + Math.random() * 4.5,
        life: 0.28 + Math.random() * 0.24,
        maxLife: 0.52,
        color,
        kind: i % 3 === 0 ? "sweat" : "spark",
      });
    }
  };

  const spawnCallout = (
    text: string,
    color: string,
    xRatio = 0.5,
    yRatio = 0.36,
    subtext?: string,
    scale = 1
  ) => {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 400;
    const h = canvas ? canvas.clientHeight : 400;
    const s = simRef.current;
    s.callouts.push({
      id: s.nextCalloutId++,
      text,
      subtext,
      x: w * xRatio + (Math.random() - 0.5) * 28,
      y: h * yRatio + (Math.random() - 0.5) * 14,
      vy: -56,
      life: 0.82,
      maxLife: 0.82,
      color,
      scale,
    });
  };

  const getHitAnchor = (target: "ai" | "player") => {
    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 400;
    const h = canvas ? canvas.clientHeight : 400;
    if (simRef.current.mode === "VERSUS") {
      return {
        x: target === "ai" ? w * 0.62 : w * 0.38,
        y: h * 0.48,
      };
    }
    return {
      x: w * 0.5,
      y: target === "ai" ? h * 0.34 : h * 0.68,
    };
  };

  const finishMatch = useCallback(
    (winner: "player" | "ai" | "draw", finishType: "KO" | "DECISION") => {
      const s = simRef.current;
      s.stats.winner = winner;
      s.stats.finishType = finishType;

      // Award Cyber-Coins & unlock next level in Campaign Mode!
      if (s.mode === "AI") {
        const cfg = getLevelConfig(s.level);
        const alreadyCleared = progressRef.current.clearedLevels.includes(s.level);
        let coinsEarned = 0;
        let firstClearBonus = 0;
        let koBonus = 0;
        let unlockedNext = false;

        if (winner === "player") {
          koBonus = finishType === "KO" ? Math.round(cfg.coinReward * 0.3) : 0;
          firstClearBonus = !alreadyCleared ? Math.round(cfg.coinReward * 0.5) : 0;
          coinsEarned = cfg.coinReward + koBonus + firstClearBonus;
          if (s.level < 100 && s.level >= progressRef.current.highestUnlocked) {
            unlockedNext = true;
          }
          sound.playCoinEarn();
        }

        s.stats.coinsEarned = coinsEarned;
        s.stats.firstClearBonus = firstClearBonus;
        s.stats.koBonus = koBonus;
        s.stats.unlockedNextLevel = unlockedNext;

        setProgress((prev) => {
          const nextCleared =
            winner === "player" && !prev.clearedLevels.includes(s.level)
              ? [...prev.clearedLevels, s.level]
              : prev.clearedLevels;
          const nextUnlocked =
            winner === "player"
              ? Math.min(100, Math.max(prev.highestUnlocked, s.level + 1))
              : prev.highestUnlocked;
          return {
            ...prev,
            coins: prev.coins + coinsEarned,
            highestUnlocked: nextUnlocked,
            clearedLevels: nextCleared,
            wins: winner === "player" ? prev.wins + 1 : prev.wins,
            losses: winner === "ai" ? prev.losses + 1 : prev.losses,
            currentStreak: winner === "player" ? prev.currentStreak + 1 : winner === "ai" ? 0 : prev.currentStreak,
            bestStreak:
              winner === "player"
                ? Math.max(prev.bestStreak, prev.currentStreak + 1)
                : prev.bestStreak,
            fastestKoSec:
              winner === "player" && finishType === "KO"
                ? prev.fastestKoSec === null
                  ? s.stats.elapsedSec
                  : Math.min(prev.fastestKoSec, s.stats.elapsedSec)
                : prev.fastestKoSec,
          };
        });
      }

      if (finishType === "KO") {
        s.phase = "KO_ANIM";
        s.koTimer = 1.65;
        s.koCountdown = 1;
        s.bannerText =
          s.mode === "VERSUS"
            ? winner === "player"
              ? "P1 K.O.!"
              : "P2 K.O.!"
            : winner === "player"
            ? "K.O.!"
            : "DOWN!";
        s.hitStop = 0.16;
        s.shakeMag = 24;
        s.hitFlash = 1;
        sound.playKnockout();
        if (winner === "player") {
          s.ai.action = "ko";
          s.ai.koFallProgress = 0;
        } else {
          s.player.action = "ko";
          s.player.koFallProgress = 0;
        }
      } else {
        s.phase = "GAME_OVER";
        sound.playBell(3);
      }

      setHud(makeHudSnapshot());
    },
    [makeHudSnapshot]
  );

  const startNewFight = useCallback(
    (mode: GameMode, levelNum?: number) => {
      sound.unlock();
      setScreen("ARENA");

      const s = simRef.current;
      const targetLevel = Math.max(1, Math.min(100, levelNum ?? progressRef.current.highestUnlocked));
      const cfg = getLevelConfig(targetLevel);
      const bonus = getPlayerStatBonus(progressRef.current.upgrades);

      s.mode = mode;
      s.phase = "ROUND_INTRO";
      s.level = cfg.level;
      s.botName = mode === "VERSUS" ? "P2" : cfg.botName;
      s.botTierId = cfg.tier.id;
      s.isBoss = mode === "AI" && cfg.isBoss;
      s.round = 1;
      s.roundTimeLeft = ROUND_SECONDS;
      s.introTimer = cfg.isBoss && mode === "AI" ? 1.6 : 1.2;
      s.koTimer = 0;
      s.koCountdown = 0;
      s.hitStop = 0;
      s.overdriveSlowMo = 0;
      s.overdriveFlash = 0;
      s.shakeMag = 0;
      s.hitFlash = 0;
      s.koZoom = 0;
      s.combo = 0;
      s.p2Combo = 0;
      s.bannerText =
        mode === "VERSUS"
          ? "ROUND 1 · FIGHT!"
          : cfg.isBoss
          ? `BOSS · ${cfg.botName}`
          : `LV ${cfg.level} · ${cfg.botName}`;
      s.guardHeld = false;
      s.p2GuardHeld = false;
      s.bufferedMove = null;
      s.bufferTimer = 0;
      s.p2BufferedMove = null;
      s.p2BufferTimer = 0;
      s.particles = [];
      s.callouts = [];
      s.stats = createStats(mode, cfg.level, cfg.botName, cfg.tier.id, mode === "AI" && cfg.isBoss);

      // Apply player permanent Gym upgrades ONLY in AI Campaign (keep 2P Versus 100% fair!)
      s.player = createFighter(mode === "AI" ? bonus.maxHp : 100, 100);
      s.ai = createFighter(mode === "VERSUS" ? 100 : cfg.aiMaxHp, 100);
      aiBrainRef.current.reset(cfg);

      if (mode === "AI" && cfg.isBoss) {
        sound.playBossAlert();
      }
      sound.playBell(cfg.isBoss && mode === "AI" ? 2 : 1);
      setHud(makeHudSnapshot());
    },
    [makeHudSnapshot]
  );

  // Trigger Overdrive Uppercut!
  const handleOverdrive = useCallback(() => {
    sound.unlock();
    const s = simRef.current;
    if (s.phase !== "FIGHTING" || s.mode !== "AI") return;
    if (s.player.overdrive < 100) return;

    s.player.overdrive = 0;
    s.stats.overdrivesUsed += 1;
    s.overdriveSlowMo = 0.68;
    s.overdriveFlash = 1.0;
    setFighterAction(s.player, "overdrive_windup", 0.22);
    sound.playOverdriveLaunch();
    spawnCallout("OVERDRIVE!", "#FDE047", 0.5, 0.52, "UPPERCUT", 1.25);
  }, []);

  const executeFighterPunch = useCallback((who: "p1" | "p2", move: "jab" | "hook") => {
    const s = simRef.current;
    if (s.phase !== "FIGHTING") return;

    const f = who === "p1" ? s.player : s.ai;
    const cost = move === "jab" ? JAB_COST : HOOK_COST;

    if (
      f.action !== "idle" &&
      f.action !== "block" &&
      f.action !== "dodge_left" &&
      f.action !== "dodge_right"
    ) {
      if (who === "p1") {
        s.bufferedMove = move;
        s.bufferTimer = 0.22;
      } else {
        s.p2BufferedMove = move;
        s.p2BufferTimer = 0.22;
      }
      return;
    }

    if (f.stamina < cost) {
      const xPos = s.mode === "VERSUS" ? (who === "p1" ? 0.3 : 0.7) : 0.5;
      const yPos = s.mode === "VERSUS" ? 0.65 : 0.72;
      spawnCallout("LOW STM", "#F97316", xPos, yPos, undefined, 0.72);
      return;
    }

    f.stamina = Math.max(0, f.stamina - cost);
    f.handSide = f.handSide === "right" ? "left" : "right";

    if (who === "p1") {
      s.stats.punchesThrown += 1;
      if (s.mode === "AI") {
        aiBrainRef.current.recordPlayerMove(move);
        const readNow = aiBrainRef.current.getReadout();
        s.stats.aiPeakAdapt = Math.max(s.stats.aiPeakAdapt, readNow.adaptPercent);
      }
    } else {
      s.stats.p2PunchesThrown += 1;
    }

    if (move === "jab") {
      setFighterAction(f, "jab_windup", 0.065);
      sound.playWhoosh(false);
    } else {
      setFighterAction(f, "hook_windup", 0.165);
      sound.playWhoosh(true);
    }
  }, []);

  const executeGuardDown = useCallback((who: "p1" | "p2") => {
    const s = simRef.current;
    if (s.phase !== "FIGHTING") return;

    if (who === "p1") s.guardHeld = true;
    else s.p2GuardHeld = true;

    const f = who === "p1" ? s.player : s.ai;
    if (f.action !== "idle" && f.action !== "block") return;

    if (f.stamina >= DODGE_COST && f.action !== "block") {
      const side = Math.random() < 0.5 ? "dodge_left" : "dodge_right";
      f.stamina = Math.max(0, f.stamina - DODGE_COST * 0.65);
      setFighterAction(f, side, 0.34);
      sound.playWhoosh(false);
      if (who === "p1" && s.mode === "AI") {
        aiBrainRef.current.recordPlayerMove("dodge");
      }
    } else {
      setFighterAction(f, "block", 0.5);
      if (who === "p1" && s.mode === "AI") {
        aiBrainRef.current.recordPlayerMove("block");
      }
    }
  }, []);

  const executeGuardUp = useCallback((who: "p1" | "p2") => {
    const s = simRef.current;
    if (who === "p1") s.guardHeld = false;
    else s.p2GuardHeld = false;
    const f = who === "p1" ? s.player : s.ai;
    if (f.action === "block") {
      setFighterAction(f, "idle", 0);
    }
  }, []);

  const handleP1Jab = useCallback(() => { sound.unlock(); executeFighterPunch("p1", "jab"); }, [executeFighterPunch]);
  const handleP1Hook = useCallback(() => { sound.unlock(); executeFighterPunch("p1", "hook"); }, [executeFighterPunch]);
  const handleP1GuardDown = useCallback(() => { sound.unlock(); executeGuardDown("p1"); }, [executeGuardDown]);
  const handleP1GuardUp = useCallback(() => { executeGuardUp("p1"); }, [executeGuardUp]);

  const handleP2Jab = useCallback(() => { sound.unlock(); if (simRef.current.mode === "VERSUS") executeFighterPunch("p2", "jab"); }, [executeFighterPunch]);
  const handleP2Hook = useCallback(() => { sound.unlock(); if (simRef.current.mode === "VERSUS") executeFighterPunch("p2", "hook"); }, [executeFighterPunch]);
  const handleP2GuardDown = useCallback(() => { sound.unlock(); if (simRef.current.mode === "VERSUS") executeGuardDown("p2"); }, [executeGuardDown]);
  const handleP2GuardUp = useCallback(() => { if (simRef.current.mode === "VERSUS") executeGuardUp("p2"); }, [executeGuardUp]);

  const handleToggleMute = useCallback(() => {
    sound.unlock();
    const next = !sound.muted;
    sound.setMuted(next);
    setMuted(next);
  }, []);

  const handleTogglePause = useCallback(() => {
    const s = simRef.current;
    if (s.phase === "FIGHTING") {
      s.phase = "PAUSED";
      s.guardHeld = false;
      s.p2GuardHeld = false;
      setHud(makeHudSnapshot());
    } else if (s.phase === "PAUSED") {
      s.phase = "FIGHTING";
      setHud(makeHudSnapshot());
    }
  }, [makeHudSnapshot]);

  const handleReturnMenu = useCallback(() => {
    const s = simRef.current;
    s.phase = "TITLE";
    s.guardHeld = false;
    s.p2GuardHeld = false;
    s.bannerText = "";
    setScreen("MENU");
    setHud(makeHudSnapshot());
  }, [makeHudSnapshot]);

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      const isVersus = simRef.current.mode === "VERSUS";

      if (k === "a") handleP1Jab();
      else if (k === "d") handleP1Hook();
      else if (k === "u" && !isVersus) handleOverdrive();
      else if (k === "s" || (!isVersus && (k === " " || k === "arrowdown"))) {
        e.preventDefault();
        handleP1GuardDown();
      } else if (k === "j" || k === "arrowleft") {
        if (isVersus) handleP2Jab();
        else handleP1Jab();
      } else if (k === "l" || k === "arrowright") {
        if (isVersus) handleP2Hook();
        else handleP1Hook();
      } else if (k === "k" || (isVersus && k === "arrowdown")) {
        e.preventDefault();
        if (isVersus) handleP2GuardDown();
        else handleP1Hook();
      } else if (k === "p" || k === "escape") {
        handleTogglePause();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const isVersus = simRef.current.mode === "VERSUS";
      if (k === "s" || (!isVersus && (k === " " || k === "arrowdown"))) {
        handleP1GuardUp();
      } else if (k === "k" || (isVersus && k === "arrowdown")) {
        if (isVersus) handleP2GuardUp();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    handleP1Jab,
    handleP1Hook,
    handleP1GuardDown,
    handleP1GuardUp,
    handleP2Jab,
    handleP2Hook,
    handleP2GuardDown,
    handleP2GuardUp,
    handleOverdrive,
    handleTogglePause,
  ]);

  // Main 60fps Game Loop + Canvas Rendering
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudEmitTimer = 0;

    const resolveVersusHit = (attackerWho: "p1" | "p2", move: "jab" | "hook") => {
      const s = simRef.current;
      const attacker = attackerWho === "p1" ? s.player : s.ai;
      const defender = attackerWho === "p1" ? s.ai : s.player;
      const anchor = getHitAnchor(attackerWho === "p1" ? "ai" : "player");
      const xRatio = attackerWho === "p1" ? 0.62 : 0.38;
      const p1Skin = getGloveSkin(progressRef.current.equippedSkin);

      if (defender.action === "dodge_left" || defender.action === "dodge_right") {
        defender.slipWindow = 1.05;
        defender.stamina = Math.min(defender.maxStamina, defender.stamina + 14);
        if (attackerWho === "p1") {
          s.stats.p2Slips += 1;
          s.combo = 0;
        } else {
          s.stats.slips += 1;
          s.p2Combo = 0;
        }
        sound.playSlip();
        spawnCallout("SLIP!", "#34D399", xRatio, 0.36, "COUNTER OPEN", 1.0);
        return;
      }

      const isCounter =
        attacker.slipWindow > 0 ||
        defender.action === "stunned" ||
        defender.action === "jab_windup" ||
        defender.action === "hook_windup";

      const baseDmg = move === "jab" ? 7.5 : 18.0;

      if (defender.action === "block" && defender.stamina >= 6 && !isCounter) {
        const chip = move === "jab" ? 1.5 : 5.5;
        defender.hp = Math.max(0, defender.hp - chip);
        defender.stamina = Math.max(0, defender.stamina - (move === "jab" ? 6 : 14));
        if (attackerWho === "p1") {
          s.stats.blockedByAI += 1;
          s.combo = 0;
        } else {
          s.stats.blockedByPlayer += 1;
          s.p2Combo = 0;
        }
        s.shakeMag = Math.max(s.shakeMag, move === "hook" ? 7 : 3);
        sound.playBlock();
        spawnBurst(anchor.x, anchor.y, 7, "#34D399", 150, true);
        spawnCallout("GUARD!", "#34D399", xRatio, 0.36, undefined, 0.85);
      } else {
        const dmg = baseDmg * (isCounter ? 1.45 : 1.0);
        defender.hp = Math.max(0, defender.hp - dmg);
        defender.flashTimer = 0.14;
        defender.handSide = attacker.handSide;

        if (attackerWho === "p1") {
          s.stats.punchesLanded += 1;
          s.combo += 1;
          s.p2Combo = 0;
          s.stats.maxCombo = Math.max(s.stats.maxCombo, s.combo);
        } else {
          s.stats.p2PunchesLanded += 1;
          s.p2Combo += 1;
          s.combo = 0;
          s.stats.p2MaxCombo = Math.max(s.stats.p2MaxCombo, s.p2Combo);
        }

        const hitSpark = attackerWho === "p1" ? p1Skin.spark : "#F87171";

        if (isCounter) {
          if (attackerWho === "p1") s.stats.countersLanded += 1;
          else s.stats.aiCountersLanded += 1;
          attacker.slipWindow = 0;
          sound.playCounterHit();
          s.hitStop = 0.08;
          s.hitFlash = 0.68;
          s.shakeMag = 16;
          spawnBurst(anchor.x, anchor.y, 16, "#34D399", 240, true);
          spawnCallout("COUNTER!", "#34D399", xRatio, 0.34, `-${Math.round(dmg)} HP`, 1.12);
          if (move === "hook" && defender.hp > 0) {
            setFighterAction(defender, "stunned", 0.65);
          } else {
            setFighterAction(defender, "hit", 0.24);
          }
        } else if (move === "hook") {
          sound.playHookHit();
          s.hitStop = 0.06;
          s.hitFlash = 0.45;
          s.shakeMag = 14;
          spawnBurst(anchor.x, anchor.y, 15, hitSpark, 230, true);
          spawnCallout("CRUSH!", "#F59E0B", xRatio, 0.35, `-${Math.round(dmg)} HP`, 1.0);
          setFighterAction(defender, "hit", 0.26);
        } else {
          sound.playJabHit();
          s.hitStop = 0.028;
          s.shakeMag = 7;
          spawnBurst(anchor.x, anchor.y, 9, hitSpark, 170, true);
          spawnCallout(`-${Math.round(dmg)}`, hitSpark, xRatio, 0.37, undefined, 0.85);
          setFighterAction(defender, "hit", 0.2);
        }
      }

      if (defender.hp <= 0) {
        finishMatch(attackerWho === "p1" ? "player" : "ai", "KO");
      }
    };

    const resolvePlayerHitVsAI = (move: "jab" | "hook" | "overdrive") => {
      const s = simRef.current;
      const ai = s.ai;
      const p = s.player;
      const anchor = getHitAnchor("ai");
      const bonus = getPlayerStatBonus(progressRef.current.upgrades);
      const skin = getGloveSkin(progressRef.current.equippedSkin);

      // Overdrive Uppercut breaks through EVERYTHING!
      if (move === "overdrive") {
        const dmg = 42 * bonus.damageMult;
        ai.hp = Math.max(0, ai.hp - dmg);
        ai.flashTimer = 0.28;
        s.stats.punchesLanded += 1;
        s.combo += 1;
        s.stats.maxCombo = Math.max(s.stats.maxCombo, s.combo);
        aiBrainRef.current.cancelCounter();
        sound.playOverdriveImpact();
        s.hitStop = 0.14;
        s.hitFlash = 0.92;
        s.shakeMag = 26;
        spawnBurst(anchor.x, anchor.y, 32, "#FDE047", 360, true);
        spawnBurst(anchor.x, anchor.y, 16, "#FB923C", 240, true);
        spawnCallout("UPPERCUT!", "#FDE047", 0.5, 0.25, `-${Math.round(dmg)} HP`, 1.38);
        if (ai.hp > 0) {
          setFighterAction(ai, "stunned", 0.95);
        } else {
          finishMatch("player", "KO");
        }
        return;
      }

      const isCounter =
        p.slipWindow > 0 ||
        ai.action === "stunned" ||
        ai.action === "jab_windup" ||
        ai.action === "hook_windup" ||
        ai.action === "boss_special_windup";
      const aiStunned = ai.action === "stunned";

      let shouldBlock = false;
      let shouldDodge = false;
      let counterReason = "";

      if (!aiStunned && !isCounter) {
        const decision = aiBrainRef.current.evaluateIncomingAttack(move, p.stamina < 18);
        shouldBlock = decision.shouldBlock;
        shouldDodge = decision.shouldDodge;
        counterReason = decision.counterReason;
      }

      if (shouldDodge) {
        setFighterAction(ai, Math.random() < 0.5 ? "dodge_left" : "dodge_right", 0.34);
        sound.playWhoosh(false);
        s.combo = 0;
        spawnCallout("EVADED!", "#FBBF24", 0.5, 0.28, counterReason, 0.92);
        return;
      }

      const baseDmg = (move === "jab" ? 7.5 : 18.5) * bonus.damageMult;
      const counterBonus = isCounter ? 1.5 : 1.0;

      if (shouldBlock && ai.stamina >= 8) {
        const chip = (move === "jab" ? 1.5 : 5.5) * bonus.damageMult;
        ai.hp = Math.max(0, ai.hp - chip);
        ai.stamina = Math.max(0, ai.stamina - (move === "jab" ? 6 : 16));
        p.overdrive = Math.min(100, p.overdrive + 4);
        setFighterAction(ai, "block", 0.28);
        s.stats.blockedByAI += 1;
        s.combo = 0;
        s.shakeMag = Math.max(s.shakeMag, move === "hook" ? 7 : 3);
        sound.playBlock();
        spawnBurst(anchor.x, anchor.y, 7, "#FBBF24", 150, true);
        spawnCallout("BLOCKED!", "#FBBF24", 0.5, 0.3, counterReason || "AI read it", 0.85);
      } else {
        const dmg = baseDmg * counterBonus;
        ai.hp = Math.max(0, ai.hp - dmg);
        ai.flashTimer = 0.14;
        ai.handSide = p.handSide;
        s.stats.punchesLanded += 1;
        s.combo += 1;
        s.stats.maxCombo = Math.max(s.stats.maxCombo, s.combo);

        // Fill Super Overdrive Meter on landed punches!
        const odGain = move === "hook" ? (isCounter ? 26 : 19) : isCounter ? 16 : 11;
        p.overdrive = Math.min(100, p.overdrive + odGain);

        if (isCounter) {
          s.stats.countersLanded += 1;
          p.slipWindow = 0;
          aiBrainRef.current.cancelCounter();
          sound.playCounterHit();
          s.hitStop = 0.085;
          s.hitFlash = 0.72;
          s.shakeMag = 16;
          spawnBurst(anchor.x, anchor.y, 18, "#34D399", 260, true);
          spawnCallout("COUNTER!", "#34D399", 0.5, 0.27, `-${Math.round(dmg)} HP`, 1.18);
          if (move === "hook" && ai.hp > 0) {
            setFighterAction(ai, "stunned", 0.78);
          } else {
            setFighterAction(ai, "hit", 0.26);
          }
        } else if (move === "hook") {
          sound.playHookHit();
          s.hitStop = 0.065;
          s.hitFlash = 0.48;
          s.shakeMag = 14;
          spawnBurst(anchor.x, anchor.y, 16, skin.spark, 240, true);
          spawnCallout("CRUSH!", skin.trim, 0.5, 0.29, `-${Math.round(dmg)} HP`, 1.05);
          setFighterAction(ai, "hit", 0.28);
        } else {
          sound.playJabHit();
          s.hitStop = 0.032;
          s.shakeMag = 7;
          spawnBurst(anchor.x, anchor.y, 9, skin.spark, 175, true);
          spawnCallout(`-${Math.round(dmg)}`, skin.trim, 0.52, 0.31, undefined, 0.85);
          setFighterAction(ai, "hit", 0.2);
        }
      }

      if (ai.hp <= 0) {
        finishMatch("player", "KO");
      }
    };

    const resolveAIHit = (type: "jab" | "hook" | "counter" | "special") => {
      const s = simRef.current;
      const p = s.player;
      const ai = s.ai;
      const cfg = aiBrainRef.current.getLevelConfig();
      const anchor = getHitAnchor("player");

      if (p.action === "dodge_left" || p.action === "dodge_right") {
        p.slipWindow = 1.1;
        p.stamina = Math.min(p.maxStamina, p.stamina + 16);
        p.overdrive = Math.min(100, p.overdrive + 14);
        s.stats.slips += 1;
        sound.playSlip();
        aiBrainRef.current.setAlert("Whiffed! Open for counter", "emerald", 1.1);
        spawnCallout("SLIP!", "#34D399", 0.5, 0.56, "+14 OVERDRIVE", 1.08);
        return;
      }

      const rawDmg =
        (type === "jab" ? 8 : type === "hook" ? 15 : type === "special" ? 22 : 13) *
        cfg.damageScale;

      if (p.action === "block" && type !== "special") {
        const chip = Math.max(1, rawDmg * 0.2);
        p.hp = Math.max(0, p.hp - chip);
        p.stamina = Math.max(0, p.stamina - (type === "hook" ? 12 : 6));
        p.overdrive = Math.min(100, p.overdrive + 6);
        s.stats.blockedByPlayer += 1;
        s.shakeMag = Math.max(s.shakeMag, type === "hook" ? 7 : 3);
        sound.playBlock();
        spawnBurst(anchor.x, anchor.y - 30, 8, "#34D399", 150, true);
        spawnCallout("GUARD!", "#34D399", 0.5, 0.58, undefined, 0.85);
      } else {
        const actualDmg = p.action === "block" && type === "special" ? rawDmg * 0.55 : rawDmg;
        p.hp = Math.max(0, p.hp - actualDmg);
        p.flashTimer = 0.18;
        p.handSide = ai.handSide;
        s.combo = 0;

        if (type === "special") {
          sound.playOverdriveImpact();
          spawnBurst(anchor.x, anchor.y, 24, "#F43F5E", 290, true);
          spawnCallout("BOSS SLAM!", "#F43F5E", 0.5, 0.52, `-${Math.round(actualDmg)} HP`, 1.24);
          s.hitStop = 0.095;
          s.hitFlash = 0.78;
          s.shakeMag = 20;
        } else if (type === "counter") {
          s.stats.aiCountersLanded += 1;
          sound.playCounterHit();
          spawnBurst(anchor.x, anchor.y, 18, "#EF4444", 240, true);
          spawnCallout("COUNTERED!", "#EF4444", 0.5, 0.54, `-${Math.round(actualDmg)} HP`, 1.12);
          s.hitStop = 0.075;
          s.hitFlash = 0.6;
          s.shakeMag = 16;
        } else if (type === "hook") {
          sound.playHookHit();
          s.hitStop = 0.055;
          s.hitFlash = 0.42;
          s.shakeMag = 14;
          spawnBurst(anchor.x, anchor.y, 14, "#F97316", 220, true);
          spawnCallout(`-${Math.round(actualDmg)}`, "#F87171", 0.5, 0.56, undefined, 1.0);
        } else {
          sound.playJabHit();
          s.shakeMag = 8;
          spawnBurst(anchor.x, anchor.y, 9, "#EF4444", 160, true);
          spawnCallout(`-${Math.round(actualDmg)}`, "#FCA5A5", 0.48, 0.56, undefined, 0.85);
        }
        setFighterAction(p, "hit", 0.24);
      }

      if (p.hp <= 0) {
        finishMatch("ai", "KO");
      }
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const s = simRef.current;
      const dt = s.phase === "PAUSED" ? 0 : rawDt;
      s.time += dt;

      let simDt = dt;
      if (s.hitStop > 0) {
        s.hitStop = Math.max(0, s.hitStop - dt);
        simDt = 0;
      } else if (s.overdriveSlowMo > 0) {
        s.overdriveSlowMo = Math.max(0, s.overdriveSlowMo - dt);
        simDt = dt * 0.55;
      } else if (s.phase === "KO_ANIM") {
        simDt = dt * 0.45;
      }

      s.shakeMag = Math.max(0, s.shakeMag - dt * 52);
      s.hitFlash = Math.max(0, s.hitFlash - dt * 4.2);
      s.overdriveFlash = Math.max(0, s.overdriveFlash - dt * 1.9);

      s.player.delayedHp += (s.player.hp - s.player.delayedHp) * Math.min(1, dt * 4.5);
      s.ai.delayedHp += (s.ai.hp - s.ai.delayedHp) * Math.min(1, dt * 4.5);
      s.player.flashTimer = Math.max(0, s.player.flashTimer - dt);
      s.ai.flashTimer = Math.max(0, s.ai.flashTimer - dt);
      s.player.slipWindow = Math.max(0, s.player.slipWindow - simDt);
      s.ai.slipWindow = Math.max(0, s.ai.slipWindow - simDt);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          s.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === "sweat") pt.vy += 420 * dt;
      }
      for (let i = s.callouts.length - 1; i >= 0; i--) {
        const c = s.callouts[i];
        c.life -= dt;
        if (c.life <= 0) {
          s.callouts.splice(i, 1);
          continue;
        }
        c.y += c.vy * dt;
        c.vy *= 0.94;
      }

      if (s.phase === "ROUND_INTRO") {
        s.introTimer -= dt;
        if (s.introTimer <= 0) {
          s.phase = "FIGHTING";
          s.bannerText = "";
          setHud(makeHudSnapshot());
        }
      } else if (s.phase === "KO_ANIM") {
        s.koTimer -= dt;
        s.koZoom = Math.min(1, s.koZoom + dt * 2.2);
        if (s.ai.action === "ko") {
          s.ai.koFallProgress = Math.min(1, s.ai.koFallProgress + dt * 1.35);
        }
        if (s.player.action === "ko") {
          s.player.koFallProgress = Math.min(1, s.player.koFallProgress + dt * 1.35);
        }
        if (s.koTimer <= 0) {
          s.phase = "GAME_OVER";
          s.bannerText = "";
          setHud(makeHudSnapshot());
        }
      } else if (s.phase === "FIGHTING") {
        s.stats.elapsedSec += simDt;
        s.roundTimeLeft = Math.max(0, s.roundTimeLeft - simDt);

        if (s.mode === "AI") {
          aiBrainRef.current.tick(simDt);
        }

        // Apply permanent Gym Stamina Speed upgrade in AI Campaign!
        const bonus = getPlayerStatBonus(progressRef.current.upgrades);
        const pBaseRegen = s.player.action === "block" ? 5 : 19;
        const pRegen = s.mode === "AI" ? pBaseRegen * bonus.staminaRegenMult : pBaseRegen;
        const aiRegen = s.ai.action === "block" ? 5 : s.mode === "VERSUS" ? 19 : 17;
        s.player.stamina = Math.min(s.player.maxStamina, s.player.stamina + pRegen * simDt);
        s.ai.stamina = Math.min(s.ai.maxStamina, s.ai.stamina + aiRegen * simDt);

        if (s.bufferTimer > 0) {
          s.bufferTimer -= simDt;
          if (s.bufferTimer <= 0) s.bufferedMove = null;
        }
        if (s.p2BufferTimer > 0) {
          s.p2BufferTimer -= simDt;
          if (s.p2BufferTimer <= 0) s.p2BufferedMove = null;
        }

        // Player 1 State Machine
        const p = s.player;
        if (p.actionTimer > 0) {
          p.actionTimer -= simDt;
          if (p.action === "jab_strike" && !p.hasDealtHit && p.actionTimer <= p.actionDuration * 0.65) {
            p.hasDealtHit = true;
            if (s.mode === "VERSUS") resolveVersusHit("p1", "jab");
            else resolvePlayerHitVsAI("jab");
          } else if (p.action === "hook_strike" && !p.hasDealtHit && p.actionTimer <= p.actionDuration * 0.62) {
            p.hasDealtHit = true;
            if (s.mode === "VERSUS") resolveVersusHit("p1", "hook");
            else resolvePlayerHitVsAI("hook");
          } else if (p.action === "overdrive_strike" && !p.hasDealtHit && p.actionTimer <= p.actionDuration * 0.6) {
            p.hasDealtHit = true;
            resolvePlayerHitVsAI("overdrive");
          }

          if (p.actionTimer <= 0) {
            if (p.action === "jab_windup") {
              setFighterAction(p, "jab_strike", 0.165);
            } else if (p.action === "hook_windup") {
              setFighterAction(p, "hook_strike", 0.26);
            } else if (p.action === "overdrive_windup") {
              setFighterAction(p, "overdrive_strike", 0.34);
            } else if ((p.action === "dodge_left" || p.action === "dodge_right") && s.guardHeld) {
              setFighterAction(p, "block", 99);
            } else if (p.action !== "ko") {
              setFighterAction(p, s.guardHeld ? "block" : "idle", s.guardHeld ? 99 : 0);
            }
          }
        } else if (p.action === "idle" && s.bufferedMove) {
          const nextMove = s.bufferedMove;
          s.bufferedMove = null;
          s.bufferTimer = 0;
          executeFighterPunch("p1", nextMove);
        }

        // Player 2 (Versus) OR AI Opponent State Machine
        const ai = s.ai;
        if (s.mode === "VERSUS") {
          if (ai.actionTimer > 0) {
            ai.actionTimer -= simDt;
            if (ai.action === "jab_strike" && !ai.hasDealtHit && ai.actionTimer <= ai.actionDuration * 0.65) {
              ai.hasDealtHit = true;
              resolveVersusHit("p2", "jab");
            } else if (ai.action === "hook_strike" && !ai.hasDealtHit && ai.actionTimer <= ai.actionDuration * 0.62) {
              ai.hasDealtHit = true;
              resolveVersusHit("p2", "hook");
            }

            if (ai.actionTimer <= 0) {
              if (ai.action === "jab_windup") {
                setFighterAction(ai, "jab_strike", 0.165);
              } else if (ai.action === "hook_windup") {
                setFighterAction(ai, "hook_strike", 0.26);
              } else if ((ai.action === "dodge_left" || ai.action === "dodge_right") && s.p2GuardHeld) {
                setFighterAction(ai, "block", 99);
              } else if (ai.action !== "ko") {
                setFighterAction(ai, s.p2GuardHeld ? "block" : "idle", s.p2GuardHeld ? 99 : 0);
              }
            }
          } else if (ai.action === "idle" && s.p2BufferedMove) {
            const nextMove = s.p2BufferedMove;
            s.p2BufferedMove = null;
            s.p2BufferTimer = 0;
            executeFighterPunch("p2", nextMove);
          }
        } else {
          if (ai.actionTimer > 0) {
            ai.actionTimer -= simDt;
            if (ai.action === "jab_strike" && !ai.hasDealtHit && ai.actionTimer <= ai.actionDuration * 0.62) {
              ai.hasDealtHit = true;
              resolveAIHit("jab");
            } else if (ai.action === "hook_strike" && !ai.hasDealtHit && ai.actionTimer <= ai.actionDuration * 0.6) {
              ai.hasDealtHit = true;
              resolveAIHit("hook");
            } else if (ai.action === "counter_strike" && !ai.hasDealtHit && ai.actionTimer <= ai.actionDuration * 0.62) {
              ai.hasDealtHit = true;
              resolveAIHit("counter");
            } else if (ai.action === "boss_special_strike" && !ai.hasDealtHit && ai.actionTimer <= ai.actionDuration * 0.58) {
              ai.hasDealtHit = true;
              resolveAIHit("special");
            }

            if (ai.actionTimer <= 0 && ai.action !== "ko") {
              if (ai.action === "jab_windup") {
                setFighterAction(ai, "jab_strike", 0.18);
                sound.playWhoosh(false);
              } else if (ai.action === "hook_windup") {
                setFighterAction(ai, "hook_strike", 0.28);
                sound.playWhoosh(true);
              } else if (ai.action === "counter_windup") {
                setFighterAction(ai, "counter_strike", 0.2);
                sound.playWhoosh(true);
              } else if (ai.action === "boss_special_windup") {
                setFighterAction(ai, "boss_special_strike", 0.34);
                sound.playWhoosh(true);
              } else {
                setFighterAction(ai, "idle", 0);
              }
            }
          } else if (ai.action === "idle" && s.phase === "FIGHTING") {
            if (aiBrainRef.current.consumeQueuedCounter()) {
              ai.handSide = Math.random() < 0.5 ? "left" : "right";
              setFighterAction(ai, "counter_windup", 0.34);
              sound.playTelegraph(true);
            } else if (aiBrainRef.current.readyToAttack() && ai.stamina >= 16) {
              const move = aiBrainRef.current.chooseAttack(
                p.action === "block",
                p.stamina / p.maxStamina
              );
              ai.handSide = Math.random() < 0.5 ? "left" : "right";
              if (move === "special") {
                ai.stamina -= 24;
                setFighterAction(ai, "boss_special_windup", 0.62);
                sound.playBossAlert();
              } else if (move === "jab") {
                ai.stamina -= 10;
                setFighterAction(ai, "jab_windup", s.botTierId === "omega" ? 0.28 : 0.36);
                sound.playTelegraph(false);
              } else {
                ai.stamina -= 20;
                setFighterAction(ai, "hook_windup", s.botTierId === "omega" ? 0.42 : 0.5);
                sound.playTelegraph(false);
              }
            }
          }
        }

        // Round timer expired -> advance round or decision
        if (s.roundTimeLeft <= 0 && s.phase === "FIGHTING") {
          if (s.round < 3) {
            s.round += 1;
            s.stats.round = s.round;
            s.roundTimeLeft = ROUND_SECONDS;
            s.player.stamina = s.player.maxStamina;
            s.ai.stamina = s.ai.maxStamina;
            s.player.hp = Math.min(s.player.maxHp, s.player.hp + 12);
            s.ai.hp = Math.min(s.ai.maxHp, s.ai.hp + 10);
            setFighterAction(s.player, "idle", 0);
            setFighterAction(s.ai, "idle", 0);
            s.phase = "ROUND_INTRO";
            s.introTimer = 1.3;
            s.bannerText = `ROUND ${s.round} · FIGHT!`;
            sound.playBell(2);
          } else {
            const pRatio = s.player.hp / s.player.maxHp;
            const aRatio = s.ai.hp / s.ai.maxHp;
            const winner =
              Math.abs(pRatio - aRatio) < 0.02
                ? "draw"
                : pRatio > aRatio
                ? "player"
                : "ai";
            finishMatch(winner, "DECISION");
          }
        }
      }

      // Draw Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const shakeX = (Math.random() - 0.5) * 2 * s.shakeMag;
          const shakeY = (Math.random() - 0.5) * 2 * s.shakeMag;
          renderArena(ctx, w, h, {
            mode: s.mode,
            level: s.level,
            botTierId: s.botTierId,
            isBoss: s.isBoss,
            equippedSkin: progressRef.current.equippedSkin,
            player: s.player,
            ai: s.ai,
            time: s.time,
            shakeX,
            shakeY,
            hitFlash: s.hitFlash,
            koZoom: s.koZoom,
            overdriveFlash: s.overdriveFlash,
            aiReadPercent: aiBrainRef.current.getReadout().adaptPercent,
            particles: s.particles,
            callouts: s.callouts,
          });
        }
      }

      hudEmitTimer += rawDt;
      if (hudEmitTimer >= 0.05) {
        hudEmitTimer = 0;
        setHud(makeHudSnapshot());
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [executeFighterPunch, finishMatch, makeHudSnapshot]);

  // Dedicated full-screen Level Select & Shop Views
  if (screen === "LEVEL_SELECT") {
    return (
      <LevelSelect
        progress={progress}
        onSelectLevel={(lv) => startNewFight("AI", lv)}
        onOpenShop={() => setScreen("SHOP")}
        onBack={() => setScreen("MENU")}
      />
    );
  }

  if (screen === "SHOP") {
    return (
      <ShopView
        progress={progress}
        onBuyUpgrade={handleBuyUpgrade}
        onBuyOrEquipSkin={handleBuyOrEquipSkin}
        onBack={() => setScreen("MENU")}
      />
    );
  }

  const controlsDisabled = hud.phase !== "FIGHTING";
  const isVersusActive = hud.mode === "VERSUS" && hud.phase !== "TITLE";

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#090D14] text-[#F1F5F9]">
      {/* TOP BAR */}
      {isVersusActive ? (
        <ControlPad
          playerLabel="P2 · RIGHT"
          stamina={hud.aiStamina}
          action={hud.aiAction}
          disabled={controlsDisabled}
          inverted
          compact
          accent="red"
          hp={hud.aiHp}
          maxHp={hud.aiMaxHp}
          delayedHp={hud.aiDelayedHp}
          combo={hud.p2Combo}
          slipReady={hud.p2SlipReady}
          keys={{ jab: "J", guard: "K", hook: "L" }}
          onJab={handleP2Jab}
          onHook={handleP2Hook}
          onGuardDown={handleP2GuardDown}
          onGuardUp={handleP2GuardUp}
        />
      ) : (
        <GameHud
          hud={{ ...hud, muted }}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
        />
      )}

      {/* Full-Viewport 2D Boxing Arena Canvas */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="CyberPunch AI boxing ring"
        />

        {/* Versus Floating Round Clock */}
        {isVersusActive && (
          <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex items-center justify-center">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-[#233044] bg-[#0B101A]/85 px-3 py-1 backdrop-blur-md">
              <span className="font-display text-xs font-semibold text-[#F59E0B]">
                R{hud.round}
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#F1F5F9]">
                {formatClock(hud.roundTimeLeft)}
              </span>
              <span className="text-[#334155]" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={handleToggleMute}
                className="flex h-6 w-6 items-center justify-center rounded text-[#94A3B8] hover:text-[#F1F5F9]"
                aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleTogglePause}
                className="flex h-6 w-6 items-center justify-center rounded text-[#94A3B8] hover:text-[#F1F5F9]"
                aria-label={hud.phase === "PAUSED" ? "Resume fight" : "Pause fight"}
              >
                {hud.phase === "PAUSED" ? (
                  <Play className="h-3.5 w-3.5" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Round / Boss / KO Center Banner */}
        {(hud.phase === "ROUND_INTRO" || hud.phase === "KO_ANIM") && hud.bannerText && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4 text-center">
            <div
              className={`font-display text-5xl font-bold tracking-wider drop-shadow-[0_6px_18px_rgba(0,0,0,0.92)] sm:text-7xl ${
                hud.isBoss && hud.phase === "ROUND_INTRO" ? "text-[#FDE047]" : "text-[#F1F5F9]"
              }`}
            >
              {hud.bannerText}
            </div>
          </div>
        )}

        {/* Overlays */}
        {hud.phase === "TITLE" && (
          <TitleOverlay
            progress={progress}
            onPlayCampaign={() => startNewFight("AI", progress.highestUnlocked)}
            onOpenLevels={() => setScreen("LEVEL_SELECT")}
            onOpenShop={() => setScreen("SHOP")}
            onStartVersus={() => startNewFight("VERSUS")}
          />
        )}

        {hud.phase === "PAUSED" && (
          <PauseOverlay
            isVersus={hud.mode === "VERSUS"}
            onResume={handleTogglePause}
            onRestart={() => startNewFight(hud.mode, hud.level)}
            onLevels={() => {
              simRef.current.phase = "TITLE";
              setScreen("LEVEL_SELECT");
            }}
            onMenu={handleReturnMenu}
          />
        )}

        {hud.phase === "GAME_OVER" && (
          <KnockoutOverlay
            stats={hud.stats}
            progress={progress}
            onNextLevel={() => startNewFight("AI", Math.min(100, hud.stats.level + 1))}
            onRematch={() => startNewFight(hud.mode, hud.stats.level)}
            onOpenLevels={() => {
              simRef.current.phase = "TITLE";
              setScreen("LEVEL_SELECT");
            }}
            onOpenShop={() => {
              simRef.current.phase = "TITLE";
              setScreen("SHOP");
            }}
            onMenu={handleReturnMenu}
          />
        )}
      </main>

      {/* BOTTOM BAR: Player 1 Controls + Super Overdrive Bar */}
      <ControlPad
        playerLabel={isVersusActive ? "P1 · LEFT" : undefined}
        stamina={hud.playerStamina}
        action={hud.playerAction}
        disabled={controlsDisabled}
        compact={isVersusActive}
        accent="blue"
        hp={isVersusActive ? hud.playerHp : undefined}
        maxHp={isVersusActive ? hud.playerMaxHp : undefined}
        delayedHp={isVersusActive ? hud.playerDelayedHp : undefined}
        combo={isVersusActive ? hud.combo : 0}
        slipReady={isVersusActive ? hud.slipReady : false}
        overdrive={!isVersusActive ? hud.playerOverdrive : undefined}
        onOverdrive={!isVersusActive ? handleOverdrive : undefined}
        keys={isVersusActive ? { jab: "A", guard: "S", hook: "D" } : { jab: "A", guard: "SPC", hook: "D" }}
        onJab={handleP1Jab}
        onHook={handleP1Hook}
        onGuardDown={handleP1GuardDown}
        onGuardUp={handleP1GuardUp}
      />
    </div>
  );
}
