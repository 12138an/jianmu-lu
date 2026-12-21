import { audio } from '../audio';
import { bus, EVENTS } from '../bus';
import {
  REGIONS,
  describeReward,
  isGateSatisfied,
  isRegionUnlocked,
  pendingGearRewardOf,
  regionDefById,
  regionProgress,
  regionStageUnlocked,
  regionStateLabel,
  type BossPortraitId,
  type RegionDef,
  type RegionStageDef,
} from '../regions';
import type {
  BreakthroughPayload,
  ChopResult,
  DropChoicePayload,
  EquipTemperedPayload,
  EquipRuneRefinedPayload,
  EquipRuneReforgedPayload,
  EquipLockToggledPayload,
  RevealPayload,
  RootUpgradedPayload,
  StateSyncPayload,
  TrialStartedPayload,
  TrialPreparedPayload,
} from '../controller';
import evoVerdant1Url from '../assets/heroes/evolution_verdant_1.webp';
import evoVerdant2Url from '../assets/heroes/evolution_verdant_2.webp';
import evoVerdant3Url from '../assets/heroes/evolution_verdant_3.webp';
import evoVerdant4Url from '../assets/heroes/evolution_verdant_4.webp';
import evoCrimson1Url from '../assets/heroes/evolution_crimson_1.webp';
import evoCrimson2Url from '../assets/heroes/evolution_crimson_2.webp';
import evoCrimson3Url from '../assets/heroes/evolution_crimson_3.webp';
import evoCrimson4Url from '../assets/heroes/evolution_crimson_4.webp';
import evoLunar1Url from '../assets/heroes/evolution_lunar_1.webp';
import evoLunar2Url from '../assets/heroes/evolution_lunar_2.webp';
import evoLunar3Url from '../assets/heroes/evolution_lunar_3.webp';
import evoLunar4Url from '../assets/heroes/evolution_lunar_4.webp';
import bossWumingUrl from '../assets/bosses/char_wuming.webp';
import bossXiwangmuTrueUrl from '../assets/bosses/char_xiwangmu_true.webp';
import bossXiwangmuWorldUrl from '../assets/bosses/char_xiwangmu_world.webp';
import {
  AUTO_TITLE_ID,
  TITLES,
  isTitleUnlocked,
  resolveTitle,
  type RegionId,
  BATTLE_STATS,
  CHARGE_EXCHANGE_AMOUNT,
  CHARGE_EXCHANGE_COST,
  CHOP_CHARGE_CAP,
  CHOP_CHARGE_INTERVAL_MS,
  CODEX_AFFIX_ENTRIES,
  CODEX_ENDLESS_ENTRIES,
  CODEX_SECTIONS,
  CODEX_TOWER_ENTRIES,
  DAILY_TASKS,
  DAILY_DEW_CHARGES,
  EVOLUTION_CHOICE_REALM,
  EVOLUTION_PATHS,
  EVOLUTION_STAGE_NAMES,
  EVOLUTION_SWITCH_COST,
  GEAR_PRESET_COUNT,
  GEAR_PRESET_NAMES,
  JOURNEY_GOALS,
  JOURNEY_GROUPS,
  RUNE_RESONANCE_LABELS,
  RUNE_RESONANCE_TIER_NAMES,
  RUNE_SCHOOL_NAMES,
  RUNE_IDS,
  RUNES,
  QUALITIES,
  RING_NEED,
  RING_SKILLS,
  REALMS,
  ROOT_LEVELS,
  SLOTS,
  STASH_CAPACITY,
  TEMPER_POWER_STEP,
  TRIAL_FLOORS,
  TRIAL_BOONS,
  TRIAL_SKILLS,
  characterAttributes,
  codexSectionComplete,
  codexSectionDiscovered,
  codexSectionTotal,
  codexAffixUnlocked,
  codexEndlessUnlocked,
  codexTowerUnlocked,
  dailyTaskProgress,
  dropChanceForRing,
  clampTemperLevel,
  cultivationRequired,
  effectiveItemPower,
  effectiveItemStats,
  endlessCheckpointFloor,
  equipmentEffects,
  evolutionBonusSummary,
  evolutionPathById,
  evolutionPerStageBonusSummary,
  evolutionStageForRealm,
  formatRatePercent,
  isCodexSectionClaimed,
  isDailyTaskClaimed,
  isEvolutionStageSeen,
  isJourneyAllClaimed,
  isJourneyGoalClaimed,
  isJourneyGoalComplete,
  journeyClaimableCount,
  journeyClaimedCount,
  journeyGoalProgress,
  localDateKey,
  nextRingSkill,
  nextChopChargeMs,
  rootUpgradeCost,
  runeByItem,
  runeCounts,
  runeRefineCost,
  runeReforgeCost,
  runeResonanceBonus,
  runeResonanceTier,
  runeSchoolEffectSummary,
  nextRuneResonanceAt,
  realmDefAt,
  realmStatBonus,
  relicCodexBest,
  runeSummary,
  temperCost,
  trialBoonById,
  trialSkillById,
  totalPower,
  totalCritChance,
  unlockedRingSkills,
  type GameState,
  type Item,
  type BattleStatId,
  type CodexSectionId,
  type EvolutionPathId,
  type TrialSkillId,
  type TrialEvent,
} from '../rules';

const EVOLUTION_CODEX_ART: Record<EvolutionPathId, readonly [string, string, string, string]> = {
  verdant: [evoVerdant1Url, evoVerdant2Url, evoVerdant3Url, evoVerdant4Url],
  crimson: [evoCrimson1Url, evoCrimson2Url, evoCrimson3Url, evoCrimson4Url],
  lunar: [evoLunar1Url, evoLunar2Url, evoLunar3Url, evoLunar4Url],
};

interface PerfPayload {
  fps: number;
}

interface LatencyPayload {
  ms: number;
}

interface GearCell {
  root: HTMLDivElement;
  glyph: HTMLSpanElement;
  name: HTMLSpanElement;
  temper: HTMLSpanElement;
  lock: HTMLSpanElement;
}

type PrimaryAttr = 'attack' | 'hp' | 'defense' | 'agility';

const numberFormat = new Intl.NumberFormat('zh-CN');
const formatNumber = (value: number): string => numberFormat.format(Math.round(value));
const CN_NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const GUIDE_SEEN_KEY = 'jianmu-guide-seen-v1';

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`找不到界面元素 #${id}`);
  return element as T;
}

/**
 * 所有 DOM 界面：道行、年轮、十二器、掉落日志、调试面板、全屏“新录”。
 * Hud 只读写 DOM，不直接改游戏状态；所有指令通过 bus 发给 controller。
 */
export class Hud {
  private readonly powerEl: HTMLElement;
  private readonly essenceEl: HTMLElement;
  private readonly chopsEl: HTMLElement;
  private readonly dropsStatEl: HTMLElement;
  private readonly critStatEl: HTMLElement;
  private readonly ringCountEl: HTMLElement;
  private readonly ringRowEl: HTMLElement;
  private readonly ringChanceEl: HTMLElement;
  private readonly chargeBtnEl: HTMLButtonElement;
  private readonly chopChargesEl: HTMLElement;
  private readonly chopBtnEl: HTMLButtonElement;
  private readonly chopHintEl: HTMLElement;
  private readonly chargePanelEl: HTMLElement;
  private readonly chargePanelCountEl: HTMLElement;
  private readonly chargePanelTimerEl: HTMLElement;
  private readonly chargeRegenFillEl: HTMLElement;
  private readonly dailyDewBtnEl: HTMLButtonElement;
  private readonly buyChargeBtnEl: HTMLButtonElement;
  private readonly multiChopBtnEl: HTMLButtonElement;
  private readonly chargeTowerCountEl: HTMLElement;
  private readonly hudToastEl: HTMLElement;
  private readonly dailyBtnEl: HTMLButtonElement;
  private readonly dailySummaryEl: HTMLElement;
  private readonly dailyBadgeEl: HTMLElement;
  private readonly dailyPanelEl: HTMLElement;
  private readonly dailyTasksEl: HTMLElement;
  private readonly dailyProgressEl: HTMLElement;
  private readonly realmStripEl: HTMLElement;
  private readonly realmNameEl: HTMLElement;
  private readonly cultivationBarEl: HTMLElement;
  private readonly cultivationFillEl: HTMLElement;
  private readonly cultivationCountEl: HTMLElement;
  private readonly breakthroughBtnEl: HTMLButtonElement;
  private readonly breakthroughOverlayEl: HTMLElement;
  private readonly breakthroughRealmEl: HTMLElement;
  private readonly breakthroughTitleEl: HTMLElement;
  private readonly breakthroughRewardEl: HTMLElement;
  private readonly dropCountEl: HTMLElement;
  private readonly ringPips: HTMLElement[];
  private readonly gearGrid: HTMLElement;
  private readonly gearCells: GearCell[] = [];
  private readonly dropLog: HTMLElement;
  private readonly autoBtn: HTMLButtonElement;
  private readonly autoStateEl: HTMLElement;
  private readonly soundBtn: HTMLButtonElement;
  private readonly soundStateEl: HTMLElement;
  private readonly debugBtn: HTMLButtonElement;
  private readonly debugPanel: HTMLElement;
  private readonly fpsEl: HTMLElement;
  private readonly latencyEl: HTMLElement;
  private readonly revealEl: HTMLElement;
  private readonly revealQualityEl: HTMLElement;
  private readonly revealGlyphEl: HTMLElement;
  private readonly revealNameEl: HTMLElement;
  private readonly revealOutcomeEl: HTMLElement;
  private readonly revealPowerEl: HTMLElement;
  private readonly rootBlockEl: HTMLElement;
  private readonly rootNameEl: HTMLElement;
  private readonly rootCapEl: HTMLElement;
  private readonly rootSubEl: HTMLElement;
  private readonly rootSkillEl: HTMLElement;
  private readonly rootCostEl: HTMLElement;
  private readonly rootUpgradeBtn: HTMLButtonElement;
  private readonly gearDetailEl: HTMLElement;
  private readonly detailGlyphEl: HTMLElement;
  private readonly detailNameEl: HTMLElement;
  private readonly detailMetaEl: HTMLElement;
  private readonly detailPowerEl: HTMLElement;
  private readonly detailRuneGlyphEl: HTMLElement;
  private readonly detailRuneNameEl: HTMLElement;
  private readonly detailRuneDescEl: HTMLElement;
  private readonly detailRuneCostEl: HTMLElement;
  private readonly detailRuneBtn: HTMLButtonElement;
  private readonly detailLockBtn: HTMLButtonElement;
  private readonly detailReforgeCostEl: HTMLElement;
  private readonly detailReforgeOptionsEl: HTMLElement;
  private readonly detailResonanceHintEl: HTMLElement;
  private readonly resonanceGridEl: HTMLElement;
  private readonly detailTemperLevelEl: HTMLElement;
  private readonly detailTemperBonusEl: HTMLElement;
  private readonly detailTemperCostEl: HTMLElement;
  private readonly detailTemperBtn: HTMLButtonElement;
  private readonly primaryStatEls: Record<PrimaryAttr, HTMLElement>;
  private readonly battleStatEls: Record<BattleStatId, HTMLElement>;
  private readonly detailPrimaryEls: Record<PrimaryAttr, HTMLElement>;
  private readonly detailBattleEl: HTMLElement;
  private readonly characterPanelEl: HTMLElement;
  private readonly sheetPowerEl: HTMLElement;
  private readonly sheetPrimaryEls: Record<PrimaryAttr, HTMLElement>;
  private readonly trialPanelEl: HTMLElement;
  private readonly dropChoiceEl: HTMLElement;
  private readonly dropChoiceQualityEl: HTMLElement;
  private readonly dropChoiceNameEl: HTMLElement;
  private readonly dropChoiceDeltaEl: HTMLElement;
  private readonly dropChoiceGlyphEl: HTMLElement;
  private readonly dropChoiceSubEl: HTMLElement;
  private readonly dropChoiceStatsEl: HTMLElement;
  private readonly dropChoiceRuneEl: HTMLElement;
  private readonly dropChoiceSchoolEl: HTMLElement;
  private readonly dropChoiceCurrentEl: HTMLElement;
  private readonly dropChoiceDismantleBtn: HTMLButtonElement;
  private readonly dropChoiceEssenceEl: HTMLElement;
  private readonly dropChoiceEquipBtn: HTMLButtonElement;
  private readonly dropChoiceEquipLabelEl: HTMLElement;
  private readonly trialBoonsEl: HTMLElement;
  private readonly trialBoonOverlayEl: HTMLElement;
  private readonly trialBoonOptionsEl: HTMLElement;
  private readonly trialPrepOverlayEl: HTMLElement;
  private readonly trialPrepOptionsEl: HTMLElement;
  private readonly trialPrepSubEl: HTMLElement;
  private readonly trialPrepKickerEl: HTMLElement;
  private readonly stashBtnEl: HTMLButtonElement;
  private readonly stashCountEl: HTMLElement;
  private readonly stashPanelEl: HTMLElement;
  private readonly stashListEl: HTMLElement;
  private readonly stashEmptyEl: HTMLElement;
  private readonly stashCapacityEl: HTMLElement;
  private readonly stashDetailTextEl: HTMLElement;
  private readonly stashDismantleBtn: HTMLButtonElement;
  private readonly stashEquipBtn: HTMLButtonElement;
  private readonly presetListEl: HTMLElement;
  private readonly dropChoiceStashEl: HTMLElement;
  private readonly honorTitleEl: HTMLElement;
  private readonly guidePanelEl: HTMLElement;
  private readonly guideBtnEl: HTMLButtonElement;
  private readonly guideAdviceEl: HTMLElement;
  private readonly coachTipEl: HTMLElement;
  private readonly journeyBtnEl: HTMLButtonElement;
  private readonly journeyBadgeEl: HTMLElement;
  private readonly journeyPanelEl: HTMLElement;
  private readonly journeyGroupsEl: HTMLElement;
  private readonly journeyCompleteEl: HTMLElement;
  private readonly journeyTotalEl: HTMLElement;
  private readonly journeyTotal2El: HTMLElement;
  private readonly journeyClaimedEl: HTMLElement;
  private readonly journeyProgressFillEl: HTMLElement;
  private readonly journeySealEl: HTMLElement;
  private readonly journeyKickerEl: HTMLElement;
  private readonly journeyTitleEl: HTMLElement;
  private readonly journeyGoalsViewEl: HTMLElement;
  private readonly codexViewEl: HTMLElement;
  private readonly codexLightboxEl: HTMLElement;
  private readonly codexLightboxImgEl: HTMLImageElement;
  private readonly codexLightboxTitleEl: HTMLElement;
  private readonly codexLightboxDescEl: HTMLElement;
  private readonly evolutionBtnEl: HTMLButtonElement;
  private readonly evolutionBadgeEl: HTMLElement;
  private readonly evolutionPanelEl: HTMLElement;
  private readonly evolutionPathsEl: HTMLElement;
  private readonly evolutionCurrentEl: HTMLElement;
  private readonly titlePanelEl: HTMLElement;
  private readonly titleListEl: HTMLElement;
  private readonly regionBtnEl: HTMLButtonElement;
  private readonly regionBadgeEl: HTMLElement;
  private readonly regionPanelEl: HTMLElement;
  private readonly regionTabsEl: HTMLElement;
  private readonly regionSummaryEl: HTMLElement;
  private readonly regionStagesEl: HTMLElement;
  private readonly regionPendingEl: HTMLElement;
  private readonly slotPickerEl: HTMLElement;
  private readonly slotPickerOptionsEl: HTMLElement;
  private readonly enemyPortraitEl: HTMLImageElement;
  private readonly enemyShieldEl: HTMLElement;
  private readonly enemyShieldValueEl: HTMLElement;

  private shownPower = 0;
  private powerRaf = 0;
  private revealOpen = false;
  private revealTimer = 0;
  private selectedSlot: number | null = null;
  private selectedStashIndex: number | null = null;
  private activeJourneyView: 'goals' | 'codex' = 'goals';
  private activeRegionId: RegionId = 'dahuang';
  private activeCodexSection: CodexSectionId = 'evolution';
  private currentState: GameState | null = null;
  private activeTrial: TrialStartedPayload | null = null;
  private activeTrialPrep: TrialPreparedPayload | null = null;
  private trialPrepSelection: TrialSkillId = 'sunder';
  private trialTimer = 0;
  private trialEventIndex = 0;
  private trialPlaybackDone = false;
  private trialEventDelay = 420;
  private trialSkillTriggers = 0;
  private hudToastTimer = 0;
  private breakthroughTimer = 0;

