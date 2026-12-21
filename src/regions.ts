/**
 * 地域内容层：区域定义、关卡表、分档规则与纯函数判定。
 * 规则结算仍全部在 rules.ts；这里只提供数据与只读判定，不改塔与无尽的任何行为。
 *
 * 本轮接入：大荒 · 四极裂隙（限时猎获 + 丙/乙/甲分档，每档只发一次）。
 * 九州 / 玉山 / 蒿里保留区域定义与解锁条件，关卡表待后续接入。
 */
import {
  QUALITIES,
  REGION_STATE,
  TIER_IDS,
  createRegionProgress,
  isTierGranted,
  type CurrencyId,
  type GameState,
  type RegionAffixId,
  type RegionId,
  type RegionProgress,
  type RuneId,
  type StageModifier,
  type TierId,
  type TitleId,
  type TrialIntentDef,
  type TrialResult,
  type TrialStageOptions,
  type TrialUnit,
} from './rules.ts';

/* ---------------------------------------------------------------- 奖励 */

export type Reward =
  | { kind: 'currency'; currency: CurrencyId; amount: number }
  | { kind: 'charges'; amount: number }
  | { kind: 'gear'; minQuality: number; slotId?: number; rune?: RuneId; slotChoice?: boolean }
  | { kind: 'title'; id: TitleId };

/* ---------------------------------------------------------------- 关卡 */

export interface StageLore {  name: string;
  alias?: string;
  layer: '古卷' | '异闻' | '今祀';
  trueForm: string;
  taboo: string;
  rite: string;
  note: string;
}

/** 大荒猎获度：取胜是丙档的前提；乙 / 甲 再看剩余出手与剩余气血。 */
export interface TierRule {
  /** 剩余出手数下限（与回合上限同单位）。 */
  turnsLeftAtLeast?: number;
  /** 玩家剩余气血占最大气血的比例下限。 */
  hpLeftRatioAtLeast?: number;
}

export interface StageTierDef {
  id: TierId;
  label: string;
  /** 界面上给玩家看的一句话条件。 */
  condition: string;
  rule: TierRule;
  rewards: Reward[];
}

/** 整身立绘的资产 key；只有地域 Boss 有。 */
export type BossPortraitId = 'wuming' | 'xiwangmu-true' | 'xiwangmu-world';

export interface RegionStageDef {
  id: string;
  regionId: RegionId;
  /** 关卡序号，从 0 开始；与存档里的 cleared / tiers 下标一致。 */
  index: number;
  name: string;
  /** 战前提示。 */
  hint: string;
  enemy: TrialUnit;
  intent?: TrialIntentDef;
  modifiers: StageModifier[];
  /** 出手上限；大荒为 40（塔与无尽仍是 60）。 */
  roundCap: number;
  tiers: StageTierDef[];
  lore: StageLore;
  /** 难度锚点：与塔层 / 无尽层的实测对照。 */
  anchor: string;
  /** 整身立绘的资产 key（只有地域 Boss 有）。 */
  portrait?: BossPortraitId;
  /** 区域状态跃迁：首次达成某一档时把区域状态推到指定序号。 */
  stateOnTier?: { tier: TierId; state: number };
}

/* ---------------------------------------------------------------- 区域 */

export interface RegionGate {
  kind: 'towerFloor' | 'regionState';
  label: string;
  floor?: number;
  regionId?: RegionId;
  state?: number;
  /** 该条件对应的地域尚未接入：暂不计入解锁要求，接入后改为必达。 */
  deferred?: boolean;
}

export interface RegionDef {
  id: RegionId;
  name: string;
  /** 一句话主题。 */
  theme: string;
  layer: string;
  /** 关卡目标类型。 */
  objective: string;
  /** 奖励用途。 */
  rewardUse: string;
  gates: RegionGate[];
  states: { state: number; label: string }[];
  art: { light: string; palette: string[]; accent: string; motifs: string[] };
  /** 该地域的关卡表；尚未接入时为空数组。 */
  stages: readonly RegionStageDef[];
}

