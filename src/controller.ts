import { audio } from './audio';
import { bus, EVENTS } from './bus';
import {
  AUTO_CHOP_MS,
  CHARGE_EXCHANGE_AMOUNT,
  CHARGE_EXCHANGE_COST,
  CHOP_CHARGE_CAP,
  CODEX_SECTIONS,
  CULTIVATION_PER_CHOP,
  DAILY_TASKS,
  DAILY_DEW_CHARGES,
  ENDLESS_START_FLOOR,
  EVOLUTION_SWITCH_COST,
  GEAR_PRESET_COUNT,
  JOURNEY_GOALS,
  MAX_TEMPER_LEVEL,
  QUALITIES,
  REALMS,
  ROOT_UPGRADE_CHOP_CHARGES,
  RUNE_IDS,
  RING_NEED,
  ROOT_LEVELS,
  SLOTS,
  STASH_CAPACITY,
  TRIAL_FLOORS,
  TRIAL_FIRST_CLEAR_CHOP_CHARGES,
  autoChopIntervalMs,
  addCultivation,
  applyEvolutionToTrialUnit,
  applyTrialBoons,
  clampRealmLevel,
  codexSectionComplete,
  characterAttributes,
  cultivationRequired,
  equipmentEffects,
  equipOutcome,
  createDrop,
  createInitialState,
  dailyTaskProgress,
  dropChanceForRing,
  dropCultivationGain,
  effectiveItemPower,
  endlessAffixForFloor,
  endlessCheckpointFloor,
  endlessFloorDef,
  endlessFloorReward,
  ensureDailyReset,
  evolutionPathById,
  evolutionStageForRealm,
  evolutionStartingBoons,
  isJourneyGoalClaimed,
  isJourneyGoalComplete,
  isCodexSectionClaimed,
  loadState,
  localDateKey,
  markEvolutionStagesSeen,
  nextChopChargeMs,
  playerTrialUnit,
  rollDifferentRune,
  ringSkillEffects,
  refreshChopCharges,
  relicCodexIndex,
  rootUpgradeCost,
  runeRefineCost,
  runeReforgeCost,
  saveState,
  simulateTrial,
  temperCost,
  trialCultivationGain,
  totalCritChance,
  totalPower,
  isTrialSkillId,
  trialBoonById,
  trialTelegraphForFloor,
  AUTO_TITLE_ID,
  TITLES,
  grantTier,
  isTitleUnlocked,
  titleDefById,
  type GameState,
  type Item,
  type EndlessAffixDef,
  type EvolutionPathId,
  type RuneId,
  type TitleId,
  type TrialBoonId,
  type TrialFloorDef,
  type TrialIntentDef,
  type TrialResult,
  type TrialSkillId,
  type TrialUnit,
} from './rules';
import {
  achievedTiers,
  deriveRegionState,
  regionStages,
  describeReward,
  newlyAchievedTiers,
  pendingGearRewardOf,
  regionProgress,
  regionStageById,
  regionStageUnlocked,
  stageOptionsOf,
  tierIndexOf,
  type RegionStageDef,
  type StageTierDef,
} from './regions';

export type DropOutcome = 'new' | 'better' | 'duplicate';
export type ChopSource = 'manual' | 'auto' | 'debug';
export type SyncReason = 'init' | 'scene-ready' | 'settings' | 'charges' | 'reset';

export interface ChopResult {
  source: ChopSource;
  crit: boolean;
  /** 本击是否触发了战斗属性「连击」（额外 +1 年轮）。 */
  comboTriggered: boolean;
  ringBefore: number;
  ringAfter: number;
  drop: Item | null;
  outcome: DropOutcome | null;
  /** 本刀正式随机掉宝时的命中概率（0–1）；旧版测试辅助或 debug 掉落为 0，不参与界面飘字。 */
  dropChance: number;
  /** 本刀是否掷中了掉宝概率（pendingDrop 时 drop 暂为 null，但此值为 true）。 */
  dropRollHit: boolean;
  essenceGain: number;
  /** 其中来自年轮技「凝髓」的额外灵髓；0 表示本击没有触发。 */
  ringSkillEssence: number;
  /** 其中来自器纹流派「凝髓 · 积微」的额外灵髓；0 表示本击未触发。 */
  schoolEssenceGain: number;
  /** 本次自动砍树是否由「通明 · 回流」返还了 1 次桃露。 */
  chargeRefunded: boolean;
  /** 本击掉落后是否触发了已装备器纹「回响」的多留 1 点年轮。 */
  runeRingGained: boolean;
  powerBefore: number;
  powerAfter: number;
  chops: number;
  drops: number;
  /** 当前完整状态快照；HUD 用它一次刷新所有数字与装备格。 */
  state: GameState;
}

/** 砍出遗物后的“装备对比”选择面板。由控制器发出，等玩家在 HUD 中选替换或分解。 */
export interface DropChoicePayload {
  item: Item;
  current: Item | null;
  canEquip: boolean;
  powerBefore: number;
  powerOnEquip: number;
  powerOnDismantle: number;
  essenceOnDismantle: number;
  /** 当前藏器匣件数与替换时旧器去向（HUD 提示用）。 */
  stashCount: number;
  willStashOld: boolean;
  overflowEssence: number;
  state: GameState;
}

interface PendingDrop {
  item: Item;
  source: ChopSource;
  crit: boolean;
  comboTriggered: boolean;
  ringBefore: number;
  ringSkillEssence: number;
  schoolEssenceGain: number;
  chargeRefunded: boolean;
  runeRingGained: boolean;
  powerBefore: number;
  dropChance: number;
}

function cloneItem(item: Item): Item {
  return JSON.parse(JSON.stringify(item)) as Item;
}

export interface RevealPayload {
  item: Item;
  outcome: DropOutcome;
}

export interface StateSyncPayload {
  reason: SyncReason;
  state: GameState;
}

export interface RootUpgradedPayload {
  previousLevel: number;
  level: number;
  /** 本次晋阶附赠的砍树次数（桃露）；到上限时为 0。 */
  chopChargesGain: number;
  state: GameState;
}

export interface BreakthroughPayload {
  previousRealm: number;
  realmLevel: number;
  realmName: string;
  realmTitle: string;
  rewardEssence: number;
  rewardCharges: number;
  state: GameState;
}

export interface EquipTemperedPayload {
  slotId: number;
  previousLevel: number;
  level: number;
  cost: number;
  state: GameState;
}

export interface EquipRuneRefinedPayload {
  slotId: number;
  previousRune: RuneId;
  rune: RuneId;
  cost: number;
  state: GameState;
}

export interface EquipRuneReforgedPayload {
  slotId: number;
  previousRune: RuneId;
  rune: RuneId;
  cost: number;
  state: GameState;
}

export interface EquipLockToggledPayload {
  slotId: number;
  locked: boolean;
  state: GameState;
}

export interface TrialStartedPayload {
  floorIndex: number;
  floorNumber: number;
  totalFloors: number;
  /** tower = 原十层镇祟塔；endless = 通关后的无尽祟途；region = 地域关卡。 */
  mode: 'tower' | 'endless' | 'region';
  /** 无尽祟途当前层生效的祟厄词缀；十层镇祟塔为 null。 */
  affix: EndlessAffixDef | null;
  /** 无尽模式：本层若胜利是否能刷新最高层并拿“新界首胜”奖励。 */
  recordAvailable: boolean;
  /** 当前境界法相道途与阶段；未择道或结丹前为 null / 0。 */
  evolutionPath: EvolutionPathId | null;
  evolutionStage: number;
  /** 本场所择战策。 */
  skillId: TrialSkillId;
  /** 本层敌人会亮出的意图（读招）；前四层为 null。 */
  intent: TrialIntentDef | null;
  floor: TrialFloorDef;
  player: TrialUnit;
  enemy: TrialUnit;
  result: TrialResult;
  /** 首通奖励；重打已清层或失败时为 0。 */
  reward: number;
  /** 首通附赠的砍树次数（桃露）；不是首通或到上限时为 0。 */
  chopChargesGain: number;
  firstClear: boolean;
  hasNextFloor: boolean;
  /** 本趟祟途已选的吉签（仅内存；关闭祟试、重试或刷新即清空）。 */
  boons: TrialBoonId[];
  endlessBest: number;
  state: GameState;
  /** 地域关卡的结算摘要；塔与无尽为 null。 */
  region: RegionBattleSummary | null;
}

/** 地域关卡一场战斗的结算摘要：达成了哪些档、这次发了哪些奖、区域状态怎么变。 */
export interface RegionBattleSummary {
  stage: RegionStageDef;
  /** 本场达成的档（未取胜为空）。 */
  achieved: StageTierDef[];
  /** 本次新发奖的档（此前已发过的不再发）。 */
  granted: StageTierDef[];
  /** 本次实际发出的奖励文案。 */
  rewardTexts: string[];
  stateBefore: number;
  stateAfter: number;
  /** 本场是否留下了「器位自选」的待领猎获。 */
  pendingSlotChoice: boolean;
  /** 本场是否新解锁了称号。 */
  newTitles: TitleId[];
}