  constructor() {
    this.powerEl = byId('power');
    this.essenceEl = byId('essence');
    this.chopsEl = byId('chops');
    this.dropsStatEl = byId('drops-stat');
    this.critStatEl = byId('crit-stat');
    this.ringCountEl = byId('ring-count');
    this.ringRowEl = byId('ring-row');
    this.ringChanceEl = byId('ring-chance');
    this.chargeBtnEl = byId<HTMLButtonElement>('charges-btn');
    this.chopChargesEl = byId('chop-charges');
    this.chopBtnEl = byId<HTMLButtonElement>('chop-btn');
    this.chopHintEl = byId('chop-btn').querySelector<HTMLElement>('.chop-hint') ?? byId('chop-btn');
    this.chargePanelEl = byId('charge-panel');
    this.chargePanelCountEl = byId('charge-panel-count');
    this.chargePanelTimerEl = byId('charge-panel-timer');
    this.chargeRegenFillEl = byId('charge-regen-fill');
    this.dailyDewBtnEl = byId<HTMLButtonElement>('daily-dew-btn');
    this.buyChargeBtnEl = byId<HTMLButtonElement>('buy-charge-btn');
    this.multiChopBtnEl = byId<HTMLButtonElement>('multi-chop-btn');
    this.chargeTowerCountEl = byId('charge-tower-count');
    this.hudToastEl = byId('hud-toast');
    this.dailyBtnEl = byId<HTMLButtonElement>('daily-btn');
    this.dailySummaryEl = byId('daily-summary');
    this.dailyBadgeEl = byId('daily-badge');
    this.dailyPanelEl = byId('daily-panel');
    this.dailyTasksEl = byId('daily-tasks');
    this.dailyProgressEl = byId('daily-progress');
    this.honorTitleEl = byId('honor-title');
    this.guidePanelEl = byId('guide-panel');
    this.guideBtnEl = byId<HTMLButtonElement>('guide-btn');
    this.guideAdviceEl = byId('guide-advice');
    this.coachTipEl = byId('coach-tip');
    this.journeyBtnEl = byId<HTMLButtonElement>('journey-btn');
    this.journeyBadgeEl = byId('journey-badge');
    this.journeyPanelEl = byId('journey-panel');
    this.journeyGroupsEl = byId('journey-groups');
    this.journeyCompleteEl = byId('journey-complete');
    this.journeyTotalEl = byId('journey-total');
    this.journeyTotal2El = byId('journey-total-2');
    this.journeyClaimedEl = byId('journey-claimed');
    this.journeyProgressFillEl = byId('journey-progress-fill');
    this.journeySealEl = byId('journey-seal');
    this.journeyKickerEl = byId('journey-kicker');
    this.journeyTitleEl = byId('journey-title');
    this.journeyGoalsViewEl = byId('journey-goals-view');
    this.codexViewEl = byId('codex-view');
    this.codexLightboxEl = byId('codex-lightbox');
    this.codexLightboxImgEl = byId<HTMLImageElement>('codex-lightbox-img');
    this.codexLightboxTitleEl = byId('codex-lightbox-title');
    this.codexLightboxDescEl = byId('codex-lightbox-desc');
    this.evolutionBtnEl = byId<HTMLButtonElement>('evolution-btn');
    this.evolutionBadgeEl = byId('evolution-badge');
    this.evolutionPanelEl = byId('evolution-panel');
    this.evolutionPathsEl = byId('evolution-paths');
    this.evolutionCurrentEl = byId('evolution-current');
    this.titlePanelEl = byId('title-panel');
    this.titleListEl = byId('title-list');
    this.regionBtnEl = byId<HTMLButtonElement>('region-btn');
    this.regionBadgeEl = byId('region-badge');
    this.regionPanelEl = byId('region-panel');
    this.regionTabsEl = byId('region-tabs');
    this.regionSummaryEl = byId('region-summary');
    this.regionStagesEl = byId('region-stages');
    this.regionPendingEl = byId('region-pending');
    this.slotPickerEl = byId('slot-picker');
    this.slotPickerOptionsEl = byId('slot-picker-options');
    this.enemyPortraitEl = byId<HTMLImageElement>('trial-enemy-portrait');
    this.enemyShieldEl = byId('trial-enemy-shield');
    this.enemyShieldValueEl = byId('trial-enemy-shield-value');
    this.realmStripEl = byId('realm-strip');
    this.realmNameEl = byId('realm-name');
    this.cultivationBarEl = this.realmStripEl.querySelector<HTMLElement>('.cultivation-bar') ?? this.realmStripEl;
    this.cultivationFillEl = byId('cultivation-fill');
    this.cultivationCountEl = byId('cultivation-count');
    this.breakthroughBtnEl = byId<HTMLButtonElement>('breakthrough-btn');
    this.breakthroughOverlayEl = byId('breakthrough-overlay');
    this.breakthroughRealmEl = byId('breakthrough-realm');
    this.breakthroughTitleEl = byId('breakthrough-title');
    this.breakthroughRewardEl = byId('breakthrough-reward');
    this.dropCountEl = byId('drop-count');
    this.gearGrid = byId('gear-grid');
    this.dropLog = byId('drop-log');
    this.autoBtn = byId<HTMLButtonElement>('auto-btn');
    this.autoStateEl = byId('auto-state');
    this.soundBtn = byId<HTMLButtonElement>('sound-btn');
    this.soundStateEl = byId('sound-state');
    this.debugBtn = byId<HTMLButtonElement>('debug-btn');
    this.debugPanel = byId('debug-panel');
    this.fpsEl = byId('fps');
    this.latencyEl = byId('latency');
    this.revealEl = byId('reveal');
    this.revealQualityEl = byId('reveal-quality');
    this.revealGlyphEl = byId('reveal-glyph');
    this.revealNameEl = byId('reveal-name');
    this.revealOutcomeEl = byId('reveal-outcome');
    this.revealPowerEl = byId('reveal-power');
    this.rootBlockEl = byId('root-block');
    this.rootNameEl = byId('root-name');
    this.rootCapEl = byId('root-cap');
    this.rootSubEl = byId('root-sub');
    this.rootSkillEl = byId('root-skill');
    this.rootCostEl = byId('root-cost');
    this.rootUpgradeBtn = byId<HTMLButtonElement>('root-upgrade-btn');
    this.gearDetailEl = byId('gear-detail');
    this.detailGlyphEl = byId('detail-glyph');
    this.detailNameEl = byId('detail-name');
    this.detailMetaEl = byId('detail-meta');
    this.detailPowerEl = byId('detail-power');
    this.detailRuneGlyphEl = byId('detail-rune-glyph');
    this.detailRuneNameEl = byId('detail-rune-name');
    this.detailRuneDescEl = byId('detail-rune-desc');
    this.detailRuneCostEl = byId('detail-rune-cost');
    this.detailRuneBtn = byId<HTMLButtonElement>('detail-rune-btn');
    this.detailLockBtn = byId<HTMLButtonElement>('detail-lock-btn');
    this.detailReforgeCostEl = byId('detail-reforge-cost');
    this.detailReforgeOptionsEl = byId('detail-reforge-options');
    this.detailResonanceHintEl = byId('detail-resonance-hint');
    this.resonanceGridEl = byId('resonance-grid');
    this.detailTemperLevelEl = byId('detail-temper-level');
    this.detailTemperBonusEl = byId('detail-temper-bonus');
    this.detailTemperCostEl = byId('detail-temper-cost');
    this.detailTemperBtn = byId<HTMLButtonElement>('detail-temper-btn');
    this.primaryStatEls = {
      attack: byId('stat-attack'),
      hp: byId('stat-hp'),
      defense: byId('stat-defense'),
      agility: byId('stat-agility'),
    };
    this.battleStatEls = {
      combo: byId('stat-combo'),
      crit: this.critStatEl,
      stun: byId('stat-stun'),
      dodge: byId('stat-dodge'),
      lifesteal: byId('stat-lifesteal'),
      counter: byId('stat-counter'),
    };
    this.detailPrimaryEls = {
      attack: byId('detail-attack'),
      hp: byId('detail-hp'),
      defense: byId('detail-defense'),
      agility: byId('detail-agility'),
    };
    this.detailBattleEl = byId('detail-battle');
    this.characterPanelEl = byId('character-panel');
    this.sheetPowerEl = byId('sheet-power');
    this.sheetPrimaryEls = {
      attack: byId('sheet-attack'),
      hp: byId('sheet-hp'),
      defense: byId('sheet-defense'),
      agility: byId('sheet-agility'),
    };
    this.trialPanelEl = byId('trial-panel');
    this.dropChoiceEl = byId('drop-choice');
    this.dropChoiceQualityEl = byId('drop-choice-quality');
    this.dropChoiceNameEl = byId('drop-choice-name');
    this.dropChoiceDeltaEl = byId('drop-choice-delta');
    this.dropChoiceGlyphEl = byId('drop-choice-glyph');
    this.dropChoiceSubEl = byId('drop-choice-sub');
    this.dropChoiceStatsEl = byId('drop-choice-stats');
    this.dropChoiceRuneEl = byId('drop-choice-rune');
    this.dropChoiceSchoolEl = byId('drop-choice-school');
    this.dropChoiceStashEl = byId('drop-choice-stash');
    this.dropChoiceCurrentEl = byId('drop-choice-current');
    this.dropChoiceDismantleBtn = byId<HTMLButtonElement>('drop-choice-dismantle');
    this.dropChoiceEssenceEl = byId('drop-choice-essence');
    this.dropChoiceEquipBtn = byId<HTMLButtonElement>('drop-choice-equip');
    this.dropChoiceEquipLabelEl = byId('drop-choice-equip-label');
    this.trialBoonsEl = byId('trial-boons');
    this.trialBoonOverlayEl = byId('trial-boon-overlay');
    this.trialBoonOptionsEl = byId('trial-boon-options');
    this.trialPrepOverlayEl = byId('trial-prep-overlay');
    this.trialPrepOptionsEl = byId('trial-prep-options');
    this.trialPrepSubEl = byId('trial-prep-sub');
    this.trialPrepKickerEl = byId('trial-prep-kicker');
    this.stashBtnEl = byId<HTMLButtonElement>('stash-btn');
    this.stashCountEl = byId('stash-count');
    this.stashPanelEl = byId('stash-panel');
    this.stashListEl = byId('stash-list');
    this.stashEmptyEl = byId('stash-empty');
    this.stashCapacityEl = byId('stash-capacity');
    this.stashDetailTextEl = byId('stash-detail-text');
    this.stashDismantleBtn = byId<HTMLButtonElement>('stash-dismantle-btn');
    this.stashEquipBtn = byId<HTMLButtonElement>('stash-equip-btn');
    this.presetListEl = byId('preset-list');

    const pipsEl = byId('ring-pips');
    this.ringPips = Array.from(pipsEl.querySelectorAll('i'));
    byId('ring-total').textContent = String(RING_NEED);

    this.buildGearGrid();
    this.bindEvents();
    this.clearLog();
    this.maybeOpenGuideOnFirstRun();
  }

  private buildGearGrid(): void {
    for (let i = 0; i < SLOTS.length; i += 1) {
      const root = document.createElement('div');
      root.className = 'gear-cell';
      root.dataset.slot = String(i);
      root.title = `${SLOTS[i].label}：未得`;

      const glyph = document.createElement('span');
      glyph.className = 'gear-glyph';
      glyph.textContent = SLOTS[i].glyph;

      const name = document.createElement('span');
      name.className = 'gear-name';
      name.textContent = '未得';

      const temper = document.createElement('span');
      temper.className = 'gear-temper';

      const lock = document.createElement('span');
      lock.className = 'gear-lock';

      root.append(glyph, name, temper, lock);
      this.gearGrid.append(root);
      this.gearCells.push({ root, glyph, name, temper, lock });
    }
  }