function stats(
  attack: number,
  hp: number,
  defense: number,
  agility: number,
  battle: Partial<Record<'combo' | 'crit' | 'stun' | 'dodge' | 'lifesteal' | 'counter', number>> = {},
): TrialUnit['stats'] {
  return {
    attack,
    hp,
    defense,
    agility,
    combo: battle.combo ?? 0,
    crit: battle.crit ?? 0,
    stun: battle.stun ?? 0,
    dodge: battle.dodge ?? 0,
    lifesteal: battle.lifesteal ?? 0,
    counter: battle.counter ?? 0,
  };
}

const DAHUANG_ROUND_CAP = 40;

/** 大荒 · 叁 的蓄势读招。 */
const DAHUANG_CHARGE_INTENT: TrialIntentDef = {
  id: 'charge',
  glyph: '蓄',
  name: '蓄势',
  every: 3,
  power: 1.5,
  desc: '每第 3 击前亮出「蓄势」，那一击伤害 ×1.5',
  announce: '亮出「蓄势」——下一击将重击',
  heavyLabel: '蓄势',
};

/** 大荒 · 猎王的裂隙读招：与场景修正「裂隙」互相配合。 */
const DAHUANG_KING_INTENT: TrialIntentDef = {
  id: 'pierce',
  glyph: '裂',
  name: '裂甲',
  every: 4,
  power: 0.4,
  desc: '每第 4 击前亮出「裂甲」，那一击无视 40% 防御',
  announce: '亮出「裂甲」——下一击将穿透护体',
  heavyLabel: '裂甲',
};