/** 祟试开始前的「战前择策」：只含关卡预览与当前战策，尚未模拟战斗。 */
export interface TrialPreparedPayload {
  mode: 'tower' | 'endless' | 'region';
  floorIndex: number;
  floorNumber: number;
  totalFloors: number;
  affix: EndlessAffixDef | null;
  recordAvailable: boolean;
  evolutionPath: EvolutionPathId | null;
  evolutionStage: number;
  floor: TrialFloorDef;
  /** 本层敌人会亮出的意图（读招）；前四层为 null。 */
  intent: TrialIntentDef | null;
  skillId: TrialSkillId;
  state: GameState;
  /** 地域关卡定义；塔与无尽为 null。 */
  regionStage: RegionStageDef | null;
}

export interface EvolutionChangedPayload {
  pathId: EvolutionPathId;
  stage: number;
  switching: boolean;
  state: GameState;
}

/**
 * 游戏状态的唯一拥有者。所有点击、自动叩木、掉落、换装、存档与音效触发都在这里结算。
 * 表现层（Phaser 场景 / HUD）只监听结果事件，不反向修改状态。
 */
export class GameController {
  public state: GameState;
  private revealOpen = false;
  private autoTimer: number | null = null;
  private autoTimerMs = AUTO_CHOP_MS;
  private multiChopRemaining = 0;
  private multiChopTimer: number | null = null;
  /** 祟试演出期间挂起叩木（自动计时器保留，关闭祟试后恢复）。 */
  private trialActive = false;
  /** 自动验收专用：跳过战前择策直接沿用 state.trialSkill 开战，旧长流程用例保持兼容。 */
  private autoStartTrial = false;
  /** 已发出战前择策预览，等待 uiBeginTrial。 */
  private trialPrepReady = false;
  /** 本次祟途（跨层保留，关闭 / 重试 / 刷新后清空）的吉签。 */
  private trialBoons: TrialBoonId[] = [];
  /** 当前战斗属于原十层镇祟塔、无尽祟途，还是某个地域关卡。 */
  private trialMode: 'tower' | 'endless' | 'region' = 'tower';
  /** 地域模式：当前开打的关卡 id。 */
  private regionStageId: string | null = null;
  /** 无尽祟途：当前开打的层数（胜利后 +1）；失败后重新开始会按五层碑重置。 */
  private endlessFloor = ENDLESS_START_FLOOR;
  /** 刚赢下首通且还有下一层，等待玩家在界面三选一。 */
  private lastTrialCanContinue = false;
  /** 当前等待玩家“替换 / 分解”的掉落；存在时暂停叩木。 */
  private pendingDrop: PendingDrop | null = null;
  /** 自动验收专用：自动按“更高道行替换，否则分解”处理掉落，不弹出选择面板。 */
  private autoResolveChoice = false;
  /** 自动验收专用：沿用旧版“四次固定掉落”的结算，方便跑旧流程断言；正式玩法为 false。 */
  private legacyDropTiming = false;
  /** 自动验收专用：忽略桃露消耗，不让长流程测试被次数上限打断。 */
  private unlimitedChopCharges = false;
  /** 可通过 setRandom() 注入种子，方便模拟与自动验收。 */
  private random: () => number = Math.random;

  constructor() {
    this.state = loadState();
    const dailyReset = ensureDailyReset(this.state, Date.now());
    const chargesRefreshed = refreshChopCharges(this.state, Date.now());
    const codexBackfill = this.backfillCodexFromOwned();
    if (chargesRefreshed || dailyReset || codexBackfill) saveState(this.state);
    audio.setEnabled(this.state.soundOn);

    bus.on(EVENTS.chop, this.onChopInput);
    bus.on(EVENTS.uiAutoToggle, this.onAutoToggle);
    bus.on(EVENTS.uiSoundToggle, this.onSoundToggle);
    bus.on(EVENTS.uiForceDrop, this.onForceDrop);
    bus.on(EVENTS.uiUpgradeRoot, this.onUpgradeRoot);
    bus.on(EVENTS.uiBreakthrough, this.onBreakthrough);
    bus.on(EVENTS.uiTemperSlot, this.onTemperSlot);
    bus.on(EVENTS.uiRefineRune, this.onRefineRune);
    bus.on(EVENTS.uiReforgeRune, this.onReforgeRune);
    bus.on(EVENTS.uiToggleRuneLock, this.onToggleRuneLock);
    bus.on(EVENTS.uiStartTrial, this.onStartTrial);
    bus.on(EVENTS.uiStartRegionStage, this.onStartRegionStage);
    bus.on(EVENTS.uiSetTitle, this.onSetTitle);
    bus.on(EVENTS.uiPickRegionSlot, this.onPickRegionSlot);
    bus.on(EVENTS.uiBeginTrial, this.onBeginTrial);
    bus.on(EVENTS.uiChooseTrialBoon, this.onChooseTrialBoon);
    bus.on(EVENTS.uiMultiChop, this.onMultiChop);
    bus.on(EVENTS.uiTrialClosed, this.onTrialClosed);
    bus.on(EVENTS.uiDropChoice, this.onDropChoice);
    bus.on(EVENTS.uiStashEquip, this.onStashEquip);
    bus.on(EVENTS.uiStashDismantle, this.onStashDismantle);
    bus.on(EVENTS.uiSaveGearPreset, this.onSaveGearPreset);
    bus.on(EVENTS.uiApplyGearPreset, this.onApplyGearPreset);
    bus.on(EVENTS.uiClaimDailyDew, this.onClaimDailyDew);
    bus.on(EVENTS.uiClaimDailyTask, this.onClaimDailyTask);
    bus.on(EVENTS.uiClaimJourneyGoal, this.onClaimJourneyGoal);
    bus.on(EVENTS.uiClaimCodexSection, this.onClaimCodexSection);
    bus.on(EVENTS.uiChooseEvolution, this.onChooseEvolution);
    bus.on(EVENTS.uiBuyChopCharges, this.onBuyChopCharges);
    bus.on(EVENTS.uiReset, this.onReset);
    bus.on(EVENTS.revealClosed, this.onRevealClosed);
    bus.on(EVENTS.sceneReady, this.onSceneReady);
    window.addEventListener('beforeunload', this.onBeforeUnload);

    window.setInterval(() => this.onChargeTick(), 1000);
    this.syncAutoTimer();
    this.emitState('init');
  }

  /** 读档补录：旧版本没有异闻录记录时，从当前道途/境界与已持有的遗物补上已见条目。 */
  private backfillCodexFromOwned(): boolean {
    let changed = false;
    if (this.state.evolutionPath) {
      const stage = evolutionStageForRealm(this.state.realmLevel);
      const nextSeen = markEvolutionStagesSeen(this.state.evolutionSeenMask, this.state.evolutionPath, stage);
      if (nextSeen !== this.state.evolutionSeenMask) {
        this.state.evolutionSeenMask = nextSeen;
        changed = true;
      }
    }
    const record = (item: Item | null): void => {
      if (!item) return;
      const index = relicCodexIndex(item.slotId, item.rune);
      if (index < 0) return;
      const previous = this.state.relicCodex[index] ?? -1;
      if (item.qualityIndex > previous) {
        this.state.relicCodex[index] = item.qualityIndex;
        changed = true;
      }
    };
    this.state.equipped.forEach(record);
    this.state.stash.forEach(record);
    for (const preset of this.state.gearPresets) preset?.equipped.forEach(record);
    return changed;
  }

  /** 记录一次掉落的器位 × 器纹组合及最高品质；不额外发资源，只写入图鉴。 */
  private discoverRelicCodex(item: Item): void {
    const index = relicCodexIndex(item.slotId, item.rune);
    if (index < 0) return;
    const previous = this.state.relicCodex[index] ?? -1;
    if (item.qualityIndex > previous) this.state.relicCodex[index] = item.qualityIndex;
  }

  /** 当前境界/道途对应的法相阶段写入图鉴（只增不减）。 */
  private markCurrentEvolutionSeen(): void {
    if (!this.state.evolutionPath) return;
    const stage = evolutionStageForRealm(this.state.realmLevel);
    if (stage < 1) return;
    this.state.evolutionSeenMask = markEvolutionStagesSeen(this.state.evolutionSeenMask, this.state.evolutionPath, stage);
  }

  public isRevealOpen(): boolean {
    return this.revealOpen;
  }

  /** 测试/模拟用：替换随机源。传 () => Math.random 可恢复。 */
  public setRandom(random: () => number): void {
    this.random = random;
  }

