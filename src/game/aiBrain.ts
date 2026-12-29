import type { AIReadout, MoveType } from "./types";
import { getLevelConfig, type LevelConfig } from "./progression";

export interface AIDecision {
  shouldBlock: boolean;
  shouldDodge: boolean;
  triggerCounter: boolean;
  counterReason: string;
}

export class AdaptiveBoxingAI {
  private config: LevelConfig = getLevelConfig(1);
  private history: MoveType[] = [];
  private attackHistory: Array<"jab" | "hook"> = [];
  private transitions: Record<"jab" | "hook", { jab: number; hook: number }> = {
    jab: { jab: 0, hook: 0 },
    hook: { jab: 0, hook: 0 },
  };
  private spamMove: "jab" | "hook" | null = null;
  private spamStreak = 0;
  private blockCount = 0;
  private totalMoves = 0;
  private adaptScore = 0; // 0..100
  private lastAlertText = "Scanning your style";
  private lastAlertTone: AIReadout["alertTone"] = "neutral";
  private alertTimer = 0;
  private nextAttackCooldown = 1.2;
  private queuedCounter = false;
  private queuedCounterTimer = 0;
  private queuedCombo = false;

  public reset(config: LevelConfig) {
    this.config = config;
    this.history = [];
    this.attackHistory = [];
    this.transitions = {
      jab: { jab: 0, hook: 0 },
      hook: { jab: 0, hook: 0 },
    };
    this.spamMove = null;
    this.spamStreak = 0;
    this.blockCount = 0;
    this.totalMoves = 0;
    this.adaptScore = 0;
    this.lastAlertText = config.isBoss ? "Boss systems online" : "Scanning your style";
    this.lastAlertTone = config.isBoss ? "amber" : "neutral";
    this.alertTimer = 0;
    this.queuedCounter = false;
    this.queuedCounterTimer = 0;
    this.queuedCombo = false;
    this.nextAttackCooldown = this.rollCooldown();
  }

  public getLevelConfig(): LevelConfig {
    return this.config;
  }

  public rollCooldown(isComboFollowUp = false): number {
    if (isComboFollowUp) {
      return this.config.tier.id === "omega" ? 0.16 : 0.24;
    }
    const cfg = this.config;
    const adaptFactor = 1 - (this.adaptScore / 100) * 0.2;
    const base =
      cfg.attackCooldownMin +
      Math.random() * (cfg.attackCooldownMax - cfg.attackCooldownMin);
    return Math.max(0.36, base * adaptFactor);
  }

  public tick(dt: number) {
    if (this.alertTimer > 0) {
      this.alertTimer = Math.max(0, this.alertTimer - dt);
    }
    if (this.nextAttackCooldown > 0) {
      this.nextAttackCooldown -= dt;
    }
    if (this.queuedCounterTimer > 0) {
      this.queuedCounterTimer -= dt;
    }
    if (this.adaptScore > 0 && this.alertTimer === 0) {
      this.adaptScore = Math.max(0, this.adaptScore - dt * 1.0);
    }
  }

  public setAlert(text: string, tone: AIReadout["alertTone"], duration = 1.6) {
    this.lastAlertText = text;
    this.lastAlertTone = tone;
    this.alertTimer = duration;
  }

  public recordPlayerMove(move: MoveType) {
    this.totalMoves += 1;
    this.history.push(move);
    if (this.history.length > 16) this.history.shift();

    if (move === "block" || move === "dodge") {
      this.blockCount += 1;
      this.spamStreak = Math.max(0, this.spamStreak - 1);
      if (this.blockCount >= 4 && this.totalMoves <= 8) {
        this.setAlert("Guarding tight — heavy coming", "amber", 1.7);
      }
      return;
    }

    const prevAttack = this.attackHistory[this.attackHistory.length - 1];
    if (prevAttack) {
      this.transitions[prevAttack][move] += 1;
    }

    this.attackHistory.push(move);
    if (this.attackHistory.length > 14) this.attackHistory.shift();

    if (this.spamMove === move) {
      this.spamStreak += 1;
    } else {
      this.spamMove = move;
      this.spamStreak = 1;
      if (this.adaptScore > 12) {
        this.adaptScore = Math.max(8, this.adaptScore - 6);
        this.setAlert("Mix-up! Resetting read", "emerald", 1.2);
      }
    }

    const cfg = this.config;
    if (this.spamStreak >= 2) {
      this.adaptScore = Math.min(100, this.adaptScore + (14 + this.spamStreak * 6) * cfg.learnRate);
    } else if (prevAttack) {
      const pair = this.transitions[prevAttack];
      const total = pair.jab + pair.hook;
      const ratio = total > 0 ? pair[move] / total : 0;
      if (total >= 3 && ratio >= 0.66) {
        this.adaptScore = Math.min(100, this.adaptScore + 13 * cfg.learnRate);
      } else {
        this.adaptScore = Math.min(100, this.adaptScore + 4 * cfg.learnRate);
      }
    }
  }