export const DAHUANG_STAGES: readonly RegionStageDef[] = [
  {
    id: 'dahuang-1',
    regionId: 'dahuang',
    index: 0,
    name: '大荒·壹 风骨',
    hint: '骨鸦群掠过荒原，翅声先到，身影后至。',
    enemy: {
      name: '骨鸦群',
      title: '风里的白',
      glyph: '鸦',
      color: '#D9C8AD',
      stats: stats(1250, 22000, 880, 420, { dodge: 0.25, combo: 0.25 }),
    },
    modifiers: [],
    roundCap: DAHUANG_ROUND_CAP,
    anchor: '校准：炼虚档胜率 94–100%',
    tiers: [
      { id: '丙', label: '丙', condition: '取胜', rule: {}, rewards: [{ kind: 'currency', currency: 'essence', amount: 1600 }] },
      { id: '乙', label: '乙', condition: '取胜且剩余 5 回合以上', rule: { turnsLeftAtLeast: 5 }, rewards: [{ kind: 'charges', amount: 2 }] },
      { id: '甲', label: '甲', condition: '剩余 10 回合以上且气血不低于一半', rule: { turnsLeftAtLeast: 10, hpLeftRatioAtLeast: 0.5 }, rewards: [{ kind: 'gear', minQuality: 4 }] },
    ],
    lore: {
      name: '骨鸦群',
      alias: '风里的白',
      layer: '古卷',
      trueForm: '巨兽死后不肯散的骨气。',
      taboo: '怕静。',
      rite: '风。',
      note: '它们飞过的地方，草都长得像肋骨。',
    },
  },
  {
    id: 'dahuang-2',
    regionId: 'dahuang',
    index: 1,
    name: '大荒·贰 裂蹄',
    hint: '裂蹄兽每走一步，地就多一道缝。',
    enemy: {
      name: '裂蹄兽',
      title: '踏裂的',
      glyph: '蹄',
      color: '#B8684A',
      stats: stats(1710, 29700, 1170, 468, { counter: 0.25, stun: 0.15 }),
    },
    modifiers: [],
    roundCap: DAHUANG_ROUND_CAP,
    anchor: '校准：炼虚档胜率 70–91%',
    tiers: [
      { id: '丙', label: '丙', condition: '取胜', rule: {}, rewards: [{ kind: 'currency', currency: 'essence', amount: 2600 }] },
      { id: '乙', label: '乙', condition: '取胜且剩余 5 回合以上', rule: { turnsLeftAtLeast: 5 }, rewards: [{ kind: 'charges', amount: 2 }] },
      { id: '甲', label: '甲', condition: '剩余 10 回合以上且气血不低于一半', rule: { turnsLeftAtLeast: 10, hpLeftRatioAtLeast: 0.5 }, rewards: [{ kind: 'gear', minQuality: 5 }] },
    ],
    lore: {
      name: '裂蹄兽',
      alias: '踏裂的',
      layer: '古卷',
      trueForm: '四极荒原上的踏地异兽。',
      taboo: '未录。',
      rite: '地脉震动。',
      note: '它每走一步，地就多一道缝，缝里没有水，只有旧事。',
    },
  },
  {
    id: 'dahuang-3',
    regionId: 'dahuang',
    index: 2,
    name: '大荒·叁 角鸣',
    hint: '鸣角兽把风喊成一声号令，蓄势之后才是重击。',
    enemy: {
      name: '鸣角兽',
      title: '号角',
      glyph: '角',
      color: '#C99A5C',
      stats: stats(2185, 38000, 1140, 570, { crit: 0.15 }),
    },
    intent: DAHUANG_CHARGE_INTENT,
    modifiers: [],
    roundCap: DAHUANG_ROUND_CAP,
    anchor: '校准：炼虚档胜率 51–77%',
    tiers: [
      { id: '丙', label: '丙', condition: '取胜', rule: {}, rewards: [{ kind: 'currency', currency: 'essence', amount: 3600 }] },
      { id: '乙', label: '乙', condition: '取胜且剩余 5 回合以上', rule: { turnsLeftAtLeast: 5 }, rewards: [{ kind: 'charges', amount: 3 }] },
      { id: '甲', label: '甲', condition: '剩余 10 回合以上且气血不低于一半', rule: { turnsLeftAtLeast: 10, hpLeftRatioAtLeast: 0.5 }, rewards: [{ kind: 'gear', minQuality: 5, rune: 'crit' }] },
    ],
    lore: {
      name: '鸣角兽',
      alias: '号角',
      layer: '古卷',
      trueForm: '角中空，风过则鸣。',
      taboo: '怕逆风。',
      rite: '风暴。',
      note: '它不看你，它只是把风喊成一声号令。',
    },
  },
  {
    id: 'dahuang-4',
    regionId: 'dahuang',
    index: 3,
    name: '大荒·肆 鳞甲',
    hint: '覆鳞兽披着旧鳞入场，先破盾，再伤身。',
    enemy: {
      name: '覆鳞兽',
      title: '鳞甲',
      glyph: '鳞',
      color: '#8A7C9E',
      stats: stats(2205, 48300, 1575, 504),
    },
    modifiers: [{ kind: 'shield', ratio: 0.25 }],
    roundCap: DAHUANG_ROUND_CAP,
    anchor: '校准：合体档胜率 51–83%',
    tiers: [
      { id: '丙', label: '丙', condition: '取胜', rule: {}, rewards: [{ kind: 'currency', currency: 'essence', amount: 4600 }] },
      { id: '乙', label: '乙', condition: '取胜且剩余 5 回合以上', rule: { turnsLeftAtLeast: 5 }, rewards: [{ kind: 'charges', amount: 3 }] },
      { id: '甲', label: '甲', condition: '剩余 10 回合以上且气血不低于一半', rule: { turnsLeftAtLeast: 10, hpLeftRatioAtLeast: 0.5 }, rewards: [{ kind: 'gear', minQuality: 6 }] },
    ],
    lore: {
      name: '覆鳞兽',
      alias: '鳞甲',
      layer: '古卷',
      trueForm: '鳞片层层相叠的老兽。',
      taboo: '未录。',
      rite: '蜕鳞。',
      note: '它褪下的每一片鳞，都被人捡去当过甲。',
    },
  },
  {
    id: 'dahuang-king',
    regionId: 'dahuang',
    index: 4,
    name: '大荒·猎王 四极之主',
    hint: '无名巨兽撕开裂隙：半血之后，拖时间对谁都没有好处。',
    enemy: {
      name: '无名巨兽',
      title: '四极之主',
      glyph: '荒',
      color: '#D88A62',
      stats: stats(6380, 149600, 3740, 1540, { crit: 0.18, combo: 0.3 }),
    },
    intent: DAHUANG_KING_INTENT,
    modifiers: [{ kind: 'rift', at: 0.5, ratio: 0.04 }],
    roundCap: DAHUANG_ROUND_CAP,
    anchor: '校准：真仙档胜率 72–91% · 合体档 0%',
    portrait: 'wuming',
    tiers: [
      { id: '丙', label: '丙', condition: '取胜', rule: {}, rewards: [{ kind: 'currency', currency: 'essence', amount: 6000 }] },
      { id: '乙', label: '乙', condition: '取胜且剩余 5 回合以上', rule: { turnsLeftAtLeast: 5 }, rewards: [{ kind: 'charges', amount: 4 }] },
      { id: '甲', label: '甲', condition: '剩余 10 回合以上且气血不低于一半', rule: { turnsLeftAtLeast: 10, hpLeftRatioAtLeast: 0.5 }, rewards: [{ kind: 'gear', minQuality: 7, slotChoice: true }, { kind: 'title', id: 'liehuang' }] },
    ],
    lore: {
      name: '无名巨兽',
      alias: '四极之主',
      layer: '古卷',
      trueForm: '裂隙深处最大的那一头。',
      taboo: '未录。',
      rite: '无。',
      note: '它没有名字，也没有脸。你写下一个字，它就少一分。',
    },
    stateOnTier: { tier: '甲', state: REGION_STATE.dahuang.riftSealed },
  },
];