  /** 自动验收/模拟专用：自动按“更高道行替换，否则分解”处理掉落，跳过对比选择。 */
  public setAutoResolveDropChoice(enabled: boolean): void {
    this.autoResolveChoice = enabled;
  }

  /** 自动验收专用：开启时保留旧版四次固定掉宝，并跳过每次随机判定；正式玩法不调用。 */
  public setLegacyDropTiming(enabled: boolean): void {
    this.legacyDropTiming = enabled;
  }

  /** 自动验收专用：开启时不消耗桃露，保证长流程测试可重复；正式玩法不调用。 */
  public setUnlimitedChopCharges(enabled: boolean): void {
    this.unlimitedChopCharges = enabled;
    this.syncAutoTimer();
  }

  /** 自动验收专用：true=跳过战前择策面板直接开战（使用上次战策）；正式玩法不调用。 */
  public setAutoStartTrial(enabled: boolean): void {
    this.autoStartTrial = enabled;
  }

  /** 测试/模拟用：直接设置桃露与记账时间并刷新界面。 */
  public debugSetChopCharges(count: number, chargeAt = Date.now()): void {
    this.state.chopCharges = Math.min(CHOP_CHARGE_CAP, Math.max(0, Math.trunc(count)));
    this.state.chopChargeAt = chargeAt;
    this.syncAutoTimer();
    this.saveNow();
    this.emitState('charges');
  }

  /** 测试/模拟用：补充桃露（不超过上限），返回实际增加的次数。 */
  public debugGrantChopCharges(amount: number): number {
    const gained = this.grantChopCharges(amount);
    if (gained > 0) {
      this.syncAutoTimer();
      this.saveNow();
      this.emitState('charges');
    }
    return gained;
  }

  /** 测试/模拟用：写入日课进度/日期并刷新界面（不做跨日重置，便于验证 tick 的跨日清零）。 */
  public debugSetDaily(progress: Partial<Pick<GameState, 'dailyDate' | 'dailyChops' | 'dailyLootActions' | 'dailyUpgrades' | 'dailyTrialWins' | 'dailyClaimedMask'>>): void {
    Object.assign(this.state, progress);
    this.saveNow();
    this.emitState('charges');
  }

  /** 测试/模拟用：设置境界与当前修为（修为会被当前境界门槛截断）。 */
  public debugSetCultivation(cultivation: number, realmLevel = this.state.realmLevel): void {
    this.state.realmLevel = clampRealmLevel(realmLevel);
    const need = cultivationRequired(this.state.realmLevel);
    this.state.cultivation = need === null ? 0 : Math.min(need, Math.max(0, Math.trunc(cultivation)));
    this.markCurrentEvolutionSeen();
    this.saveNow();
    this.emitState('charges');
  }

  /** 供测试或调试直接调用；正式 UI 走总线事件。 */
  public forceDrop(qualityIndex: number): void {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (!Number.isInteger(qualityIndex) || qualityIndex < 0 || qualityIndex >= QUALITIES.length) return;
    const item = createDrop(this.random, qualityIndex);
    this.discoverRelicCodex(item);
    const resolved = this.resolveDrop(item);
    this.syncAutoTimer();
    this.saveNow();
    const result: ChopResult = {
      source: 'debug',
      crit: false,
      comboTriggered: false,
      ringBefore: this.state.ringProgress,
      ringAfter: this.state.ringProgress,
      drop: item,
      outcome: resolved.outcome,
      dropChance: 0,
      dropRollHit: false,
      essenceGain: resolved.essenceGain,
      ringSkillEssence: 0,
      schoolEssenceGain: 0,
      chargeRefunded: false,
      runeRingGained: false,
      powerBefore: resolved.powerBefore,
      powerAfter: resolved.powerAfter,
      chops: this.state.chops,
      drops: this.state.drops,
      state: this.state,
    };
    bus.emit(EVENTS.chopResult, result);
    audio.playDrop(item.qualityIndex);
    this.maybeOpenReveal(item, resolved.outcome);
  }

  public saveNow(): void {
    saveState(this.state);
  }

  /** 调试/模拟用：直接补充灵髓并同步界面。 */
  public debugGrantEssence(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.state.essence += Math.floor(amount);
    this.saveNow();
    this.emitState('settings');
  }

  private grantChopCharges(amount: number): number {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const room = CHOP_CHARGE_CAP - this.state.chopCharges;
    if (room <= 0) return 0;
    const gained = Math.min(Math.floor(amount), room);
    if (gained <= 0) return 0;
    this.state.chopCharges += gained;
    return gained;
  }

  /** 每秒结算一次自然回气；界面靠 chargeTick 刷新倒计时，不必每秒重绘整份状态。 */
  private onChargeTick = (): void => {
    const now = Date.now();
    const dailyReset = ensureDailyReset(this.state, now);
    if (refreshChopCharges(this.state, now) || dailyReset) {
      this.syncAutoTimer();
      this.saveNow();
      this.emitState('charges');
    }
    bus.emit(EVENTS.chargeTick, { nextInMs: nextChopChargeMs(this.state, now) });
  };