  public evaluateIncomingAttack(move: "jab" | "hook", playerLowStamina: boolean): AIDecision {
    const cfg = this.config;
    let blockChance = cfg.baseBlockChance;
    let dodgeChance = move === "hook" ? cfg.dodgeHookChance : cfg.dodgeHookChance * 0.25;
    let counterChance = cfg.baseCounterChance;
    let counterReason = "Read your punch!";

    // Spam punishment
    if (this.spamMove === move && this.spamStreak >= 2) {
      const streakMult = this.spamStreak === 2 ? 0.9 : Math.min(1.65, 1 + (this.spamStreak - 2) * 0.35);
      blockChance += cfg.spamBlockBonus * streakMult;
      counterChance += 0.24 + (this.spamStreak - 2) * 0.14;
      counterReason = move === "jab" ? "Blocked Jab spam!" : "Blocked Hook spam!";
      if (this.spamStreak >= 3) {
        blockChance = Math.max(blockChance, 0.88);
        this.setAlert(
          move === "jab" ? "Read: Jab spam locked!" : "Read: Hook spam locked!",
          "crimson",
          2.0
        );
      } else {
        this.setAlert(`Spotting repeat ${move === "jab" ? "Jabs" : "Hooks"}`, "amber", 1.5);
      }
    }

    // Markov prediction (stronger in VoidReaper / SolarTitan / Omega Prime)
    const prevAttack =
      this.attackHistory.length >= 2
        ? this.attackHistory[this.attackHistory.length - 2]
        : null;
    if (prevAttack) {
      const pair = this.transitions[prevAttack];
      const total = pair.jab + pair.hook;
      if (total >= 3) {
        const predictedProb = pair[move] / total;
        if (predictedProb >= 0.64) {
          blockChance += 0.24 * cfg.learnRate;
          counterChance += 0.2 * cfg.learnRate;
          counterReason = `Predicted ${prevAttack}→${move}!`;
          this.setAlert(`Predicted: ${prevAttack} → ${move}`, "amber", 1.6);
        }
      }
    }

    // Heavy hook bias
    if (move === "hook" && this.attackHistory.length >= 4) {
      const hookShare =
        this.attackHistory.filter((m) => m === "hook").length / this.attackHistory.length;
      if (hookShare >= 0.6) {
        blockChance += 0.18;
        dodgeChance += 0.12;
      }
    }

    if (playerLowStamina) {
      counterChance += 0.2;
    }

    blockChance = Math.min(0.92, blockChance);
    dodgeChance = Math.min(0.48, dodgeChance);

    const roll = Math.random();
    const shouldDodge = roll < dodgeChance;
    const shouldBlock = !shouldDodge && Math.random() < blockChance;
    const triggerCounter =
      (shouldBlock || shouldDodge) && Math.random() < Math.min(0.92, counterChance);

    if (triggerCounter) {
      this.queuedCounter = true;
      this.queuedCounterTimer = cfg.tier.id === "omega" ? 0.08 : 0.15;
      this.setAlert("Counter primed!", "crimson", 1.2);
    }

    return {
      shouldBlock,
      shouldDodge,
      triggerCounter,
      counterReason,
    };
  }

  public consumeQueuedCounter(): boolean {
    if (this.queuedCounter && this.queuedCounterTimer <= 0) {
      this.queuedCounter = false;
      return true;
    }
    return false;
  }

  public cancelCounter() {
    this.queuedCounter = false;
  }

  public readyToAttack(): boolean {
    return this.nextAttackCooldown <= 0;
  }

  public chooseAttack(
    playerIsBlocking: boolean,
    playerStaminaRatio: number
  ): "jab" | "hook" | "special" {
    // Handle rapid combo follow-up (ShadowViper, Omega Prime, bosses)
    if (this.queuedCombo) {
      this.queuedCombo = false;
      this.nextAttackCooldown = this.rollCooldown(false);
      return Math.random() < 0.52 ? "hook" : "jab";
    }

    // Check for Boss Special Attack
    if (this.config.specialChance > 0 && Math.random() < this.config.specialChance) {
      this.nextAttackCooldown = this.rollCooldown(false) + 0.35;
      this.setAlert("Special attack incoming!", "crimson", 1.3);
      return "special";
    }

    // Roll whether this attack queues an ultra-fast combo follow-up
    const willCombo = Math.random() < this.config.comboChance;
    if (willCombo) {
      this.queuedCombo = true;
      this.nextAttackCooldown = this.rollCooldown(true);
      return "jab";
    }

    this.nextAttackCooldown = this.rollCooldown(false);

    if (playerIsBlocking) {
      this.setAlert("Breaking your guard!", "amber", 1.2);
      return Math.random() < 0.72 ? "hook" : "jab";
    }

    if (playerStaminaRatio < 0.25 && Math.random() < 0.65) {
      return "hook";
    }

    const hookProb = this.config.tier.id === "crimson" ? 0.52 : 0.36;
    return Math.random() < hookProb ? "hook" : "jab";
  }

  public getReadout(): AIReadout {
    const recent = this.attackHistory;
    const total = recent.length || 1;
    const jabCount = recent.filter((m) => m === "jab").length;
    const hookCount = recent.filter((m) => m === "hook").length;
    const jabShare = Math.round((jabCount / total) * 100);
    const hookShare = Math.round((hookCount / total) * 100);

    let habitLabel = "Analyzing";
    if (this.spamStreak >= 3 && this.spamMove) {
      habitLabel = this.spamMove === "jab" ? "Jab Spam" : "Hook Spam";
    } else if (recent.length >= 4) {
      if (jabShare >= 70) habitLabel = "Jab Heavy";
      else if (hookShare >= 62) habitLabel = "Hook Heavy";
      else {
        const jToH = this.transitions.jab.hook;
        const hToJ = this.transitions.hook.jab;
        if (jToH >= 3 && jToH >= this.transitions.jab.jab * 1.5) habitLabel = "Jab → Hook";
        else if (hToJ >= 3 && hToJ >= this.transitions.hook.hook * 1.5) habitLabel = "Hook → Jab";
        else habitLabel = "Balanced Mix";
      }
    }

    return {
      adaptPercent: Math.round(this.adaptScore),
      habitLabel,
      alertText: this.lastAlertText,
      alertTone: this.lastAlertTone,
      jabShare: recent.length ? jabShare : 50,
      hookShare: recent.length ? hookShare : 50,
      spamStreak: this.spamStreak,
      spamMove: this.spamStreak >= 2 ? this.spamMove : null,
    };
  }
}