export const REGIONS: readonly RegionDef[] = [
  {
    id: 'dahuang',
    name: '大荒 · 四极裂隙',
    theme: '风把旧世界的骨吹得发白。裂隙还没合拢，里面的东西正往外走。',
    layer: '古卷',
    objective: '限时猎获：40 回合内取胜，按剩余回合与气血分丙 / 乙 / 甲三档。',
    rewardUse: '高品质遗物保底 + 桃露。',
    gates: [
      { kind: 'towerFloor', floor: 8, label: '镇祟塔首通第 8 层' },
      { kind: 'regionState', regionId: 'yushan', state: REGION_STATE.yushan.bothForms, label: '玉山双相录全', deferred: true },
    ],
    states: [
      { state: REGION_STATE.dahuang.unvisited, label: '未至' },
      { state: REGION_STATE.dahuang.entered, label: '入荒' },
      { state: REGION_STATE.dahuang.hunted, label: '猎获三种' },
      { state: REGION_STATE.dahuang.kingBloodied, label: '猎王见血' },
      { state: REGION_STATE.dahuang.riftSealed, label: '裂隙暂合' },
    ],
    art: {
      light: '黄昏风暴',
      palette: ['#8A5A3C', '#241F19', '#D9C8AD'],
      accent: '裂隙金光',
      motifs: ['巨兽骨架', '地裂', '鳞片', '风草'],
    },
    stages: DAHUANG_STAGES,
  },
  {
    id: 'jiuzhou',
    name: '九州方国 · 旧录异司',
    theme: '灯还亮着，册子还摊着，只是没人来查了。',
    layer: '异闻 / 今祀',
    objective: '录名校勘：取胜之外还要应验一条附加条件。',
    rewardUse: '定向器纹遗物，补 build 缺口。',
    gates: [{ kind: 'towerFloor', floor: 2, label: '镇祟塔首通第 2 层' }],
    states: [
      { state: REGION_STATE.jiuzhou.unvisited, label: '未至' },
      { state: REGION_STATE.jiuzhou.pacified, label: '已靖' },
    ],
    art: { light: '夜 + 淡月薄云', palette: ['#5E7C8C', '#8A5A3C', '#EDE6D6'], accent: '灯火橙', motifs: ['青砖', '木檐', '纸幡', '灯笼'] },
    stages: [],
  },
  {
    id: 'yushan',
    name: '玉山 · 昆仑旧祀',
    theme: '雪线之上，旧祀未废；她先看你有没有胆，再看你有没有名。',
    layer: '古卷 / 今祀',
    objective: '双相录名：本相与世相各打一场，两套规则。',
    rewardUse: '器阶（灵髓的定向出口）。',
    gates: [
      { kind: 'towerFloor', floor: 5, label: '镇祟塔首通第 5 层' },
      { kind: 'regionState', regionId: 'jiuzhou', state: REGION_STATE.jiuzhou.pacified, label: '九州「已靖」', deferred: true },
    ],
    states: [
      { state: REGION_STATE.yushan.unvisited, label: '未至' },
      { state: REGION_STATE.yushan.bothForms, label: '双相录全' },
    ],
    art: { light: '暮色雪光', palette: ['#EDE6D6', '#5E7C8C', '#7FA98A'], accent: '泥金', motifs: ['雪峰', '玉阶', '断碑', '云气'] },
    stages: [],
  },
  {
    id: 'haoli',
    name: '蒿里 · 幽都鬼市',
    theme: '两套幽冥，一座鬼市；只有这条街，两边都不管。',
    layer: '异闻 / 古卷 / 今祀',
    objective: '规则日轮换 + 鬼市契以物易物。',
    rewardUse: '定向换纹（器纹转换）。',
    gates: [
      { kind: 'towerFloor', floor: 3, label: '镇祟塔首通第 3 层' },
      { kind: 'regionState', regionId: 'dahuang', state: REGION_STATE.dahuang.entered, label: '大荒「入荒」', deferred: true },
    ],
    states: [
      { state: REGION_STATE.haoli.unvisited, label: '未至' },
      { state: REGION_STATE.haoli.regular, label: '熟客' },
    ],
    art: { light: '深夜浓雾', palette: ['#241F19', '#5E7C8C', '#7FA98A'], accent: '纸灯幽绿', motifs: ['纸灯', '摊棚', '渡口', '蒿草'] },
    stages: [],
  },
];