  private onClaimDailyDew = (): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    this.refreshChopChargesForAction();
    const today = localDateKey();
    if (this.state.dailyDewDate === today) return;
    const gained = this.grantChopCharges(DAILY_DEW_CHARGES);
    if (gained <= 0) {
      bus.emit(EVENTS.toast, { text: '桃露已满，暂时领不了今日晨露', tone: 'warn' });
      return;
    }
    this.state.dailyDewDate = today;
    this.syncAutoTimer();
    this.saveNow();
    this.emitState('charges');
    bus.emit(EVENTS.toast, { text: `领取今日晨露 · 砍树次数 +${gained}`, tone: 'reward' });
  };

  private onBuyChopCharges = (): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    this.refreshChopChargesForAction();
    if (this.state.chopCharges + CHARGE_EXCHANGE_AMOUNT > CHOP_CHARGE_CAP) return;
    if (this.state.essence < CHARGE_EXCHANGE_COST) return;
    const gained = this.grantChopCharges(CHARGE_EXCHANGE_AMOUNT);
    if (gained <= 0) return;
    this.state.essence -= CHARGE_EXCHANGE_COST;
    this.syncAutoTimer();
    this.saveNow();
    this.emitState('charges');
    bus.emit(EVENTS.toast, { text: `打坐凝露 · 灵髓 -${CHARGE_EXCHANGE_COST}，砍树次数 +${gained}`, tone: 'reward' });
  };

  private onClaimDailyTask = (taskId: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof taskId !== 'number' || !Number.isInteger(taskId)) return;
    const task = DAILY_TASKS[taskId];
    if (!task) return;
    ensureDailyReset(this.state, Date.now());
    if (dailyTaskProgress(this.state, task) < task.target) return;
    const bit = 1 << taskId;
    if ((this.state.dailyClaimedMask & bit) !== 0) return;

    this.state.dailyClaimedMask |= bit;
    const gainedCharges = this.grantChopCharges(task.rewardCharges);
    this.state.essence += task.rewardEssence;
    this.syncAutoTimer();
    this.saveNow();
    this.emitState('charges');
    const rewardParts: string[] = [];
    if (gainedCharges > 0) rewardParts.push(`桃露 +${gainedCharges}`);
    if (task.rewardEssence > 0) rewardParts.push(`灵髓 +${task.rewardEssence}`);
    bus.emit(EVENTS.toast, { text: `日课「${task.title}」完成 · ${rewardParts.join(' · ')}`, tone: 'reward' });
  };

  /** 行记是永久目标：校验进度/领取位后，只发桃露与灵髓并立即存档。 */
  private onClaimJourneyGoal = (goalIndex: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof goalIndex !== 'number' || !Number.isInteger(goalIndex)) return;
    const goal = JOURNEY_GOALS[goalIndex];
    if (!goal) return;
    if (isJourneyGoalClaimed(this.state, goalIndex)) return;
    if (!isJourneyGoalComplete(this.state, goal)) return;
    this.refreshChopChargesForAction();

    this.state.journeyClaimedMask |= 1 << goalIndex;
    const gainedCharges = this.grantChopCharges(goal.rewardCharges);
    this.state.essence += goal.rewardEssence;
    this.syncAutoTimer();
    this.saveNow();
    this.emitState('charges');
    const rewardParts: string[] = [];
    if (gainedCharges > 0) rewardParts.push(`桃露 +${gainedCharges}`);
    if (goal.rewardEssence > 0) rewardParts.push(`灵髓 +${goal.rewardEssence}`);
    bus.emit(EVENTS.toast, { text: `行记「${goal.title}」完成 · ${rewardParts.join(' · ')}`, tone: 'reward' });
  };

  /** 异闻录分卷集齐奖励：验证该卷全部点亮且未领，再发桃露与灵髓。 */
  private onClaimCodexSection = (sectionId: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof sectionId !== 'string') return;
    const sectionIndex = CODEX_SECTIONS.findIndex((section) => section.id === sectionId);
    if (sectionIndex < 0) return;
    const section = CODEX_SECTIONS[sectionIndex];
    if (isCodexSectionClaimed(this.state, sectionIndex)) return;
    if (!codexSectionComplete(this.state, section.id)) return;
    this.refreshChopChargesForAction();

    this.state.codexClaimedMask |= 1 << sectionIndex;
    const gainedCharges = this.grantChopCharges(section.rewardCharges);
    this.state.essence += section.rewardEssence;
    this.syncAutoTimer();
    this.saveNow();
    this.emitState('charges');
    const rewardParts: string[] = [];
    if (gainedCharges > 0) rewardParts.push(`桃露 +${gainedCharges}`);
    if (section.rewardEssence > 0) rewardParts.push(`灵髓 +${section.rewardEssence}`);
    bus.emit(EVENTS.toast, { text: `异闻录「${section.title}」集齐 · ${rewardParts.join(' · ')}`, tone: 'reward' });
  };

  /** 领取/兑换前先把已经到账的自然回气算进去，避免少领。 */
  private refreshChopChargesForAction(): boolean {
    const changed = refreshChopCharges(this.state, Date.now());
    if (changed) this.syncAutoTimer();
    return changed;
  }

  private emitState(reason: SyncReason): void {
    const payload: StateSyncPayload = { reason, state: this.state };
    bus.emit(EVENTS.stateSync, payload);
  }

  private onChopInput = (source: unknown): void => {
    if (source !== 'manual' && source !== 'auto') return;
    this.chop(source);
  };

  /** 一键连砍（至多 5 刀）：每 160ms 一刀；遇到待选 / 新录 / 祟试 / 桃露用完立刻停。 */
  private onMultiChop = (count: unknown): void => {
    this.cancelMultiChop();
    if (this.revealOpen || this.trialActive || this.pendingDrop || this.state.autoChop) return;
    const total = typeof count === 'number' && Number.isFinite(count) ? Math.trunc(count) : 5;
    this.multiChopRemaining = Math.max(1, Math.min(10, total));
    this.continueMultiChop();
  };

  private continueMultiChop(): void {
    if (this.multiChopRemaining <= 0) return;
    if (
      this.revealOpen ||
      this.trialActive ||
      this.pendingDrop ||
      (!this.unlimitedChopCharges && this.state.chopCharges <= 0)
    ) {
      this.multiChopRemaining = 0;
      return;
    }
    this.multiChopRemaining -= 1;
    this.chop('manual');
    if (this.revealOpen || this.trialActive || this.pendingDrop) {
      this.multiChopRemaining = 0;
      return;
    }
    if (this.multiChopRemaining > 0) {
      this.multiChopTimer = window.setTimeout(() => {
        this.multiChopTimer = null;
        this.continueMultiChop();
      }, 160);
    }
  }

  private cancelMultiChop(): void {
    this.multiChopRemaining = 0;
    if (this.multiChopTimer !== null) {
      window.clearTimeout(this.multiChopTimer);
      this.multiChopTimer = null;
    }
  }

  private chop(source: 'manual' | 'auto'): void {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (source === 'auto' && !this.state.autoChop) return;

    const wallNow = Date.now();
    ensureDailyReset(this.state, wallNow);
    const gearBefore = equipmentEffects(this.state.equipped);
    let chargeRefunded = false;
    if (!this.unlimitedChopCharges) {
      if (refreshChopCharges(this.state, wallNow)) {
        this.saveNow();
        this.emitState('charges');
      }
      if (this.state.chopCharges <= 0) {
        bus.emit(EVENTS.chopBlocked, { source, state: this.state });
        this.syncAutoTimer();
        return;
      }
      // 从满额掉下来时，下一滴桃露的 3 分钟从这一刀之后重新计时。
      if (this.state.chopCharges >= CHOP_CHARGE_CAP) this.state.chopChargeAt = wallNow;
      this.state.chopCharges -= 1;
      if (
        source === 'auto' &&
        gearBefore.autoChargeRefundChance > 0 &&
        this.state.chopCharges < CHOP_CHARGE_CAP &&
        this.random() < gearBefore.autoChargeRefundChance
      ) {
        this.state.chopCharges += 1;
        chargeRefunded = true;
      }
    }
    addCultivation(this.state, CULTIVATION_PER_CHOP);

    const now = performance.now();
    if (source === 'manual') audio.unlock();

    const effects = ringSkillEffects(this.state.rootLevel);
    const attributes = characterAttributes(this.state.equipped, this.state.tempers, this.state.realmLevel);
    const ringBefore = this.state.ringProgress;
    const critChance = totalCritChance(this.state.rootLevel, this.state.equipped, attributes);
    const crit = source === 'manual' && this.random() < critChance;
    let ring = ringBefore + (crit ? 2 + effects.critRingBonus + gearBefore.critExtraRing : 1);
    let comboTriggered = false;
    if (attributes.combo > 0 && this.random() < attributes.combo) {
      ring += 1 + gearBefore.comboExtraRing;
      comboTriggered = true;
    }
    let drop: Item | null = null;
    let dropChance = 0;
    let dropRollHit = false;
    if (this.legacyDropTiming) {
      // 自动验收辅助：保留旧版“满 4 点必掉”的节奏，旧回归用例继续覆盖后期系统。
      if (ring >= RING_NEED) {
        ring -= RING_NEED;
        if (effects.retainPoint) ring = Math.max(1, ring);
        drop = createDrop(this.random, undefined, this.state.rootLevel);
      }
    } else {
      // 正式玩法：年轮越多年轮机缘越足，每一刀都独立掷掉宝概率；满 4 点也并非必掉。
      ring = Math.min(RING_NEED, ring);
      dropChance = dropChanceForRing(ring);
      if (this.random() < dropChance) {
        drop = createDrop(this.random, undefined, this.state.rootLevel);
        ring = effects.retainPoint ? 1 : 0;
        dropRollHit = true;
      }
    }
    if (drop) this.discoverRelicCodex(drop);
    this.state.chops += 1;
    this.state.dailyChops += 1;

    const powerBefore = totalPower(this.state.equipped, this.state.tempers, this.state.realmLevel);
    let outcome: DropOutcome | null = null;
    let essenceGain = 0;
    let ringSkillEssence = 0;
    let schoolEssenceGain = 0;
    let runeRingGained = false;
    let powerAfter = powerBefore;
    let pendingChoiceItem: Item | null = null;

    if (drop) {
      if (this.autoResolveChoice) {
        // 自动验收专用：保持旧版“自动换装/分解”行为，不打扰长流程测试。
        const resolved = this.resolveDrop(drop, gearBefore.essenceBonus);
        this.state.dailyLootActions += 1;
        addCultivation(this.state, dropCultivationGain(drop.qualityIndex));
        outcome = resolved.outcome;
        essenceGain = resolved.essenceGain;
        powerAfter = resolved.powerAfter;
        ringSkillEssence = effects.essenceOnDrop;
        if (ringSkillEssence > 0) {
          this.state.essence += ringSkillEssence;
          essenceGain += ringSkillEssence;
        }
        schoolEssenceGain = gearBefore.essenceOnDropBonus;
        if (schoolEssenceGain > 0) {
          this.state.essence += schoolEssenceGain;
          essenceGain += schoolEssenceGain;
        }
        const gearAfter = equipmentEffects(this.state.equipped);
        if (gearAfter.ringBonusChance > 0 && this.random() < gearAfter.ringBonusChance) {
          const nextRing = Math.min(this.legacyDropTiming ? RING_NEED - 1 : RING_NEED, ring + 1);
          runeRingGained = nextRing > ring;
          ring = nextRing;
        }
      } else {
        // 正式玩法：掉落后停在“替换 / 分解”选择面板，不提前换装或分解。
        pendingChoiceItem = drop;
        ringSkillEssence = effects.essenceOnDrop;
        if (ringSkillEssence > 0) {
          this.state.essence += ringSkillEssence;
          essenceGain = ringSkillEssence;
        }
        schoolEssenceGain = gearBefore.essenceOnDropBonus;
        if (schoolEssenceGain > 0) {
          this.state.essence += schoolEssenceGain;
          essenceGain += schoolEssenceGain;
        }
        if (gearBefore.ringBonusChance > 0 && this.random() < gearBefore.ringBonusChance) {
          const nextRing = Math.min(this.legacyDropTiming ? RING_NEED - 1 : RING_NEED, ring + 1);
          runeRingGained = nextRing > ring;
          ring = nextRing;
        }
      }
    }
    this.state.ringProgress = ring;
    if (pendingChoiceItem) {
      this.pendingDrop = {
        item: pendingChoiceItem,
        source,
        crit,
        comboTriggered,
        ringBefore,
        ringSkillEssence,
        schoolEssenceGain,
        chargeRefunded,
        runeRingGained,
        powerBefore,
        dropChance,
      };
    }
    this.syncAutoTimer();

    this.saveNow();

    const result: ChopResult = {
      source,
      crit,
      comboTriggered,
      ringBefore,
      ringAfter: this.state.ringProgress,
      drop: pendingChoiceItem ? null : drop,
      outcome,
      dropChance,
      dropRollHit,
      essenceGain,
      ringSkillEssence,
      schoolEssenceGain,
      chargeRefunded,
      runeRingGained,
      powerBefore,
      powerAfter,
      chops: this.state.chops,
      drops: this.state.drops,
      state: this.state,
    };

    audio.playChop(crit, source === 'auto');
    if (drop) audio.playDrop(drop.qualityIndex);

    bus.emit(EVENTS.chopResult, result);

    if (source === 'manual') {
      requestAnimationFrame(() => {
        bus.emit(EVENTS.latency, { ms: performance.now() - now });
      });
    }

    if (pendingChoiceItem) {
      const current = this.state.equipped[pendingChoiceItem.slotId] ?? null;
      const temper = this.state.tempers[pendingChoiceItem.slotId] ?? 0;
      const canEquip = !current || !current.locked;
      const powerOnEquip = canEquip
        ? powerBefore - (current ? effectiveItemPower(current, temper) : 0) + effectiveItemPower(pendingChoiceItem, temper)
        : powerBefore;
      const baseEssence = Math.max(1, Math.round(pendingChoiceItem.power * 0.12));
      const essenceOnDismantle = Math.max(1, Math.round(baseEssence * (1 + gearBefore.essenceBonus)));
      const stashCount = this.state.stash.length;
      const willStashOld = Boolean(current) && stashCount < STASH_CAPACITY;
      const overflowEssence = current && !willStashOld
        ? Math.max(1, Math.round(Math.max(1, Math.round(current.power * 0.12)) * (1 + gearBefore.essenceBonus)))
        : 0;
      const choice: DropChoicePayload = {
        item: pendingChoiceItem,
        current,
        canEquip,
        powerBefore,
        powerOnEquip,
        powerOnDismantle: powerBefore,
        essenceOnDismantle,
        stashCount,
        willStashOld,
        overflowEssence,
        state: this.state,
      };
      bus.emit(EVENTS.dropChoice, choice);
    } else if (drop) {
      this.maybeOpenReveal(drop, outcome ?? 'duplicate');
    }
  }

  private resolveDrop(item: Item, essenceBonus = 0): {
    outcome: DropOutcome;
    essenceGain: number;
    powerBefore: number;
    powerAfter: number;
  } {
    const powerBefore = totalPower(this.state.equipped, this.state.tempers, this.state.realmLevel);
    const current = this.state.equipped[item.slotId];
    let outcome: DropOutcome;
    let essenceGain = 0;

    outcome = equipOutcome(current, item);
    if (outcome !== 'duplicate') {
      this.state.equipped[item.slotId] = item;
      if (current) {
        const stored = this.stashOldItem(current, essenceBonus);
        essenceGain += stored.essence;
      }
    } else {
      const baseEssence = Math.max(1, Math.round(item.power * 0.12));
      essenceGain = Math.max(1, Math.round(baseEssence * (1 + essenceBonus)));
      this.state.essence += essenceGain;
    }

    this.state.drops += 1;
    return {
      outcome,
      essenceGain,
      powerBefore,
      powerAfter: totalPower(this.state.equipped, this.state.tempers, this.state.realmLevel),
    };
  }

  /**
   * 替换下来的旧遗物进藏器匣；仓满时自动分解成灵髓（按装备前的凝髓加成结算）。
   * 返回是否真的入匣与仓满折算的灵髓。
   */
  private stashOldItem(item: Item, essenceBonus: number): { stashed: boolean; essence: number } {
    if (this.state.stash.length < STASH_CAPACITY) {
      this.state.stash.push(item);
      return { stashed: true, essence: 0 };
    }
    const baseEssence = Math.max(1, Math.round(item.power * 0.12));
    const essence = Math.max(1, Math.round(baseEssence * (1 + essenceBonus)));
    this.state.essence += essence;
    return { stashed: false, essence };
  }

  private onDropChoice = (action: unknown): void => {
    if (action !== 'equip' && action !== 'dismantle') return;
    const pending = this.pendingDrop;
    if (!pending) return;
    ensureDailyReset(this.state, Date.now());
    const item = pending.item;
    const current = this.state.equipped[item.slotId] ?? null;
    if (action === 'equip' && current?.locked) return;

    const powerBefore = pending.powerBefore;
    let outcome: DropOutcome;
    let essenceGain = pending.ringSkillEssence + pending.schoolEssenceGain;
    const gearBefore = equipmentEffects(this.state.equipped);
    if (action === 'equip') {
      outcome = current ? 'better' : 'new';
      this.state.equipped[item.slotId] = item;
      if (current) {
        const stored = this.stashOldItem(current, gearBefore.essenceBonus);
        essenceGain += stored.essence;
      }
    } else {
      outcome = 'duplicate';
      const baseEssence = Math.max(1, Math.round(item.power * 0.12));
      const dismantleEssence = Math.max(1, Math.round(baseEssence * (1 + gearBefore.essenceBonus)));
      this.state.essence += dismantleEssence;
      essenceGain = dismantleEssence + pending.ringSkillEssence + pending.schoolEssenceGain;
    }
    this.state.drops += 1;
    this.state.dailyLootActions += 1;
    addCultivation(this.state, dropCultivationGain(item.qualityIndex));
    this.pendingDrop = null;
    this.syncAutoTimer();
    this.saveNow();

    const powerAfter = totalPower(this.state.equipped, this.state.tempers, this.state.realmLevel);
    const result: ChopResult = {
      source: pending.source,
      crit: pending.crit,
      comboTriggered: pending.comboTriggered,
      ringBefore: pending.ringBefore,
      ringAfter: this.state.ringProgress,
      drop: item,
      outcome,
      dropChance: pending.dropChance,
      dropRollHit: true,
      essenceGain,
      ringSkillEssence: pending.ringSkillEssence,
      schoolEssenceGain: pending.schoolEssenceGain,
      chargeRefunded: pending.chargeRefunded,
      runeRingGained: pending.runeRingGained,
      powerBefore,
      powerAfter,
      chops: this.state.chops,
      drops: this.state.drops,
      state: this.state,
    };
    bus.emit(EVENTS.dropResolved, result);
    this.maybeOpenReveal(item, outcome);
  };

  private maybeOpenReveal(item: Item, outcome: DropOutcome): void {
    const quality = QUALITIES[item.qualityIndex];
    if (!quality.reveal) return;
    this.revealOpen = true;
    const payload: RevealPayload = { item, outcome };
    // 让普通掉落光柱先出现，再盖上全屏“新录”。
    window.setTimeout(() => {
      if (!this.revealOpen) return;
      audio.playReveal(item.qualityIndex);
      bus.emit(EVENTS.reveal, payload);
    }, 150);
  }

  private onRevealClosed = (): void => {
    this.revealOpen = false;
  };

  private onAutoToggle = (): void => {
    this.state.autoChop = !this.state.autoChop;
    this.syncAutoTimer();
    this.saveNow();
    audio.playClick();
    this.emitState('settings');
  };

  private onSoundToggle = (): void => {
    this.state.soundOn = !this.state.soundOn;
    audio.setEnabled(this.state.soundOn);
    if (this.state.soundOn) audio.unlock();
    this.saveNow();
    this.emitState('settings');
    if (this.state.soundOn) audio.playClick();
  };

  private onForceDrop = (qualityIndex: unknown): void => {
    if (typeof qualityIndex === 'number') this.forceDrop(qualityIndex);
  };

  private onUpgradeRoot = (): void => {
    if (this.revealOpen || this.trialActive) return;
    const cost = rootUpgradeCost(this.state.rootLevel);
    if (cost === null || this.state.essence < cost) return;

    const previousLevel = this.state.rootLevel;
    this.state.essence -= cost;
    this.state.rootLevel = Math.min(ROOT_LEVELS.length, previousLevel + 1);
    const chopChargesGain = this.grantChopCharges(ROOT_UPGRADE_CHOP_CHARGES);
    this.saveNow();

    const payload: RootUpgradedPayload = {
      previousLevel,
      level: this.state.rootLevel,
      chopChargesGain,
      state: this.state,
    };
    audio.playRootUpgrade();
    bus.emit(EVENTS.rootUpgraded, payload);
  };

  private onBreakthrough = (): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    const previousRealm = this.state.realmLevel;
    if (previousRealm >= REALMS.length - 1) return;
    const need = cultivationRequired(previousRealm);
    if (need === null || this.state.cultivation < need) return;
    const nextRealm = REALMS[previousRealm + 1];
    if (!nextRealm) return;

    this.state.realmLevel = previousRealm + 1;
    this.state.cultivation = 0;
    this.markCurrentEvolutionSeen();
    this.state.essence += nextRealm.rewardEssence;
    const rewardCharges = this.grantChopCharges(nextRealm.rewardCharges);
    this.syncAutoTimer();
    this.saveNow();

    const payload: BreakthroughPayload = {
      previousRealm,
      realmLevel: nextRealm.id,
      realmName: nextRealm.name,
      realmTitle: nextRealm.title,
      rewardEssence: nextRealm.rewardEssence,
      rewardCharges,
      state: this.state,
    };
    audio.playBreakthrough();
    bus.emit(EVENTS.breakthrough, payload);
  };

  private onTemperSlot = (slotId: unknown): void => {
    if (this.revealOpen || this.trialActive) return;
    if (typeof slotId !== 'number' || !Number.isInteger(slotId)) return;
    if (slotId < 0 || slotId >= SLOTS.length) return;
    if (!this.state.equipped[slotId]) return;

    const previousLevel = this.state.tempers[slotId] ?? 0;
    const cost = temperCost(previousLevel);
    if (cost === null || this.state.essence < cost) return;

    this.state.essence -= cost;
    this.state.tempers[slotId] = Math.min(MAX_TEMPER_LEVEL, previousLevel + 1);
    ensureDailyReset(this.state, Date.now());
    this.state.dailyUpgrades += 1;
    this.saveNow();

    const payload: EquipTemperedPayload = {
      slotId,
      previousLevel,
      level: this.state.tempers[slotId],
      cost,
      state: this.state,
    };
    audio.playTemper(payload.level);
    bus.emit(EVENTS.equipTempered, payload);
  };

  private onRefineRune = (slotId: unknown): void => {
    if (this.revealOpen || this.trialActive) return;
    if (typeof slotId !== 'number' || !Number.isInteger(slotId)) return;
    if (slotId < 0 || slotId >= SLOTS.length) return;
    const item = this.state.equipped[slotId];
    if (!item || item.locked) return;
    const cost = runeRefineCost(item.qualityIndex);
    if (this.state.essence < cost) return;

    const previousRune = item.rune;
    const rune = rollDifferentRune(previousRune, this.random);
    this.state.essence -= cost;
    item.rune = rune;
    ensureDailyReset(this.state, Date.now());
    this.state.dailyUpgrades += 1;
    this.saveNow();

    const payload: EquipRuneRefinedPayload = {
      slotId,
      previousRune,
      rune,
      cost,
      state: this.state,
    };
    audio.playRune();
    bus.emit(EVENTS.equipRuneRefined, payload);
  };

  private onReforgeRune = (request: unknown): void => {
    if (this.revealOpen || this.trialActive) return;
    if (typeof request !== 'object' || request === null) return;
    const { slotId, rune } = request as { slotId?: unknown; rune?: unknown };
    if (typeof slotId !== 'number' || !Number.isInteger(slotId)) return;
    if (slotId < 0 || slotId >= SLOTS.length || typeof rune !== 'string') return;
    if (!(RUNE_IDS as readonly string[]).includes(rune)) return;
    const item = this.state.equipped[slotId];
    if (!item || item.locked) return;
    const target = rune as RuneId;
    if (target === item.rune) return;
    const cost = runeReforgeCost(item.qualityIndex);
    if (this.state.essence < cost) return;

    const previousRune = item.rune;
    this.state.essence -= cost;
    item.rune = target;
    ensureDailyReset(this.state, Date.now());
    this.state.dailyUpgrades += 1;
    this.saveNow();
    const payload: EquipRuneReforgedPayload = { slotId, previousRune, rune: target, cost, state: this.state };
    audio.playRune();
    bus.emit(EVENTS.equipRuneReforged, payload);
  };

  private onToggleRuneLock = (slotId: unknown): void => {
    if (this.revealOpen || this.trialActive) return;
    if (typeof slotId !== 'number' || !Number.isInteger(slotId)) return;
    if (slotId < 0 || slotId >= SLOTS.length) return;
    const item = this.state.equipped[slotId];
    if (!item) return;
    item.locked = !item.locked;
    this.saveNow();
    const payload: EquipLockToggledPayload = { slotId, locked: item.locked, state: this.state };
    audio.playClick();
    bus.emit(EVENTS.equipLockToggled, payload);
  };

  private onStashEquip = (index: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof index !== 'number' || !Number.isInteger(index)) return;
    const stash = this.state.stash;
    const item = stash[index];
    if (!item) return;
    const current = this.state.equipped[item.slotId] ?? null;
    if (current?.locked) return;
    this.state.equipped[item.slotId] = item;
    if (current) stash[index] = current;
    else stash.splice(index, 1);
    this.syncAutoTimer();
    this.saveNow();
    audio.playClick();
    this.emitState('settings');
  };

  private onStashDismantle = (index: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof index !== 'number' || !Number.isInteger(index)) return;
    const stash = this.state.stash;
    const item = stash[index];
    if (!item) return;
    const essenceBonus = equipmentEffects(this.state.equipped).essenceBonus;
    const baseEssence = Math.max(1, Math.round(item.power * 0.12));
    const essence = Math.max(1, Math.round(baseEssence * (1 + essenceBonus)));
    this.state.essence += essence;
    stash.splice(index, 1);
    this.saveNow();
    audio.playClick();
    this.emitState('settings');
  };

  private onSaveGearPreset = (index: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= GEAR_PRESET_COUNT) return;
    this.state.gearPresets[index] = {
      equipped: this.state.equipped.map((item) => (item ? cloneItem(item) : null)),
      tempers: [...this.state.tempers],
    };
    this.saveNow();
    audio.playClick();
    this.emitState('settings');
  };

  private onApplyGearPreset = (index: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= GEAR_PRESET_COUNT) return;
    const preset = this.state.gearPresets[index];
    if (!preset) return;
    // 显式整套交换：当前器装存入该预设格，预设里的整套器装与器阶穿到身上；不会丢装备。
    const previousEquipped = this.state.equipped;
    const previousTempers = this.state.tempers;
    this.state.equipped = preset.equipped;
    this.state.tempers = preset.tempers;
    this.state.gearPresets[index] = { equipped: previousEquipped, tempers: previousTempers };
    this.syncAutoTimer();
    this.saveNow();
    audio.playClick();
    this.emitState('settings');
  };

  private onStartTrial = (): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    this.cancelMultiChop();
    const evolutionStage = evolutionStageForRealm(this.state.realmLevel);
    this.trialBoons = evolutionStartingBoons(this.state.evolutionPath, evolutionStage);
    this.lastTrialCanContinue = false;
    if (this.state.towerCleared >= TRIAL_FLOORS.length) {
      this.trialMode = 'endless';
      this.endlessFloor = endlessCheckpointFloor(this.state.endlessBest);
    } else {
      this.trialMode = 'tower';
      this.endlessFloor = ENDLESS_START_FLOOR;
    }
    if (this.autoStartTrial) {
      this.startTrialNow();
    } else {
      // 正式玩法：先展示敌方预览与三张战策卡，等待玩家择策入阵。
      this.trialActive = true;
      this.trialPrepReady = true;
      this.emitTrialPrep();
    }
  };

  /** 应用本趟已选吉签后，在当前层数打一场祟试。 */
  private startTrialNow(): void {
    if (this.trialMode === 'region') {
      this.startRegionTrialNow();
      return;
    }
    if (this.trialMode === 'endless') {
      this.startEndlessTrialNow();
      return;
    }
    const totalFloors = TRIAL_FLOORS.length;
    const floorIndex = Math.min(this.state.towerCleared, totalFloors - 1);
    const floor = TRIAL_FLOORS[floorIndex];
    if (!floor) return;

    const evolutionPath = this.state.evolutionPath;
    const evolutionStage = evolutionStageForRealm(this.state.realmLevel);
    const basePlayer = playerTrialUnit(this.state.equipped, this.state.tempers, this.state.rootLevel, this.state.realmLevel);
    const evolvedPlayer = applyEvolutionToTrialUnit(basePlayer, evolutionPath, evolutionStage);
    const boons = [...this.trialBoons];
    const player = applyTrialBoons(evolvedPlayer, boons);
    const skillId = this.state.trialSkill;
    const result = simulateTrial(player, floor.enemy, this.random, floor.boss, skillId, floor.intent);
    let reward = 0;
    let chopChargesGain = 0;
    let firstClear = false;
    if (result.victory && floorIndex === this.state.towerCleared && this.state.towerCleared < totalFloors) {
      this.state.towerCleared += 1;
      reward = floor.reward;
      this.state.essence += reward;
      chopChargesGain = this.grantChopCharges(TRIAL_FIRST_CLEAR_CHOP_CHARGES);
      firstClear = true;
    }
    if (result.victory) {
      ensureDailyReset(this.state, Date.now());
      this.state.dailyTrialWins += 1;
      addCultivation(this.state, trialCultivationGain(floorIndex + 1));
    }
    this.trialActive = true;
    this.lastTrialCanContinue = result.victory && firstClear && this.state.towerCleared < totalFloors;
    this.saveNow();

    const payload: TrialStartedPayload = {
      floorIndex,
      floorNumber: floorIndex + 1,
      totalFloors,
      mode: 'tower',
      affix: null,
      recordAvailable: true,
      evolutionPath,
      evolutionStage,
      skillId,
      intent: trialTelegraphForFloor(floor),
      floor,
      player,
      enemy: floor.enemy,
      result,
      reward,
      chopChargesGain,
      firstClear,
      hasNextFloor: this.state.towerCleared < totalFloors,
      boons,
      endlessBest: this.state.endlessBest,
      state: this.state,
      region: null,
    };
    bus.emit(EVENTS.trialStarted, payload);
  }

  /** 无尽祟途：第 11 层起无限向上；每 5 层换词缀，重复旧层无首胜，失败保留最高层纪录。 */
  private startEndlessTrialNow(): void {
    const floorNumber = Math.max(ENDLESS_START_FLOOR, Math.trunc(this.endlessFloor));
    const floor = endlessFloorDef(floorNumber);
    const affix = endlessAffixForFloor(floorNumber);
    const recordAvailable = floorNumber > this.state.endlessBest;
    const evolutionPath = this.state.evolutionPath;
    const evolutionStage = evolutionStageForRealm(this.state.realmLevel);
    const basePlayer = playerTrialUnit(this.state.equipped, this.state.tempers, this.state.rootLevel, this.state.realmLevel);
    const evolvedPlayer = applyEvolutionToTrialUnit(basePlayer, evolutionPath, evolutionStage);
    const boons = [...this.trialBoons];
    const player = applyTrialBoons(evolvedPlayer, boons);
    const skillId = this.state.trialSkill;
    const result = simulateTrial(player, floor.enemy, this.random, undefined, skillId, floor.intent);
    let reward = 0;
    let firstClear = false;
    if (result.victory) {
      if (recordAvailable) {
        this.state.endlessBest = floorNumber;
        reward = endlessFloorReward(floorNumber);
        this.state.essence += reward;
        firstClear = true;
      }
      this.endlessFloor = floorNumber + 1;
      ensureDailyReset(this.state, Date.now());
      this.state.dailyTrialWins += 1;
      addCultivation(this.state, trialCultivationGain(floorNumber));
    }
    this.trialActive = true;
    this.lastTrialCanContinue = result.victory;
    this.saveNow();

    const payload: TrialStartedPayload = {
      floorIndex: floorNumber - 1,
      floorNumber,
      totalFloors: TRIAL_FLOORS.length,
      mode: 'endless',
      affix,
      recordAvailable,
      evolutionPath,
      evolutionStage,
      skillId,
      intent: trialTelegraphForFloor(floor),
      floor,
      player,
      enemy: floor.enemy,
      result,
      reward,
      chopChargesGain: 0,
      firstClear,
      hasNextFloor: true,
      boons,
      endlessBest: this.state.endlessBest,
      state: this.state,
      region: null,
    };
    bus.emit(EVENTS.trialStarted, payload);
  }

  /** 层间三选一：记录吉签，带着本趟已选吉签与本次新签直接开始下一层。 */
  private onChooseTrialBoon = (id: unknown): void => {
    if (!this.lastTrialCanContinue || !this.trialActive) return;
    if (typeof id !== 'string' || !trialBoonById(id)) return;
    this.trialBoons.push(id as TrialBoonId);
    this.lastTrialCanContinue = false;
    audio.playClick();
    if (this.autoStartTrial) {
      this.trialActive = false;
      this.startTrialNow();
      return;
    }
    // 下一层之前再择一次战策：可针对换层后的敌人或 boss 调整。
    this.trialActive = true;
    this.trialPrepReady = true;
    this.emitTrialPrep();
  };

  /** 战前预览：与正式战斗分开，尚未消耗随机数或结算奖励。 */
  private emitTrialPrep(): void {
    const evolutionPath = this.state.evolutionPath;
    const evolutionStage = evolutionStageForRealm(this.state.realmLevel);
    if (this.trialMode === 'region') {
      const stage = regionStageById(this.regionStageId ?? '');
      if (!stage) return;
      const payload: TrialPreparedPayload = {
        mode: 'region',
        floorIndex: stage.index,
        floorNumber: stage.index + 1,
        totalFloors: regionStages(stage.regionId).length,
        affix: null,
        recordAvailable: true,
        evolutionPath,
        evolutionStage,
        floor: regionFloorDef(stage),
        intent: stage.intent ?? null,
        skillId: this.state.trialSkill,
        state: this.state,
        regionStage: stage,
      };
      bus.emit(EVENTS.trialPrepared, payload);
      return;
    }
    if (this.trialMode === 'endless') {
      const floorNumber = Math.max(ENDLESS_START_FLOOR, Math.trunc(this.endlessFloor));
      const floor = endlessFloorDef(floorNumber);
      const payload: TrialPreparedPayload = {
        mode: 'endless',
        floorIndex: floorNumber - 1,
        floorNumber,
        totalFloors: TRIAL_FLOORS.length,
        affix: endlessAffixForFloor(floorNumber),
        recordAvailable: floorNumber > this.state.endlessBest,
        evolutionPath,
        evolutionStage,
        floor,
        intent: trialTelegraphForFloor(floor),
        skillId: this.state.trialSkill,
        state: this.state,
        regionStage: null,
      };
      bus.emit(EVENTS.trialPrepared, payload);
      return;
    }
    const totalFloors = TRIAL_FLOORS.length;
    const floorIndex = Math.min(this.state.towerCleared, totalFloors - 1);
    const floor = TRIAL_FLOORS[floorIndex];
    if (!floor) return;
    const payload: TrialPreparedPayload = {
      mode: 'tower',
      floorIndex,
      floorNumber: floorIndex + 1,
      totalFloors,
      affix: null,
      recordAvailable: true,
      evolutionPath,
      evolutionStage,
      floor,
      intent: trialTelegraphForFloor(floor),
      skillId: this.state.trialSkill,
      state: this.state,
      regionStage: null,
    };
    bus.emit(EVENTS.trialPrepared, payload);
  }

  /** 战前择策完成：只接受三策之一的合法 id，记到存档后按原流程模拟整场战斗。 */
  private onBeginTrial = (skillId: unknown): void => {
    if (!this.trialPrepReady) return;
    if (!isTrialSkillId(skillId)) return;
    this.trialPrepReady = false;
    this.state.trialSkill = skillId;
    this.trialActive = true;
    this.startTrialNow();
  };

  /** 结丹境后择定法相道途：首次免费；换道消耗灵髓，并立即重绘角色与下一次祟试增益。 */
  private onChooseEvolution = (pathId: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof pathId !== 'string') return;
    const pathDef = evolutionPathById(pathId);
    if (!pathDef) return;
    const stage = evolutionStageForRealm(this.state.realmLevel);
    if (stage < 1) {
      bus.emit(EVENTS.toast, { text: '结成金丹后方可择定法相道途', tone: 'warn' });
      return;
    }
    if (this.state.evolutionPath === pathDef.id) return;
    const switching = this.state.evolutionPath !== null;
    const cost = switching ? EVOLUTION_SWITCH_COST : 0;
    if (this.state.essence < cost) {
      bus.emit(EVENTS.toast, { text: `转修道途需灵髓 ${cost}，当前灵髓不足`, tone: 'warn' });
      return;
    }
    this.refreshChopChargesForAction();
    if (cost > 0) this.state.essence -= cost;
    this.state.evolutionPath = pathDef.id;
    this.markCurrentEvolutionSeen();
    this.syncAutoTimer();
    this.saveNow();
    audio.playBreakthrough();
    this.emitState('settings');
    bus.emit(EVENTS.evolutionChanged, {
      pathId: pathDef.id,
      stage,
      switching,
      state: this.state,
    } satisfies EvolutionChangedPayload);
    bus.emit(EVENTS.toast, {
      text: switching
        ? `转修·${pathDef.name} · ${pathDef.stageTitles[Math.max(0, stage - 1)]} · 灵髓 -${cost}`
        : `择定道途·${pathDef.name} · ${pathDef.stageTitles[Math.max(0, stage - 1)]}`,
      tone: 'reward',
    });
  };

  /** 当前已解锁的称号 id 列表（结算前后对比用）。 */
  private unlockedTitleIds(): TitleId[] {
    return TITLES.filter((title) => isTitleUnlocked(this.state, title.id)).map((title) => title.id);
  }

  /* ---------------------------------------------------------------- 地域关卡 */

  /** 从地域面板发起一场地域战斗：先校验解锁，再走与祟试相同的战前择策流程。 */
  private onStartRegionStage = (stageId: unknown): void => {
    if (this.revealOpen || this.trialActive || this.pendingDrop) return;
    if (typeof stageId !== 'string') return;
    const stage = regionStageById(stageId);
    if (!stage) return;
    if (!regionStageUnlocked(this.state, stage)) {
      bus.emit(EVENTS.toast, { text: '此关尚未解锁', tone: 'warn' });
      return;
    }
    this.cancelMultiChop();
    this.trialMode = 'region';
    this.regionStageId = stage.id;
    this.trialBoons = [];
    this.lastTrialCanContinue = false;
    if (this.autoStartTrial) {
      this.startRegionTrialNow();
      return;
    }
    this.trialActive = true;
    this.trialPrepReady = true;
    this.emitTrialPrep();
  };

  /** 地域关卡开战：不发修为、不计日课，只按分档发奖并推进区域进度。 */
  private startRegionTrialNow(): void {
    const stage = regionStageById(this.regionStageId ?? '');
    if (!stage) return;
    const evolutionPath = this.state.evolutionPath;
    const evolutionStage = evolutionStageForRealm(this.state.realmLevel);
    const basePlayer = playerTrialUnit(this.state.equipped, this.state.tempers, this.state.rootLevel, this.state.realmLevel);
    const player = applyEvolutionToTrialUnit(basePlayer, evolutionPath, evolutionStage);
    const skillId = this.state.trialSkill;
    const result = simulateTrial(
      player,
      stage.enemy,
      this.random,
      undefined,
      skillId,
      stage.intent,
      stageOptionsOf(stage),
    );

    const progress = regionProgress(this.state, stage.regionId);
    const stateBefore = progress.state;
    const titlesBefore = this.unlockedTitleIds();
    const achieved = achievedTiers(stage, result);
    const granted = newlyAchievedTiers(stage, progress, result);
    const rewardTexts: string[] = [];
    let essenceGain = 0;
    let chopChargesGain = 0;
    let pendingSlotChoice = false;
    for (const tier of granted) {
      grantTier(progress, stage.index, tierIndexOf(tier.id));
      for (const reward of tier.rewards) {
        if (reward.kind === 'currency') {
          if (reward.currency !== 'essence') continue; // 香火尚未启用
          this.state.essence += reward.amount;
          essenceGain += reward.amount;
          rewardTexts.push(describeReward(reward));
        } else if (reward.kind === 'charges') {
          const gained = this.grantChopCharges(reward.amount);
          chopChargesGain += gained;
          rewardTexts.push(gained > 0 ? `桃露 ${gained}` : '桃露已满');
        } else if (reward.kind === 'gear') {
          if (reward.slotChoice) {
            this.state.pendingGearStageId = stage.id;
            pendingSlotChoice = true;
            rewardTexts.push(`${describeReward(reward)}（待自选器位）`);
          } else {
            rewardTexts.push(this.grantRegionGear(reward.minQuality, reward.slotId, reward.rune));
          }
        } else if (reward.kind === 'title') {
          rewardTexts.push(describeReward(reward));
        }
      }
    }
    if (result.victory && progress.cleared === stage.index) progress.cleared = stage.index + 1;
    progress.state = Math.max(progress.state, deriveRegionState(stage.regionId, progress));
    const newTitles = this.unlockedTitleIds().filter((id) => !titlesBefore.includes(id));

    this.trialActive = true;
    this.lastTrialCanContinue = false;
    this.saveNow();

    const payload: TrialStartedPayload = {
      floorIndex: stage.index,
      floorNumber: stage.index + 1,
      totalFloors: regionStages(stage.regionId).length,
      mode: 'region',
      affix: null,
      recordAvailable: true,
      evolutionPath,
      evolutionStage,
      skillId,
      intent: stage.intent ?? null,
      floor: regionFloorDef(stage),
      player,
      enemy: stage.enemy,
      result,
      reward: essenceGain,
      chopChargesGain,
      firstClear: granted.length > 0,
      hasNextFloor: progress.cleared < regionStages(stage.regionId).length,
      boons: [],
      endlessBest: this.state.endlessBest,
      state: this.state,
      region: {
        stage,
        achieved,
        granted,
        rewardTexts,
        stateBefore,
        stateAfter: progress.state,
        pendingSlotChoice,
        newTitles,
      },
    };
    bus.emit(EVENTS.trialStarted, payload);
  }

  /** 地域猎获的遗物：直接入藏器匣；匣满则折成灵髓，不让奖励凭空消失。 */
  private grantRegionGear(minQuality: number, slotId?: number, rune?: RuneId): string {
    const item = createDrop(this.random, undefined, this.state.rootLevel, { minQuality, slotId, rune });
    this.discoverRelicCodex(item);
    if (this.state.stash.length < STASH_CAPACITY) {
      this.state.stash.push(item);
      return `遗物「${item.name}」入藏器匣`;
    }
    const essence = Math.max(1, Math.round(item.power * 0.12));
    this.state.essence += essence;
    return `藏器匣已满，遗物折为灵髓 ${essence}`;
  }

  /** 待领的「器位自选」猎获：玩家选定器位后立即发到藏器匣。 */
  private onPickRegionSlot = (slotId: unknown): void => {
    if (this.revealOpen) return;
    const reward = pendingGearRewardOf(this.state.pendingGearStageId);
    if (!reward || reward.kind !== 'gear') {
      this.state.pendingGearStageId = null;
      return;
    }
    if (typeof slotId !== 'number' || !Number.isInteger(slotId) || slotId < 0 || slotId >= SLOTS.length) return;
    this.state.pendingGearStageId = null;
    const text = this.grantRegionGear(reward.minQuality, slotId, reward.rune);
    this.saveNow();
    audio.playClick();
    this.emitState('settings');
    bus.emit(EVENTS.toast, { text: `猎获到手 · ${text}`, tone: 'reward' });
  };

  /** 玩家自选顶栏显示的称号；'auto' 表示自动取已解锁里最高的一档。 */
  private onSetTitle = (id: unknown): void => {
    if (typeof id !== 'string') return;
    if (id !== AUTO_TITLE_ID) {
      const def = titleDefById(id);
      if (!def) return;
      if (!isTitleUnlocked(this.state, def.id)) {
        bus.emit(EVENTS.toast, { text: `尚未获得「${def.name}」`, tone: 'warn' });
        return;
      }
    }
    this.state.titleId = id;
    this.saveNow();
    audio.playClick();
    this.emitState('settings');
  };

  private onTrialClosed = (): void => {
    this.trialActive = false;
    this.trialPrepReady = false;
    this.trialBoons = [];
    this.lastTrialCanContinue = false;
    this.trialMode = 'tower';
    this.regionStageId = null;
    this.endlessFloor = ENDLESS_START_FLOOR;
  };

  private onReset = (): void => {
    const { autoChop, soundOn } = this.state;
    this.cancelMultiChop();
    this.state = createInitialState();
    this.state.autoChop = autoChop;
    this.state.soundOn = soundOn;
    this.revealOpen = false;
    this.trialActive = false;
    this.trialBoons = [];
    this.lastTrialCanContinue = false;
    this.trialMode = 'tower';
    this.endlessFloor = ENDLESS_START_FLOOR;
    this.pendingDrop = null;
    this.syncAutoTimer();
    this.saveNow();
    this.emitState('reset');
  };

  private onSceneReady = (): void => {
    this.emitState('scene-ready');
  };

  private onBeforeUnload = (): void => {
    this.saveNow();
  };

  private syncAutoTimer(): void {
    const intervalMs = autoChopIntervalMs(this.state.equipped);
    if (this.state.autoChop && !this.pendingDrop && (this.unlimitedChopCharges || this.state.chopCharges > 0)) {
      if (this.autoTimer === null || intervalMs !== this.autoTimerMs) {
        if (this.autoTimer !== null) window.clearInterval(this.autoTimer);
        this.autoTimerMs = intervalMs;
        this.autoTimer = window.setInterval(() => this.chop('auto'), intervalMs);
      }
    } else if (this.autoTimer !== null) {
      window.clearInterval(this.autoTimer);
      this.autoTimer = null;
    }
  }
}

/** 地域关卡复用祟试面板：把地域关卡包成同形状的楼层定义。 */
function regionFloorDef(stage: RegionStageDef): TrialFloorDef {
  return { enemy: stage.enemy, reward: 0, hint: stage.hint, intent: stage.intent };
}