  private bindEvents(): void {
    byId<HTMLButtonElement>('chop-btn').addEventListener('click', () => {
      audio.unlock();
      this.tap();
      bus.emit(EVENTS.chop, 'manual');
    });
    this.guideBtnEl.addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.openGuidePanel();
    });
    this.honorTitleEl.addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.openTitlePanel();
    });
    byId('title-close').addEventListener('click', () => this.closeTitlePanel());
    this.titlePanelEl.addEventListener('click', (event) => {
      if (event.target === this.titlePanelEl) this.closeTitlePanel();
    });
    this.titleListEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-title]');
      if (!button || button.disabled || !button.dataset.title) return;
      audio.unlock();
      bus.emit(EVENTS.uiSetTitle, button.dataset.title);
    });
    this.regionBtnEl.addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.openRegionPanel();
    });
    byId('region-close').addEventListener('click', () => this.closeRegionPanel());
    this.regionPanelEl.addEventListener('click', (event) => {
      if (event.target === this.regionPanelEl) this.closeRegionPanel();
    });
    this.regionTabsEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-region]');
      if (!button || !button.dataset.region) return;
      audio.unlock();
      this.tap();
      this.activeRegionId = button.dataset.region as RegionId;
      if (this.currentState) this.renderRegionPanel(this.currentState);
    });
    this.regionStagesEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-stage]');
      if (!button || button.disabled || !button.dataset.stage) return;
      audio.unlock();
      this.closeRegionPanel();
      bus.emit(EVENTS.uiStartRegionStage, button.dataset.stage);
    });
    this.regionPendingEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-claim]');
      if (!button) return;
      audio.unlock();
      this.tap();
      this.openSlotPicker();
    });
    byId('slot-picker-close').addEventListener('click', () => this.closeSlotPicker());
    this.slotPickerEl.addEventListener('click', (event) => {
      if (event.target === this.slotPickerEl) this.closeSlotPicker();
    });
    this.slotPickerOptionsEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-slot]');
      if (!button || button.disabled || !button.dataset.slot) return;
      audio.unlock();
      const slotId = Number(button.dataset.slot);
      if (!Number.isInteger(slotId)) return;
      this.closeSlotPicker();
      bus.emit(EVENTS.uiPickRegionSlot, slotId);
    });
    byId('guide-close').addEventListener('click', () => this.closeGuidePanel());
    byId('guide-cta').addEventListener('click', () => this.closeGuidePanel());
    this.guidePanelEl.addEventListener('click', (event) => {
      if (event.target === this.guidePanelEl) this.closeGuidePanel();
    });
    this.journeyBtnEl.addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.openJourneyPanel();
    });
    byId('journey-close').addEventListener('click', () => this.closeJourneyPanel());
    this.journeyPanelEl.addEventListener('click', (event) => {
      if (event.target === this.journeyPanelEl) this.closeJourneyPanel();
    });
    this.journeyGroupsEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button.journey-claim');
      if (!button || button.disabled) return;
      const goalIndex = Number(button.dataset.journey);
      if (!Number.isInteger(goalIndex)) return;
      audio.unlock();
      bus.emit(EVENTS.uiClaimJourneyGoal, goalIndex);
    });
    byId('journey-tab-goals').addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.setJourneyView('goals');
    });
    byId('journey-tab-codex').addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.setJourneyView('codex');
    });
    this.codexViewEl.addEventListener('click', this.onCodexViewClick);
    byId('codex-lightbox-close').addEventListener('click', () => this.closeCodexLightbox());
    this.codexLightboxEl.addEventListener('click', (event) => {
      if (event.target === this.codexLightboxEl) this.closeCodexLightbox();
    });
    this.evolutionBtnEl.addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.openEvolutionPanel();
    });
    byId('evolution-close').addEventListener('click', () => this.closeEvolutionPanel());
    this.evolutionPanelEl.addEventListener('click', (event) => {
      if (event.target === this.evolutionPanelEl) this.closeEvolutionPanel();
    });
    this.evolutionPathsEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button.evolution-choose');
      if (!button || button.disabled || !button.dataset.path) return;
      audio.unlock();
      bus.emit(EVENTS.uiChooseEvolution, button.dataset.path);
    });
    this.chargeBtnEl.addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.openChargePanel();
    });
    this.dailyBtnEl.addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.openDailyPanel();
    });
    this.breakthroughBtnEl.addEventListener('click', () => {
      if (this.breakthroughBtnEl.disabled) return;
      audio.unlock();
      this.tap();
      bus.emit(EVENTS.uiBreakthrough);
      this.breakthroughBtnEl.blur();
    });
    byId('daily-close').addEventListener('click', () => {
      this.tap();
      this.closeDailyPanel();
    });
    this.dailyPanelEl.addEventListener('click', (event) => {
      if (event.target === this.dailyPanelEl) this.closeDailyPanel();
    });
    this.dailyTasksEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button.daily-claim');
      if (!button || button.disabled) return;
      const taskId = Number(button.dataset.task);
      if (!Number.isInteger(taskId)) return;
      audio.unlock();
      bus.emit(EVENTS.uiClaimDailyTask, taskId);
    });
    this.stashBtnEl.addEventListener('click', () => {
      audio.unlock();
      this.tap();
      this.openStashPanel();
    });
    byId('stash-close').addEventListener('click', () => {
      this.tap();
      this.closeStashPanel();
    });
    this.stashPanelEl.addEventListener('click', (event) => {
      if (event.target === this.stashPanelEl) this.closeStashPanel();
    });
    this.presetListEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('.preset-action');
      if (!button || button.disabled) return;
      const index = Number(button.dataset.preset);
      if (!Number.isInteger(index)) return;
      audio.unlock();
      this.tap();
      if (button.dataset.presetAction === 'apply') bus.emit(EVENTS.uiApplyGearPreset, index);
      else bus.emit(EVENTS.uiSaveGearPreset, index);
    });
    this.stashListEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('.stash-item');
      if (!button) return;
      const index = Number(button.dataset.stashIndex);
      if (!Number.isInteger(index)) return;
      this.tap();
      this.selectedStashIndex = index;
      this.renderStashPanel();
    });
    this.stashEquipBtn.addEventListener('click', () => {
      if (this.stashEquipBtn.disabled || this.selectedStashIndex === null) return;
      audio.unlock();
      this.tap();
      bus.emit(EVENTS.uiStashEquip, this.selectedStashIndex);
    });
    this.stashDismantleBtn.addEventListener('click', () => {
      if (this.stashDismantleBtn.disabled || this.selectedStashIndex === null) return;
      audio.unlock();
      this.tap();
      bus.emit(EVENTS.uiStashDismantle, this.selectedStashIndex);
    });
    byId('charge-close').addEventListener('click', () => {
      this.tap();
      this.closeChargePanel();
    });
    this.chargePanelEl.addEventListener('click', (event) => {
      if (event.target === this.chargePanelEl) this.closeChargePanel();
    });
    this.dailyDewBtnEl.addEventListener('click', () => {
      if (this.dailyDewBtnEl.disabled) return;
      audio.unlock();
      bus.emit(EVENTS.uiClaimDailyDew);
    });
    this.buyChargeBtnEl.addEventListener('click', () => {
      if (this.buyChargeBtnEl.disabled) return;
      audio.unlock();
      bus.emit(EVENTS.uiBuyChopCharges);
    });
    this.multiChopBtnEl.addEventListener('click', () => {
      if (this.multiChopBtnEl.disabled) return;
      audio.unlock();
      this.tap();
      bus.emit(EVENTS.uiMultiChop, 5);
      this.closeChargePanel();
      this.multiChopBtnEl.blur();
    });

    this.autoBtn.addEventListener('click', () => {
      audio.unlock();
      bus.emit(EVENTS.uiAutoToggle);
      this.autoBtn.blur();
    });

    this.soundBtn.addEventListener('click', () => {
      bus.emit(EVENTS.uiSoundToggle);
      audio.unlock();
      this.soundBtn.blur();
    });

    this.debugBtn.addEventListener('click', () => {
      this.tap();
      this.toggleDebug();
    });

    for (const button of this.debugPanel.querySelectorAll<HTMLButtonElement>('button[data-force]')) {
      button.addEventListener('click', () => {
        this.tap();
        const value = Number(button.dataset.force);
        if (Number.isInteger(value)) bus.emit(EVENTS.uiForceDrop, value);
        button.blur();
      });
    }

    byId<HTMLButtonElement>('reset-btn').addEventListener('click', () => {
      if (!window.confirm('确定重置进度？十二器、道行、灵髓、建木根脉都会清空。')) return;
      bus.emit(EVENTS.uiReset);
    });

    this.rootUpgradeBtn.addEventListener('click', () => {
      this.tap();
      bus.emit(EVENTS.uiUpgradeRoot);
      this.rootUpgradeBtn.blur();
    });

    this.gearGrid.addEventListener('click', this.onGearGridClick);
    byId('gear-detail-close').addEventListener('click', () => {
      this.tap();
      this.closeGearDetail();
    });
    this.gearDetailEl.addEventListener('click', (event) => {
      if (event.target === this.gearDetailEl) this.closeGearDetail();
    });
    this.detailTemperBtn.addEventListener('click', () => {
      if (this.selectedSlot === null) return;
      this.tap();
      bus.emit(EVENTS.uiTemperSlot, this.selectedSlot);
    });
    this.detailRuneBtn.addEventListener('click', () => {
      if (this.selectedSlot === null) return;
      this.tap();
      bus.emit(EVENTS.uiRefineRune, this.selectedSlot);
    });
    this.detailLockBtn.addEventListener('click', () => {
      if (this.selectedSlot === null) return;
      this.tap();
      bus.emit(EVENTS.uiToggleRuneLock, this.selectedSlot);
    });
    this.detailReforgeOptionsEl.addEventListener('click', (event) => {
      if (this.selectedSlot === null || !(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-rune]');
      if (!button || button.disabled || !button.dataset.rune) return;
      this.tap();
      bus.emit(EVENTS.uiReforgeRune, { slotId: this.selectedSlot, rune: button.dataset.rune });
    });

    byId('attr-btn').addEventListener('click', () => {
      this.tap();
      this.openCharacterPanel();
    });
    byId('attr-cards').addEventListener('click', () => {
      this.tap();
      this.openCharacterPanel();
    });
    byId('character-close').addEventListener('click', () => this.closeCharacterPanel());
    this.characterPanelEl.addEventListener('click', (event) => {
      if (event.target === this.characterPanelEl) this.closeCharacterPanel();
    });

    byId('trial-btn').addEventListener('click', () => {
      this.tap();
      this.closeGearDetail();
      this.closeCharacterPanel();
      this.closeJourneyPanel();
      this.closeEvolutionPanel();
      bus.emit(EVENTS.uiStartTrial);
    });
    byId('trial-close').addEventListener('click', () => this.closeTrialPanel());
    byId('trial-skip').addEventListener('click', () => {
      this.tap();
      this.skipTrialPlayback();
    });
    byId('trial-done').addEventListener('click', () => {
      this.tap();
      this.closeTrialPanel();
    });
    byId('trial-retry').addEventListener('click', () => {
      this.tap();
      this.retryTrial();
    });
    byId('trial-next').addEventListener('click', () => {
      this.tap();
      this.nextTrial();
    });
    byId('trial-endless').addEventListener('click', () => {
      this.tap();
      this.closeTrialPanel();
      bus.emit(EVENTS.uiStartTrial);
    });
    this.trialBoonOptionsEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-boon]');
      if (!button || button.disabled) return;
      for (const option of this.trialBoonOptionsEl.querySelectorAll<HTMLButtonElement>('button[data-boon]')) {
        option.disabled = true;
      }
      this.tap();
      bus.emit(EVENTS.uiChooseTrialBoon, button.dataset.boon);
    });
    this.trialPrepOptionsEl.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button.trial-skill');
      if (!button || button.disabled || !button.dataset.skill) return;
      if (!trialSkillById(button.dataset.skill)) return;
      this.tap();
      this.trialPrepSelection = button.dataset.skill as TrialSkillId;
      this.renderTrialSkillOptions();
    });
    byId<HTMLButtonElement>('trial-prep-start').addEventListener('click', () => {
      if (!this.activeTrialPrep) return;
      const start = byId<HTMLButtonElement>('trial-prep-start');
      if (start.disabled) return;
      this.tap();
      start.disabled = true;
      bus.emit(EVENTS.uiBeginTrial, this.trialPrepSelection);
    });
    byId<HTMLButtonElement>('trial-prep-cancel').addEventListener('click', () => {
      if (!this.activeTrialPrep) return;
      this.tap();
      this.closeTrialPanel();
    });
    this.trialPanelEl.addEventListener('click', (event) => {
      if (event.target === this.trialPanelEl) this.closeTrialPanel();
    });
    this.dropChoiceDismantleBtn.addEventListener('click', () => {
      this.tap();
      bus.emit(EVENTS.uiDropChoice, 'dismantle');
    });
    this.dropChoiceEquipBtn.addEventListener('click', () => {
      if (this.dropChoiceEquipBtn.disabled) return;
      this.tap();
      bus.emit(EVENTS.uiDropChoice, 'equip');
    });

    this.revealEl.addEventListener('click', () => {
      this.closeReveal();
    });

    window.addEventListener('pointerdown', this.unlockAudioOnce, { capture: true, once: true });
    window.addEventListener('keydown', this.unlockAudioOnce, { capture: true, once: true });
    window.addEventListener('keydown', this.onKeyDown);

    bus.on(EVENTS.chopResult, this.onChopResult);
    bus.on(EVENTS.chopBlocked, this.onChopBlocked);
    bus.on(EVENTS.chargeTick, this.onChargeTick);
    bus.on(EVENTS.toast, this.onToast);
    bus.on(EVENTS.stateSync, this.onStateSync);
    bus.on(EVENTS.reveal, this.onReveal);
    bus.on(EVENTS.rootUpgraded, this.onRootUpgraded);
    bus.on(EVENTS.breakthrough, this.onBreakthrough);
    bus.on(EVENTS.equipTempered, this.onEquipTempered);
    bus.on(EVENTS.equipRuneRefined, this.onRuneRefined);
    bus.on(EVENTS.equipRuneReforged, this.onRuneReforged);
    bus.on(EVENTS.equipLockToggled, this.onLockToggled);
    bus.on(EVENTS.trialStarted, this.onTrialStarted);
    bus.on(EVENTS.trialPrepared, this.onTrialPrepared);
    bus.on(EVENTS.dropChoice, this.onDropChoice);
    bus.on(EVENTS.dropResolved, this.onDropResolved);
    bus.on(EVENTS.perf, this.onPerf);
    bus.on(EVENTS.latency, this.onLatency);
  }

  private unlockAudioOnce = (): void => {
    audio.unlock();
  };

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!this.codexLightboxEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeCodexLightbox();
      return;
    }
    if (!this.guidePanelEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeGuidePanel();
      return;
    }
    if (!this.evolutionPanelEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeEvolutionPanel();
      return;
    }
    if (!this.journeyPanelEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeJourneyPanel();
      return;
    }
    if (!this.slotPickerEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeSlotPicker();
      return;
    }
    if (!this.titlePanelEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeTitlePanel();
      return;
    }
    if (!this.regionPanelEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeRegionPanel();
      return;
    }
    if (!this.dropChoiceEl.hidden) {
      if (event.key === 'F1' || event.key === 'Escape') event.preventDefault();
      return;
    }
    if (!this.chargePanelEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeChargePanel();
      return;
    }
    if (!this.dailyPanelEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeDailyPanel();
      return;
    }
    if (!this.stashPanelEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      if (event.key === 'Escape') this.closeStashPanel();
      return;
    }
    if (!this.breakthroughOverlayEl.hidden) {
      if (event.key === 'Escape' || event.key === 'F1') event.preventDefault();
      return;
    }
    if (event.key === 'F1') {
      event.preventDefault();
      if (this.revealOpen || !this.trialPanelEl.hidden) return;
      this.tap();
      this.toggleDebug();
      return;
    }
    if (event.key === 'Escape') {
      if (this.revealOpen) {
        event.preventDefault();
        this.closeReveal();
      } else if (!this.trialPanelEl.hidden) {
        event.preventDefault();
        if (!this.trialPlaybackDone) this.skipTrialPlayback();
        else this.closeTrialPanel();
      } else if (!this.characterPanelEl.hidden) {
        event.preventDefault();
        this.closeCharacterPanel();
      } else if (!this.gearDetailEl.hidden) {
        event.preventDefault();
        this.closeGearDetail();
      }
    }
  };

  private tap(): void {
    audio.unlock();
    audio.playClick();
  }

  /** 关闭浮层后释放焦点，避免随后的空格重新激活刚关闭面板的入口按钮。 */
  private releaseFocus(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  }

  private onChopBlocked = (payload: unknown): void => {
    const source = typeof payload === 'object' && payload !== null ? (payload as { source?: unknown }).source : null;
    if (source === 'auto') return;
    this.showToast('桃露不足 · 点上方「桃」查看回气与获取途径', 'warn');
    this.chargeBtnEl.classList.remove('bump');
    void this.chargeBtnEl.offsetWidth;
    this.chargeBtnEl.classList.add('bump');
  };

  private onChargeTick = (): void => {
    this.updateChargeTempo();
  };

  private onToast = (payload: unknown): void => {
    if (typeof payload !== 'object' || payload === null) return;
    const { text, tone } = payload as { text?: unknown; tone?: unknown };
    if (typeof text === 'string') this.showToast(text, tone === 'warn' ? 'warn' : 'reward');
  };

  private showToast(text: string, tone: 'reward' | 'warn' = 'reward'): void {
    window.clearTimeout(this.hudToastTimer);
    this.hudToastEl.textContent = text;
    this.hudToastEl.classList.toggle('is-warn', tone === 'warn');
    this.hudToastEl.hidden = false;
    this.hudToastEl.style.animation = 'none';
    void this.hudToastEl.offsetWidth;
    this.hudToastEl.style.animation = '';
    this.hudToastTimer = window.setTimeout(() => {
      this.hudToastEl.hidden = true;
    }, 2400);
  }

  private openChargePanel(): void {
    this.closeGearDetail();
    this.closeCharacterPanel();
    this.closeStashPanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    this.renderChargePanel();
    this.chargePanelEl.hidden = false;
  }

  private closeChargePanel(): void {
    this.chargePanelEl.hidden = true;
    this.releaseFocus();
  }

  private renderChargePanel(): void {
    const state = this.currentState;
    if (!state) return;
    const today = localDateKey();
    const claimed = state.dailyDewDate === today;
    const room = CHOP_CHARGE_CAP - state.chopCharges;
    this.chargePanelCountEl.textContent = formatNumber(state.chopCharges);
    this.chargeTowerCountEl.textContent = String(state.towerCleared);
    this.dailyDewBtnEl.disabled = claimed || room <= 0;
    this.dailyDewBtnEl.textContent = claimed ? '今日已领' : room <= 0 ? '桃露已满' : `领取 +${Math.min(DAILY_DEW_CHARGES, room)}`;
    this.dailyDewBtnEl.title = claimed
      ? '今日晨露已经领取，明日再来'
      : room <= 0 ? '桃露已满，先砍几刀再来领取' : '每日可领一次；接近上限时按剩余空位折算';
    this.buyChargeBtnEl.disabled = room < CHARGE_EXCHANGE_AMOUNT || state.essence < CHARGE_EXCHANGE_COST;
    this.buyChargeBtnEl.textContent = room < CHARGE_EXCHANGE_AMOUNT
      ? '桃露将满'
      : state.essence < CHARGE_EXCHANGE_COST ? `灵髓不足 ${CHARGE_EXCHANGE_COST}` : `纳灵 +${CHARGE_EXCHANGE_AMOUNT}`;
    this.buyChargeBtnEl.title = `消耗 ${CHARGE_EXCHANGE_COST} 灵髓换 ${CHARGE_EXCHANGE_AMOUNT} 次砍树机会`;
    const multiCount = Math.min(5, Math.max(0, state.chopCharges));
    this.multiChopBtnEl.disabled = multiCount <= 0 || state.autoChop;
    this.multiChopBtnEl.textContent = multiCount > 0 ? (state.autoChop ? '自动中' : `连砍 ${multiCount} 次`) : '桃露不足';
    this.multiChopBtnEl.title = state.autoChop ? '自动砍树进行中，关闭自动后可手动连砍' : '一键连续砍树（每 0.16 秒一刀），遇到掉宝选择、新录或祟试会自动停下';
    this.updateChargeTempo();
  }

  private updateChargeTempo(): void {
    const state = this.currentState;
    if (!state) return;
    const remaining = nextChopChargeMs(state, Date.now());
    if (remaining === null) {
      this.chargePanelTimerEl.textContent = '桃露已满 · 回气暂停';
      this.chargeRegenFillEl.style.width = '100%';
      return;
    }
    const totalSeconds = Math.max(0, Math.ceil(remaining / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    this.chargePanelTimerEl.textContent = `下一滴桃露 ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} 后`;
    const progress = Math.max(0, Math.min(1, 1 - remaining / CHOP_CHARGE_INTERVAL_MS));
    this.chargeRegenFillEl.style.width = `${Math.round(progress * 100)}%`;
  }

  private openDailyPanel(): void {
    this.closeGearDetail();
    this.closeCharacterPanel();
    this.closeChargePanel();
    this.closeStashPanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    this.renderDailyPanel();
    this.dailyPanelEl.hidden = false;
  }

  private closeDailyPanel(): void {
    this.dailyPanelEl.hidden = true;
    this.releaseFocus();
  }

  private maybeOpenGuideOnFirstRun(): void {
    let seen = false;
    try {
      seen = localStorage.getItem(GUIDE_SEEN_KEY) === '1';
    } catch {
      seen = false;
    }
    if (!seen) this.openGuidePanel();
  }

  private openGuidePanel(): void {
    if (this.revealOpen) return;
    this.closeGearDetail();
    this.closeCharacterPanel();
    this.closeChargePanel();
    this.closeDailyPanel();
    this.closeStashPanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    this.renderGuideAdvice(this.currentState);
    this.guidePanelEl.hidden = false;
  }

  private closeGuidePanel(): void {
    if (this.guidePanelEl.hidden) return;
    this.guidePanelEl.hidden = true;
    this.releaseFocus();
    try {
      localStorage.setItem(GUIDE_SEEN_KEY, '1');
    } catch {
      // 本地存储不可用时只在本次会话收起手札。
    }
  }

  private openJourneyPanel(): void {
    if (this.revealOpen || !this.trialPanelEl.hidden) return;
    this.closeGearDetail();
    this.closeCharacterPanel();
    this.closeChargePanel();
    this.closeDailyPanel();
    this.closeStashPanel();
    this.closeGuidePanel();
    this.closeEvolutionPanel();
    this.activeJourneyView = 'goals';
    this.closeCodexLightbox();
    this.renderJourneyPanel();
    this.syncJourneyViewChrome();
    this.journeyPanelEl.hidden = false;
  }

  private closeJourneyPanel(): void {
    if (this.journeyPanelEl.hidden) return;
    this.closeCodexLightbox();
    this.journeyPanelEl.hidden = true;
    this.releaseFocus();
  }

  private syncJourneyViewChrome(): void {
    const codex = this.activeJourneyView === 'codex';
    this.journeySealEl.textContent = codex ? '录' : '记';
    this.journeyKickerEl.textContent = codex ? '建木异闻 · 万物有录' : '建木行记 · 走过必留痕';
    this.journeyTitleEl.textContent = codex ? '异闻录' : '行记';
    this.journeyGoalsViewEl.hidden = codex;
    this.codexViewEl.hidden = !codex;
    const goalsTab = byId<HTMLButtonElement>('journey-tab-goals');
    const codexTab = byId<HTMLButtonElement>('journey-tab-codex');
    goalsTab.classList.toggle('is-active', !codex);
    codexTab.classList.toggle('is-active', codex);
    goalsTab.setAttribute('aria-selected', String(!codex));
    codexTab.setAttribute('aria-selected', String(codex));
  }

  private setJourneyView(view: 'goals' | 'codex'): void {
    this.closeCodexLightbox();
    this.activeJourneyView = view;
    this.syncJourneyViewChrome();
    if (view === 'codex') this.renderCodexView();
    else this.renderJourneyPanel();
  }

  private closeCodexLightbox(): void {
    if (this.codexLightboxEl.hidden) return;
    this.codexLightboxEl.hidden = true;
    this.codexLightboxImgEl.removeAttribute('src');
  }

  private openCodexLightbox(pathId: EvolutionPathId, stage: number): void {
    const def = evolutionPathById(pathId);
    const art = EVOLUTION_CODEX_ART[pathId]?.[Math.max(0, Math.min(3, stage - 1))];
    if (!def || !art) return;
    const safeStage = Math.max(1, Math.min(4, Math.trunc(stage)));
    const boonName = trialBoonById(def.boonId)?.name ?? '吉签';
    this.codexLightboxImgEl.src = art;
    this.codexLightboxImgEl.alt = `${def.name} · ${def.stageTitles[safeStage - 1]}`;
    this.codexLightboxTitleEl.textContent = `${def.name} · ${def.stageTitles[safeStage - 1]}（${safeStage} 阶）`;
    this.codexLightboxDescEl.textContent = `${def.visuals[safeStage - 1]} · 当前被动：${evolutionBonusSummary(def.id, safeStage)} · 每趟祟试开局${boonName}×${safeStage}`;
    this.codexLightboxEl.hidden = false;
  }

  private onCodexViewClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const tab = event.target.closest<HTMLButtonElement>('button.codex-tab');
    if (tab?.dataset.codexTab) {
      if (CODEX_SECTIONS.some((section) => section.id === tab.dataset.codexTab)) {
        audio.unlock();
        this.tap();
        this.activeCodexSection = tab.dataset.codexTab as CodexSectionId;
        this.renderCodexView();
      }
      return;
    }
    const claim = event.target.closest<HTMLButtonElement>('button.codex-claim');
    if (claim) {
      if (claim.disabled || !claim.dataset.codexClaim) return;
      audio.unlock();
      bus.emit(EVENTS.uiClaimCodexSection, claim.dataset.codexClaim);
      return;
    }
    const evo = event.target.closest<HTMLButtonElement>('button.codex-evo-card');
    if (evo) {
      if (evo.disabled || !evo.dataset.path) return;
      const stage = Number(evo.dataset.stage);
      if (!Number.isInteger(stage)) return;
      audio.unlock();
      this.tap();
      this.openCodexLightbox(evo.dataset.path as EvolutionPathId, stage);
    }
  };

  private appendCodexGroupHead(container: HTMLElement, title: string, subtitle: string, found: number, total: number): void {
    const head = document.createElement('div');
    head.className = 'codex-subhead';
    const titleEl = document.createElement('h3');
    titleEl.className = 'codex-subtitle';
    titleEl.textContent = title;
    const subtitleEl = document.createElement('span');
    subtitleEl.className = 'codex-subtitle-note';
    subtitleEl.textContent = subtitle;
    const count = document.createElement('span');
    count.className = 'codex-subcount';
    count.textContent = `${found} / ${total}`;
    head.append(titleEl, subtitleEl, count);
    container.append(head);
  }

  private renderEvolutionCodex(state: GameState, container: HTMLElement): void {
    for (const def of EVOLUTION_PATHS) {
      const group = document.createElement('section');
      group.className = 'codex-evo-group';
      group.dataset.path = def.id;
      group.style.setProperty('--evo', def.color);
      group.style.setProperty('--evo-accent', def.accent);
      group.style.setProperty('--evo-deep', def.deep);
      let found = 0;
      for (let stage = 1; stage <= 4; stage += 1) {
        if (isEvolutionStageSeen(state.evolutionSeenMask, def.id, stage)) found += 1;
      }
      this.appendCodexGroupHead(group, `${def.name} · ${def.title}`, def.tagline, found, 4);
      const grid = document.createElement('div');
      grid.className = 'codex-evo-grid';
      for (let stage = 1; stage <= 4; stage += 1) {
        const unlocked = isEvolutionStageSeen(state.evolutionSeenMask, def.id, stage);
        const currentStage = state.evolutionPath === def.id && evolutionStageForRealm(state.realmLevel) === stage;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `codex-evo-card${unlocked ? '' : ' is-locked'}${currentStage ? ' is-current' : ''}`;
        card.dataset.path = def.id;
        card.dataset.stage = String(stage);
        card.disabled = !unlocked;
        const frame = document.createElement('span');
        frame.className = 'codex-evo-frame';
        const art = document.createElement('img');
        art.className = 'codex-evo-art';
        art.src = EVOLUTION_CODEX_ART[def.id][stage - 1];
        art.alt = unlocked ? `${def.name} · ${def.stageTitles[stage - 1]}` : '';
        art.loading = 'lazy';
        art.draggable = false;
        frame.append(art);
        const stageTag = document.createElement('span');
        stageTag.className = 'codex-evo-stage';
        stageTag.textContent = unlocked ? `${stage} 阶 · ${def.stageTitles[stage - 1]}` : `${stage} 阶 · 未现`;
        const name = document.createElement('b');
        name.className = 'codex-evo-name';
        name.textContent = unlocked ? def.visuals[stage - 1] : '继续渡劫或转修以点亮';
        card.append(frame, stageTag, name);
        grid.append(card);
      }
      group.append(grid);
      container.append(group);
    }
  }

  private renderShadowCodex(state: GameState, container: HTMLElement): void {
    const towerGroup = document.createElement('section');
    towerGroup.className = 'codex-shadow-group';
    const towerFound = CODEX_TOWER_ENTRIES.filter((entry) => codexTowerUnlocked(state, entry)).length;
    this.appendCodexGroupHead(towerGroup, '镇祟塔 · 十道旧影', '首通后留档', towerFound, CODEX_TOWER_ENTRIES.length);
    const towerGrid = document.createElement('div');
    towerGrid.className = 'codex-shadow-grid';
    for (const entry of CODEX_TOWER_ENTRIES) {
      const unlocked = codexTowerUnlocked(state, entry);
      const card = document.createElement('article');
      card.className = `codex-shadow-card${unlocked ? '' : ' is-locked'}`;
      card.style.setProperty('--ink', entry.color);
      const seal = document.createElement('span');
      seal.className = 'codex-shadow-seal';
      seal.textContent = unlocked ? entry.glyph : '？';
      const info = document.createElement('div');
      info.className = 'codex-shadow-info';
      const topline = document.createElement('div');
      topline.className = 'codex-shadow-topline';
      const name = document.createElement('b');
      name.className = 'codex-shadow-name';
      name.textContent = unlocked ? entry.name : `第 ${entry.floor} 层 · 未遇`;
      const status = document.createElement('span');
      status.className = 'codex-status';
      status.textContent = unlocked ? `第 ${entry.floor} 层 · 已录` : '未录';
      topline.append(name, status);
      const title = document.createElement('div');
      title.className = 'codex-shadow-title';
      title.textContent = unlocked ? entry.title : '击败这一层的祟影后点亮异闻。';
      const lore = document.createElement('p');
      lore.className = 'codex-lore';
      lore.textContent = unlocked ? entry.lore : '祟影尚未退去，它的故事还藏在雾里。';
      info.append(topline, title, lore);
      card.append(seal, info);
      towerGrid.append(card);
    }
    towerGroup.append(towerGrid);
    container.append(towerGroup);

    const affixGroup = document.createElement('section');
    affixGroup.className = 'codex-shadow-group';
    const affixFound = CODEX_AFFIX_ENTRIES.filter((entry) => codexAffixUnlocked(state, entry)).length;
    this.appendCodexGroupHead(affixGroup, '祟厄 · 四种旧厄', '无尽祟途每五层轮换', affixFound, CODEX_AFFIX_ENTRIES.length);
    const affixGrid = document.createElement('div');
    affixGrid.className = 'codex-shadow-grid';
    for (const entry of CODEX_AFFIX_ENTRIES) {
      const unlocked = codexAffixUnlocked(state, entry);
      const card = document.createElement('article');
      card.className = `codex-shadow-card codex-affix-card${unlocked ? '' : ' is-locked'}`;
      const seal = document.createElement('span');
      seal.className = 'codex-shadow-seal codex-affix-seal';
      seal.textContent = unlocked ? entry.affix.glyph : '？';
      const info = document.createElement('div');
      info.className = 'codex-shadow-info';
      const topline = document.createElement('div');
      topline.className = 'codex-shadow-topline';
      const name = document.createElement('b');
      name.className = 'codex-shadow-name';
      name.textContent = unlocked ? `祟厄 · ${entry.affix.name}` : `祟厄 · 未现`;
      const status = document.createElement('span');
      status.className = 'codex-status';
      status.textContent = `第 ${entry.threshold} 层起`;
      topline.append(name, status);
      const title = document.createElement('div');
      title.className = 'codex-shadow-title';
      title.textContent = unlocked ? entry.affix.desc : `越过无尽第 ${entry.threshold} 层后点亮`;
      const lore = document.createElement('p');
      lore.className = 'codex-lore';
      lore.textContent = unlocked ? entry.lore : '它的名字还在更深处的祟雾里。';
      info.append(topline, title, lore);
      card.append(seal, info);
      affixGrid.append(card);
    }
    affixGroup.append(affixGrid);
    container.append(affixGroup);

    const endlessGroup = document.createElement('section');
    endlessGroup.className = 'codex-shadow-group';
    const endlessFound = CODEX_ENDLESS_ENTRIES.filter((entry) => codexEndlessUnlocked(state, entry)).length;
    this.appendCodexGroupHead(endlessGroup, '无尽 · 四座里程碑', '首次越过对应层数', endlessFound, CODEX_ENDLESS_ENTRIES.length);
    const endlessGrid = document.createElement('div');
    endlessGrid.className = 'codex-shadow-grid';
    for (const entry of CODEX_ENDLESS_ENTRIES) {
      const unlocked = codexEndlessUnlocked(state, entry);
      const card = document.createElement('article');
      card.className = `codex-shadow-card codex-endless-card${unlocked ? '' : ' is-locked'}`;
      const seal = document.createElement('span');
      seal.className = 'codex-shadow-seal codex-endless-seal';
      seal.textContent = unlocked ? '碑' : '？';
      const info = document.createElement('div');
      info.className = 'codex-shadow-info';
      const topline = document.createElement('div');
      topline.className = 'codex-shadow-topline';
      const name = document.createElement('b');
      name.className = 'codex-shadow-name';
      name.textContent = unlocked ? entry.title : `无尽第 ${entry.threshold} 层`;
      const status = document.createElement('span');
      status.className = 'codex-status';
      status.textContent = `最高 ${state.endlessBest} 层`;
      topline.append(name, status);
      const title = document.createElement('div');
      title.className = 'codex-shadow-title';
      title.textContent = unlocked ? `越过第 ${entry.threshold} 层` : '尚未越过的祟途碑';
      const lore = document.createElement('p');
      lore.className = 'codex-lore';
      lore.textContent = unlocked ? entry.lore : `无尽最高层越过 ${entry.threshold} 后，这座碑会为你刻名。`;
      info.append(topline, title, lore);
      card.append(seal, info);
      endlessGrid.append(card);
    }
    endlessGroup.append(endlessGrid);
    container.append(endlessGroup);
  }

  private renderRelicCodex(state: GameState, container: HTMLElement): void {
    const grid = document.createElement('div');
    grid.className = 'codex-relic-grid';
    SLOTS.forEach((slot, slotId) => {
      for (const runeId of RUNE_IDS) {
        const rune = RUNES.find((item) => item.id === runeId);
        if (!rune) continue;
        const best = relicCodexBest(state, slotId, runeId);
        const unlocked = best >= 0;
        const quality = unlocked ? QUALITIES[best] : undefined;
        const card = document.createElement('div');
        card.className = `codex-relic-card${unlocked ? '' : ' is-locked'}`;
        card.dataset.slot = String(slotId);
        card.dataset.rune = runeId;
        if (quality) card.style.setProperty('--q', quality.color);
        card.title = `${slot.label} × ${rune.name}：${unlocked && quality ? `最高见过 ${quality.name}品` : '第一次获得这种器位 × 器纹组合即点亮'}`;
        const glyph = document.createElement('span');
        glyph.className = 'codex-relic-glyph';
        glyph.textContent = slot.glyph;
        const info = document.createElement('div');
        info.className = 'codex-relic-info';
        const name = document.createElement('b');
        name.className = 'codex-relic-name';
        name.textContent = `${slot.label} · ${rune.name}`;
        const qualityEl = document.createElement('span');
        qualityEl.className = 'codex-relic-quality';
        qualityEl.textContent = unlocked && quality ? `最高 ${quality.name}品` : '未识';
        info.append(name, qualityEl);
        card.append(glyph, info);
        grid.append(card);
      }
    });
    container.append(grid);
  }

  private renderCodexView(state: GameState | null = this.currentState): void {
    if (!state) return;
    this.codexViewEl.replaceChildren();
    const inner = document.createElement('div');
    inner.className = 'codex-inner';

    const tabs = document.createElement('div');
    tabs.className = 'codex-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '异闻录分卷');
    for (const section of CODEX_SECTIONS) {
      const found = codexSectionDiscovered(state, section.id);
      const total = codexSectionTotal(section.id);
      const active = section.id === this.activeCodexSection;
      const sectionIndex = CODEX_SECTIONS.findIndex((item) => item.id === section.id);
      const claimable = codexSectionComplete(state, section.id) && !isCodexSectionClaimed(state, sectionIndex);
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `codex-tab${active ? ' is-active' : ''}${claimable ? ' is-ready' : ''}`;
      tab.dataset.codexTab = section.id;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(active));
      const tabTitle = document.createElement('b');
      tabTitle.textContent = section.title;
      const tabCount = document.createElement('span');
      tabCount.textContent = `${found} / ${total}`;
      tab.append(tabTitle, tabCount);
      tabs.append(tab);
    }
    inner.append(tabs);

    const sectionDef = CODEX_SECTIONS.find((item) => item.id === this.activeCodexSection) ?? CODEX_SECTIONS[0];
    const sectionIndex = CODEX_SECTIONS.findIndex((item) => item.id === sectionDef.id);
    const found = codexSectionDiscovered(state, sectionDef.id);
    const total = codexSectionTotal(sectionDef.id);
    const complete = found >= total;
    const claimed = isCodexSectionClaimed(state, sectionIndex);
    const lead = document.createElement('p');
    lead.className = 'codex-lead';
    lead.textContent = sectionDef.id === 'evolution'
      ? '三条道途，四阶法相，共十二相。曾择定或到达过的法相会留在这本图录里；点击已点亮的大卡，可查看整身大图。'
      : sectionDef.id === 'shadow'
        ? '镇祟塔十道旧影，四种祟厄，加上无尽深处四座里程碑。击败或越过后自动留档，记下它们的名字与故事。'
        : '十二器位 × 四器纹，共四十八种相遇。第一次见到某种组合便会点亮，并记下见过的最高品质。';
    inner.append(lead);

    const summary = document.createElement('div');
    summary.className = 'codex-summary';
    const progressLabel = document.createElement('span');
    progressLabel.className = 'codex-progress-label';
    const countStrong = document.createElement('b');
    countStrong.textContent = String(found);
    progressLabel.append('已录 ', countStrong, ` / ${total}`);
    const progress = document.createElement('div');
    progress.className = 'codex-progress';
    progress.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('i');
    fill.style.width = `${total > 0 ? Math.round((found / total) * 100) : 0}%`;
    progress.append(fill);
    const claimBtn = document.createElement('button');
    claimBtn.type = 'button';
    claimBtn.className = 'codex-claim';
    claimBtn.dataset.codexClaim = sectionDef.id;
    if (claimed) {
      claimBtn.disabled = true;
      claimBtn.textContent = '已领分卷奖励';
    } else if (complete) {
      claimBtn.disabled = false;
      claimBtn.textContent = `领取分卷奖励 · 桃露 +${sectionDef.rewardCharges} · 灵髓 +${sectionDef.rewardEssence}`;
    } else {
      claimBtn.disabled = true;
      claimBtn.textContent = '集齐后领取';
    }
    summary.append(progressLabel, progress, claimBtn);
    inner.append(summary);

    const body = document.createElement('div');
    body.className = 'codex-body';
    if (sectionDef.id === 'evolution') this.renderEvolutionCodex(state, body);
    else if (sectionDef.id === 'shadow') this.renderShadowCodex(state, body);
    else this.renderRelicCodex(state, body);
    inner.append(body);
    const foot = document.createElement('div');
    foot.className = 'codex-foot';
    foot.textContent = '异闻录永久留档；每个分卷的集齐奖励只可领取一次，已领取的异闻不会随日课或换装消失。';
    inner.append(foot);
    this.codexViewEl.append(inner);
  }

  private openEvolutionPanel(): void {
    if (this.revealOpen || !this.trialPanelEl.hidden) return;
    this.closeGearDetail();
    this.closeCharacterPanel();
    this.closeChargePanel();
    this.closeDailyPanel();
    this.closeStashPanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.renderEvolutionPanel();
    this.evolutionPanelEl.hidden = false;
  }

  private closeEvolutionPanel(): void {
    if (this.evolutionPanelEl.hidden) return;
    this.evolutionPanelEl.hidden = true;
    this.releaseFocus();
  }

  private updateEvolutionButton(state: GameState): void {
    const stage = evolutionStageForRealm(state.realmLevel);
    const needChoice = stage >= 1 && state.evolutionPath === null;
    this.evolutionBadgeEl.hidden = !needChoice;
    this.evolutionBadgeEl.textContent = needChoice ? '!' : '';
    this.evolutionBtnEl.classList.toggle('has-ready', needChoice);
    const pathDef = state.evolutionPath ? evolutionPathById(state.evolutionPath) : undefined;
    if (pathDef && stage > 0) {
      this.evolutionBtnEl.title = `境界法相 · ${pathDef.name} · ${pathDef.stageTitles[Math.max(0, stage - 1)]}（${stage}阶）`;
    } else if (stage >= 1) {
      this.evolutionBtnEl.title = '境界法相 · 已至结丹，可免费择定道途';
    } else {
      this.evolutionBtnEl.title = '境界法相 · 结成金丹后解锁';
    }
  }

  private renderEvolutionPanel(state: GameState | null = this.currentState): void {
    if (!state) return;
    const stage = evolutionStageForRealm(state.realmLevel);
    const currentPath = state.evolutionPath ? evolutionPathById(state.evolutionPath) ?? null : null;
    const realmName = REALMS[Math.min(REALMS.length - 1, Math.max(0, state.realmLevel))]?.name ?? '';
    if (stage < 1) {
      this.evolutionCurrentEl.textContent = `当前境界「${realmName}」 · 结成金丹后开启法相进化；择定道途后随境界自动成长。`;
    } else if (currentPath) {
      this.evolutionCurrentEl.textContent = `当前道途：${currentPath.name} · ${currentPath.stageTitles[Math.max(0, stage - 1)]}（${EVOLUTION_STAGE_NAMES[Math.min(EVOLUTION_STAGE_NAMES.length - 1, stage)]} ${stage}/4） · 随境界自动觉醒；转修需灵髓 ${EVOLUTION_SWITCH_COST}。`;
    } else {
      this.evolutionCurrentEl.textContent = `当前境界「${realmName}」 · 尚未择定道途；首次择道免费，择定后随境界自动成长。`;
    }
    this.evolutionPathsEl.replaceChildren();
    for (const def of EVOLUTION_PATHS) {
      const isCurrent = currentPath?.id === def.id;
      const locked = stage < 1;
      const switching = state.evolutionPath !== null && !isCurrent;
      const canAfford = state.essence >= EVOLUTION_SWITCH_COST;
      const boonName = trialBoonById(def.boonId)?.name ?? '吉签';
      const shownStage = Math.max(1, stage);
      const card = document.createElement('section');
      card.className = `evolution-path${isCurrent ? ' is-current' : ''}${locked ? ' is-locked' : ''}`;
      card.dataset.path = def.id;
      card.style.setProperty('--evo', def.color);
      card.style.setProperty('--evo-accent', def.accent);
      card.style.setProperty('--evo-deep', def.deep);

      const head = document.createElement('div');
      head.className = 'evolution-path-head';
      const seal = document.createElement('span');
      seal.className = 'evolution-path-seal';
      seal.textContent = def.glyph;
      seal.setAttribute('aria-hidden', 'true');
      const heading = document.createElement('div');
      heading.className = 'evolution-path-heading';
      const name = document.createElement('b');
      name.className = 'evolution-path-name';
      name.textContent = def.name;
      const title = document.createElement('span');
      title.className = 'evolution-path-title';
      title.textContent = def.title;
      heading.append(name, title);
      const status = document.createElement('span');
      status.className = 'evolution-path-status';
      status.textContent = isCurrent ? '当前道途' : locked ? '结丹解锁' : '可选';
      head.append(seal, heading, status);

      const tagline = document.createElement('p');
      tagline.className = 'evolution-path-tagline';
      tagline.textContent = def.tagline;
      const stageLine = document.createElement('div');
      stageLine.className = 'evolution-stage-line';
      stageLine.textContent = locked
        ? `初相 · ${def.stageTitles[0]}（结丹境解锁）`
        : `第 ${stage} 阶 · ${def.stageTitles[Math.min(3, stage - 1)]}`;
      const visualLine = document.createElement('div');
      visualLine.className = 'evolution-visual-line';
      visualLine.textContent = `法相形象：${def.visuals[Math.min(3, shownStage - 1)]}`;

      const chain = document.createElement('div');
      chain.className = 'evolution-chain';
      for (let index = 0; index < def.stageTitles.length; index += 1) {
        const step = document.createElement('span');
        step.className = `evolution-chain-step${index < stage ? ' is-lit' : ''}${isCurrent && index === stage - 1 ? ' is-current' : ''}`;
        step.textContent = `${index + 1}·${def.stageTitles[index]}`;
        chain.append(step);
      }

      const perks = document.createElement('ul');
      perks.className = 'evolution-perks';
      const addPerk = (text: string): void => {
        const item = document.createElement('li');
        item.textContent = text;
        perks.append(item);
      };
      addPerk(`每阶被动：${evolutionPerStageBonusSummary(def.id)}`);
      if (stage >= 1) addPerk(`当前已获：${evolutionBonusSummary(def.id, stage)}`);
      addPerk(`祟试开局吉签：${boonName} × ${stage >= 1 ? stage : 0}（每阶 +1，同名叠加）`);
      addPerk('形象随阶段进化：' + def.visuals.join(' → '));

      const button = document.createElement('button');
      button.type = 'button';
      button.className = `evolution-choose${isCurrent ? ' is-current' : ''}`;
      button.dataset.path = def.id;
      if (locked) {
        button.disabled = true;
        button.textContent = '结丹境可选';
      } else if (isCurrent) {
        button.disabled = true;
        button.textContent = '当前道途';
      } else if (!switching) {
        button.textContent = '择此道途';
      } else {
        button.disabled = !canAfford;
        button.textContent = `转修 · 灵髓 ${EVOLUTION_SWITCH_COST}`;
        if (!canAfford) button.title = `灵髓不足，需要 ${EVOLUTION_SWITCH_COST}`;
      }
      card.append(head, tagline, stageLine, visualLine, chain, perks, button);
      this.evolutionPathsEl.append(card);
    }
  }

  private updateJourneyButton(state: GameState): void {
    const claimable = journeyClaimableCount(state);
    this.journeyBadgeEl.hidden = claimable <= 0;
    this.journeyBadgeEl.textContent = claimable > 0 ? String(claimable) : '';
    this.journeyBtnEl.title = claimable > 0 ? `打开行记 · 有 ${claimable} 项奖励可领取` : '打开行记 · 永久阶段目标';
  }

  private renderJourneyPanel(state: GameState | null = this.currentState): void {
    if (!state) return;
    const total = JOURNEY_GOALS.length;
    const claimedTotal = journeyClaimedCount(state);
    const completedTotal = JOURNEY_GOALS.filter((goal) => isJourneyGoalComplete(state, goal)).length;
    this.journeyCompleteEl.textContent = String(completedTotal);
    this.journeyClaimedEl.textContent = String(claimedTotal);
    this.journeyTotalEl.textContent = String(total);
    this.journeyTotal2El.textContent = String(total);
    this.journeyProgressFillEl.style.width = `${Math.round((claimedTotal / total) * 100)}%`;
    this.journeyGroupsEl.replaceChildren();

    for (const group of JOURNEY_GROUPS) {
      const entries = JOURNEY_GOALS
        .map((goal, index) => ({ goal, index }))
        .filter((entry) => entry.goal.group === group.id);
      if (entries.length === 0) continue;
      const section = document.createElement('section');
      section.className = 'journey-group';
      section.dataset.group = group.id;
      const head = document.createElement('div');
      head.className = 'journey-group-head';
      const title = document.createElement('h3');
      title.className = 'journey-group-title';
      title.textContent = group.title;
      const count = document.createElement('span');
      count.className = 'journey-group-count';
      const groupCompleted = entries.filter((entry) => isJourneyGoalComplete(state, entry.goal)).length;
      count.textContent = `${groupCompleted} / ${entries.length}`;
      head.append(title, count);
      const list = document.createElement('div');
      list.className = 'journey-group-list';

      for (const { goal, index } of entries) {
        const progress = journeyGoalProgress(state, goal);
        const complete = progress >= goal.target;
        const claimed = isJourneyGoalClaimed(state, index);
        const row = document.createElement('div');
        row.className = `journey-item${complete ? ' is-complete' : ''}${claimed ? ' is-claimed' : ''}`;
        row.dataset.journey = String(index);

        const info = document.createElement('div');
        info.className = 'journey-goal-info';
        const titleLine = document.createElement('div');
        titleLine.className = 'journey-goal-head';
        const goalTitle = document.createElement('b');
        goalTitle.className = 'journey-goal-title';
        goalTitle.textContent = goal.title;
        const progressText = document.createElement('span');
        progressText.className = 'journey-goal-progress';
        progressText.textContent = `${progress} / ${goal.target}`;
        titleLine.append(goalTitle, progressText);
        const desc = document.createElement('span');
        desc.className = 'journey-goal-desc';
        desc.textContent = goal.desc;
        const track = document.createElement('div');
        track.className = 'journey-bar';
        track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-label', `${goal.title}进度`);
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', String(goal.target));
        track.setAttribute('aria-valuenow', String(progress));
        const fill = document.createElement('i');
        fill.style.width = `${Math.round((progress / goal.target) * 100)}%`;
        track.append(fill);
        info.append(titleLine, desc, track);

        const side = document.createElement('div');
        side.className = 'journey-side';
        const rewards = document.createElement('div');
        rewards.className = 'journey-rewards';
        for (const text of [`桃露 +${goal.rewardCharges}`, `灵髓 +${goal.rewardEssence}`]) {
          const reward = document.createElement('span');
          reward.className = 'journey-reward';
          reward.textContent = text;
          rewards.append(reward);
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `journey-claim${claimed ? ' is-claimed' : ''}`;
        button.dataset.journey = String(index);
        button.disabled = !complete || claimed;
        button.textContent = claimed ? '已领' : complete ? '领取' : '未完成';
        side.append(rewards, button);
        row.append(info, side);
        list.append(row);
      }
      section.append(head, list);
      this.journeyGroupsEl.append(section);
    }
  }

  private renderGuideAdvice(state: GameState | null): void {
    if (!state) {
      this.guideAdviceEl.textContent = '先点中间的大斧砍树；掉落后在对比面板选「替换」穿上第一件遗物。';
      return;
    }
    const hasGear = state.equipped.some(Boolean);
    const unclaimed = DAILY_TASKS.some(
      (task) => dailyTaskProgress(state, task) >= task.target && !isDailyTaskClaimed(state, task.id),
    );
    const need = cultivationRequired(state.realmLevel);
    const readyToBreak = need !== null && state.cultivation >= need;
    let advice: string;
    if (!hasGear && state.chops === 0) {
      advice = '先点中间的大斧砍树；掉落后在对比面板选「替换」穿上第一件遗物，再去顶部「修行」看看今日日课。';
    } else if (!hasGear) {
      advice = '掉落的遗物还在等你：点「替换」穿上第一件遗物；旧器会自动收进藏器匣。';
    } else if (unclaimed) {
      advice = '今日日课有奖励可领：点顶部「修行」条，逐项领取桃露与灵髓。';
    } else if (readyToBreak) {
      advice = '修为已满：点境界条右侧金色「渡劫」进入下一境界，四维与道行都会提升。';
    } else if (state.chopCharges <= 0) {
      advice = '桃露不足：点顶部「桃」查看回气倒计时、每日晨露与灵髓纳灵。';
    } else if (state.stash.length > 0 && state.equipped.some((item) => !item)) {
      advice = '藏器匣里有旧器可用：点「藏器匣」换装或分解；三套预设可保存不同流派。';
    } else if (state.towerCleared === 0) {
      advice = '器装已经上身：试试底部「祟试」第一层，首通送灵髓和桃露，层间还能三选一吉签。';
    } else {
      advice = '想继续变强：砍树换更高道行或流派的遗物，用灵髓养根、淬炼或洗炼；也可去「祟试」拿首通奖励。';
    }
    this.guideAdviceEl.textContent = advice;
  }

  private updateCoachTip(state: GameState): void {
    const hasGear = state.equipped.some(Boolean);
    const unclaimed = DAILY_TASKS.some(
      (task) => dailyTaskProgress(state, task) >= task.target && !isDailyTaskClaimed(state, task.id),
    );
    const need = cultivationRequired(state.realmLevel);
    const readyToBreak = need !== null && state.cultivation >= need;
    let text: string;
    let attention = false;
    if (!hasGear && state.chops === 0) {
      text = '点大斧砍树 · 每次耗 1 桃露，掉落后先择器';
    } else if (!hasGear) {
      text = '遗物已掉落 · 在对比面板点「替换」穿上';
    } else if (unclaimed) {
      text = '今日日课有奖可领 · 点顶部「修行」';
      attention = true;
    } else if (readyToBreak) {
      text = '修为已满 · 点境界条右侧「渡劫」';
      attention = true;
    } else if (state.chopCharges <= 0) {
      text = '桃露用尽 · 点顶部「桃」查看回气与获取';
      attention = true;
    } else if (state.stash.length > 0) {
      text = `藏器匣有 ${state.stash.length} 件旧器 · 可换装或分解`;
    } else {
      text = '点树 / 空格 / 大斧砍树 · 每次耗 1 次桃露';
    }
    if (this.coachTipEl.textContent !== text) this.coachTipEl.textContent = text;
    this.coachTipEl.classList.toggle('is-attention', attention);
  }

  private openStashPanel(): void {
    if (this.revealOpen) return;
    this.closeGearDetail();
    this.closeCharacterPanel();
    this.closeChargePanel();
    this.closeDailyPanel();
    this.closeStashPanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    this.renderStashPanel();
    this.stashPanelEl.hidden = false;
  }

  private closeStashPanel(): void {
    this.stashPanelEl.hidden = true;
    this.selectedStashIndex = null;
    this.releaseFocus();
  }

  private renderStashPanel(): void {
    const state = this.currentState;
    if (!state) return;
    const stash = state.stash;
    if (this.selectedStashIndex !== null && this.selectedStashIndex >= stash.length) this.selectedStashIndex = null;
    this.stashCountEl.textContent = String(stash.length);
    this.stashCapacityEl.textContent = `${stash.length} / ${STASH_CAPACITY}`;

    this.presetListEl.replaceChildren();
    for (let index = 0; index < GEAR_PRESET_COUNT; index += 1) {
      const preset = state.gearPresets[index] ?? null;
      const card = document.createElement('div');
      card.className = `preset-card${preset ? ' is-saved' : ''}`;
      card.dataset.preset = String(index);
      const top = document.createElement('div');
      top.className = 'preset-top';
      const name = document.createElement('b');
      name.textContent = `预设 · ${GEAR_PRESET_NAMES[index] ?? index + 1}`;
      const tag = document.createElement('span');
      tag.textContent = preset ? '已存' : '空';
      top.append(name, tag);
      const meta = document.createElement('div');
      meta.className = 'preset-meta';
      if (preset) {
        const count = preset.equipped.filter(Boolean).length;
        const power = totalPower(preset.equipped, preset.tempers, state.realmLevel);
        const temperSum = preset.tempers.reduce((sum, value) => sum + value, 0);
        meta.textContent = `${count}/12 件 · 道行 ${formatNumber(power)} · 器阶合计 ${temperSum}`;
      } else {
        meta.textContent = '还没有存入器装';
      }
      const actions = document.createElement('div');
      actions.className = 'preset-actions';
      const primary = document.createElement('button');
      primary.type = 'button';
      primary.className = `preset-action ${preset ? 'preset-action--gold' : 'preset-action--save'}`;
      primary.dataset.preset = String(index);
      primary.dataset.presetAction = preset ? 'apply' : 'save';
      primary.textContent = preset ? '穿戴' : '存入当前';
      actions.append(primary);
      if (preset) {
        const overwrite = document.createElement('button');
        overwrite.type = 'button';
        overwrite.className = 'preset-action preset-action--ghost';
        overwrite.dataset.preset = String(index);
        overwrite.dataset.presetAction = 'save';
        overwrite.textContent = '覆盖';
        overwrite.title = '用当前器装与器阶覆盖此预设';
        actions.append(overwrite);
      }
      card.append(top, meta, actions);
      this.presetListEl.append(card);
    }

    this.stashListEl.replaceChildren();
    this.stashEmptyEl.hidden = stash.length > 0;
    stash.forEach((item, index) => {
      const quality = QUALITIES[item.qualityIndex];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `stash-item${this.selectedStashIndex === index ? ' is-selected' : ''}`;
      button.dataset.stashIndex = String(index);
      button.style.setProperty('--q', quality.color);
      const glyph = document.createElement('span');
      glyph.className = 'stash-item-glyph';
      glyph.textContent = SLOTS[item.slotId]?.glyph ?? '器';
      const info = document.createElement('span');
      info.className = 'stash-item-info';
      const name = document.createElement('b');
      name.textContent = item.name;
      const meta = document.createElement('span');
      meta.textContent = `${quality.name}品 · ${formatNumber(effectiveItemPower(item, state.tempers[item.slotId] ?? 0))} 道`;
      info.append(name, meta);
      button.append(glyph, info);
      this.stashListEl.append(button);
    });

    const selected = this.selectedStashIndex !== null ? stash[this.selectedStashIndex] ?? null : null;
    if (!selected) {
      this.stashDetailTextEl.textContent = stash.length > 0 ? '选择一件藏器查看' : '藏器匣还空着。';
      this.stashEquipBtn.disabled = true;
      this.stashDismantleBtn.disabled = true;
      this.stashEquipBtn.textContent = '换装';
      this.stashDismantleBtn.textContent = '分解';
      return;
    }
    const current = state.equipped[selected.slotId] ?? null;
    const quality = QUALITIES[selected.qualityIndex];
    const slotName = SLOTS[selected.slotId]?.label ?? '器位';
    const rune = runeByItem(selected);
    const essenceBonus = equipmentEffects(state.equipped).essenceBonus;
    const essence = Math.max(1, Math.round(Math.max(1, Math.round(selected.power * 0.12)) * (1 + essenceBonus)));
    this.stashDetailTextEl.textContent = [
      `${quality.name}品 · ${selected.name} · ${slotName} · 道行 ${formatNumber(effectiveItemPower(selected, state.tempers[selected.slotId] ?? 0))} · 器纹 ${rune.name}`,
      current ? `当前器位：${current.name}${current.locked ? '（护纹锁定）' : ''}` : '当前器位为空',
    ].join('\n');
    this.stashEquipBtn.textContent = current?.locked ? '护纹锁定' : current ? '换装（交换）' : '收入器位';
    this.stashEquipBtn.disabled = Boolean(current?.locked);
    this.stashDismantleBtn.textContent = `分解 · 灵髓 +${formatNumber(essence)}`;
    this.stashDismantleBtn.disabled = false;
  }

  private updateDailyBar(state: GameState): void {
    const total = DAILY_TASKS.length;
    let completed = 0;
    let claimed = 0;
    for (const task of DAILY_TASKS) {
      if (dailyTaskProgress(state, task) >= task.target) completed += 1;
      if (isDailyTaskClaimed(state, task.id)) claimed += 1;
    }
    this.dailyBadgeEl.textContent = `${claimed}/${total}`;
    this.dailySummaryEl.textContent = claimed >= total
      ? '今日修行圆满 · 明日再来'
      : `今日修行 · 已完成 ${completed}/${total} · 点此领取桃露与灵髓`;
    this.dailyBtnEl.classList.toggle('is-all-claimed', claimed >= total);
    this.dailyBtnEl.title = `今日修行：完成 ${completed}/${total}，已领 ${claimed}/${total}`;
    if (!this.dailyPanelEl.hidden) this.renderDailyPanel();
  }

  private renderDailyPanel(): void {
    const state = this.currentState;
    if (!state) return;
    this.dailyTasksEl.replaceChildren();
    let claimedCount = 0;
    for (const task of DAILY_TASKS) {
      const progress = dailyTaskProgress(state, task);
      const complete = progress >= task.target;
      const claimed = isDailyTaskClaimed(state, task.id);
      if (claimed) claimedCount += 1;

      const row = document.createElement('div');
      row.className = `daily-task${complete ? ' is-complete' : ''}${claimed ? ' is-claimed' : ''}`;
      row.dataset.task = String(task.id);
      const glyph = document.createElement('span');
      glyph.className = 'daily-glyph';
      glyph.textContent = task.glyph;
      glyph.setAttribute('aria-hidden', 'true');
      const info = document.createElement('div');
      info.className = 'daily-info';
      const topline = document.createElement('div');
      topline.className = 'daily-topline';
      const title = document.createElement('b');
      title.className = 'daily-title';
      title.textContent = task.title;
      const desc = document.createElement('span');
      desc.className = 'daily-desc';
      desc.textContent = task.desc;
      const count = document.createElement('span');
      count.className = `daily-count${complete ? ' is-complete' : ''}`;
      count.textContent = `${progress} / ${task.target}`;
      topline.append(title, desc, count);
      const rewards = document.createElement('div');
      rewards.className = 'daily-rewards';
      for (const text of [`桃露 +${task.rewardCharges}`, `灵髓 +${task.rewardEssence}`]) {
        const reward = document.createElement('span');
        reward.className = 'daily-reward';
        reward.textContent = text;
        rewards.append(reward);
      }
      info.append(topline, rewards);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `charge-act daily-claim${claimed ? ' is-claimed' : ''}`;
      button.dataset.task = String(task.id);
      button.disabled = !complete || claimed;
      button.textContent = claimed ? '已领' : complete ? '领取' : '未完成';
      row.append(glyph, info, button);
      this.dailyTasksEl.append(row);
    }
    this.dailyProgressEl.textContent = `${claimedCount} / ${DAILY_TASKS.length}`;
  }

  private onChopResult = (result: ChopResult): void => {
    this.applyState(result.state, true);
    if (!result.drop) return;

    this.appendLog(result, result.drop);
    if (result.outcome !== 'duplicate') {
      this.flashGearCell(result.drop.slotId);
    }
  };

  private onDropChoice = (payload: DropChoicePayload): void => {
    const item = payload.item;
    const quality = QUALITIES[item.qualityIndex];
    const temper = this.currentState?.tempers[item.slotId] ?? 0;
    this.closeGearDetail();
    this.closeCharacterPanel();
    this.closeChargePanel();
    this.closeDailyPanel();
    this.closeStashPanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    this.dropChoiceEl.style.setProperty('--q', quality.color);
    this.dropChoiceEl.classList.toggle('is-rare', quality.reveal);
    this.dropChoiceQualityEl.textContent = `${quality.name}品`;
    this.dropChoiceNameEl.textContent = item.name;
    const delta = payload.powerOnEquip - payload.powerBefore;
    this.dropChoiceDeltaEl.textContent = `道行 ${delta >= 0 ? '+' : ''}${formatNumber(delta)}`;
    this.dropChoiceDeltaEl.classList.toggle('is-down', delta < 0);
    this.dropChoiceGlyphEl.textContent = SLOTS[item.slotId].glyph;
    this.dropChoiceSubEl.textContent = `${SLOTS[item.slotId].label} · 道行 ${formatNumber(item.power)}${temper > 0 ? ` · 器阶 +${temper}` : ''}`;

    const candidateStats = effectiveItemStats(item, temper);
    const currentStats = payload.current ? effectiveItemStats(payload.current, temper) : null;
    this.dropChoiceStatsEl.replaceChildren();
    const primaryGrid = document.createElement('div');
    primaryGrid.className = 'choice-primary-grid';
    const primaryDefs: Array<[PrimaryAttr, string]> = [
      ['attack', '攻击'],
      ['hp', '生命'],
      ['defense', '防御'],
      ['agility', '敏捷'],
    ];
    for (const [key, label] of primaryDefs) {
      const row = document.createElement('div');
      row.className = 'choice-stat';
      const nameEl = document.createElement('span');
      nameEl.textContent = label;
      const valueEl = document.createElement('b');
      valueEl.textContent = formatNumber(candidateStats[key]);
      const diff = candidateStats[key] - (currentStats?.[key] ?? 0);
      const diffEl = document.createElement('em');
      if (!currentStats) diffEl.textContent = '新';
      else if (diff > 0) diffEl.textContent = `↑${formatNumber(diff)}`;
      else if (diff < 0) diffEl.textContent = `↓${formatNumber(Math.abs(diff))}`;
      else diffEl.textContent = '—';
      diffEl.className = diff > 0 ? 'is-up' : diff < 0 ? 'is-down' : 'is-even';
      row.append(nameEl, valueEl, diffEl);
      primaryGrid.append(row);
    }
    this.dropChoiceStatsEl.append(primaryGrid);
    const chips = document.createElement('div');
    chips.className = 'choice-battle-chips';
    for (const def of BATTLE_STATS) {
      const value = candidateStats[def.id];
      const oldValue = currentStats?.[def.id] ?? 0;
      if (value <= 0 && oldValue <= 0) continue;
      const chip = document.createElement('span');
      chip.className = `choice-battle-chip${value < oldValue ? ' is-down' : value > oldValue ? ' is-up' : ''}`;
      chip.textContent = value > 0
        ? `${def.name} +${formatRatePercent(value)}`
        : `${def.name} —`;
      chips.append(chip);
    }
    if (chips.childElementCount > 0) this.dropChoiceStatsEl.append(chips);

    const rune = runeByItem(item);
    this.dropChoiceRuneEl.textContent = `器纹 · ${rune.name}：${runeSummary(item.rune, item.qualityIndex)}`;
    const countsBefore = runeCounts(payload.state.equipped);
    const countsAfter = { ...countsBefore };
    if (payload.canEquip && payload.current) {
      countsAfter[payload.current.rune] = Math.max(0, countsAfter[payload.current.rune] - 1);
    }
    if (payload.canEquip) countsAfter[item.rune] += 1;
    const schoolNotes: string[] = [];
    const oldRune = payload.current?.rune;
    if (payload.canEquip && oldRune && oldRune !== item.rune) {
      const oldName = RUNES.find((entry) => entry.id === oldRune)?.name ?? oldRune;
      const tierBeforeOld = runeResonanceTier(countsBefore[oldRune]);
      const tierAfterOld = runeResonanceTier(countsAfter[oldRune]);
      if (tierAfterOld < tierBeforeOld) {
        schoolNotes.push(`失去「${oldName}·${RUNE_SCHOOL_NAMES[oldRune]}」：${runeSchoolEffectSummary(oldRune, countsBefore[oldRune])}`);
      }
    }
    const tierBeforeNew = runeResonanceTier(countsBefore[item.rune]);
    const tierAfterNew = runeResonanceTier(countsAfter[item.rune]);
    if (payload.canEquip && tierAfterNew > tierBeforeNew) {
      schoolNotes.push(`点亮「${rune.name}·${RUNE_SCHOOL_NAMES[item.rune]}」：${runeSchoolEffectSummary(item.rune, countsAfter[item.rune])}`);
    }
    if (schoolNotes.length === 0) {
      const activeSchool = runeSchoolEffectSummary(item.rune, countsBefore[item.rune]);
      if (activeSchool) {
        schoolNotes.push(`${rune.name} ${countsBefore[item.rune]} 件 · 已悟「${RUNE_SCHOOL_NAMES[item.rune]}」：${activeSchool}`);
      } else {
        const nextAt = nextRuneResonanceAt(countsBefore[item.rune]);
        schoolNotes.push(`${rune.name} ${countsBefore[item.rune]} 件 · 再 ${Math.max(0, (nextAt ?? countsBefore[item.rune]) - countsBefore[item.rune])} 件悟「${RUNE_SCHOOL_NAMES[item.rune]}」`);
      }
    }
    this.dropChoiceSchoolEl.textContent = `流派 · ${schoolNotes.join('；')}`;
    this.dropChoiceSchoolEl.classList.toggle('is-up', schoolNotes.some((note) => note.startsWith('点亮')));
    this.dropChoiceCurrentEl.textContent = payload.current
      ? `当前器位：${payload.current.name}（${QUALITIES[payload.current.qualityIndex].name}品 · 道行 ${formatNumber(effectiveItemPower(payload.current, temper))}）${payload.current.locked ? ' · 已护纹' : ''}`
      : '当前器位：尚未得遗物';
    const stashCount = payload.stashCount ?? 0;
    const stashFullReplace = Boolean(payload.current) && payload.canEquip && !payload.willStashOld;
    this.dropChoiceStashEl.textContent = !payload.current
      ? '空器位 · 直接收入器位，不占藏器匣'
      : !payload.canEquip
        ? '护纹锁定 · 不能替换，只能分解新器'
        : payload.willStashOld
          ? `旧器归匣 · 替换后旧器自动收入藏器匣（${stashCount} / ${STASH_CAPACITY}）`
          : `藏器匣已满（${stashCount} / ${STASH_CAPACITY}）· 替换时旧器自动分解，灵髓 +${formatNumber(payload.overflowEssence ?? 0)}`;
    this.dropChoiceStashEl.classList.toggle('is-warn', stashFullReplace);
    this.dropChoiceStashEl.classList.toggle('is-stash', Boolean(payload.current) && payload.canEquip && Boolean(payload.willStashOld));
    this.dropChoiceEssenceEl.textContent = `灵髓 +${formatNumber(payload.essenceOnDismantle)}`;
    this.dropChoiceEquipBtn.disabled = !payload.canEquip;
    this.dropChoiceEquipBtn.classList.toggle('is-ready', payload.canEquip);
    this.dropChoiceEquipLabelEl.textContent = payload.canEquip ? (payload.current ? '入藏替旧' : '收入器位') : '已护纹锁定';
    this.dropChoiceEquipBtn.title = payload.canEquip ? '用这件遗物替换当前器位的遗物' : '当前遗物已护纹，不能替换';
    this.dropChoiceEl.hidden = false;
  };

  private onDropResolved = (result: ChopResult): void => {
    if (!result.drop) return;
    this.closeDropChoice();
    this.applyState(result.state, true);
    this.appendLog(result, result.drop);
    if (result.outcome !== 'duplicate') {
      this.flashGearCell(result.drop.slotId);
    }
  };

  private closeDropChoice(): void {
    this.dropChoiceEl.hidden = true;
    this.dropChoiceEl.classList.remove('is-rare');
    this.releaseFocus();
  }

  private onRootUpgraded = (payload: RootUpgradedPayload): void => {
    this.applyState(payload.state, false);
    this.rootBlockEl.classList.remove('flash');
    void this.rootBlockEl.offsetWidth;
    this.rootBlockEl.classList.add('flash');
    if (payload.chopChargesGain > 0) {
      this.showToast(`养根晋阶 · 砍树次数 +${payload.chopChargesGain}`);
    }
  };

  private renderRealm(state: GameState): void {
    const realm = realmDefAt(state.realmLevel);
    const required = cultivationRequired(state.realmLevel);
    const isMax = required === null;
    const ready = required !== null && state.cultivation >= required;
    const ratio = required === null ? 1 : Math.min(1, Math.max(0, state.cultivation / Math.max(1, required)));
    this.realmNameEl.textContent = realm.name;
    this.cultivationFillEl.style.width = `${Math.round(ratio * 100)}%`;
    this.cultivationCountEl.textContent = isMax ? '道法圆满' : `${state.cultivation} / ${required}`;
    this.cultivationBarEl.setAttribute('aria-valuemin', '0');
    this.cultivationBarEl.setAttribute('aria-valuemax', isMax ? '0' : String(required));
    this.cultivationBarEl.setAttribute('aria-valuenow', String(state.cultivation));
    this.breakthroughBtnEl.disabled = !ready;
    this.breakthroughBtnEl.textContent = isMax ? '已证真仙' : '渡劫';
    this.realmStripEl.classList.toggle('is-ready', ready);
    this.realmStripEl.classList.toggle('is-max', isMax);
    const bonus = realmStatBonus(state.realmLevel);
    const nextRealm = isMax ? null : REALMS[state.realmLevel + 1] ?? null;
    this.realmStripEl.title = [
      `当前境界：${realm.name} · ${realm.title}`,
      isMax ? '修为已圆满，已证真仙。' : `修为：${state.cultivation} / ${required}；渡劫后进入「${nextRealm?.name ?? ''} · ${nextRealm?.title ?? ''}」`,
      `已累计境界加成：攻击 +${bonus.attack} · 生命 +${bonus.hp} · 防御 +${bonus.defense} · 敏捷 +${bonus.agility} · 道行 +${bonus.power}`,
      nextRealm ? `本次渡劫奖励：桃露 +${nextRealm.rewardCharges} · 灵髓 +${nextRealm.rewardEssence}` : '',
      '修为来源：每次有效砍树 +1；每次掉宝结算 +(2 + 品质档位)；每次祟试胜利 +(6 + 层数 × 2)。',
      '修为满后点击「渡劫」；渡劫必定成功，不扣桃露与灵髓。',
    ].filter(Boolean).join('\n');
  }

  private onBreakthrough = (payload: BreakthroughPayload): void => {
    this.applyState(payload.state, true);
    this.breakthroughRealmEl.textContent = payload.realmName;
    this.breakthroughTitleEl.textContent = payload.realmTitle;
    const rewards: string[] = [];
    if (payload.rewardEssence > 0) rewards.push(`灵髓 +${payload.rewardEssence}`);
    if (payload.rewardCharges > 0) rewards.push(`桃露 +${payload.rewardCharges}`);
    const previousStage = evolutionStageForRealm(payload.previousRealm);
    const breakthroughStage = evolutionStageForRealm(payload.realmLevel);
    const evolutionDef = payload.state.evolutionPath ? evolutionPathById(payload.state.evolutionPath) : undefined;
    if (evolutionDef && breakthroughStage > previousStage) rewards.push(`法相 · ${evolutionDef.stageTitles[Math.max(0, breakthroughStage - 1)]}`);
    const shouldChooseEvolution = payload.previousRealm < EVOLUTION_CHOICE_REALM && payload.realmLevel >= EVOLUTION_CHOICE_REALM && !payload.state.evolutionPath;
    if (shouldChooseEvolution) rewards.push('可择定法相道途');
    this.breakthroughRewardEl.textContent = `境界突破 · 四维与道行提升${rewards.length > 0 ? ` · ${rewards.join(' · ')}` : ''}`;
    window.clearTimeout(this.breakthroughTimer);
    this.breakthroughOverlayEl.hidden = false;
    this.breakthroughOverlayEl.style.animation = 'none';
    void this.breakthroughOverlayEl.offsetWidth;
    this.breakthroughOverlayEl.style.animation = '';
    this.breakthroughTimer = window.setTimeout(() => {
      this.breakthroughOverlayEl.hidden = true;
      if (shouldChooseEvolution && this.currentState?.evolutionPath === null && !this.revealOpen && this.trialPanelEl.hidden) {
        this.openEvolutionPanel();
      }
    }, 1880);
  };

  private onGearGridClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const cell = event.target.closest<HTMLElement>('.gear-cell');
    if (!cell) return;
    const slotId = Number(cell.dataset.slot);
    if (!Number.isInteger(slotId)) return;
    const item = this.currentState?.equipped[slotId] ?? null;
    if (!item) return;
    this.tap();
    this.openGearDetail(slotId);
  };

  private openGearDetail(slotId: number): void {
    this.closeCharacterPanel();
    this.closeStashPanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    this.selectedSlot = slotId;
    this.gearDetailEl.hidden = false;
    this.renderGearDetail();
  }

  private closeGearDetail(): void {
    this.selectedSlot = null;
    this.gearDetailEl.hidden = true;
    this.releaseFocus();
  }

  private openCharacterPanel(): void {
    if (this.revealOpen) return;
    this.closeGearDetail();
    this.closeStashPanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    this.characterPanelEl.hidden = false;
  }

  private closeCharacterPanel(): void {
    this.characterPanelEl.hidden = true;
    this.releaseFocus();
  }

  /* ---------------------------------------------------------------- 称号 */

  private openTitlePanel(): void {
    if (this.revealOpen || !this.trialPanelEl.hidden) return;
    this.closeRegionPanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    if (this.currentState) this.renderTitlePanel(this.currentState);
    this.titlePanelEl.hidden = false;
  }

  private closeTitlePanel(): void {
    this.titlePanelEl.hidden = true;
    this.releaseFocus();
  }

  private renderTitlePanel(state: GameState): void {
    const list = this.titleListEl;
    list.replaceChildren();
    const shown = resolveTitle(state);
    const append = (id: string, name: string, condition: string, unlocked: boolean, note: string): void => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `title-option${state.titleId === id ? ' is-selected' : ''}${unlocked ? '' : ' is-locked'}`;
      button.dataset.title = id;
      button.disabled = !unlocked;
      button.setAttribute('aria-pressed', String(state.titleId === id));
      const nameEl = document.createElement('b');
      nameEl.className = 'title-option-name';
      nameEl.textContent = name;
      const condEl = document.createElement('span');
      condEl.className = 'title-option-cond';
      condEl.textContent = condition;
      const noteEl = document.createElement('span');
      noteEl.className = 'title-option-note';
      noteEl.textContent = note;
      button.append(nameEl, condEl, noteEl);
      list.append(button);
    };
    append(
      AUTO_TITLE_ID,
      '自动',
      '显示已获得里最高的一档',
      true,
      state.titleId === AUTO_TITLE_ID ? `已选 · 当前显示「${shown.name}」` : `未选 · 若选则显示「${shown.name}」`,
    );
    for (const title of TITLES) {
      const unlocked = isTitleUnlocked(state, title.id);
      append(
        title.id,
        title.name,
        title.condition,
        unlocked,
        unlocked ? (shown.id === title.id ? '当前显示' : '已获得') : '未获得',
      );
    }
  }

  /* ---------------------------------------------------------------- 地域 */

  private openRegionPanel(): void {
    if (this.revealOpen || !this.trialPanelEl.hidden) return;
    this.closeTitlePanel();
    this.closeGuidePanel();
    this.closeJourneyPanel();
    this.closeEvolutionPanel();
    if (this.currentState) this.renderRegionPanel(this.currentState);
    this.regionPanelEl.hidden = false;
  }

  private closeRegionPanel(): void {
    this.regionPanelEl.hidden = true;
    this.releaseFocus();
  }

  private renderRegionPanel(state: GameState): void {
    // 顶部页签
    this.regionTabsEl.replaceChildren();
    for (const region of REGIONS) {
      const unlocked = isRegionUnlocked(state, region);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `region-tab${region.id === this.activeRegionId ? ' is-active' : ''}${unlocked ? '' : ' is-locked'}`;
      button.dataset.region = region.id;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(region.id === this.activeRegionId));
      const name = document.createElement('b');
      name.textContent = region.name.split(' · ')[0];
      const tag = document.createElement('span');
      tag.textContent = region.stages.length === 0 ? '未接入' : unlocked ? '已开启' : '未解锁';
      button.append(name, tag);
      this.regionTabsEl.append(button);
    }

    const region = regionDefById(this.activeRegionId) ?? REGIONS[0];
    const progress = regionProgress(state, region.id);

    // 待领取的器位自选猎获
    const pendingReward = pendingGearRewardOf(state.pendingGearStageId);
    this.regionPendingEl.replaceChildren();
    if (pendingReward) {
      const text = document.createElement('span');
      text.textContent = `有一件猎获待领取：${describeReward(pendingReward)}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'region-claim-btn';
      button.dataset.claim = '1';
      button.textContent = '自选器位';
      this.regionPendingEl.append(text, button);
      this.regionPendingEl.hidden = false;
    } else {
      this.regionPendingEl.hidden = true;
    }

    // 区域概览
    const summary = this.regionSummaryEl;
    summary.replaceChildren();
    const title = document.createElement('h3');
    title.className = 'region-summary-title';
    title.textContent = region.name;
    const theme = document.createElement('p');
    theme.className = 'region-summary-theme';
    theme.textContent = region.theme;
    const rows = document.createElement('div');
    rows.className = 'region-summary-rows';
    const addRow = (label: string, value: string): void => {
      const row = document.createElement('div');
      row.className = 'region-summary-row';
      const key = document.createElement('span');
      key.textContent = label;
      const val = document.createElement('b');
      val.textContent = value;
      row.append(key, val);
      rows.append(row);
    };
    addRow('关卡目标', region.objective);
    addRow('奖励用途', region.rewardUse);
    addRow('区域状态', regionStateLabel(region.id, progress.state));
    addRow('天光', `${region.art.light} · 点睛：${region.art.accent}`);
    summary.append(title, theme, rows);

    const gates = document.createElement('div');
    gates.className = 'region-gates';
    for (const gate of region.gates) {
      const done = isGateSatisfied(state, gate);
      const row = document.createElement('span');
      row.className = `region-gate${done ? ' is-done' : ''}${gate.deferred ? ' is-deferred' : ''}`;
      row.textContent = `${done ? '✓' : '·'} ${gate.label}${gate.deferred ? '（该地域接入后计入）' : ''}`;
      gates.append(row);
    }
    summary.append(gates);

    // 关卡列表
    const stagesEl = this.regionStagesEl;
    stagesEl.replaceChildren();
    if (region.stages.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'region-empty';
      empty.textContent = '这一地域的关卡尚未接入；设计稿见 docs/REGIONS.md。';
      stagesEl.append(empty);
      return;
    }
    for (const stage of region.stages) {
      stagesEl.append(this.buildRegionStageCard(state, region, stage, progress.cleared));
    }
  }

  private buildRegionStageCard(
    state: GameState,
    region: RegionDef,
    stage: RegionStageDef,
    cleared: number,
  ): HTMLElement {
    const card = document.createElement('div');
    const passed = cleared > stage.index;
    const available = regionStageUnlocked(state, stage);
    card.className = `region-stage${passed ? ' is-passed' : ''}${available ? '' : ' is-locked'}`;

    const head = document.createElement('div');
    head.className = 'region-stage-head';
    const glyph = document.createElement('span');
    glyph.className = 'region-stage-glyph';
    glyph.style.setProperty('--unit-color', stage.enemy.color);
    glyph.textContent = stage.enemy.glyph;
    const info = document.createElement('div');
    info.className = 'region-stage-info';
    const name = document.createElement('b');
    name.textContent = stage.name;
    const sub = document.createElement('span');
    sub.textContent = `${stage.enemy.name}「${stage.enemy.title}」 · ${stage.anchor} · ${stage.roundCap} 回合上限`;
    info.append(name, sub);
    head.append(glyph, info);
    card.append(head);

    const note = document.createElement('p');
    note.className = 'region-stage-note';
    note.textContent = stage.lore.note;
    card.append(note);

    const tiers = document.createElement('div');
    tiers.className = 'region-tier-list';
    const progress = regionProgress(state, region.id);
    stage.tiers.forEach((tier, tierIndex) => {
      const granted = ((progress.tiers[stage.index] ?? 0) & (1 << tierIndex)) !== 0;
      const row = document.createElement('div');
      row.className = `region-tier${granted ? ' is-granted' : ''}`;
      const label = document.createElement('b');
      label.textContent = tier.label;
      const cond = document.createElement('span');
      cond.className = 'region-tier-cond';
      cond.textContent = tier.condition;
      const reward = document.createElement('span');
      reward.className = 'region-tier-reward';
      reward.textContent = tier.rewards.map((item) => describeReward(item)).join(' + ');
      const state_ = document.createElement('span');
      state_.className = 'region-tier-state';
      state_.textContent = granted ? '已猎获' : '未得';
      row.append(label, cond, reward, state_);
      tiers.append(row);
    });
    card.append(tiers);

    const foot = document.createElement('div');
    foot.className = 'region-stage-foot';
    const status = document.createElement('span');
    status.textContent = available
      ? passed
        ? '已通过 · 可复猎练手（每档只发一次）'
        : '可入阵'
      : '需先通过上一关';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'region-fight-btn';
    button.dataset.stage = stage.id;
    button.disabled = !available;
    button.textContent = passed ? '再猎一次' : '入阵';
    foot.append(status, button);
    card.append(foot);
    return card;
  }

  /* ---------------------------------------------------------------- 器位自选 */

  private openSlotPicker(): void {
    const state = this.currentState;
    if (!state) return;
    const reward = pendingGearRewardOf(state.pendingGearStageId);
    if (!reward) return;
    this.slotPickerOptionsEl.replaceChildren();
    SLOTS.forEach((slot, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'slot-picker-option';
      button.dataset.slot = String(index);
      const glyph = document.createElement('span');
      glyph.textContent = slot.glyph;
      const label = document.createElement('b');
      label.textContent = slot.label;
      button.append(glyph, label);
      this.slotPickerOptionsEl.append(button);
    });
    byId('slot-picker-lead').textContent = `${describeReward(reward)}：为这件猎获选一个器位，选定后立即放入藏器匣。`;
    this.slotPickerEl.hidden = false;
  }

  private closeSlotPicker(): void {
    this.slotPickerEl.hidden = true;
  }

  /** 地域 Boss 的整身立绘：只有带 portrait 的关卡会显示位图，其余仍是字形徽。 */
  private bossPortraitUrl(id: BossPortraitId | undefined): string | null {
    if (id === 'wuming') return bossWumingUrl;
    if (id === 'xiwangmu-true') return bossXiwangmuTrueUrl;
    if (id === 'xiwangmu-world') return bossXiwangmuWorldUrl;
    return null;
  }

  private onTrialPrepared = (payload: TrialPreparedPayload): void => {
    window.clearTimeout(this.trialTimer);
    this.trialTimer = 0;
    this.activeTrial = null;
    this.activeTrialPrep = payload;
    this.trialEventIndex = 0;
    this.trialPlaybackDone = false;
    this.trialSkillTriggers = 0;
    this.trialPrepSelection = payload.skillId;
    this.applyState(payload.state, false);

    const endless = payload.mode === 'endless';
    const regionStage = payload.regionStage;
    const regionName = regionStage ? (regionDefById(regionStage.regionId)?.name ?? '地域') : '';
    byId('trial-kicker').textContent = regionStage
      ? `${regionName}`
      : endless ? '无尽祟途 · 每五层换一祟厄' : '镇祟塔 · 祟试';
    byId('trial-floor-label').textContent = regionStage
      ? regionStage.name
      : endless
        ? `无尽 · 第 ${payload.floorNumber} 层`
        : `第 ${payload.floorNumber} 层 / 共 ${payload.totalFloors} 层`;
    byId('trial-reward-label').textContent = regionStage ? '猎获度' : endless ? (payload.recordAvailable ? '新界' : '已越') : '首胜';
    byId('trial-reward').textContent = regionStage
      ? '丙 / 乙 / 甲'
      : formatNumber(endless ? (payload.recordAvailable ? payload.floor.reward : 0) : payload.floor.reward);
    const affixBar = byId('trial-affix-bar');
    if (endless && payload.affix) {
      affixBar.hidden = false;
      byId('trial-affix-glyph').textContent = payload.affix.glyph;
      byId('trial-affix-name').textContent = payload.affix.name;
      byId('trial-affix-desc').textContent = payload.affix.desc;
      byId('trial-best').textContent = formatNumber(payload.state.endlessBest);
    } else {
      affixBar.hidden = true;
    }
    this.trialBoonOverlayEl.hidden = true;
    this.trialBoonOverlayEl.querySelectorAll<HTMLButtonElement>('button[data-boon]').forEach((button) => { button.disabled = false; });
    this.trialBoonsEl.hidden = true;
    byId('trial-result').hidden = true;
    byId('trial-result').classList.remove('is-defeat');
    byId<HTMLButtonElement>('trial-skip').hidden = true;
    byId<HTMLButtonElement>('trial-done').hidden = true;
    byId<HTMLButtonElement>('trial-retry').hidden = true;
    byId<HTMLButtonElement>('trial-next').hidden = true;
    byId<HTMLButtonElement>('trial-endless').hidden = true;
    byId('trial-tip').textContent = '战策待定：选好战策，再入阵开战。';
    byId('trial-round').textContent = '战前';
    this.trialPanelEl.querySelectorAll('.trial-float').forEach((el) => el.remove());
    this.trialPrepKickerEl.textContent = regionStage
      ? `${regionName} · ${regionStage.name} · 战前择策`
      : `${endless ? '无尽祟途' : '镇祟塔'} · 第 ${payload.floorNumber} 层 · 战前择策`;
    const enemy = payload.floor.enemy;
    const affixNote = payload.affix ? ` 祟厄「${payload.affix.name}」：${payload.affix.desc}` : '';
    if (regionStage) {
      const modifierNotes = regionStage.modifiers.map((modifier) => {
        if (modifier.kind === 'shield') return `敌方开场护盾 ${Math.round(modifier.ratio * 100)}%`;
        if (modifier.kind === 'regen') return `敌方每 ${modifier.every} 回合回复 ${Math.round(modifier.ratio * 100)}%`;
        if (modifier.kind === 'rift') return `半血后每回合双方各受 ${Math.round(modifier.ratio * 100)}% 最大气血`;
        return '';
      }).filter(Boolean).join(' · ');
      const tierNote = regionStage.tiers.map((tier) => `${tier.label}：${tier.condition}`).join('；');
      this.trialPrepSubEl.textContent = `${enemy.name}「${enemy.title}」挡在阵前。${regionStage.hint}`
        + ` 限时 ${regionStage.roundCap} 回合。${modifierNotes ? `机关：${modifierNotes}。` : ''}${tierNote}`;
    } else {
      this.trialPrepSubEl.textContent = `${enemy.name}「${enemy.title}」挡在阵前。${payload.floor.hint}${affixNote}`;
    }
    this.renderTrialPrepIntent(payload.intent);
    this.renderTrialSkillOptions();
    this.trialPrepOverlayEl.hidden = false;
    byId<HTMLButtonElement>('trial-prep-start').disabled = false;
    this.trialPanelEl.hidden = false;
    this.renderTrialBoons([]);
  };

  /** 战前情报：这一层敌人会不会亮出意图（读招），亮哪一种。 */
  private renderTrialPrepIntent(intent: TrialPreparedPayload['intent']): void {
    const el = byId('trial-prep-intent');
    el.replaceChildren();
    if (!intent) {
      el.hidden = true;
      return;
    }
    const glyph = document.createElement('span');
    glyph.className = 'trial-prep-intent-glyph';
    glyph.setAttribute('aria-hidden', 'true');
    glyph.textContent = intent.glyph;
    const tag = document.createElement('span');
    tag.className = 'trial-prep-intent-tag';
    tag.textContent = '敌方意图';
    const name = document.createElement('b');
    name.className = 'trial-prep-intent-name';
    name.textContent = intent.name;
    const desc = document.createElement('span');
    desc.className = 'trial-prep-intent-desc';
    desc.textContent = intent.desc;
    el.append(glyph, tag, name, desc);
    el.hidden = false;
  }

  private renderTrialSkillOptions(): void {
    this.trialPrepOptionsEl.replaceChildren();
    const intent = this.activeTrialPrep?.intent ?? null;
    for (const skill of TRIAL_SKILLS) {
      const selected = skill.id === this.trialPrepSelection;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `trial-skill${selected ? ' is-selected' : ''}`;
      button.dataset.skill = skill.id;
      button.setAttribute('aria-pressed', String(selected));
      const glyph = document.createElement('span');
      glyph.className = 'trial-skill-glyph';
      glyph.setAttribute('aria-hidden', 'true');
      glyph.textContent = skill.glyph;
      const info = document.createElement('span');
      info.className = 'trial-skill-info';
      const head = document.createElement('span');
      head.className = 'trial-skill-head';
      const title = document.createElement('b');
      title.className = 'trial-skill-title';
      title.textContent = skill.title;
      const tagline = document.createElement('em');
      tagline.className = 'trial-skill-tagline';
      tagline.textContent = skill.tagline;
      head.append(title, tagline);
      const desc = document.createElement('span');
      desc.className = 'trial-skill-rule';
      desc.textContent = skill.desc;
      const trigger = document.createElement('span');
      trigger.className = 'trial-skill-trigger';
      // 截脉只对会亮出意图的层有效：没有意图的层直接把话说明白，避免玩家白选。
      const noIntentNote = skill.id === 'interrupt' && !intent ? '（此层无意图可截）' : '';
      trigger.textContent = `触发 · ${skill.trigger}${noIntentNote}`;
      info.append(head, desc, trigger);
      const chosen = document.createElement('span');
      chosen.className = 'trial-skill-chosen';
      chosen.textContent = selected ? '已选' : '选此策';
      button.append(glyph, info, chosen);
      this.trialPrepOptionsEl.append(button);
    }
  }

  private onTrialStarted = (payload: TrialStartedPayload): void => {
    window.clearTimeout(this.trialTimer);
    this.trialTimer = 0;
    this.activeTrial = payload;
    this.activeTrialPrep = null;
    this.trialPrepOverlayEl.hidden = true;
    this.trialEventIndex = 0;
    this.trialPlaybackDone = false;
    this.trialSkillTriggers = 0;
    this.trialEventDelay = payload.result.events.length > 32 ? 300 : 420;
    // 首通奖励已经由控制器入账；在这里同步到背后的面板，关掉祟试后即是新进度。
    this.applyState(payload.state, false);

    const endless = payload.mode === 'endless';
    const regionStage = payload.region?.stage ?? null;
    const regionName = regionStage ? (regionDefById(regionStage.regionId)?.name ?? '地域') : '';
    byId('trial-kicker').textContent = regionStage
      ? regionName
      : endless ? '无尽祟途 · 每五层换一祟厄' : '镇祟塔 · 祟试';
    byId('trial-floor-label').textContent = regionStage
      ? regionStage.name
      : endless
        ? `无尽 · 第 ${payload.floorNumber} 层`
        : `第 ${payload.floorNumber} 层 / 共 ${payload.totalFloors} 层`;
    byId('trial-reward-label').textContent = regionStage ? '猎获度' : endless ? (payload.recordAvailable ? '新界' : '已越') : '首胜';
    byId('trial-reward').textContent = regionStage
      ? '丙 / 乙 / 甲'
      : formatNumber(endless ? (payload.recordAvailable ? payload.floor.reward : 0) : payload.floor.reward);
    const affixBar = byId('trial-affix-bar');
    if (endless && payload.affix) {
      affixBar.hidden = false;
      byId('trial-affix-glyph').textContent = payload.affix.glyph;
      byId('trial-affix-name').textContent = payload.affix.name;
      byId('trial-affix-desc').textContent = payload.affix.desc;
      byId('trial-best').textContent = formatNumber(payload.endlessBest);
    } else {
      affixBar.hidden = true;
    }
    this.trialBoonOverlayEl.hidden = true;
    this.renderTrialBoons(payload.boons);
    const skill = trialSkillById(payload.skillId) ?? TRIAL_SKILLS[0];
    byId('trial-skill-name').textContent = skill.title;
    byId('trial-skill-desc').textContent = skill.desc;
    byId('trial-skill-count').textContent = '尚未触发';
    byId('trial-skill-bar').classList.remove('is-triggered');
    byId('trial-next').textContent = '下一层';
    this.renderTrialUnit('player', payload.player, payload.result.playerMaxHp);
    this.renderTrialUnit('enemy', payload.enemy, payload.result.enemyMaxHp, regionStage?.portrait);
    this.applyTrialHp(payload.result.playerMaxHp, payload.result.playerMaxHp, payload.result.enemyMaxHp, payload.result.enemyMaxHp, payload.result.enemyShield);
    byId('trial-round').textContent = '第 1 回合';
    byId('trial-tip').textContent = '祟气涌动，自动过招中…';
    this.trialPanelEl.querySelectorAll('.trial-float').forEach((el) => el.remove());
    byId('trial-result').hidden = true;
    byId('trial-result').classList.remove('is-defeat');
    byId('trial-result-seal').textContent = '胜';
    byId<HTMLButtonElement>('trial-skip').hidden = false;
    byId<HTMLButtonElement>('trial-done').hidden = true;
    byId<HTMLButtonElement>('trial-retry').hidden = true;
    byId<HTMLButtonElement>('trial-next').hidden = true;
    byId<HTMLButtonElement>('trial-endless').hidden = true;

    const log = byId('trial-log');
    log.replaceChildren();
    this.appendTrialLog('卷首', `祟试启 · ${payload.floor.hint}`, 'intro');
    this.trialPanelEl.hidden = false;
    this.trialTimer = window.setTimeout(() => this.playNextTrialEvent(), 520);
  };

  private renderTrialUnit(
    side: 'player' | 'enemy',
    unit: TrialStartedPayload['player'],
    maxHp: number,
    portrait?: BossPortraitId,
  ): void {
    const prefix = `trial-${side}`;
    const sideEl = byId(`${prefix}-side`);
    sideEl.style.setProperty('--unit-color', unit.color);
    sideEl.classList.remove('is-acting', 'is-hit', 'is-dodging', 'is-stunned', 'is-enraged');
    byId(`${prefix}-name`).textContent = unit.name;
    byId(`${prefix}-title`).textContent = unit.title;
    byId(`${prefix}-glyph`).textContent = unit.glyph;
    if (side === 'enemy') {
      const url = this.bossPortraitUrl(portrait);
      sideEl.classList.toggle('has-portrait', Boolean(url));
      this.enemyPortraitEl.hidden = !url;
      if (url) this.enemyPortraitEl.src = url;
      else this.enemyPortraitEl.removeAttribute('src');
    }
    byId(`${prefix}-hp-max`).textContent = formatNumber(maxHp);
    byId(`${prefix}-atk`).textContent = formatNumber(unit.stats.attack);
    byId(`${prefix}-def`).textContent = formatNumber(unit.stats.defense);
    byId(`${prefix}-agi`).textContent = formatNumber(unit.stats.agility);
  }

  private applyTrialHp(
    playerHp: number,
    playerMaxHp: number,
    enemyHp: number,
    enemyMaxHp: number,
    enemyShield = 0,
  ): void {
    this.enemyShieldEl.hidden = enemyShield <= 0;
    this.enemyShieldValueEl.textContent = formatNumber(Math.max(0, enemyShield));
    byId('trial-player-hp').textContent = formatNumber(Math.max(0, playerHp));
    byId('trial-enemy-hp').textContent = formatNumber(Math.max(0, enemyHp));
    byId('trial-player-hp-max').textContent = formatNumber(playerMaxHp);
    byId('trial-enemy-hp-max').textContent = formatNumber(enemyMaxHp);
    const playerPercent = Math.max(0, Math.min(100, (playerHp / Math.max(1, playerMaxHp)) * 100));
    const enemyPercent = Math.max(0, Math.min(100, (enemyHp / Math.max(1, enemyMaxHp)) * 100));
    byId('trial-player-hpbar').style.width = `${playerPercent}%`;
    byId('trial-enemy-hpbar').style.width = `${enemyPercent}%`;
    byId('trial-player-hpbar').classList.toggle('is-low', playerPercent <= 30);
    byId('trial-enemy-hpbar').classList.toggle('is-low', enemyPercent <= 30);
  }

  private appendTrialLog(round: string, text: string, kind = ''): void {
    const log = byId('trial-log');
    const line = document.createElement('div');
    line.className = `trial-log-line${kind ? ` trial-log-line--${kind}` : ''}`;
    const roundSpan = document.createElement('span');
    roundSpan.className = 'trial-log-round';
    roundSpan.textContent = round;
    const textSpan = document.createElement('span');
    textSpan.textContent = text;
    line.append(roundSpan, textSpan);
    log.prepend(line);
    while (log.children.length > 3) log.lastElementChild?.remove();
  }

  private rebuildTrialLogTail(payload: TrialStartedPayload): void {
    const log = byId('trial-log');
    log.replaceChildren();
    this.appendTrialLog('卷首', `祟试启 · ${payload.floor.hint}`, 'intro');
    for (const event of payload.result.events.slice(-3)) {
      this.appendTrialLog(`第${event.round}回合`, event.text, event.kind);
    }
  }

  private flashTrialClass(el: HTMLElement, className: string, duration: number): void {
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    window.setTimeout(() => el.classList.remove(className), duration);
  }

  private spawnTrialFloat(sideEl: HTMLElement, text: string, modifier = ''): void {
    const float = document.createElement('span');
    float.className = `trial-float${modifier ? ` trial-float--${modifier}` : ''}`;
    float.textContent = text;
    sideEl.append(float);
    window.setTimeout(() => float.remove(), 940);
  }

  private renderTrialEvent(event: TrialEvent, payload: TrialStartedPayload): void {
    const playerSide = byId('trial-player-side');
    const enemySide = byId('trial-enemy-side');
    const sideOf = (actor: TrialEvent['source']): HTMLElement => (actor === 'player' ? playerSide : enemySide);
    const sourceSide = sideOf(event.source);
    const targetSide = sideOf(event.target);
    byId('trial-round').textContent = `第 ${event.round} 回合`;

    if (event.kind === 'phase') {
      this.flashTrialClass(sourceSide, 'is-acting', 420);
      sourceSide.classList.add('is-enraged');
      if (event.damage > 0) byId('trial-enemy-atk').textContent = formatNumber(event.damage);
      this.spawnTrialFloat(sourceSide, '狂祟', 'phase');
      audio.playTrialHit(true, true);
      this.applyTrialHp(event.hpPlayer, payload.result.playerMaxHp, event.hpEnemy, payload.result.enemyMaxHp, event.enemyShield);
      this.appendTrialLog(`第${event.round}回合`, event.text, 'phase');
      return;
    }
    if (event.kind === 'shield') {
      // 敌方护盾：入场、重新凝出或被击破。
      this.flashTrialClass(sourceSide, 'is-acting', 320);
      const broken = /击破/.test(event.text);
      this.spawnTrialFloat(targetSide, broken ? '破盾' : '护盾', 'shield');
      audio.playClick();
      this.applyTrialHp(event.hpPlayer, payload.result.playerMaxHp, event.hpEnemy, payload.result.enemyMaxHp, event.enemyShield);
      this.appendTrialLog(`第${event.round}回合`, event.text, 'shield');
      return;
    }
    if (event.kind === 'regen') {
      // 敌方按回合回复：只提示回复量，不打断演出节奏。
      this.flashTrialClass(sourceSide, 'is-acting', 300);
      if (event.heal > 0) this.spawnTrialFloat(sourceSide, `调息 +${formatNumber(event.heal)}`, 'heal');
      this.applyTrialHp(event.hpPlayer, payload.result.playerMaxHp, event.hpEnemy, payload.result.enemyMaxHp, event.enemyShield);
      this.appendTrialLog(`第${event.round}回合`, event.text, 'regen');
      return;
    }
    if (event.kind === 'rift') {
      // 裂隙：双方同时掉血，拖时间对谁都没有好处。
      this.flashTrialClass(playerSide, 'is-hit', 360);
      this.flashTrialClass(enemySide, 'is-hit', 360);
      this.spawnTrialFloat(playerSide, `裂隙 -${formatNumber(event.damage)}`, 'crit');
      this.spawnTrialFloat(enemySide, '裂隙', 'phase');
      byId('trial-tip').textContent = event.text;
      audio.playTrialHit(true, true);
      this.applyTrialHp(event.hpPlayer, payload.result.playerMaxHp, event.hpEnemy, payload.result.enemyMaxHp, event.enemyShield);
      this.appendTrialLog(`第${event.round}回合`, event.text, 'rift');
      return;
    }
    if (event.kind === 'intent') {
      // 读招：敌方亮出意图，下一击按预告结算（截脉可当场截断）。
      this.flashTrialClass(sourceSide, 'is-acting', 420);
      const intentName = /「(.+?)」/.exec(event.text)?.[1] ?? '意图';
      this.spawnTrialFloat(sourceSide, `意图「${intentName}」`, 'intent');
      byId('trial-tip').textContent = `${event.text}。可择截脉断其势，或以磐石硬接。`;
      audio.playClick();
      this.applyTrialHp(event.hpPlayer, payload.result.playerMaxHp, event.hpEnemy, payload.result.enemyMaxHp, event.enemyShield);
      this.appendTrialLog(`第${event.round}回合`, event.text, 'intent');
      return;
    }
    if (event.kind === 'skill') {
      const skill = trialSkillById(payload.skillId) ?? TRIAL_SKILLS[0];
      this.trialSkillTriggers += 1;
      byId('trial-skill-count').textContent = `已触发 ${this.trialSkillTriggers} 次`;
      byId('trial-skill-bar').classList.add('is-triggered');
      if (event.damage > 0) {
        this.flashTrialClass(sourceSide, 'is-acting', 360);
        this.flashTrialClass(targetSide, 'is-hit', 420);
        this.spawnTrialFloat(targetSide, `${event.crit ? '暴击 ' : ''}${skill.skillName} -${formatNumber(event.damage)}`, 'skill');
        audio.playTrialHit(event.crit, true);
      } else if (event.heal > 0) {
        this.flashTrialClass(sourceSide, 'is-acting', 360);
        this.spawnTrialFloat(sourceSide, `${skill.skillName} +${formatNumber(event.heal)}`, 'heal');
        audio.playTrialHit(false, true);
      } else {
        // 不带伤害也不带回血的战技：磐石凝出罡气、截脉截断意图。
        this.flashTrialClass(sourceSide, 'is-acting', 360);
        this.spawnTrialFloat(sourceSide, skill.skillName, 'skill');
        audio.playTrialHit(false, true);
      }
      this.applyTrialHp(event.hpPlayer, payload.result.playerMaxHp, event.hpEnemy, payload.result.enemyMaxHp, event.enemyShield);
      this.appendTrialLog(`第${event.round}回合`, event.text, 'skill');
      return;
    }
    if (event.kind === 'stunned') {
      this.flashTrialClass(sourceSide, 'is-stunned', 360);
      this.spawnTrialFloat(sourceSide, '击晕', 'stun');
      audio.playClick();
    } else if (event.kind === 'dodge') {
      this.flashTrialClass(sourceSide, 'is-acting', 260);
      this.flashTrialClass(targetSide, 'is-dodging', 360);
      this.spawnTrialFloat(targetSide, '闪避', 'dodge');
      audio.playClick();
    } else {
      this.flashTrialClass(sourceSide, 'is-acting', 260);
      this.flashTrialClass(targetSide, 'is-hit', 360);
      const prefix = event.kind === 'combo' ? '连击 ' : event.kind === 'counter' ? '反击 ' : '';
      const critText = event.crit ? '暴击 ' : '';
      this.spawnTrialFloat(targetSide, `${prefix}${critText}-${formatNumber(event.damage)}`, event.crit ? 'crit' : event.kind === 'attack' ? '' : 'special');
      if (event.heal > 0) this.spawnTrialFloat(sourceSide, `+${formatNumber(event.heal)}`, 'heal');
      audio.playTrialHit(event.crit, event.kind !== 'attack');
    }
    if (event.shield > 0) this.spawnTrialFloat(playerSide, `罡气 -${formatNumber(event.shield)}`, 'shield');
    this.applyTrialHp(event.hpPlayer, payload.result.playerMaxHp, event.hpEnemy, payload.result.enemyMaxHp, event.enemyShield);
    this.appendTrialLog(`第${event.round}回合`, event.text, event.kind);
  }

  private playNextTrialEvent(): void {
    const payload = this.activeTrial;
    if (!payload) return;
    if (this.trialEventIndex >= payload.result.events.length) {
      this.finishTrialPlayback();
      return;
    }
    const event = payload.result.events[this.trialEventIndex];
    this.trialEventIndex += 1;
    this.renderTrialEvent(event, payload);
    const delay = event.kind === 'stunned' ? Math.min(this.trialEventDelay, 360) : this.trialEventDelay;
    if (this.trialEventIndex >= payload.result.events.length) {
      this.trialTimer = window.setTimeout(() => this.finishTrialPlayback(), delay + 180);
    } else {
      this.trialTimer = window.setTimeout(() => this.playNextTrialEvent(), delay);
    }
  }

  private skipTrialPlayback(): void {
    const payload = this.activeTrial;
    if (!payload || this.trialPlaybackDone) return;
    window.clearTimeout(this.trialTimer);
    this.trialTimer = 0;
    this.trialEventIndex = payload.result.events.length;
    this.rebuildTrialLogTail(payload);
    this.finishTrialPlayback();
  }

  private finishTrialPlayback(): void {
    const payload = this.activeTrial;
    if (!payload) return;
    window.clearTimeout(this.trialTimer);
    this.trialTimer = 0;
    this.trialPlaybackDone = true;
    const { result } = payload;
    this.trialSkillTriggers = result.events.filter((event) => event.kind === 'skill').length;
    byId('trial-skill-count').textContent = this.trialSkillTriggers > 0 ? `已触发 ${this.trialSkillTriggers} 次` : '尚未触发';
    byId('trial-skill-bar').classList.toggle('is-triggered', this.trialSkillTriggers > 0);
    this.applyTrialHp(result.playerHp, result.playerMaxHp, result.enemyHp, result.enemyMaxHp, result.enemyShield);
    byId('trial-round').textContent = result.timedOut ? '劫数已尽' : `第 ${result.rounds} 回合`;
    const resultEl = byId('trial-result');
    resultEl.hidden = false;
    resultEl.classList.toggle('is-defeat', !result.victory);
    byId('trial-result-seal').textContent = result.victory ? '胜' : '败';
    byId<HTMLButtonElement>('trial-skip').hidden = true;
    const done = byId<HTMLButtonElement>('trial-done');
    done.hidden = false;
    if (payload.mode === 'region' && payload.region) {
      const { stage, achieved, granted, rewardTexts, pendingSlotChoice, newTitles } = payload.region;
      byId('trial-endless').hidden = true;
      byId<HTMLButtonElement>('trial-next').hidden = true;
      byId<HTMLButtonElement>('trial-retry').hidden = false;
      byId<HTMLButtonElement>('trial-retry').textContent = '再猎一次';
      done.textContent = result.victory ? '收下' : '退下';
      const turnsLeft = Math.max(0, result.turnCap - result.turns);
      if (result.victory) {
        const tierText = achieved.map((tier) => tier.label).join(' / ');
        byId('trial-result-title').textContent = achieved.length > 0 ? `猎获 · ${tierText}` : '猎获';
        byId('trial-result-reward').textContent = granted.length > 0
          ? rewardTexts.join(' · ')
          : '此档奖励此前已领过 · 可复猎练手';
        byId('trial-tip').textContent = `余 ${turnsLeft} 回合（上限 ${result.turnCap}）· 气血 ${Math.round((result.playerHp / Math.max(1, result.playerMaxHp)) * 100)}%。`
          + (pendingSlotChoice ? '收下后可为猎获自选器位。' : '')
          + (newTitles.length > 0 ? ' 已解锁新称号，可在顶栏更换。' : '');
        byId('trial-result-seal').textContent = achieved.length > 0 ? achieved[achieved.length - 1].label : '胜';
      } else {
        byId('trial-result-title').textContent = result.timedOut ? '裂隙已合' : '力有不逮';
        byId('trial-result-reward').textContent = result.timedOut
          ? `${stage.roundCap} 回合内未能猎获`
          : `未能猎获「${stage.enemy.name}」`;
        byId('trial-tip').textContent = '可再猎一次，或退下整备。每档奖励只发一次，重复猎获不再重复发放。';
        byId('trial-result-seal').textContent = '败';
      }
    } else if (payload.mode === 'endless') {
      byId('trial-endless').hidden = true;
      if (result.victory) {
        byId('trial-result-title').textContent = payload.firstClear ? '新界已越' : '祟退';
        byId('trial-result-reward').textContent = payload.firstClear
          ? `新界首胜 · 灵髓 +${formatNumber(payload.reward)} · 最高 ${formatNumber(payload.state.endlessBest)} 层`
          : `此界已越 · 最高 ${formatNumber(payload.state.endlessBest)} 层 · 可续签前行`;
        byId('trial-tip').textContent = `祟气暂退。可择一吉签往第 ${payload.floorNumber + 1} 层，或止步收下。`;
        done.textContent = '止步';
        byId<HTMLButtonElement>('trial-retry').hidden = true;
        byId<HTMLButtonElement>('trial-retry').textContent = '再入祟途';
        byId<HTMLButtonElement>('trial-next').hidden = false;
        byId('trial-next').textContent = '择签 · 下一层';
      } else {
        byId('trial-result-title').textContent = result.timedOut ? '劫数已尽' : '力有不逮';
        byId('trial-result-reward').textContent = `祟途止于第 ${payload.floorNumber} 层 · 最高 ${formatNumber(payload.state.endlessBest)} 层保留`;
        byId('trial-tip').textContent = `未能续行。可再入祟途（从第 ${endlessCheckpointFloor(payload.state.endlessBest)} 层出发），或退下整备。`;
        done.textContent = '退下';
        const retryBtn = byId<HTMLButtonElement>('trial-retry');
        retryBtn.hidden = false;
        retryBtn.textContent = '再入祟途';
        byId<HTMLButtonElement>('trial-next').hidden = true;
      }
    } else {
      const finalVictory = result.victory && payload.firstClear && payload.state.towerCleared >= payload.totalFloors;
      byId('trial-result-title').textContent = result.victory
        ? finalVictory
          ? '镇祟塔圆满'
          : '祟退'
        : result.timedOut
          ? '劫数已尽'
          : '力有不逮';
      const trialChargeReward = payload.chopChargesGain > 0 ? ` · 砍树次数 +${payload.chopChargesGain}` : '';
      byId('trial-result-reward').textContent = result.victory
        ? payload.firstClear
          ? `首胜 · 灵髓 +${formatNumber(payload.reward)}${trialChargeReward}`
          : '此层已净 · 再战无首胜'
        : '未伤根本 · 可整备后再来';
      byId('trial-tip').textContent = result.victory
        ? payload.hasNextFloor
          ? '祟气暂退。可择一吉签往下一层，或收下奖励。'
          : '十层皆净，镇祟塔圆满。可收下奖励。'
        : '未能破关。可再试一次，或退下整备。';
      done.textContent = result.victory ? '收下' : '退下';
      const retryBtn = byId<HTMLButtonElement>('trial-retry');
      retryBtn.hidden = result.victory;
      retryBtn.textContent = '再试一次';
      byId<HTMLButtonElement>('trial-next').hidden = !(result.victory && payload.firstClear && payload.hasNextFloor);
      byId('trial-next').textContent = result.victory && payload.firstClear && payload.hasNextFloor ? '择签 · 下一层' : '下一层';
      byId<HTMLButtonElement>('trial-endless').hidden = !finalVictory;
    }
    audio.playTrialResult(result.victory);
  }

  private closeTrialPanel(): void {
    const hadActiveTrial = this.activeTrial !== null;
    const hadPrep = this.activeTrialPrep !== null;
    window.clearTimeout(this.trialTimer);
    this.trialTimer = 0;
    this.activeTrial = null;
    this.activeTrialPrep = null;
    this.trialEventIndex = 0;
    this.trialPlaybackDone = false;
    this.trialSkillTriggers = 0;
    this.trialPanelEl.hidden = true;
    this.trialBoonOverlayEl.hidden = true;
    this.trialPrepOverlayEl.hidden = true;
    this.releaseFocus();
    this.trialPanelEl.querySelectorAll('.trial-float').forEach((el) => el.remove());
    byId('trial-result').hidden = true;
    byId('trial-endless').hidden = true;
    if (hadActiveTrial || hadPrep) bus.emit(EVENTS.uiTrialClosed);
    // 猎王甲档留下的「器位自选」猎获：关掉战斗后直接弹出选择，不让玩家错过。
    if (hadActiveTrial && pendingGearRewardOf(this.currentState?.pendingGearStageId ?? null)) {
      this.openSlotPicker();
    }
  }

  private retryTrial(): void {
    if (!this.activeTrial) return;
    const stageId = this.activeTrial.region?.stage.id ?? null;
    this.closeTrialPanel();
    if (stageId) {
      bus.emit(EVENTS.uiStartRegionStage, stageId);
      return;
    }
    bus.emit(EVENTS.uiStartTrial);
  }

  private nextTrial(): void {
    if (!this.activeTrial) return;
    if (!this.trialPlaybackDone || !this.activeTrial.result.victory) return;
    if (this.activeTrial.mode === 'endless') {
      this.openTrialBoons();
      return;
    }
    if (!this.activeTrial.firstClear || !this.activeTrial.hasNextFloor) return;
    this.openTrialBoons();
  }

  private renderTrialBoons(boons: TrialStartedPayload['boons']): void {
    this.trialBoonsEl.replaceChildren();
    if (!boons || boons.length === 0) {
      this.trialBoonsEl.hidden = true;
      return;
    }
    this.trialBoonsEl.hidden = false;
    for (const def of TRIAL_BOONS) {
      const count = boons.filter((id) => id === def.id).length;
      if (count <= 0) continue;
      const chip = document.createElement('span');
      chip.className = 'trial-boon-chip';
      chip.title = `${def.title} · ${def.desc}`;
      chip.textContent = `${def.glyph} ${def.name}${count > 1 ? ` ×${count}` : ''}`;
      this.trialBoonsEl.append(chip);
    }
  }

  private openTrialBoons(): void {
    this.trialBoonOptionsEl.replaceChildren();
    for (const def of TRIAL_BOONS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'trial-boon-option';
      button.dataset.boon = def.id;
      button.innerHTML = [
        '<span class="trial-boon-glyph" aria-hidden="true"></span>',
        '<span class="trial-boon-info">',
        '<span class="trial-boon-head"><b></b><em></em></span>',
        '<span class="trial-boon-desc"></span>',
        '</span>',
      ].join('');
      button.querySelector('.trial-boon-glyph')!.textContent = def.glyph;
      button.querySelector('.trial-boon-head b')!.textContent = def.name;
      button.querySelector('.trial-boon-head em')!.textContent = def.title;
      button.querySelector('.trial-boon-desc')!.textContent = def.desc;
      this.trialBoonOptionsEl.append(button);
    }
    this.trialBoonOverlayEl.hidden = false;
  }

  private renderGearDetail(): void {
    const state = this.currentState;
    if (this.selectedSlot === null || !state) return;
    const slotId = this.selectedSlot;
    const item = state.equipped[slotId] ?? null;
    if (!item) {
      this.closeGearDetail();
      return;
    }

    const quality = QUALITIES[item.qualityIndex];
    const temper = clampTemperLevel(state.tempers[slotId] ?? 0);
    const rune = runeByItem(item);
    const cost = temperCost(temper);
    this.gearDetailEl.style.setProperty('--q', quality.color);
    this.detailGlyphEl.textContent = SLOTS[slotId].glyph;
    this.detailNameEl.textContent = item.name;
    this.detailMetaEl.textContent = `${quality.name}品 · ${SLOTS[slotId].label} · 基础道行 ${formatNumber(item.power)}`;
    this.detailPowerEl.textContent = formatNumber(effectiveItemPower(item, temper));
    this.detailRuneGlyphEl.textContent = rune.glyph;
    this.detailRuneNameEl.textContent = rune.name;
    this.detailRuneDescEl.textContent = runeSummary(item.rune, item.qualityIndex);
    const locked = item.locked === true;
    const refineCost = runeRefineCost(item.qualityIndex);
    this.detailRuneCostEl.textContent = `灵髓 ${formatNumber(refineCost)}`;
    this.detailRuneBtn.disabled = locked || state.essence < refineCost;
    this.detailRuneBtn.classList.toggle('is-ready', !locked && state.essence >= refineCost);
    this.detailRuneBtn.title = locked ? '已护纹，解锁后才能洗炼' : '消耗灵髓随机换一条不同器纹';
    this.detailLockBtn.textContent = locked ? '已护纹' : '护纹';
    this.detailLockBtn.classList.toggle('is-locked', locked);
    this.detailLockBtn.setAttribute('aria-pressed', String(locked));
    this.detailLockBtn.title = locked
      ? '已护纹：掉落选择不能替换此遗物（只能分解）；点击解锁后才能洗炼或重铸'
      : '护纹：锁定此遗物与当前器纹，掉落选择不能替换';
    const reforgeCost = runeReforgeCost(item.qualityIndex);
    this.detailReforgeCostEl.textContent = formatNumber(reforgeCost);
    this.detailReforgeOptionsEl.replaceChildren();
    this.detailReforgeOptionsEl.classList.toggle('is-locked', locked);
    for (const def of RUNES) {
      if (def.id === item.rune) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'reforge-chip';
      button.dataset.rune = def.id;
      button.disabled = locked || state.essence < reforgeCost;
      button.title = locked
        ? '已护纹，解锁后才能重铸'
        : `花费 灵髓 ${formatNumber(reforgeCost)}，定向重铸为「${def.name}」`;
      const glyph = document.createElement('span');
      glyph.className = 'reforge-chip-glyph';
      glyph.textContent = def.glyph;
      const label = document.createElement('span');
      label.textContent = def.name;
      button.append(glyph, label);
      this.detailReforgeOptionsEl.append(button);
    }
    const counts = runeCounts(state.equipped);
    const runeCount = counts[item.rune];
    const resonanceTier = runeResonanceTier(runeCount);
    const resonanceNext = nextRuneResonanceAt(runeCount);
    const resonanceLabel = RUNE_RESONANCE_LABELS[item.rune];
    this.detailResonanceHintEl.classList.toggle('is-active', resonanceTier > 0);
    if (resonanceTier > 0) {
      this.detailResonanceHintEl.textContent =
        `器纹共鸣：${rune.name} ${runeCount}/12 · ${RUNE_RESONANCE_TIER_NAMES[resonanceTier - 1]}（${resonanceLabel} +${formatRatePercent(runeResonanceBonus(item.rune, runeCount), 0)}）` +
        (resonanceNext === null ? ' · 已满' : ` · 下一重 ${resonanceNext} 件`);
    } else {
      this.detailResonanceHintEl.textContent = resonanceNext === null
        ? ''
        : `器纹共鸣：${rune.name} ${runeCount}/12 · 再 ${resonanceNext - runeCount} 件启一重（${resonanceLabel} +${formatRatePercent(runeResonanceBonus(item.rune, resonanceNext), 0)}）`;
    }
    const stats = effectiveItemStats(item, temper);
    this.detailPrimaryEls.attack.textContent = formatNumber(stats.attack);
    this.detailPrimaryEls.hp.textContent = formatNumber(stats.hp);
    this.detailPrimaryEls.defense.textContent = formatNumber(stats.defense);
    this.detailPrimaryEls.agility.textContent = formatNumber(stats.agility);
    this.detailBattleEl.replaceChildren();
    for (const def of BATTLE_STATS) {
      const value = stats[def.id];
      if (value <= 0) continue;
      const chip = document.createElement('span');
      chip.className = 'detail-battle-chip';
      chip.textContent = `${def.name} +${formatRatePercent(value)}`;
      this.detailBattleEl.append(chip);
    }
    this.detailBattleEl.hidden = this.detailBattleEl.childElementCount === 0;
    this.detailTemperLevelEl.textContent = `+${temper}`;
    this.detailTemperBonusEl.textContent = `道行加成 +${Math.round(temper * TEMPER_POWER_STEP * 100)}%`;
    this.detailTemperCostEl.textContent = cost === null ? '器位已圆满' : `灵髓 ${formatNumber(cost)}`;
    this.detailTemperBtn.textContent = cost === null ? '已圆满' : '淬炼';
    this.detailTemperBtn.disabled = cost === null || state.essence < cost;
    this.detailTemperBtn.classList.toggle('is-ready', cost !== null && state.essence >= cost);
  }

  private onEquipTempered = (payload: EquipTemperedPayload): void => {
    this.applyState(payload.state, true);
    this.flashGearCell(payload.slotId);
  };

  private onRuneRefined = (payload: EquipRuneRefinedPayload): void => {
    this.applyState(payload.state, false);
    this.flashGearCell(payload.slotId);
    this.flashRuneBlock();
  };

  private onRuneReforged = (payload: EquipRuneReforgedPayload): void => {
    this.applyState(payload.state, false);
    this.flashGearCell(payload.slotId);
    this.flashRuneBlock();
  };

  private onLockToggled = (payload: EquipLockToggledPayload): void => {
    this.applyState(payload.state, false);
    this.flashGearCell(payload.slotId);
  };

  private flashRuneBlock(): void {
    const runeBlock = this.gearDetailEl.querySelector<HTMLElement>('.gear-detail-rune');
    if (!runeBlock) return;
    runeBlock.classList.remove('rune-flash');
    void runeBlock.offsetWidth;
    runeBlock.classList.add('rune-flash');
  };

  private onStateSync = (payload: StateSyncPayload): void => {
    if (payload.reason === 'init' || payload.reason === 'reset') {
      this.clearLog();
    }
    if (payload.reason === 'reset' && this.revealOpen) {
      this.closeReveal();
    }
    if (payload.reason === 'reset') {
      this.closeGearDetail();
      this.closeCharacterPanel();
      this.closeTrialPanel();
      this.closeDropChoice();
      this.closeChargePanel();
      this.closeDailyPanel();
      this.closeStashPanel();
      this.closeGuidePanel();
      this.closeJourneyPanel();
      this.closeEvolutionPanel();
      this.hudToastEl.hidden = true;
      window.clearTimeout(this.breakthroughTimer);
      this.breakthroughOverlayEl.hidden = true;
    }
    this.applyState(payload.state, false);
  };

  private onPerf = (payload: PerfPayload): void => {
    this.fpsEl.textContent = String(Math.round(payload.fps));
  };

  private onLatency = (payload: LatencyPayload): void => {
    this.latencyEl.textContent = `${payload.ms.toFixed(1)} ms`;
  };

  private applyState(state: GameState, animatePower: boolean): void {
    this.currentState = state;
    this.ringPips.forEach((pip, index) => {
      pip.classList.toggle('active', index < state.ringProgress);
    });
    this.ringCountEl.textContent = String(state.ringProgress);
    const nextDropChance = dropChanceForRing(Math.min(RING_NEED, state.ringProgress + 1));
    this.ringChanceEl.textContent = `掉率 ${Math.round(nextDropChance * 100)}%`;
    this.ringRowEl.title = [
      `年轮机缘：${state.ringProgress} / ${RING_NEED} 点`,
      '每一点年轮都会提高掉宝概率：基础 6% + 年轮 × 7.5%，4 点封顶是 36%，并非必掉。',
      '每刀都会积累年轮（暴击、连击会额外多积累）；掉宝后年轮归零，「回环」会保留 1 点，「回响」器纹还有概率再留 1 点。',
      `下一刀至少积累 1 点年轮，保底掉率约 ${Math.round(nextDropChance * 100)}%；若暴击或连击，年轮与掉率还会更高。`,
    ].join('\n');
    this.chopChargesEl.textContent = formatNumber(state.chopCharges);
    this.chargeBtnEl.classList.toggle('is-empty', state.chopCharges <= 0);
    this.chargeBtnEl.title = `砍树次数 · 桃露 ${state.chopCharges}/${CHOP_CHARGE_CAP} · 点击查看获取途径`;
    this.chopBtnEl.classList.toggle('is-empty', state.chopCharges <= 0);
    this.chopHintEl.textContent = state.chopCharges <= 0 ? '桃露不足' : `余 ${formatNumber(state.chopCharges)} 次`;
    if (!this.chargePanelEl.hidden) this.renderChargePanel();
    this.updateDailyBar(state);
    this.updateJourneyButton(state);
    this.updateEvolutionButton(state);
    if (!this.journeyPanelEl.hidden) {
      this.renderJourneyPanel(state);
      if (this.activeJourneyView === 'codex') this.renderCodexView(state);
    }
    if (!this.evolutionPanelEl.hidden) this.renderEvolutionPanel(state);
    this.renderRealm(state);
    this.updateCoachTip(state);
    if (!this.guidePanelEl.hidden) this.renderGuideAdvice(state);
    this.stashCountEl.textContent = String(state.stash.length);
    if (!this.stashPanelEl.hidden) this.renderStashPanel();
    this.essenceEl.textContent = formatNumber(state.essence);
    this.chopsEl.textContent = formatNumber(state.chops);
    this.dropsStatEl.textContent = formatNumber(state.drops);
    const attributes = characterAttributes(state.equipped, state.tempers, state.realmLevel);
    this.primaryStatEls.attack.textContent = formatNumber(attributes.attack);
    this.primaryStatEls.hp.textContent = formatNumber(attributes.hp);
    this.primaryStatEls.defense.textContent = formatNumber(attributes.defense);
    this.primaryStatEls.agility.textContent = formatNumber(attributes.agility);
    this.sheetPrimaryEls.attack.textContent = formatNumber(attributes.attack);
    this.sheetPrimaryEls.hp.textContent = formatNumber(attributes.hp);
    this.sheetPrimaryEls.defense.textContent = formatNumber(attributes.defense);
    this.sheetPrimaryEls.agility.textContent = formatNumber(attributes.agility);
    for (const def of BATTLE_STATS) {
      this.battleStatEls[def.id].textContent = formatRatePercent(attributes[def.id]);
    }
    const critChance = totalCritChance(state.rootLevel, state.equipped, attributes);
    this.critStatEl.textContent = `${Math.round(critChance * 100)}%`;
    const allTrialCleared = state.towerCleared >= TRIAL_FLOORS.length;
    const allJourneyClaimed = isJourneyAllClaimed(state);
    // 顶栏称号：玩家可自选（state.titleId），未选或未解锁时自动取已获得里最高的一档。
    const shownTitle = resolveTitle(state);
    this.honorTitleEl.textContent = shownTitle.name;
    this.honorTitleEl.title = `当前称号「${shownTitle.name}」· 点击更换`;
    this.honorTitleEl.classList.toggle('is-honor', allTrialCleared || allJourneyClaimed || shownTitle.rank >= 4);
    this.honorTitleEl.classList.toggle('is-journey-honor', allJourneyClaimed);
    // 地域入口：有待领取的猎获时亮一个角标。
    const pendingGear = pendingGearRewardOf(state.pendingGearStageId);
    this.regionBadgeEl.hidden = !pendingGear;
    this.regionBadgeEl.textContent = '1';
    if (!this.titlePanelEl.hidden) this.renderTitlePanel(state);
    if (!this.regionPanelEl.hidden) this.renderRegionPanel(state);
    const hudAvatar = document.querySelector<HTMLElement>('.hud-avatar');
    if (hudAvatar) {
      hudAvatar.classList.toggle('is-zhensu', allTrialCleared);
      hudAvatar.classList.toggle('is-journeyman', allJourneyClaimed);
      const evoStage = evolutionStageForRealm(state.realmLevel);
      const evoPath = state.evolutionPath && evoStage > 0 ? evolutionPathById(state.evolutionPath) : undefined;
      hudAvatar.classList.toggle('evo-verdant', evoPath?.id === 'verdant');
      hudAvatar.classList.toggle('evo-crimson', evoPath?.id === 'crimson');
      hudAvatar.classList.toggle('evo-lunar', evoPath?.id === 'lunar');
      hudAvatar.classList.toggle('is-evolved', Boolean(evoPath));
      hudAvatar.dataset.evolution = evoPath ? `${evoPath.id}:${evoStage}` : 'none';
      const avatarGlyph = hudAvatar.querySelector('span');
      if (avatarGlyph) avatarGlyph.textContent = evoPath ? evoPath.glyph : '猿';
      else hudAvatar.textContent = evoPath ? evoPath.glyph : '猿';
      const heroLine = document.querySelector<HTMLElement>('.hero-line');
      if (heroLine) {
        heroLine.textContent = evoPath
          ? `灵猿小妖 · ${evoPath.stageTitles[Math.max(0, evoStage - 1)]}`
          : '灵猿小妖 · 无名';
      }
    }
    byId('trial-tile-state').textContent = allTrialCleared ? '无尽' : `第${state.towerCleared + 1}层`;
    byId('trial-btn').title = allTrialCleared
      ? `镇祟塔 · 已清净，可挑战无尽祟途${state.endlessBest > 0 ? `（最高 ${state.endlessBest} 层）` : ''}`
      : `镇祟塔 · 祟试第 ${state.towerCleared + 1} 层（自动战斗）`;
    this.dropCountEl.textContent = formatNumber(state.drops);
    this.renderResonance(state.equipped);
        this.renderGear(state);
    this.renderRoot(state);
    this.renderGearDetail();
    this.syncControl(this.autoBtn, this.autoStateEl, state.autoChop);
    this.syncControl(this.soundBtn, this.soundStateEl, state.soundOn);
    const power = totalPower(state.equipped, state.tempers, state.realmLevel);
    this.sheetPowerEl.textContent = formatNumber(power);
    this.setPower(power, animatePower);
  }

  private renderResonance(equipped: readonly (Item | null)[]): void {
    const counts = runeCounts(equipped);
    this.resonanceGridEl.replaceChildren();
    for (const def of RUNES) {
      const count = counts[def.id];
      const tier = runeResonanceTier(count);
      const next = nextRuneResonanceAt(count);
      const item = document.createElement('div');
      item.className = `resonance-item${tier > 0 ? ' is-active' : ''}`;
      item.dataset.rune = def.id;
      const glyph = document.createElement('span');
      glyph.className = 'resonance-glyph';
      glyph.textContent = def.glyph;
      const info = document.createElement('div');
      info.className = 'resonance-info';
      const top = document.createElement('div');
      top.className = 'resonance-top';
      const name = document.createElement('b');
      name.textContent = def.name;
      const countEl = document.createElement('span');
      countEl.className = 'resonance-count';
      countEl.textContent = `${count}/12`;
      top.append(name, countEl);
      const effect = document.createElement('span');
      effect.className = 'resonance-effect';
      if (tier > 0) {
        effect.textContent = `${RUNE_RESONANCE_TIER_NAMES[tier - 1]} · ${RUNE_RESONANCE_LABELS[def.id]} +${formatRatePercent(runeResonanceBonus(def.id, count), 0)}`;
      } else if (next !== null) {
        effect.textContent = `再 ${next - count} 件 · ${RUNE_RESONANCE_LABELS[def.id]} +${formatRatePercent(runeResonanceBonus(def.id, next), 0)}`;
      }
      const school = document.createElement('span');
      school.className = `resonance-school${tier > 0 ? ' is-active' : ''}`;
      if (tier > 0) {
        school.textContent = `流派·${RUNE_SCHOOL_NAMES[def.id]}：${runeSchoolEffectSummary(def.id, count)}`;
      } else if (next !== null) {
        school.textContent = `再 ${next - count} 件悟「${RUNE_SCHOOL_NAMES[def.id]}」：${runeSchoolEffectSummary(def.id, next)}`;
      }
      info.append(top, effect, school);
      item.append(glyph, info);
      this.resonanceGridEl.append(item);
    }
  }

  private setPower(target: number, animate: boolean): void {
    if (!animate || target === this.shownPower) {
      window.cancelAnimationFrame(this.powerRaf);
      this.shownPower = target;
      this.powerEl.textContent = formatNumber(target);
      return;
    }

    window.cancelAnimationFrame(this.powerRaf);
    const from = this.shownPower;
    const start = performance.now();
    const duration = 460;

    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(from + (target - from) * eased);
      this.shownPower = value;
      this.powerEl.textContent = formatNumber(value);
      if (progress < 1) {
        this.powerRaf = window.requestAnimationFrame(tick);
      } else {
        this.shownPower = target;
        this.powerEl.textContent = formatNumber(target);
      }
    };

    this.powerRaf = window.requestAnimationFrame(tick);
  }

  private renderRoot(state: GameState): void {
    const level = Math.min(ROOT_LEVELS.length, Math.max(1, state.rootLevel));
    const def = ROOT_LEVELS[level - 1];
    const cap = level - 1;
    const cost = rootUpgradeCost(level);
    const next = cap + 1 < QUALITIES.length ? QUALITIES[cap + 1] : null;

    this.rootNameEl.textContent = `${CN_NUMERALS[level - 1]}阶 · ${def.title}`;
    this.rootCapEl.textContent = cap === 0
      ? `可出：${QUALITIES[0].name}品`
      : `可出：${QUALITIES[0].name}～${QUALITIES[cap].name}`;
    this.rootSubEl.textContent = next && cost !== null
      ? `下一阶：解锁 ${next.name}品`
      : '九品圆满 · 建木合道';
    this.rootCostEl.textContent = cost === null ? '—' : formatNumber(cost);
    this.rootUpgradeBtn.textContent = cost === null ? '已圆满' : '养根';
    this.rootUpgradeBtn.disabled = cost === null || state.essence < cost;
    this.rootUpgradeBtn.classList.toggle('is-ready', cost !== null && state.essence >= cost);

    const unlockedSkills = unlockedRingSkills(level);
    const nextSkill = nextRingSkill(level);
    const latestSkill = unlockedSkills[unlockedSkills.length - 1] ?? null;
    if (latestSkill) {
      this.rootSkillEl.textContent = `年轮技 ${unlockedSkills.length}/${RING_SKILLS.length} · ${latestSkill.title}：${latestSkill.summary}`;
      this.rootSkillEl.classList.add('is-active');
    } else if (nextSkill) {
      this.rootSkillEl.textContent = `年轮技 · ${CN_NUMERALS[nextSkill.level - 1]}阶解锁「${nextSkill.title}」`;
      this.rootSkillEl.classList.remove('is-active');
    } else {
      this.rootSkillEl.textContent = '年轮技 · 已领悟全部';
      this.rootSkillEl.classList.add('is-active');
    }
    this.rootSkillEl.title = RING_SKILLS.map(
      (skill) =>
        `${level >= skill.level ? '已悟' : '未悟'} · ${CN_NUMERALS[skill.level - 1]}阶「${skill.title}」：${skill.detail}`,
    ).join('\n');

    const probabilityText = def.weights
      .map((weight, index) => (weight > 0 ? `${QUALITIES[index].name}${weight}%` : ''))
      .filter(Boolean)
      .join(' · ');
    const skillTitle = RING_SKILLS.map(
      (skill) =>
        `${level >= skill.level ? '已悟' : '未悟'} · ${CN_NUMERALS[skill.level - 1]}阶年轮技「${skill.title}」：${skill.detail}`,
    ).join('\n');
    this.rootBlockEl.title = `当前概率：${probabilityText}\n${this.rootSubEl.textContent}\n${skillTitle}`;
  }

  private renderGear(state: GameState): void {
    const equipped = state.equipped;
    for (let i = 0; i < this.gearCells.length; i += 1) {
      const cell = this.gearCells[i];
      const item = equipped[i] ?? null;
      cell.root.classList.toggle('filled', item !== null);

      if (!item) {
        cell.root.style.removeProperty('--q');
        cell.name.textContent = '未得';
        cell.temper.textContent = '';
        cell.lock.textContent = '';
        cell.root.classList.remove('is-locked');
        cell.root.title = `${SLOTS[i].label}：未得`;
        continue;
      }

      const quality = QUALITIES[item.qualityIndex];
      const temper = clampTemperLevel(state.tempers[i] ?? 0);
      const rune = runeByItem(item);
      const locked = item.locked === true;
      const stats = effectiveItemStats(item, temper);
      const battleText = BATTLE_STATS
        .filter((def) => stats[def.id] > 0)
        .map((def) => `${def.name} +${formatRatePercent(stats[def.id])}`)
        .join(' · ');
      cell.root.style.setProperty('--q', quality.color);
      // 四列器位的空间像《寻道大千》的装备格一样紧凑：格子内只留两字前缀，
      // 完整名称、品质与道行在悬停提示里；格子的大字形已经说明了器位。
      cell.name.textContent = item.name.split('·')[0] || item.name;
      cell.temper.textContent = temper > 0 ? `+${temper}` : '';
      cell.lock.textContent = locked ? '护' : '';
      cell.root.classList.toggle('is-locked', locked);
      cell.root.title = `${locked ? '已护纹 · ' : ''}${quality.name}品 · ${item.name}\n道行 ${formatNumber(effectiveItemPower(item, temper))}（基础 ${formatNumber(item.power)} · 器阶 +${temper}）\n攻击 ${formatNumber(stats.attack)} · 生命 ${formatNumber(stats.hp)} · 防御 ${formatNumber(stats.defense)} · 敏捷 ${formatNumber(stats.agility)}\n${battleText}\n器纹 ${rune.name}：${runeSummary(item.rune, item.qualityIndex)}`;
    }
  }

  private flashGearCell(slotId: number): void {
    const cell = this.gearCells[slotId];
    if (!cell) return;
    cell.root.classList.remove('flash');
    // 强制浏览器重新触发动画。
    void cell.root.offsetWidth;
    cell.root.classList.add('flash');
  }

  private appendLog(result: ChopResult, item: Item): void {
    const empty = this.dropLog.querySelector('.log-empty');
    if (empty) empty.remove();

    const quality = QUALITIES[item.qualityIndex];
    const row = document.createElement('li');
    row.className = 'log-item';
    row.style.setProperty('--q', quality.color);

    const qualityTag = document.createElement('span');
    qualityTag.className = 'log-quality';
    qualityTag.textContent = `${quality.name}品`;

    const name = document.createElement('span');
    name.className = 'log-name';
    name.textContent = item.name;

    const detail = document.createElement('span');
    detail.className = 'log-detail';
    if (result.outcome === 'duplicate') {
      detail.textContent = `灵髓 +${formatNumber(result.essenceGain)}`;
    } else if (result.essenceGain > 0) {
      detail.textContent = `道行 +${formatNumber(result.powerAfter - result.powerBefore)} · 灵髓 +${formatNumber(result.essenceGain)}`;
    } else {
      detail.textContent = `道行 +${formatNumber(result.powerAfter - result.powerBefore)}`;
    }

    row.append(qualityTag, name, detail);
    this.dropLog.prepend(row);

    while (this.dropLog.children.length > 4) {
      const last = this.dropLog.lastElementChild;
      if (last) last.remove();
    }
  }

  private clearLog(): void {
    this.dropLog.replaceChildren();
    const empty = document.createElement('li');
    empty.className = 'log-empty';
    empty.textContent = '尚无所得。去叩响年轮吧。';
    this.dropLog.append(empty);
  }

  private onReveal = (payload: RevealPayload): void => {
    this.closeGearDetail();
    this.closeCharacterPanel();
    const item = payload.item;
    const quality = QUALITIES[item.qualityIndex];
    const outcomeText = payload.outcome === 'duplicate'
      ? '散为灵髓'
      : payload.outcome === 'better'
        ? '更替 · 十二器'
        : '入藏 · 十二器';

    this.revealEl.style.setProperty('--q', quality.color);
    this.revealQualityEl.textContent = `${quality.name}品`;
    this.revealGlyphEl.textContent = SLOTS[item.slotId].glyph;
    this.revealNameEl.textContent = item.name;
    this.revealOutcomeEl.textContent = outcomeText;
    this.revealPowerEl.textContent = formatNumber(item.power);
    this.revealEl.hidden = false;
    this.revealOpen = true;

    window.clearTimeout(this.revealTimer);
    this.revealTimer = window.setTimeout(() => this.closeReveal(), 3200);
  };

  private closeReveal(): void {
    if (!this.revealOpen) return;
    window.clearTimeout(this.revealTimer);
    this.revealOpen = false;
    this.revealEl.hidden = true;
    bus.emit(EVENTS.revealClosed);
  }

  private syncControl(button: HTMLButtonElement, stateEl: HTMLElement, on: boolean): void {
    stateEl.textContent = on ? '开' : '关';
    button.classList.toggle('is-on', on);
    button.setAttribute('aria-pressed', String(on));
  }

  private toggleDebug(force?: boolean): void {
    const show = force ?? this.debugPanel.hidden;
    this.debugPanel.hidden = !show;
    this.debugBtn.setAttribute('aria-expanded', String(show));
    this.debugBtn.classList.toggle('is-on', show);
  }
}