export function regionDefById(id: RegionId): RegionDef | undefined {
  return REGIONS.find((region) => region.id === id);
}
export function regionStages(regionId: RegionId): readonly RegionStageDef[] {
  return regionDefById(regionId)?.stages ?? [];
}
export function regionStageById(stageId: string): RegionStageDef | undefined {
  for (const region of REGIONS) {
    const stage = region.stages.find((candidate) => candidate.id === stageId);
    if (stage) return stage;
  }
  return undefined;
}

/* ---------------------------------------------------------------- 解锁与进度 */

export function isGateSatisfied(state: GameState, gate: RegionGate): boolean {
  if (gate.kind === 'towerFloor') return state.towerCleared >= (gate.floor ?? 1);
  if (!gate.regionId) return false;
  return state.regions[gate.regionId].state >= (gate.state ?? 1);
}

/** 区域是否已解锁：尚未接入的条件（deferred）不计入。 */
export function isRegionUnlocked(state: GameState, region: RegionDef): boolean {
  return region.gates.every((gate) => gate.deferred === true || isGateSatisfied(state, gate));
}

export function regionProgress(state: GameState, regionId: RegionId): RegionProgress {
  const progress = state.regions[regionId];
  const stageCount = regionStages(regionId).length;
  if (progress.tiers.length < stageCount) {
    progress.tiers = Array.from({ length: stageCount }, (_, index) => progress.tiers[index] ?? 0);
  }
  return progress;
}

/** 下一关：已通过的最高关之后的那一关；全部通过后返回 null。 */
export function nextRegionStage(state: GameState, regionId: RegionId): RegionStageDef | null {
  const stages = regionStages(regionId);
  const progress = regionProgress(state, regionId);
  return stages[progress.cleared] ?? null;
}

export function regionStageUnlocked(state: GameState, stage: RegionStageDef): boolean {
  const region = regionDefById(stage.regionId);
  if (!region || !isRegionUnlocked(state, region)) return false;
  return regionProgress(state, stage.regionId).cleared >= stage.index;
}

/* ---------------------------------------------------------------- 分档判定 */

export function turnsLeftOf(result: TrialResult): number {
  return Math.max(0, result.turnCap - result.turns);
}
export function playerHpRatioOf(result: TrialResult): number {
  return result.playerMaxHp > 0 ? result.playerHp / result.playerMaxHp : 0;
}

/** 纯函数：这一场达成了哪些档（未取胜则一档都没有）。 */
export function achievedTiers(stage: RegionStageDef, result: TrialResult): StageTierDef[] {
  if (!result.victory) return [];
  const turnsLeft = turnsLeftOf(result);
  const hpRatio = playerHpRatioOf(result);
  return stage.tiers.filter((tier) => {
    if (tier.rule.turnsLeftAtLeast !== undefined && turnsLeft < tier.rule.turnsLeftAtLeast) return false;
    if (tier.rule.hpLeftRatioAtLeast !== undefined && hpRatio < tier.rule.hpLeftRatioAtLeast) return false;
    return true;
  });
}

