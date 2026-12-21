import Phaser from 'phaser';

/**
 * 全应用唯一的事件总线。
 * 控制器负责规则与状态，Phaser 场景负责画面，HUD 负责 DOM —— 三者只通过这里说话。
 */
export const bus = new Phaser.Events.EventEmitter();

export const EVENTS = {
  chop: 'chop',
  chopResult: 'chop-result',
  chopBlocked: 'chop-blocked',
  chargeTick: 'charge-tick',
  stateSync: 'state-sync',
  reveal: 'reveal',
  revealClosed: 'reveal:closed',
  rootUpgraded: 'root-upgraded',
  breakthrough: 'breakthrough',
  dropChoice: 'drop-choice',
  dropResolved: 'drop-resolved',
  equipTempered: 'equip-tempered',
  equipRuneRefined: 'equip-rune-refined',
  equipRuneReforged: 'equip-rune-reforged',
  equipLockToggled: 'equip-lock-toggled',
  trialStarted: 'trial-started',
  perf: 'perf',
  latency: 'latency',
  sceneReady: 'scene-ready',
  toast: 'toast',
  uiAutoToggle: 'ui:auto-toggle',
  uiSoundToggle: 'ui:sound-toggle',
  uiForceDrop: 'ui:force-drop',
  uiUpgradeRoot: 'ui:upgrade-root',
  uiBreakthrough: 'ui:breakthrough',
  uiTemperSlot: 'ui:temper-slot',
  uiRefineRune: 'ui:refine-rune',
  uiReforgeRune: 'ui:reforge-rune',
  uiToggleRuneLock: 'ui:toggle-rune-lock',
  uiStartTrial: 'ui:start-trial',
  uiMultiChop: 'ui:multi-chop',
  uiStashEquip: 'ui:stash-equip',
  uiStashDismantle: 'ui:stash-dismantle',
  uiSaveGearPreset: 'ui:save-gear-preset',
  uiApplyGearPreset: 'ui:apply-gear-preset',
  uiChooseTrialBoon: 'ui:choose-trial-boon',
  uiTrialClosed: 'ui:trial-closed',
  uiDropChoice: 'ui:drop-choice',
  uiClaimDailyDew: 'ui:claim-daily-dew',
  uiClaimDailyTask: 'ui:claim-daily-task',
  uiClaimJourneyGoal: 'ui:claim-journey-goal',
  uiBuyChopCharges: 'ui:buy-chop-charges',
  uiReset: 'ui:reset',
} as const;