export function tierIndexOf(id: TierId): number {
  return TIER_IDS.indexOf(id);
}

/** 这一场新达成、尚未发过奖的档。 */
export function newlyAchievedTiers(
  stage: RegionStageDef,
  progress: RegionProgress,
  result: TrialResult,
): StageTierDef[] {
  return achievedTiers(stage, result).filter((tier) => !isTierGranted(progress, stage.index, tierIndexOf(tier.id)));
}

export function stageOptionsOf(stage: RegionStageDef): TrialStageOptions {
  return { roundCap: stage.roundCap, modifiers: stage.modifiers };
}

/** 奖励文案，例如「灵髓 1600」「桃露 2」「遗物 · 仙品以上」。 */
export function describeReward(reward: Reward): string {
  switch (reward.kind) {
    case 'currency':
      return `${reward.currency === 'essence' ? '灵髓' : '香火'} ${reward.amount}`;
    case 'charges':
      return `桃露 ${reward.amount}`;
    case 'gear': {
      const quality = QUALITIES[Math.max(0, Math.min(QUALITIES.length - 1, reward.minQuality))]?.name ?? '';
      const parts = [`遗物 · ${quality}品以上`];
      if (reward.rune) parts.push(reward.rune === 'crit' ? '器纹「灵心」' : `器纹「${reward.rune}」`);
      if (reward.slotChoice) parts.push('器位自选');
      return parts.join(' · ');
    }
    case 'title':
      return '称号「猎荒者」';
    default:
      return '';
  }
}

/* ---------------------------------------------------------------- 跨图联动 */

/**
 * 跨图词缀：裂隙未合时，其他地域的敌人有概率带「溢祟」；猎王甲档裂隙暂合后不再出现。
 * 目前只有大荒接入，词缀要等对应地域的关卡接入后才真正生效；这里先把判定写好。
 */
export function regionAffixFor(state: GameState, regionId: RegionId, roll: number): RegionAffixId | null {
  if (regionId === 'dahuang') return null;
  if (state.regions.dahuang.state >= REGION_STATE.dahuang.riftSealed) return null;
  return roll < 0.3 ? 'yisui' : null;
}

/** 区域状态是否已推进到指定序号。 */
export function isRegionState(state: GameState, regionId: RegionId, regionState: number): boolean {
  return state.regions[regionId].state >= regionState;
}

/**
 * 由进度推导区域状态（幂等）：每次地域战斗结算后调用，把 state 推到当前进度对应的最高状态。
 * 大荒：过壹 → 入荒；过前三关 → 猎获三种；猎王取胜 → 猎王见血；猎王甲档 → 裂隙暂合。
 */
export function deriveRegionState(regionId: RegionId, progress: RegionProgress): number {
  if (regionId !== 'dahuang') return progress.state;
  const king = DAHUANG_STAGES[DAHUANG_STAGES.length - 1];
  const kingMask = progress.tiers[king.index] ?? 0;
  if ((kingMask & (1 << tierIndexOf('甲'))) !== 0) return REGION_STATE.dahuang.riftSealed;
  if ((kingMask & (1 << tierIndexOf('丙'))) !== 0) return REGION_STATE.dahuang.kingBloodied;
  if (progress.cleared >= 3) return REGION_STATE.dahuang.hunted;
  if (progress.cleared >= 1) return REGION_STATE.dahuang.entered;
  return REGION_STATE.dahuang.unvisited;
}

export function regionStateLabel(regionId: RegionId, regionState: number): string {
  const region = regionDefById(regionId);
  const found = region?.states.find((candidate) => candidate.state === regionState);
  return found?.label ?? '未至';
}

/** 关卡里带「器位自选」的奖励（目前只有猎王甲档）；用于待领取时的补发。 */
export function pendingGearRewardOf(stageId: string | null): Reward | null {
  if (!stageId) return null;
  const stage = regionStageById(stageId);
  if (!stage) return null;
  for (const tier of stage.tiers) {
    for (const reward of tier.rewards) {
      if (reward.kind === 'gear' && reward.slotChoice) return reward;
    }
  }
  return null;
}

export { createRegionProgress };
