/** 纯规则：品质、十二器、掉落、道行、存档。不依赖 Phaser 或 DOM。 */

export interface QualityDef {
  name: string;
  color: string;
  /** 是否触发全屏“新录”演出。 */
  reveal: boolean;
}

export const QUALITIES: readonly QualityDef[] = [
  { name: '凡', color: '#9C9587', reveal: false },
  { name: '灵', color: '#7FA98A', reveal: false },
  { name: '玄', color: '#5E88C7', reveal: false },
  { name: '地', color: '#8E72C9', reveal: false },
  { name: '天', color: '#D2A34C', reveal: false },
  { name: '仙', color: '#DD7A4D', reveal: false },
  { name: '神', color: '#D95563', reveal: true },
  { name: '圣', color: '#EFD37A', reveal: true },
  { name: '道', color: '#F8F0DC', reveal: true },
];

export interface RootLevelDef {
  title: string;
  /** 9 个品质的百分比权重，合计 100；0 表示该品质尚未解锁。 */
  weights: readonly number[];
}

/**
 * 建木根脉 1–9 阶。每升一阶解锁下一品质，并把概率逐渐向更高品质倾斜。
 * 第 1 阶只能出凡品；满阶时九品概率为：凡 9 / 灵 13 / 玄 17 / 地 18 / 天 17 / 仙 13 / 神 8 / 圣 4 / 道 1。
 */
export const ROOT_LEVELS: readonly RootLevelDef[] = [
  { title: '枯根', weights: [100, 0, 0, 0, 0, 0, 0, 0, 0] },
  { title: '萌蘖', weights: [85, 15, 0, 0, 0, 0, 0, 0, 0] },
  { title: '抽枝', weights: [72, 20, 8, 0, 0, 0, 0, 0, 0] },
  { title: '展叶', weights: [60, 22, 13, 5, 0, 0, 0, 0, 0] },
  { title: '华盖', weights: [50, 22, 15, 9, 4, 0, 0, 0, 0] },
  { title: '擎天', weights: [40, 22, 16, 12, 7, 3, 0, 0, 0] },
  { title: '通神', weights: [30, 21, 17, 14, 10, 5, 3, 0, 0] },
  { title: '归真', weights: [20, 18, 17, 16, 13, 8, 5, 3, 0] },
  { title: '合道', weights: [9, 13, 17, 18, 17, 13, 8, 4, 1] },
];

/** 根脉 1→2、2→3 … 8→9 的灵髓消耗。 */
export const ROOT_UPGRADE_COSTS: readonly number[] = [8, 25, 80, 250, 700, 1800, 4500, 10000];

/**
 * 年轮是每次砍树的“掉宝机缘”：每多 1 点，本次掉宝概率就更高（4 点封顶）。
 * 下列被动技能随根脉阶位解锁，与各品质的相对权重相互独立。
 */
export interface RingSkillDef {
  level: number;
  title: string;
  summary: string;
  detail: string;
  /** 每次掉落后，至少保留 1 点年轮。 */
  retainPoint?: boolean;
  /** 每次掉宝额外获得的灵髓。 */
  essenceOnDrop?: number;
  /** 手动叩击的暴击概率加成（0.06 = +6%）。 */
  critChanceBonus?: number;
  /** 暴击时额外获得的年轮。 */
  critRingBonus?: number;
}

export const RING_SKILLS: readonly RingSkillDef[] = [
  {
    level: 3,
    title: '回环',
    summary: '掉落保留 1 点',
    detail: '每次掉宝后仍保留 1 点年轮，下一刀便有更高的机缘。',
    retainPoint: true,
  },
  {
    level: 6,
    title: '凝髓',
    summary: '每次掉宝灵髓 +2',
    detail: '每次掉宝额外获得 2 点灵髓（换装或分解都有效）。',
    essenceOnDrop: 2,
  },
  {
    level: 9,
    title: '天成',
    summary: '暴击 +6%，暴击多 +1 年轮',
    detail: '手动叩击的暴击概率从 18% 提升到 24%，暴击时额外多获得 1 点年轮。',
    critChanceBonus: 0.06,
    critRingBonus: 1,
  },
];

export interface RingSkillEffects {
  retainPoint: boolean;
  essenceOnDrop: number;
  critChanceBonus: number;
  critRingBonus: number;
}

export function unlockedRingSkills(rootLevel: number): readonly RingSkillDef[] {
  const level = clampRootLevel(rootLevel);
  return RING_SKILLS.filter((skill) => level >= skill.level);
}

export function nextRingSkill(rootLevel: number): RingSkillDef | null {
  const level = clampRootLevel(rootLevel);
  return RING_SKILLS.find((skill) => skill.level > level) ?? null;
}

export function ringSkillEffects(rootLevel: number): RingSkillEffects {
  return unlockedRingSkills(rootLevel).reduce<RingSkillEffects>(
    (effects, skill) => ({
      retainPoint: effects.retainPoint || skill.retainPoint === true,
      essenceOnDrop: effects.essenceOnDrop + (skill.essenceOnDrop ?? 0),
      critChanceBonus: effects.critChanceBonus + (skill.critChanceBonus ?? 0),
      critRingBonus: effects.critRingBonus + (skill.critRingBonus ?? 0),
    }),
    { retainPoint: false, essenceOnDrop: 0, critChanceBonus: 0, critRingBonus: 0 },
  );
}

export interface SlotDef {
  glyph: string;
  label: string;
}

export const SLOTS: readonly SlotDef[] = [
  { glyph: '兵', label: '兵刃' },
  { glyph: '冠', label: '冠冕' },
  { glyph: '袍', label: '法袍' },
  { glyph: '履', label: '云履' },
  { glyph: '带', label: '束带' },
  { glyph: '腕', label: '护腕' },
  { glyph: '佩', label: '玉佩' },
  { glyph: '环', label: '指环' },
  { glyph: '符', label: '符箓' },
  { glyph: '偶', label: '木偶' },
  { glyph: '灯', label: '古灯' },
  { glyph: '卷', label: '残卷' },
];

export const DROP_PREFIXES: readonly string[] = [
  '青岚', '赤霄', '玄露', '素问', '长庚', '照夜', '栖云', '听松',
  '藏锋', '饮露', '含章', '抱朴', '无妄', '太初', '重明', '归鹤',
  '岁寒', '拾光', '守拙', '问津', '漱石', '眠月', '扶疏', '忘机',
];

export type RuneId = 'crit' | 'essence' | 'ring' | 'auto';
export const RUNE_IDS: readonly RuneId[] = ['crit', 'essence', 'ring', 'auto'];

export interface RuneDef {
  id: RuneId;
  glyph: string;
  name: string;
}

export const RUNES: readonly RuneDef[] = [
  { id: 'crit', glyph: '心', name: '灵心' },
  { id: 'essence', glyph: '凝', name: '凝髓' },
  { id: 'ring', glyph: '回', name: '回响' },
  { id: 'auto', glyph: '明', name: '通明' },
];

export type BattleStatId = 'combo' | 'crit' | 'stun' | 'dodge' | 'lifesteal' | 'counter';
export const BATTLE_STAT_IDS: readonly BattleStatId[] = ['combo', 'crit', 'stun', 'dodge', 'lifesteal', 'counter'];

export interface BattleStatDef {
  id: BattleStatId;
  name: string;
  glyph: string;
  /** 每品质档（1–9 档）的百分比数值。 */
  perTier: number;
}

/** 战斗属性，顺序与《寻道大千》的主面板一致。 */
export const BATTLE_STATS: readonly BattleStatDef[] = [
  { id: 'combo', name: '连击', glyph: '连', perTier: 0.0045 },
  { id: 'crit', name: '暴击', glyph: '爆', perTier: 0.0035 },
  { id: 'stun', name: '击晕', glyph: '晕', perTier: 0.0025 },
  { id: 'dodge', name: '闪避', glyph: '闪', perTier: 0.003 },
  { id: 'lifesteal', name: '吸血', glyph: '吸', perTier: 0.003 },
  { id: 'counter', name: '反击', glyph: '反', perTier: 0.003 },
];

/** 全身上限；同名战斗属性先相加，再由 characterAttributes 统一封顶。 */
export const BATTLE_STAT_CAPS: Readonly<Record<BattleStatId, number>> = {
  combo: 0.75,
  crit: 0.5,
  stun: 0.5,
  dodge: 0.5,
  lifesteal: 0.5,
  counter: 0.5,
};

export interface ItemStats {
  attack: number;
  hp: number;
  defense: number;
  agility: number;
  combo: number;
  crit: number;
  stun: number;
  dodge: number;
  lifesteal: number;
  counter: number;
}

export interface Item {
  id: string;
  slotId: number;
  qualityIndex: number;
  name: string;
  /** 基础道行；器阶加成由器位 tempers 决定，不写进这里。 */
  power: number;
  /** 器纹：每件遗物一条，强度随品质提高。 */
  rune: RuneId;
  /** 基础四维与六项战斗属性；器阶加成在汇总时按器位倍率计算。 */
  stats: ItemStats;
  /** 护纹锁定：为 true 时掉落选择不能替换这件遗物（只能分解），也不能洗炼/重铸。 */
  locked: boolean;
}

const RUNE_CRIT_PER_TIER = 0.01;
const RUNE_ESSENCE_PER_TIER = 0.03;
const RUNE_RING_PER_TIER = 0.04;
const RUNE_AUTO_PER_TIER = 0.012;

export function runeTier(qualityIndex: number): number {
  return clampQuality(qualityIndex) + 1;
}

/** 器纹在给定品质下的原始数值（比例；显示时乘 100）。 */
export function runeValue(id: RuneId, qualityIndex: number): number {
  const tier = runeTier(qualityIndex);
  switch (id) {
    case 'crit':
      return RUNE_CRIT_PER_TIER * tier;
    case 'essence':
      return RUNE_ESSENCE_PER_TIER * tier;
    case 'ring':
      return RUNE_RING_PER_TIER * tier;
    case 'auto':
      return RUNE_AUTO_PER_TIER * tier;
    default:
      return 0;
  }
}

export function runeByItem(item: Item): RuneDef {
  return RUNES.find((rune) => rune.id === item.rune) ?? RUNES[0];
}

function formatRunePercent(value: number, digits = 0): string {
  return `${(value * 100).toFixed(digits).replace(/\.0+$/, '')}%`;
}

export function runeSummary(id: RuneId, qualityIndex: number): string {
  const value = runeValue(id, qualityIndex);
  switch (id) {
    case 'crit':
      return `手动暴击概率 +${formatRunePercent(value)}`;
    case 'essence':
      return `分解遗物所得灵髓 +${formatRunePercent(value)}`;
    case 'ring':
      return `掉宝后，${formatRunePercent(value)} 概率多留 1 点年轮`;
    case 'auto':
      return `自动叩木速度 +${formatRunePercent(value, 1)}`;
    default:
      return '';
  }
}

export interface EquipmentEffects {
  /** 已装备器纹与灵心共鸣提供的暴击概率加成，封顶 +36%。 */
  critChanceBonus: number;
  /** 已装备器纹与凝髓共鸣提供的分解灵髓加成，封顶 +125%。 */
  essenceBonus: number;
  /** 已装备器纹与回响共鸣在掉宝后多留 1 点年轮的概率，封顶 90%。 */
  ringBonusChance: number;
  /** 已装备器纹与通明共鸣提供的自动叩木提速，封顶 45%。 */
  autoSpeedBonus: number;
  /** 流派 · 灵心「破势」：暴击时额外获得的年轮。 */
  critExtraRing: number;
  /** 流派 · 凝髓「积微」：每次掉宝额外获得的灵髓。 */
  essenceOnDropBonus: number;
  /** 流派 · 回响「连流」：连击时额外获得的年轮。 */
  comboExtraRing: number;
  /** 流派 · 通明「回流」：自动砍树时返还本次桃露的概率。 */
  autoChargeRefundChance: number;
}

/** 器纹共鸣：同一种器纹在已装备十二器里达到 3 / 6 / 9 件时的额外加成。 */
export const RUNE_RESONANCE_THRESHOLDS = [3, 6, 9] as const;
export const RUNE_RESONANCE_BONUSES: Readonly<Record<RuneId, readonly number[]>> = {
  crit: [0.01, 0.02, 0.03],
  essence: [0.06, 0.12, 0.18],
  ring: [0.06, 0.12, 0.18],
  auto: [0.03, 0.06, 0.09],
};
export const RUNE_RESONANCE_LABELS: Readonly<Record<RuneId, string>> = {
  crit: '暴击率',
  essence: '分解灵髓',
  ring: '回响概率',
  auto: '自动速度',
};
export const RUNE_RESONANCE_TIER_NAMES = ['一重', '二重', '三重'] as const;
export const RUNE_SCHOOL_NAMES: Readonly<Record<RuneId, string>> = {
  crit: '破势',
  essence: '积微',
  ring: '连流',
  auto: '回流',
};
/** 三种器纹件数（3 / 6 / 9）对应的流派效果数值；下标 = 共鸣重数 0–3。 */
export const RUNE_SCHOOL_VALUES: Readonly<Record<RuneId, readonly number[]>> = {
  crit: [0, 1, 1, 2],
  essence: [0, 1, 2, 3],
  ring: [0, 1, 1, 2],
  auto: [0, 0.1, 0.2, 0.3],
};

export function runeSchoolValue(id: RuneId, count: number): number {
  const tier = runeResonanceTier(count);
  return RUNE_SCHOOL_VALUES[id][tier] ?? 0;
}

/** 已激活的流派效果短句；未达 3 件时返回空字符串。 */
export function runeSchoolEffectSummary(id: RuneId, count: number): string {
  const value = runeSchoolValue(id, count);
  if (value <= 0) return '';
  switch (id) {
    case 'crit':
      return `暴击时额外得 ${value} 点年轮`;
    case 'essence':
      return `每次掉宝额外得 ${value} 点灵髓`;
    case 'ring':
      return `连击时额外得 ${value} 点年轮`;
    case 'auto':
      return `自动砍树返还桃露概率 ${Math.round(value * 100)}%`;
    default:
      return '';
  }
}

export function runeCounts(equipped: readonly (Item | null)[]): Record<RuneId, number> {
  const counts: Record<RuneId, number> = { crit: 0, essence: 0, ring: 0, auto: 0 };
  for (const item of equipped) {
    if (item) counts[item.rune] += 1;
  }
  return counts;
}

export function runeResonanceTier(count: number): number {
  if (count >= 9) return 3;
  if (count >= 6) return 2;
  if (count >= 3) return 1;
  return 0;
}

export function runeResonanceBonus(id: RuneId, count: number): number {
  const tier = runeResonanceTier(count);
  if (tier === 0) return 0;
  return RUNE_RESONANCE_BONUSES[id][tier - 1] ?? 0;
}

export function nextRuneResonanceAt(count: number): number | null {
  for (const threshold of RUNE_RESONANCE_THRESHOLDS) {
    if (count < threshold) return threshold;
  }
  return null;
}

export function equipmentEffects(equipped: readonly (Item | null)[]): EquipmentEffects {
  let crit = 0;
  let essence = 0;
  let ring = 0;
  let auto = 0;
  for (const item of equipped) {
    if (!item) continue;
    const value = runeValue(item.rune, item.qualityIndex);
    if (item.rune === 'crit') crit += value;
    else if (item.rune === 'essence') essence += value;
    else if (item.rune === 'ring') ring += value;
    else if (item.rune === 'auto') auto += value;
  }
  const counts = runeCounts(equipped);
  crit += runeResonanceBonus('crit', counts.crit);
  essence += runeResonanceBonus('essence', counts.essence);
  ring += runeResonanceBonus('ring', counts.ring);
  auto += runeResonanceBonus('auto', counts.auto);
  return {
    critChanceBonus: Math.min(0.36, crit),
    essenceBonus: Math.min(1.25, essence),
    ringBonusChance: Math.min(0.9, ring),
    autoSpeedBonus: Math.min(0.45, auto),
    critExtraRing: runeSchoolValue('crit', counts.crit),
    essenceOnDropBonus: runeSchoolValue('essence', counts.essence),
    comboExtraRing: runeSchoolValue('ring', counts.ring),
    autoChargeRefundChance: runeSchoolValue('auto', counts.auto),
  };
}

/** 器纹洗炼：按品质档位收费，结果一定不同于当前器纹。 */
export const RUNE_REFINE_COSTS: readonly number[] = [12, 20, 32, 50, 80, 130, 210, 340, 560];

export function runeRefineCost(qualityIndex: number): number {
  return RUNE_REFINE_COSTS[clampQuality(qualityIndex)];
}

/** 定向重铸固定为随机洗炼的三倍花费（等价于三次随机洗炼的期望）。 */
export const RUNE_REFORGE_MULTIPLIER = 3;

export function runeReforgeCost(qualityIndex: number): number {
  return runeRefineCost(qualityIndex) * RUNE_REFORGE_MULTIPLIER;
}

export function rollDifferentRune(current: RuneId, rand: () => number = Math.random): RuneId {
  const candidates = RUNE_IDS.filter((id) => id !== current);
  const index = Math.min(candidates.length - 1, Math.max(0, Math.floor(rand() * candidates.length)));
  return candidates[index] ?? RUNE_IDS[0];
}

/** 掉落对比时的自动入藏判定（调试 / 自动验收路径）：空器位直接入藏；护纹锁定不替换；否则看基础道行。 */
export function equipOutcome(current: Item | null, candidate: Item): 'new' | 'better' | 'duplicate' {
  if (!current) return 'new';
  if (current.locked) return 'duplicate';
  return candidate.power > current.power ? 'better' : 'duplicate';
}

export function autoChopIntervalMs(equipped: readonly (Item | null)[]): number {
  const speed = equipmentEffects(equipped).autoSpeedBonus;
  return Math.max(300, Math.round(AUTO_CHOP_MS * (1 - speed)));
}

/* ---------------------------------------------------------------- 淬炼 */

export const MAX_TEMPER_LEVEL = 10;
export const TEMPER_POWER_STEP = 0.05;
/** 器位 0→1 … 9→10 的灵髓消耗。 */
export const TEMPER_COSTS: readonly number[] = [4, 6, 10, 15, 23, 36, 56, 86, 133, 207];

export function clampTemperLevel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(MAX_TEMPER_LEVEL, Math.max(0, Math.trunc(value)));
}

export function temperCost(level: number): number | null {
  const current = clampTemperLevel(level);
  if (current >= MAX_TEMPER_LEVEL) return null;
  return TEMPER_COSTS[current];
}

export function effectiveItemPower(item: Item, temperLevel = 0): number {
  const level = clampTemperLevel(temperLevel);
  return Math.round(item.power * (1 + TEMPER_POWER_STEP * level));
}

/* ---------------------------------------------------------------- 基础属性与战斗属性 */

/**
 * 每个器位的基础四维偏向。品质只通过 power 影响数值；同一件遗物再乘一个 ±10% 的浮动。
 * 数值刻意让整套装备（1200 左右道行）落在：攻击约 700+、生命约 6000+、防御约 300、敏捷约 400 的量级。
 */
const SLOT_ATTRIBUTE_WEIGHTS: readonly { attack: number; hp: number; defense: number; agility: number }[] = [
  { attack: 1.3, hp: 3.2, defense: 0.12, agility: 0.35 },
  { attack: 0.45, hp: 6.5, defense: 0.3, agility: 0.25 },
  { attack: 0.35, hp: 7.5, defense: 0.4, agility: 0.18 },
  { attack: 0.3, hp: 4.5, defense: 0.18, agility: 0.95 },
  { attack: 0.45, hp: 5.5, defense: 0.45, agility: 0.28 },
  { attack: 0.85, hp: 3.8, defense: 0.35, agility: 0.32 },
  { attack: 0.42, hp: 5.8, defense: 0.25, agility: 0.3 },
  { attack: 1.05, hp: 3.2, defense: 0.15, agility: 0.55 },
  { attack: 0.72, hp: 4.2, defense: 0.22, agility: 0.62 },
  { attack: 0.58, hp: 5.4, defense: 0.28, agility: 0.25 },
  { attack: 0.35, hp: 6.6, defense: 0.38, agility: 0.2 },
  { attack: 0.78, hp: 4, defense: 0.18, agility: 0.7 },
];

export function emptyItemStats(): ItemStats {
  return { attack: 0, hp: 0, defense: 0, agility: 0, combo: 0, crit: 0, stun: 0, dodge: 0, lifesteal: 0, counter: 0 };
}

/** 角色不穿遗物也有的底子；避免开局属性全是 0，也是祟试能开局的基础。 */
export const BASE_ATTRIBUTES: Readonly<ItemStats> = {
  attack: 16,
  hp: 150,
  defense: 5,
  agility: 8,
  combo: 0,
  crit: 0,
  stun: 0,
  dodge: 0,
  lifesteal: 0,
  counter: 0,
};

function roundRate(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/** 战斗属性显示：默认一位小数，整百分比不带 .0。 */
export function formatRatePercent(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits).replace(/\.0+$/, '')}%`;
}

/** 新遗物属性：四维按器位权重从道行展开；六项战斗属性随机取两项不重复。 */
export function makeItemStats(
  rand: () => number,
  slotId: number,
  qualityIndex: number,
  power: number,
): ItemStats {
  const weights = SLOT_ATTRIBUTE_WEIGHTS[slotId] ?? SLOT_ATTRIBUTE_WEIGHTS[0];
  const spread = 0.9 + rand() * 0.2;
  const stats = emptyItemStats();
  stats.attack = Math.max(1, Math.round(power * weights.attack * spread));
  stats.hp = Math.max(1, Math.round(power * weights.hp * spread));
  stats.defense = Math.max(1, Math.round(power * weights.defense * spread));
  stats.agility = Math.max(1, Math.round(power * weights.agility * spread));

  const count = BATTLE_STATS.length;
  const first = Math.min(count - 1, Math.floor(rand() * count));
  const second = (first + 1 + Math.min(count - 2, Math.floor(rand() * (count - 1)))) % count;
  const tier = clampQuality(qualityIndex) + 1;
  for (const index of [first, second]) {
    const def = BATTLE_STATS[index];
    stats[def.id] = roundRate(def.perTier * tier * (0.85 + rand() * 0.3));
  }
  return stats;
}

/** 器阶对属性的加成与道行相同：每阶 +5%，四维取整、概率保留四位小数。 */
export function effectiveItemStats(item: Item, temperLevel = 0): ItemStats {
  const mult = 1 + TEMPER_POWER_STEP * clampTemperLevel(temperLevel);
  const stats = item.stats;
  return {
    attack: Math.round(stats.attack * mult),
    hp: Math.round(stats.hp * mult),
    defense: Math.round(stats.defense * mult),
    agility: Math.round(stats.agility * mult),
    combo: roundRate(stats.combo * mult),
    crit: roundRate(stats.crit * mult),
    stun: roundRate(stats.stun * mult),
    dodge: roundRate(stats.dodge * mult),
    lifesteal: roundRate(stats.lifesteal * mult),
    counter: roundRate(stats.counter * mult),
  };
}

/** 角色总属性：境界基础加成 + 已装备十二器有效属性；六项战斗属性逐项封顶。 */
export function characterAttributes(
  equipped: readonly (Item | null)[],
  tempers: readonly number[] = [],
  realmLevel = 0,
): ItemStats {
  const realmBonus = realmStatBonus(realmLevel);
  const total: ItemStats = {
    ...BASE_ATTRIBUTES,
    attack: BASE_ATTRIBUTES.attack + realmBonus.attack,
    hp: BASE_ATTRIBUTES.hp + realmBonus.hp,
    defense: BASE_ATTRIBUTES.defense + realmBonus.defense,
    agility: BASE_ATTRIBUTES.agility + realmBonus.agility,
  };
  for (let i = 0; i < equipped.length; i += 1) {
    const item = equipped[i];
    if (!item) continue;
    const stats = effectiveItemStats(item, tempers[i] ?? 0);
    total.attack += stats.attack;
    total.hp += stats.hp;
    total.defense += stats.defense;
    total.agility += stats.agility;
    total.combo += stats.combo;
    total.crit += stats.crit;
    total.stun += stats.stun;
    total.dodge += stats.dodge;
    total.lifesteal += stats.lifesteal;
    total.counter += stats.counter;
  }
  for (const def of BATTLE_STATS) {
    total[def.id] = roundRate(Math.min(BATTLE_STAT_CAPS[def.id], total[def.id]));
  }
  return total;
}

/** 手叩暴击的最终概率：基础 18% + 九阶天成 + 器纹·灵心 + 器纹装备暴击。祟试里沿用同一口径。 */
export function totalCritChance(
  rootLevel: number,
  equipped: readonly (Item | null)[],
  attributes: ItemStats,
): number {
  return Math.min(
    1,
    MANUAL_CRIT_CHANCE +
      ringSkillEffects(rootLevel).critChanceBonus +
      equipmentEffects(equipped).critChanceBonus +
      attributes.crit,
  );
}

/* ---------------------------------------------------------------- 祟试（自动战斗最小闭环） */

export const TRIAL_CRIT_MULTIPLIER = 1.6;
export const TRIAL_MAX_TURNS = 60;
/** 磐石·不动罡：入阵时凝出的罡气占最大气血的比例。 */
export const TRIAL_BULWARK_SHIELD_RATIO = 0.3;
/** 截脉·断势诀：每场可打断敌方意图的次数。 */
export const TRIAL_INTERRUPT_CHARGES = 2;
/** 截脉·断势诀：截断意图后反震一击的伤害倍率（无视闪避，不触发连击与反击）。 */
export const TRIAL_INTERRUPT_COUNTER_RATIO = 1.2;

export type TrialActor = 'player' | 'enemy';
/**
 * shield = 敌方护盾被击破；regen = 敌方按回合回复；rift = 裂隙双方同时掉血。
 * 这三种只在传了地域场景修正（stage）时出现；塔与无尽不传，因此不会出现。
 */
export type TrialEventKind =
  | 'attack' | 'combo' | 'counter' | 'dodge' | 'stunned' | 'phase' | 'skill' | 'intent'
  | 'shield' | 'regen' | 'rift';

export interface TrialUnit {
  name: string;
  title: string;
  glyph: string;
  color: string;
  stats: ItemStats;
}

export interface TrialEvent {
  round: number;
  source: TrialActor;
  target: TrialActor;
  kind: TrialEventKind;
  text: string;
  damage: number;
  crit: boolean;
  heal: number;
  targetStunned: boolean;
  hpPlayer: number;
  hpEnemy: number;
  /** 本次伤害里被「罡气」护盾抵消的部分；没有护盾时为 0。 */
  shield: number;
  /** 事件结算后敌方剩余护盾；没有护盾时为 0。 */
  enemyShield: number;
}

/** 一场战斗的只读统计：供地域关卡的应验条件与猎获度分档判定，不改变任何结算。 */
export interface TrialStats {
  /** 玩家命中次数（含连击、反击与战技）。 */
  playerHits: number;
  playerDamage: number;
  enemyDamage: number;
  playerCrits: number;
  enemyCrits: number;
  /** 玩家成功闪避的次数。 */
  playerDodges: number;
  /** 敌方成功闪避的次数。 */
  enemyDodges: number;
  playerCombos: number;
  playerCounters: number;
  /** 玩家被击晕的次数。 */
  playerStunned: number;
  /** 敌方亮出意图预告的次数。 */
  intentsAnnounced: number;
  /** 意图真正生效的次数（蓄势/破甲命中，或守势挡下了玩家一击）。 */
  intentsLanded: number;
  /** 截脉截断意图的次数。 */
  interrupts: number;
  /** 击破敌方护盾的次数。 */
  shieldsBroken: number;
  /** 敌方本场总回复量（吸血 + 按回合回复）。 */
  enemyHealed: number;
  /** 玩家承受的重击次数（蓄势 / 祟爆）。 */
  heavyHitsOnPlayer: number;
}

export interface TrialResult {
  victory: boolean;
  timedOut: boolean;
  rounds: number;
  events: TrialEvent[];
  playerHp: number;
  enemyHp: number;
  playerMaxHp: number;
  enemyMaxHp: number;
  /** 战斗结束时玩家剩余的罡气护盾；没有护盾时为 0。 */
  playerShield: number;
  /** 战斗结束时敌方剩余护盾；没有护盾时为 0。 */
  enemyShield: number;
  /** 本场用掉的出手数（一方出手一次记 1，与 turnCap 同单位）。 */
  turns: number;
  /** 本场的出手上限；不传场景修正时等于 TRIAL_MAX_TURNS。 */
  turnCap: number;
  stats: TrialStats;
}

/** 地域词缀：只作用于地域关卡的敌人面板或场景修正，塔与无尽不使用。 */
export type RegionAffixId = 'wangji' | 'wuming' | 'yisui' | 'old-nether' | 'new-nether';
export interface RegionAffixDef {
  id: RegionAffixId;
  glyph: string;
  name: string;
  desc: string;
  attackMul?: number;
  lifesteal?: number;
  counter?: number;
  shieldRatio?: number;
  regen?: { every: number; ratio: number };
}
export const REGION_AFFIXES: readonly RegionAffixDef[] = [
  { id: 'yisui', glyph: '溢', name: '溢祟', desc: '裂隙未合：敌方攻击 +10%', attackMul: 1.1 },
  { id: 'wuming', glyph: '无', name: '无名', desc: '昆仑旧名未录全：敌方每 2 回合回复 2% 最大气血', regen: { every: 2, ratio: 0.02 } },
  { id: 'wangji', glyph: '妄', name: '妄记', desc: '旧录未靖：敌方吸血 +8%', lifesteal: 0.08 },
  { id: 'old-nether', glyph: '旧', name: '旧幽冥日', desc: '敌方吸血 +10%，每回合回复 1.5% 最大气血', lifesteal: 0.1, regen: { every: 1, ratio: 0.015 } },
  { id: 'new-nether', glyph: '新', name: '新幽冥日', desc: '敌方开场护盾 12%，反击 +10%', shieldRatio: 0.12, counter: 0.1 },
];
export function regionAffixById(id: string): RegionAffixDef | undefined {
  return REGION_AFFIXES.find((affix) => affix.id === id);
}
/** 把词缀的面板部分作用到敌方单位上（纯函数；护盾与回复走场景修正）。 */
export function applyRegionAffixToUnit(unit: TrialUnit, affix: RegionAffixDef | undefined): TrialUnit {
  if (!affix) return unit;
  const stats = { ...unit.stats };
  if (affix.attackMul) stats.attack = Math.max(1, Math.round(stats.attack * affix.attackMul));
  if (affix.lifesteal) stats.lifesteal = Math.min(BATTLE_STAT_CAPS.lifesteal, stats.lifesteal + affix.lifesteal);
  if (affix.counter) stats.counter = Math.min(BATTLE_STAT_CAPS.counter, stats.counter + affix.counter);
  return { ...unit, stats };
}

/**
 * 地域场景修正：只作用于地域关卡。塔与无尽不传 stage，因此行为与旧版逐位一致。
 * shield  = 敌方开场护盾（占最大气血比例，先于气血抵消伤害，可被击破多次）
 * regen   = 敌方每 every 次出手后回复 ratio 最大气血
 * rift    = 敌方气血首次降到 at 以下后，每回合双方各受 ratio 最大气血伤害
 * affix   = 地域词缀（面板部分已在开战前作用；这里只取护盾与回复）
 */
export type StageModifier =
  | { kind: 'shield'; ratio: number; renewEvery?: number }
  | { kind: 'regen'; every: number; ratio: number }
  | { kind: 'rift'; at: number; ratio: number }
  | { kind: 'affix'; id: RegionAffixId };

export interface TrialStageOptions {
  /** 出手上限；缺省为 TRIAL_MAX_TURNS（塔与无尽的现行值）。 */
  roundCap?: number;
  modifiers?: readonly StageModifier[];
}

/**
 * 敌方意图（读招）：敌人每第 `every` 次出手前会先亮出预告，预告后的那次出手按意图结算。
 * charge 蓄势 = 那一击伤害 ×power；guard 守势 = 直到它再次出手前受到的伤害 -power；
 * pierce 破甲 = 那一击无视玩家 power 比例的防御。
 */
export type TrialIntentId = 'charge' | 'guard' | 'pierce';
export interface TrialIntentDef {
  id: TrialIntentId;
  glyph: string;
  name: string;
  /** 战前情报里给玩家看的一句话。 */
  desc: string;
  /** 每第 N 次出手前亮出预告，预告落在第 N 次出手上。 */
  every: number;
  /** charge：伤害倍率；guard：减伤比例；pierce：无视防御比例。 */
  power: number;
  /** 战中预告的战报文本（不含敌人名）。 */
  announce: string;
  /** 生效那一击的战报前缀。 */
  heavyLabel: string;
}

function makeTrialIntent(id: TrialIntentId, power: number, every = 3): TrialIntentDef {
  if (id === 'charge') {
    return {
      id, glyph: '蓄', name: '蓄势', every, power,
      desc: `每第 ${every} 击前亮出「蓄势」，那一击伤害 ×${power}`,
      announce: '亮出「蓄势」——下一击将重击',
      heavyLabel: '蓄势',
    };
  }
  if (id === 'guard') {
    return {
      id, glyph: '守', name: '守势', every, power,
      desc: `每第 ${every} 击前亮出「守势」，直到它再次出手前受到的伤害 -${Math.round(power * 100)}%`,
      announce: '亮出「守势」——下一次出手前刀枪难入',
      heavyLabel: '守势',
    };
  }
  return {
    id, glyph: '破', name: '破甲', every, power,
    desc: `每第 ${every} 击前亮出「破甲」，那一击无视你 ${Math.round(power * 100)}% 防御`,
    announce: '亮出「破甲」——下一击将穿透护体',
    heavyLabel: '破甲',
  };
}

export const TRIAL_INTENTS: readonly TrialIntentDef[] = [
  makeTrialIntent('charge', 1.5),
  makeTrialIntent('guard', 0.5),
  makeTrialIntent('pierce', 0.5),
];

export function trialIntentById(id: string): TrialIntentDef | undefined {
  return TRIAL_INTENTS.find((intent) => intent.id === id);
}

/** 终章 Boss 的祟爆重击也是一次可读、可打断的意图。 */
export function bossIntentDef(boss: TrialBossDef): TrialIntentDef {
  return {
    id: 'charge',
    glyph: '爆',
    name: '祟爆',
    every: boss.heavyEvery,
    power: boss.heavyMultiplier,
    desc: `每第 ${boss.heavyEvery} 击前亮出「祟爆」，那一击伤害 ×${boss.heavyMultiplier}`,
    announce: '蓄起「祟爆」——下一击将重击',
    heavyLabel: '祟爆',
  };
}

export interface TrialFloorDef {
  enemy: TrialUnit;
  reward: number;
  hint: string;
  /** 终局 Boss 的两阶段机制；普通楼层没有。 */
  boss?: TrialBossDef;
  /** 本层敌人的意图（读招）；前四层与终章 Boss 没有额外意图（终章读 Boss 的祟爆）。 */
  intent?: TrialIntentDef;
}

/** 战前情报用：本层实际会亮出的意图（含终章 Boss 的祟爆）。 */
export function trialTelegraphForFloor(floor: TrialFloorDef): TrialIntentDef | null {
  if (floor.intent) return floor.intent;
  if (floor.boss) return bossIntentDef(floor.boss);
  return null;
}

export interface TrialBossDef {
  name: string;
  /** 血量首次压到该比例以下时进入狂祟。 */
  enrageAt: number;
  enrageAttackMultiplier: number;
  enrageLifestealBonus: number;
  /** 每若干次敌方出手，下一次主动攻击变为重击。 */
  heavyEvery: number;
  heavyMultiplier: number;
  enrageText: string;
}

function trialStats(values: Partial<ItemStats>): ItemStats {
  return { ...emptyItemStats(), ...values };
}

/**
 * 祟试十层：前几层给只有基础四维的新手；中段开始出现闪避/反击/击晕/吸血；
 * 数值按当前装备成长曲线手调，层数越深越需要暴击、连击、吸血与器阶的综合练度。
 * 第十层镇祟王是终局：半血进入狂祟，且每三次出手蓄一次祟爆重击。
 */
export const TRIAL_FLOORS: readonly TrialFloorDef[] = [
  {
    reward: 30,
    hint: '最浅的一层，听得到嫩芽被啃的声音。',
    enemy: {
      name: '窃叶魇', title: '偷嚼嫩芽的小祟', glyph: '魇', color: '#86A98A',
      stats: trialStats({ hp: 180, attack: 14, defense: 2, agility: 4, crit: 0.04 }),
    },
  },
  {
    reward: 60,
    hint: '旧铜环总会滚去同一个角落，它记得路。',
    enemy: {
      name: '衔环鸦', title: '衔走旧铜环的孤鸦', glyph: '鸦', color: '#9E8FC2',
      stats: trialStats({ hp: 440, attack: 32, defense: 12, agility: 18, combo: 0.15, dodge: 0.1 }),
    },
  },
  {
    reward: 110,
    hint: '青苔披在身上，也披在它护着的那一层阶梯上。',
    enemy: {
      name: '苔衣魈', title: '披青苔的守阶小妖', glyph: '魈', color: '#78A78B',
      stats: trialStats({ hp: 980, attack: 68, defense: 38, agility: 16, counter: 0.2 }),
    },
  },
  {
    reward: 200,
    hint: '塔里的灯影被它借去了一半。',
    enemy: {
      name: '照影狐', title: '借灯影惑人的狐狸', glyph: '狐', color: '#DEA259',
      stats: trialStats({ hp: 1900, attack: 135, defense: 72, agility: 84, dodge: 0.2, crit: 0.12, combo: 0.15 }),
    },
  },
  {
    reward: 360,
    hint: '旧炉灰里爬出来的重祟，连步子都带着火星。',
    intent: TRIAL_INTENTS[0],
    enemy: {
      name: '铜炉祟', title: '从旧炉灰里爬出的重祟', glyph: '炉', color: '#C28B57',
      stats: trialStats({ hp: 3900, attack: 250, defense: 190, agility: 40, counter: 0.25, stun: 0.15 }),
    },
  },
  {
    reward: 600,
    hint: '它没有脸，却总能认出你的步法。',
    intent: TRIAL_INTENTS[1],
    enemy: {
      name: '无面客', title: '借披风走动的无面客', glyph: '客', color: '#B7A38A',
      stats: trialStats({ hp: 7600, attack: 440, defense: 320, agility: 170, combo: 0.3, crit: 0.15 }),
    },
  },
  {
    reward: 1000,
    hint: '翅膀掠过时，只留下比夜更快的风声。',
    intent: TRIAL_INTENTS[2],
    enemy: {
      name: '夜行枭', title: '夜色里只剩翅声的枭', glyph: '枭', color: '#8C9BC4',
      stats: trialStats({ hp: 13500, attack: 760, defense: 560, agility: 420, dodge: 0.25, combo: 0.25 }),
    },
  },
  {
    reward: 1600,
    hint: '它蹲在塔影里，吞掉了半轮月亮。',
    intent: TRIAL_INTENTS[0],
    enemy: {
      name: '蚀月蟾', title: '吞月光的老蟾', glyph: '蟾', color: '#7EAA9B',
      stats: trialStats({ hp: 23000, attack: 1280, defense: 920, agility: 230, lifesteal: 0.2, counter: 0.25, stun: 0.2 }),
    },
  },
  {
    reward: 2600,
    hint: '镇祟塔顶，一团没有面目的旧影，等着看谁来写它的名字。',
    intent: TRIAL_INTENTS[2],
    enemy: {
      name: '无相主', title: '塔顶没有面目的旧影', glyph: '相', color: '#D2A34C',
      stats: trialStats({
        hp: 35000, attack: 2000, defense: 1250, agility: 560,
        combo: 0.35, crit: 0.18, stun: 0.17, lifesteal: 0.12, counter: 0.17, dodge: 0.1,
      }),
    },
  },
  {
    reward: 5200,
    hint: '塔顶王座上的旧祟睁开双目。它身后是未散的万祟，面前只剩你与这一战。',
    boss: {
      name: '镇祟王',
      enrageAt: 0.5,
      enrageAttackMultiplier: 1.3,
      enrageLifestealBonus: 0.1,
      heavyEvery: 3,
      heavyMultiplier: 1.5,
      enrageText: '镇祟王仰天厉啸，王袍鼓荡——狂祟！攻击与吸血大涨',
    },
    enemy: {
      name: '镇祟王', title: '盘踞塔顶的万祟之主', glyph: '王', color: '#D88A62',
      stats: trialStats({
        hp: 48000, attack: 2300, defense: 1350, agility: 580,
        combo: 0.35, crit: 0.16, stun: 0.15, lifesteal: 0.12, counter: 0.18, dodge: 0.08,
      }),
    },
  },
];

/** 无尽祟途：十层镇祟塔圆满后开启；第 11 层起无限向上，每 5 层轮换一种祟厄。 */
export const ENDLESS_START_FLOOR = TRIAL_FLOORS.length + 1;
export type EndlessAffixId = 'frenzy' | 'bulwark' | 'gale' | 'leech';
export interface EndlessAffixDef {
  id: EndlessAffixId;
  glyph: string;
  name: string;
  desc: string;
  /** 该词缀下敌人会亮出的意图（读招）。 */
  intent: TrialIntentDef;
}
export const ENDLESS_AFFIXES: readonly EndlessAffixDef[] = [
  { id: 'frenzy', glyph: '狂', name: '狂祟', desc: '敌方攻击 +15%', intent: makeTrialIntent('charge', 1.5) },
  { id: 'bulwark', glyph: '壁', name: '坚壁', desc: '敌方生命 +25% · 防御 +15%', intent: makeTrialIntent('guard', 0.5) },
  { id: 'gale', glyph: '疾', name: '疾风', desc: '敌方敏捷 +25% · 暴击 +5% · 闪避 +5%', intent: makeTrialIntent('pierce', 0.5) },
  { id: 'leech', glyph: '蚀', name: '蚀血', desc: '敌方吸血 +8% · 反击 +6%', intent: makeTrialIntent('charge', 1.35) },
];
/** 每 5 层换一个词缀：11–15 狂祟、16–20 坚壁、21–25 疾风、26–30 蚀血，然后循环。 */
export function endlessAffixForFloor(floorNumber: number): EndlessAffixDef {
  const step = Math.max(0, Math.floor(floorNumber) - ENDLESS_START_FLOOR);
  return ENDLESS_AFFIXES[Math.floor(step / 5) % ENDLESS_AFFIXES.length] ?? ENDLESS_AFFIXES[0];
}
/** 只有刷新最高层的“新界首胜”才发灵髓；重复经过旧层不发，避免在矮层反复刷取。 */
export function endlessFloorReward(floorNumber: number): number {
  const step = Math.max(0, Math.floor(floorNumber) - TRIAL_FLOORS.length);
  return Math.round(5200 * Math.pow(1.18, step));
}
/**
 * 失败后从最近一块五层碑重新出发：
 * 最高已过 11–14 层 → 第 11 层；15 → 16；16–19 → 16；20 → 21；后续依此类推。
 */
export function endlessCheckpointFloor(endlessBest: number): number {
  const best = Math.max(0, Math.trunc(Number.isFinite(endlessBest) ? endlessBest : 0));
  if (best < ENDLESS_START_FLOOR) return ENDLESS_START_FLOOR;
  return Math.max(ENDLESS_START_FLOOR, Math.floor(best / 5) * 5 + 1);
}
/**
 * 生成第 N 层（N≥11）的无尽祟影：以镇祟王的基数为底按层数成长，
 * 轮换九种普通祟影的名字与字形，并叠加一个词缀。第 11 层狂祟约 5.6 万血 / 2900 攻。
 */
export function endlessFloorDef(floorNumber: number): TrialFloorDef {
  const floor = Math.max(ENDLESS_START_FLOOR, Math.trunc(Number.isFinite(floorNumber) ? floorNumber : ENDLESS_START_FLOOR));
  const step = floor - TRIAL_FLOORS.length;
  const templates = TRIAL_FLOORS.slice(0, -1);
  const template = templates[(step - 1) % templates.length] ?? templates[0];
  const base = TRIAL_FLOORS[TRIAL_FLOORS.length - 1].enemy.stats;
  const affix = endlessAffixForFloor(floor);
  const stats: ItemStats = trialStats({
    hp: Math.round(base.hp * Math.pow(1.15, step)),
    attack: Math.round(base.attack * Math.pow(1.10, step)),
    defense: Math.round(base.defense * Math.pow(1.10, step)),
    agility: Math.round(base.agility * Math.pow(1.08, step)),
    combo: Math.min(BATTLE_STAT_CAPS.combo, 0.20 + 0.015 * step),
    crit: Math.min(BATTLE_STAT_CAPS.crit, 0.08 + 0.01 * step),
    stun: Math.min(BATTLE_STAT_CAPS.stun, 0.08 + 0.005 * step),
    dodge: Math.min(BATTLE_STAT_CAPS.dodge, 0.04 + 0.006 * step),
    lifesteal: Math.min(BATTLE_STAT_CAPS.lifesteal, 0.05 + 0.004 * step),
    counter: Math.min(BATTLE_STAT_CAPS.counter, 0.08 + 0.006 * step),
  });
  if (affix.id === 'frenzy') stats.attack = Math.round(stats.attack * 1.15);
  else if (affix.id === 'bulwark') {
    stats.hp = Math.round(stats.hp * 1.25);
    stats.defense = Math.round(stats.defense * 1.15);
  } else if (affix.id === 'gale') {
    stats.agility = Math.round(stats.agility * 1.25);
    stats.crit = Math.min(BATTLE_STAT_CAPS.crit, stats.crit + 0.05);
    stats.dodge = Math.min(BATTLE_STAT_CAPS.dodge, stats.dodge + 0.05);
  } else if (affix.id === 'leech') {
    stats.lifesteal = Math.min(BATTLE_STAT_CAPS.lifesteal, stats.lifesteal + 0.08);
    stats.counter = Math.min(BATTLE_STAT_CAPS.counter, stats.counter + 0.06);
  }
  return {
    reward: endlessFloorReward(floor),
    hint: `无尽祟途 · 第 ${floor} 层 · 祟厄「${affix.name}」：${affix.desc}`,
    intent: affix.intent,
    enemy: {
      name: `无尽·${template.enemy.name}`,
      title: `祟途旧影 · 第 ${floor} 层`,
      glyph: template.enemy.glyph,
      color: template.enemy.color,
      stats,
    },
  };
}

/** 祟试层间三选一：只在本次祟途临时生效的小祝福，关闭/重开祟试或重试即清空。 */
export type TrialSkillId = 'sunder' | 'renewal' | 'aegis' | 'bulwark' | 'interrupt';
export interface TrialSkillDef {
  id: TrialSkillId;
  glyph: string;
  name: string;
  skillName: string;
  title: string;
  tagline: string;
  desc: string;
  trigger: string;
}
/** 战前择一战策；攻、生、守、盾、断五策，效果每场战斗独立触发。 */
export const TRIAL_SKILLS: readonly TrialSkillDef[] = [
  {
    id: 'sunder', glyph: '裂', name: '破军', skillName: '裂空斩', title: '破军 · 裂空斩', tagline: '以攻代守',
    desc: '每第 3 次出手追加一式裂空斩：无视闪避，造成 85% 攻击伤害。', trigger: '每第 3 次出手',
  },
  {
    id: 'renewal', glyph: '生', name: '回春', skillName: '青囊诀', title: '回春 · 青囊诀', tagline: '绝处生息',
    desc: '首次气血降至一半以下时，青囊自启：回复 24% 最大气血（每场一次）。', trigger: '首次气血 ≤50% 时',
  },
  {
    id: 'aegis', glyph: '镇', name: '镇岳', skillName: '镇岳印', title: '镇岳 · 镇岳印', tagline: '向死而生',
    desc: '首次受到致命伤害时，镇岳印护体：保留生机并回复 18% 最大气血（每场一次）。', trigger: '首次致命伤时',
  },
  {
    id: 'bulwark', glyph: '罡', name: '磐石', skillName: '不动罡', title: '磐石 · 不动罡', tagline: '先立于不败',
    desc: `入阵即凝出相当于 ${Math.round(TRIAL_BULWARK_SHIELD_RATIO * 100)}% 最大气血的罡气，优先抵消伤害，耗尽为止。`, trigger: '入阵时',
  },
  {
    id: 'interrupt', glyph: '断', name: '截脉', skillName: '断势诀', title: '截脉 · 断势诀', tagline: '后发制人',
    desc: `敌方每次亮出意图（蓄势 / 守势 / 破甲 / 祟爆）时将其截断，那一击不再生效，并反震 ${Math.round(TRIAL_INTERRUPT_COUNTER_RATIO * 100)}% 攻击伤害（每场最多 ${TRIAL_INTERRUPT_CHARGES} 次）。`, trigger: '敌方亮出意图时',
  },
];
export function trialSkillById(id: string): TrialSkillDef | undefined {
  return TRIAL_SKILLS.find((skill) => skill.id === id);
}
export function isTrialSkillId(value: unknown): value is TrialSkillId {
  return typeof value === 'string' && TRIAL_SKILLS.some((skill) => skill.id === value);
}

export type TrialBoonId = 'edge' | 'guard' | 'wind';
export interface TrialBoonDef {
  id: TrialBoonId;
  glyph: string;
  name: string;
  title: string;
  desc: string;
  attackPct: number;
  hpPct: number;
  defensePct: number;
  agilityPct: number;
  crit: number;
  combo: number;
  counter: number;
  lifesteal: number;
}
export const TRIAL_BOONS: readonly TrialBoonDef[] = [
  { id: 'edge', glyph: '锋', name: '破锋签', title: '攻势', desc: '攻击 +12% · 暴击 +6%', attackPct: 0.12, hpPct: 0, defensePct: 0, agilityPct: 0, crit: 0.06, combo: 0, counter: 0, lifesteal: 0 },
  { id: 'guard', glyph: '岳', name: '镇岳签', title: '守势', desc: '生命 +18% · 防御 +15% · 反击 +6%', attackPct: 0, hpPct: 0.18, defensePct: 0.15, agilityPct: 0, crit: 0, combo: 0, counter: 0.06, lifesteal: 0 },
  { id: 'wind', glyph: '云', name: '流云签', title: '机变', desc: '敏捷 +15% · 连击 +8% · 吸血 +5%', attackPct: 0, hpPct: 0, defensePct: 0, agilityPct: 0.15, crit: 0, combo: 0.08, counter: 0, lifesteal: 0.05 },
];

export function trialBoonById(id: string): TrialBoonDef | undefined {
  return TRIAL_BOONS.find((boon) => boon.id === id);
}

/** 叠加本趟已选的全部吉签（同名可叠），返回新的 TrialUnit，不改动传入对象。 */
export function applyTrialBoons(unit: TrialUnit, boonIds: readonly TrialBoonId[]): TrialUnit {
  let attackPct = 0;
  let hpPct = 0;
  let defensePct = 0;
  let agilityPct = 0;
  let crit = 0;
  let combo = 0;
  let counter = 0;
  let lifesteal = 0;
  for (const id of boonIds) {
    const boon = trialBoonById(id);
    if (!boon) continue;
    attackPct += boon.attackPct;
    hpPct += boon.hpPct;
    defensePct += boon.defensePct;
    agilityPct += boon.agilityPct;
    crit += boon.crit;
    combo += boon.combo;
    counter += boon.counter;
    lifesteal += boon.lifesteal;
  }
  const stats: ItemStats = {
    ...unit.stats,
    attack: Math.round(unit.stats.attack * (1 + attackPct)),
    hp: Math.round(unit.stats.hp * (1 + hpPct)),
    defense: Math.round(unit.stats.defense * (1 + defensePct)),
    agility: Math.round(unit.stats.agility * (1 + agilityPct)),
    crit: Math.min(BATTLE_STAT_CAPS.crit, unit.stats.crit + crit),
    combo: Math.min(BATTLE_STAT_CAPS.combo, unit.stats.combo + combo),
    counter: Math.min(BATTLE_STAT_CAPS.counter, unit.stats.counter + counter),
    lifesteal: Math.min(BATTLE_STAT_CAPS.lifesteal, unit.stats.lifesteal + lifesteal),
  };
  return { ...unit, stats };
}

/** 境界法相：结丹境后择定一条进化道途，随境界提升法相阶段，获得不同战斗被动与开局吉签。 */
export type EvolutionPathId = 'verdant' | 'crimson' | 'lunar';
export interface EvolutionStageBonus {
  attackPct: number;
  hpPct: number;
  defensePct: number;
  agilityPct: number;
  crit: number;
  combo: number;
  dodge: number;
  lifesteal: number;
  counter: number;
}
export interface EvolutionPathDef {
  id: EvolutionPathId;
  name: string;
  title: string;
  glyph: string;
  color: string;
  accent: string;
  deep: string;
  /** 每趟祟试开局赠送的吉签；数量等于当前法相阶段。 */
  boonId: TrialBoonId;
  tagline: string;
  /** 一至四阶：结丹 / 元婴·化神 / 炼虚·合体 / 大乘·真仙。 */
  stageTitles: readonly [string, string, string, string];
  /** 给法相面板与场景提示使用的形象描述。 */
  visuals: readonly [string, string, string, string];
  /** 每阶叠加的战斗被动。 */
  bonus: EvolutionStageBonus;
}
export const EVOLUTION_CHOICE_REALM = 2;
export const EVOLUTION_SWITCH_COST = 48;
export const EVOLUTION_STAGE_NAMES = ['未择道', '初相', '法相', '道域', '极境'] as const;
export const EVOLUTION_PATHS: readonly EvolutionPathDef[] = [
  {
    id: 'verdant',
    name: '青木道',
    title: '长生守望',
    glyph: '木',
    color: '#8fdf9e',
    accent: '#ffe0a0',
    deep: '#2e6a54',
    boonId: 'guard',
    tagline: '木灵披甲 · 守中带反',
    stageTitles: ['青芽初萌', '木灵披甲', '建木法域', '长生道果'],
    visuals: ['新芽枝角 · 青叶短衣', '枝角叶翼 · 木灵甲胄', '神木枝冠 · 碧叶大翼', '金叶神环 · 建木神君'],
    bonus: { attackPct: 0, hpPct: 0.08, defensePct: 0.10, agilityPct: 0, crit: 0, combo: 0, dodge: 0, lifesteal: 0, counter: 0.02 },
  },
  {
    id: 'crimson',
    name: '赤霄道',
    title: '焚天战意',
    glyph: '焰',
    color: '#ff8d62',
    accent: '#ffe39b',
    deep: '#903426',
    boonId: 'edge',
    tagline: '赤焰为刃 · 一往无前',
    stageTitles: ['丹火凝芒', '赤霄战衣', '焚天法域', '大日道果'],
    visuals: ['赤红焰角 · 丹火短衣', '焰角金冠 · 赤焰羽翼', '赤金焰冠 · 流火大翼', '大日神环 · 金焰神君'],
    bonus: { attackPct: 0.08, hpPct: 0, defensePct: 0, agilityPct: 0, crit: 0.02, combo: 0, dodge: 0, lifesteal: 0, counter: 0 },
  },
  {
    id: 'lunar',
    name: '玄月道',
    title: '游星踏影',
    glyph: '月',
    color: '#9dbbff',
    accent: '#f3e6ab',
    deep: '#3c4c8d',
    boonId: 'wind',
    tagline: '月华入怀 · 来去无踪',
    stageTitles: ['月华入怀', '星纱踏影', '玄月法域', '归月道果'],
    visuals: ['新月发冠 · 靛蓝星袍', '银月玄冠 · 星羽长剑', '月环玄冠 · 星羽法杖', '满月星河 · 归月神君'],
    bonus: { attackPct: 0, hpPct: 0, defensePct: 0, agilityPct: 0.10, crit: 0, combo: 0.04, dodge: 0.02, lifesteal: 0.01, counter: 0 },
  },
];

export function evolutionPathById(id: string): EvolutionPathDef | undefined {
  return EVOLUTION_PATHS.find((path) => path.id === id);
}

/** 引气、筑基 = 0；结丹 = 初相1；元婴/化神 = 法相2；炼虚/合体 = 道域3；大乘/真仙 = 极境4。 */
export function evolutionStageForRealm(realmLevel: number): number {
  const realm = clampRealmLevel(realmLevel);
  if (realm < EVOLUTION_CHOICE_REALM) return 0;
  if (realm === 2) return 1;
  if (realm <= 4) return 2;
  if (realm <= 6) return 3;
  return 4;
}

/** 当前阶段的开局赠送吉签（每阶 1 张，同名可叠）。 */
export function evolutionStartingBoons(path: EvolutionPathId | null, stage: number): TrialBoonId[] {
  if (!path || stage <= 0) return [];
  const def = evolutionPathById(path);
  if (!def) return [];
  return Array.from({ length: Math.min(stage, 4) }, () => def.boonId);
}

/** 每阶增加的战斗被动文字，例如“攻击 +8% · 暴击 +2%”。 */
export function evolutionPerStageBonusSummary(path: EvolutionPathId | null): string {
  const def = path ? evolutionPathById(path) : undefined;
  if (!def) return '';
  const b = def.bonus;
  const parts: string[] = [];
  if (b.attackPct) parts.push(`攻击 +${Math.round(b.attackPct * 100)}%`);
  if (b.hpPct) parts.push(`生命 +${Math.round(b.hpPct * 100)}%`);
  if (b.defensePct) parts.push(`防御 +${Math.round(b.defensePct * 100)}%`);
  if (b.agilityPct) parts.push(`敏捷 +${Math.round(b.agilityPct * 100)}%`);
  if (b.crit) parts.push(`暴击 +${Math.round(b.crit * 100)}%`);
  if (b.combo) parts.push(`连击 +${Math.round(b.combo * 100)}%`);
  if (b.dodge) parts.push(`闪避 +${Math.round(b.dodge * 100)}%`);
  if (b.lifesteal) parts.push(`吸血 +${Math.round(b.lifesteal * 100)}%`);
  if (b.counter) parts.push(`反击 +${Math.round(b.counter * 100)}%`);
  return parts.join(' · ');
}

/** 当前阶段已累计的战斗被动文字。 */
export function evolutionBonusSummary(path: EvolutionPathId | null, stage: number): string {
  const def = path ? evolutionPathById(path) : undefined;
  if (!def || stage <= 0) return '';
  const b = def.bonus;
  const parts: string[] = [];
  if (b.attackPct) parts.push(`攻击 +${Math.round(b.attackPct * stage * 100)}%`);
  if (b.hpPct) parts.push(`生命 +${Math.round(b.hpPct * stage * 100)}%`);
  if (b.defensePct) parts.push(`防御 +${Math.round(b.defensePct * stage * 100)}%`);
  if (b.agilityPct) parts.push(`敏捷 +${Math.round(b.agilityPct * stage * 100)}%`);
  if (b.crit) parts.push(`暴击 +${Math.round(b.crit * stage * 100)}%`);
  if (b.combo) parts.push(`连击 +${Math.round(b.combo * stage * 100)}%`);
  if (b.dodge) parts.push(`闪避 +${Math.round(b.dodge * stage * 100)}%`);
  if (b.lifesteal) parts.push(`吸血 +${Math.round(b.lifesteal * stage * 100)}%`);
  if (b.counter) parts.push(`反击 +${Math.round(b.counter * stage * 100)}%`);
  return parts.join(' · ');
}

/** 把当前法相的道途形象与每阶被动作用到玩家祟试单位上（在吉签之前结算）。 */
export function applyEvolutionToTrialUnit(unit: TrialUnit, path: EvolutionPathId | null, stage: number): TrialUnit {
  const def = path ? evolutionPathById(path) : undefined;
  if (!def || stage <= 0) return unit;
  const b = def.bonus;
  const stages = Math.min(4, stage);
  const stats: ItemStats = {
    ...unit.stats,
    attack: Math.round(unit.stats.attack * (1 + b.attackPct * stages)),
    hp: Math.round(unit.stats.hp * (1 + b.hpPct * stages)),
    defense: Math.round(unit.stats.defense * (1 + b.defensePct * stages)),
    agility: Math.round(unit.stats.agility * (1 + b.agilityPct * stages)),
    crit: Math.min(BATTLE_STAT_CAPS.crit, unit.stats.crit + b.crit * stages),
    combo: Math.min(BATTLE_STAT_CAPS.combo, unit.stats.combo + b.combo * stages),
    dodge: Math.min(BATTLE_STAT_CAPS.dodge, unit.stats.dodge + b.dodge * stages),
    lifesteal: Math.min(BATTLE_STAT_CAPS.lifesteal, unit.stats.lifesteal + b.lifesteal * stages),
    counter: Math.min(BATTLE_STAT_CAPS.counter, unit.stats.counter + b.counter * stages),
  };
  return { ...unit, title: `${def.name} · ${def.stageTitles[Math.max(0, stages - 1)]}`, stats };
}

/** 异闻录 / 图鉴：法相图录、祟影异闻、遗物图录。 */
export type CodexSectionId = 'evolution' | 'shadow' | 'relic';
export interface CodexSectionDef {
  id: CodexSectionId;
  title: string;
  subtitle: string;
  rewardCharges: number;
  rewardEssence: number;
}
export const CODEX_SECTIONS: readonly CodexSectionDef[] = [
  { id: 'evolution', title: '法相图录', subtitle: '三途四阶 · 十二法相', rewardCharges: 3, rewardEssence: 60 },
  { id: 'shadow', title: '祟影异闻', subtitle: '塔中旧影 · 祟厄与无尽碑', rewardCharges: 4, rewardEssence: 120 },
  { id: 'relic', title: '遗物图录', subtitle: '十二器 × 四器纹', rewardCharges: 5, rewardEssence: 160 },
];

export interface CodexTowerEntry {
  id: string;
  floor: number;
  name: string;
  title: string;
  glyph: string;
  color: string;
  lore: string;
}
const CODEX_TOWER_LORE = [
  '塔根石缝里的第一缕祟气，专偷新芽。被它啃过的叶子，来年会在同一处多生一支。',
  '它衔走的不只是旧铜环，还有失主一小段舍不得的念想。',
  '披着百年青苔守阶。它不认人，只认走过石阶的脚步是否稳当。',
  '借半盏塔灯照出人的影子，再悄悄把影子里的勇气换走。',
  '旧炉灰里没熄透的一点火性，日久成了祟。每一步都带着铁锈与火星。',
  '它没有脸，却爱披着来人的模样。只是那件披风，总是比人先到一步。',
  '夜里听不见它扇翅，只听见风被抄了近路。',
  '蹲在塔影最深的地方，把月色一口口含进腹中。',
  '塔顶旧影，照着每个挑战者心里最怕输掉的东西变形。',
  '盘踞塔顶的万祟之主。它败了，王座上的旧祟仍未散尽——塔外还有更深的路。',
] as const;
export const CODEX_TOWER_ENTRIES: readonly CodexTowerEntry[] = TRIAL_FLOORS.map((floor, index) => ({
  id: `tower-${index + 1}`,
  floor: index + 1,
  name: floor.enemy.name,
  title: floor.enemy.title,
  glyph: floor.enemy.glyph,
  color: floor.enemy.color,
  lore: CODEX_TOWER_LORE[index] ?? floor.hint,
}));

const CODEX_AFFIX_LORE: Record<EndlessAffixId, string> = {
  frenzy: '祟气烧红了眼，连风都带着刀锋。它只想在你喘息之前，先把你的名字吞掉。',
  bulwark: '祟气凝成旧甲，越厚的墙越藏得住疼痛。它等着你自己先累。',
  gale: '它不挡你的招，只比你早半息。风过之后，你才听见自己的衣角在响。',
  leech: '伤口不深，被抽走的缘分却很难补回来。它靠吞掉别人的余温活着。',
};
export interface CodexAffixEntry {
  id: string;
  affix: EndlessAffixDef;
  threshold: number;
  lore: string;
}
export const CODEX_AFFIX_ENTRIES: readonly CodexAffixEntry[] = ENDLESS_AFFIXES.map((affix, index) => ({
  id: `affix-${affix.id}`,
  affix,
  threshold: ENDLESS_START_FLOOR + index * 5,
  lore: CODEX_AFFIX_LORE[affix.id],
}));

export interface CodexEndlessEntry {
  id: string;
  threshold: number;
  title: string;
  lore: string;
}
export const CODEX_ENDLESS_ENTRIES: readonly CodexEndlessEntry[] = [
  { id: 'endless-11', threshold: 11, title: '初入无尽', lore: '第一次越过第 11 层。镇祟塔外的祟途，在你脚下缓缓展开。' },
  { id: 'endless-16', threshold: 16, title: '坚壁之碑', lore: '越过第 16 层。坚壁的祟厄挡不住你，碎成身后一地旧甲。' },
  { id: 'endless-21', threshold: 21, title: '疾风之碑', lore: '越过第 21 层。流火与疾风都追不上你的影子。' },
  { id: 'endless-26', threshold: 26, title: '蚀血之碑', lore: '越过第 26 层。蚀血的旧祟也未能留下你的一滴血。' },
];

export const EVOLUTION_SEEN_MASK_MAX = (1 << (EVOLUTION_PATHS.length * 4)) - 1;
export const RELIC_CODEX_SIZE = SLOTS.length * RUNE_IDS.length;
export function evolutionStageSeenBit(pathId: string, stage: number): number {
  const pathIndex = EVOLUTION_PATHS.findIndex((path) => path.id === pathId);
  if (pathIndex < 0) return -1;
  return pathIndex * 4 + Math.min(4, Math.max(1, Math.trunc(stage))) - 1;
}
export function isEvolutionStageSeen(mask: number, pathId: string, stage: number): boolean {
  const bit = evolutionStageSeenBit(pathId, stage);
  return bit >= 0 && (mask & (1 << bit)) !== 0;
}
/** 选到一条道途的第 N 阶时，图鉴同时点亮该道途 1..N 阶（从高阶转修也能看到整条链）。 */
export function markEvolutionStagesSeen(mask: number, pathId: string, stage: number): number {
  const pathIndex = EVOLUTION_PATHS.findIndex((path) => path.id === pathId);
  if (pathIndex < 0) return mask;
  let next = mask;
  const maxStage = Math.min(4, Math.max(0, Math.trunc(stage)));
  for (let current = 1; current <= maxStage; current += 1) next |= 1 << (pathIndex * 4 + current - 1);
  return next;
}
export function relicCodexIndex(slotId: number, rune: RuneId): number {
  const runeIndex = RUNE_IDS.indexOf(rune);
  if (slotId < 0 || slotId >= SLOTS.length || runeIndex < 0) return -1;
  return slotId * RUNE_IDS.length + runeIndex;
}
export function relicCodexBest(state: GameState, slotId: number, rune: RuneId): number {
  const index = relicCodexIndex(slotId, rune);
  return index >= 0 ? state.relicCodex[index] ?? -1 : -1;
}
export function codexTowerUnlocked(state: GameState, entry: CodexTowerEntry): boolean {
  return state.towerCleared >= entry.floor;
}
export function codexAffixUnlocked(state: GameState, entry: CodexAffixEntry): boolean {
  return state.endlessBest >= entry.threshold;
}
export function codexEndlessUnlocked(state: GameState, entry: CodexEndlessEntry): boolean {
  return state.endlessBest >= entry.threshold;
}
export function codexSectionTotal(sectionId: CodexSectionId): number {
  if (sectionId === 'evolution') return EVOLUTION_PATHS.length * 4;
  if (sectionId === 'shadow') return CODEX_TOWER_ENTRIES.length + CODEX_AFFIX_ENTRIES.length + CODEX_ENDLESS_ENTRIES.length;
  return RELIC_CODEX_SIZE;
}
export function codexSectionDiscovered(state: GameState, sectionId: CodexSectionId): number {
  if (sectionId === 'evolution') {
    let count = 0;
    for (const path of EVOLUTION_PATHS) {
      for (let stage = 1; stage <= 4; stage += 1) {
        if (isEvolutionStageSeen(state.evolutionSeenMask, path.id, stage)) count += 1;
      }
    }
    return count;
  }
  if (sectionId === 'shadow') {
    return CODEX_TOWER_ENTRIES.filter((entry) => codexTowerUnlocked(state, entry)).length
      + CODEX_AFFIX_ENTRIES.filter((entry) => codexAffixUnlocked(state, entry)).length
      + CODEX_ENDLESS_ENTRIES.filter((entry) => codexEndlessUnlocked(state, entry)).length;
  }
  return state.relicCodex.filter((quality) => quality >= 0).length;
}
export function codexSectionComplete(state: GameState, sectionId: CodexSectionId): boolean {
  return codexSectionDiscovered(state, sectionId) >= codexSectionTotal(sectionId);
}
export function isCodexSectionClaimed(state: GameState, sectionIndex: number): boolean {
  return (state.codexClaimedMask & (1 << sectionIndex)) !== 0;
}
export function codexClaimableSectionCount(state: GameState): number {
  let count = 0;
  CODEX_SECTIONS.forEach((section, index) => {
    if (!isCodexSectionClaimed(state, index) && codexSectionComplete(state, section.id)) count += 1;
  });
  return count;
}

export function playerTrialUnit(
  equipped: readonly (Item | null)[],
  tempers: readonly number[],
  rootLevel: number,
  realmLevel = 0,
): TrialUnit {
  const attributes = characterAttributes(equipped, tempers, realmLevel);
  return {
    name: '灵猿小妖',
    title: '无名',
    glyph: '灵',
    color: '#E8C982',
    stats: { ...attributes, crit: totalCritChance(rootLevel, equipped, attributes) },
  };
}

/**
 * 纯函数自动战斗。面板与存档都不在这里改。
 * 敏捷高者先手；攻击→（命中后）反击/连击（各最多一次）；防御按 1000/(1000+防御) 减伤；
 * 暴击 ×1.6；吸血按实际造成伤害回复；击晕使目标下一回合停手；闪避整次攻击无效。
 * 第 6 参 intent 是敌方意图（读招）：每第 N 击前亮出预告，预告落在第 N 击上；
 * 不传时若该层有 Boss，则读 Boss 的祟爆重击（与旧版每 heavyEvery 击重击完全同一时序）。
 */
export function simulateTrial(
  player: TrialUnit,
  enemy: TrialUnit,
  rand: () => number = Math.random,
  boss?: TrialBossDef,
  skillId: TrialSkillId = 'sunder',
  intent?: TrialIntentDef,
  stage?: TrialStageOptions,
): TrialResult {
  const p: ItemStats = { ...player.stats };
  const e: ItemStats = { ...enemy.stats };
  const playerMaxHp = Math.max(1, Math.round(p.hp));
  const enemyMaxHp = Math.max(1, Math.round(e.hp));
  let playerHp = playerMaxHp;
  let enemyHp = enemyMaxHp;
  const events: TrialEvent[] = [];
  const stunned: Record<TrialActor, boolean> = { player: false, enemy: false };
  let turns = 0;
  let enemyTurns = 0;
  let bossEnraged = false;
  let playerActions = 0;
  let renewalUsed = false;
  let aegisUsed = false;
  /** 敌方意图：已亮出预告、等待下一次出手结算的那一个。 */
  const telegraph = intent ?? (boss ? bossIntentDef(boss) : undefined);
  let intentPending: TrialIntentDef | null = null;
  /** 守势：敌方下一次出手前受到的伤害按此比例减免。 */
  let enemyGuardPower = 0;
  /** 破甲：本次敌方出手无视的玩家防御比例。 */
  let enemyPierce = 0;
  /** 磐石·不动罡：优先抵消伤害的罡气。 */
  let playerShield = skillId === 'bulwark' ? Math.max(1, Math.round(playerMaxHp * TRIAL_BULWARK_SHIELD_RATIO)) : 0;
  /** 截脉·断势诀：本场剩余可打断次数。 */
  let interruptCharges = skillId === 'interrupt' ? TRIAL_INTERRUPT_CHARGES : 0;

  // —— 地域场景修正（不传 stage 时以下全部为空，塔与无尽行为不变）——
  const modifiers: readonly StageModifier[] = stage?.modifiers ?? [];
  const turnCap = Math.max(2, Math.trunc(stage?.roundCap ?? TRIAL_MAX_TURNS));
  let enemyShield = 0;
  let enemyShieldMax = 0;
  let shieldRenewEvery = 0;
  let regenEvery = 0;
  let regenRatio = 0;
  let riftAt = 0;
  let riftRatio = 0;
  let riftActive = false;
  for (const modifier of modifiers) {
    if (modifier.kind === 'shield') {
      enemyShield = Math.max(1, Math.round(enemyMaxHp * modifier.ratio));
      enemyShieldMax = enemyShield;
      shieldRenewEvery = Math.max(0, Math.trunc(modifier.renewEvery ?? 0));
    } else if (modifier.kind === 'regen') {
      regenEvery = Math.max(1, Math.trunc(modifier.every));
      regenRatio = modifier.ratio;
    } else if (modifier.kind === 'rift') {
      riftAt = modifier.at;
      riftRatio = modifier.ratio;
    } else if (modifier.kind === 'affix') {
      const affix = regionAffixById(modifier.id);
      if (affix?.shieldRatio) {
        enemyShield = Math.max(1, Math.round(enemyMaxHp * affix.shieldRatio));
        enemyShieldMax = enemyShield;
      }
      if (affix?.regen) {
        regenEvery = Math.max(1, Math.trunc(affix.regen.every));
        regenRatio = affix.regen.ratio;
      }
    }
  }

  const stats: TrialStats = {
    playerHits: 0,
    playerDamage: 0,
    enemyDamage: 0,
    playerCrits: 0,
    enemyCrits: 0,
    playerDodges: 0,
    enemyDodges: 0,
    playerCombos: 0,
    playerCounters: 0,
    playerStunned: 0,
    intentsAnnounced: 0,
    intentsLanded: 0,
    interrupts: 0,
    shieldsBroken: 0,
    enemyHealed: 0,
    heavyHitsOnPlayer: 0,
  };

  const other = (who: TrialActor): TrialActor => (who === 'player' ? 'enemy' : 'player');
  const statOf = (who: TrialActor): ItemStats => (who === 'player' ? p : e);
  const nameOf = (who: TrialActor): string => (who === 'player' ? player.name : enemy.name);
  const currentRound = (): number => Math.floor(turns / 2) + 1;
  const push = (
    source: TrialActor,
    target: TrialActor,
    kind: TrialEventKind,
    damage: number,
    crit: boolean,
    heal: number,
    targetStunned: boolean,
    text: string,
    shield = 0,
  ): void => {
    events.push({
      round: currentRound(),
      source,
      target,
      kind,
      text,
      damage,
      crit,
      heal,
      targetStunned,
      hpPlayer: playerHp,
      hpEnemy: enemyHp,
      shield,
      enemyShield,
    });
  };

  if (playerShield > 0) {
    push('player', 'player', 'skill', 0, false, 0, false, `战技·不动罡！${player.name}凝出 ${playerShield} 点罡气`);
  }
  if (enemyShield > 0) {
    push('enemy', 'enemy', 'shield', 0, false, 0, false, `${enemy.name}披着 ${enemyShield} 点护盾入场`);
  }

  const rawDamage = (attack: number, defense: number): number =>
    Math.max(1, Math.round((Math.max(0, attack) * 1000) / (1000 + Math.max(0, defense))));

  /** 返回是否命中（闪避时 false）。 */
  const dealHit = (
    source: TrialActor,
    kind: 'attack' | 'combo' | 'counter' | 'skill',
    heavy = false,
    powerMultiplier = 1,
    ignoreDodge = false,
    heavyLabel = '祟爆',
    skillName = '裂空斩',
  ): boolean => {
    const target = other(source);
    const attacker = statOf(source);
    const defender = statOf(target);
    const dodgeChance = Math.min(0.8, Math.max(0, defender.dodge));
    if (!ignoreDodge && dodgeChance > 0 && rand() < dodgeChance) {
      if (target === 'player') stats.playerDodges += 1;
      else stats.enemyDodges += 1;
      push(source, target, 'dodge', 0, false, 0, false, `${nameOf(source)}出手，${nameOf(target)}闪开了`);
      return false;
    }
    const pierce = source === 'enemy' ? enemyPierce : 0;
    const effectiveDefense = pierce > 0 ? defender.defense * (1 - pierce) : defender.defense;
    let damage = rawDamage(attacker.attack, effectiveDefense);
    if (powerMultiplier !== 1) damage = Math.round(damage * powerMultiplier);
    const crit = kind !== 'counter' && attacker.crit > 0 && rand() < Math.min(1, attacker.crit);
    if (crit) damage = Math.round(damage * TRIAL_CRIT_MULTIPLIER);
    const guarded = target === 'enemy' && enemyGuardPower > 0;
    if (guarded) damage = Math.max(1, Math.round(damage * (1 - enemyGuardPower)));
    if (guarded) stats.intentsLanded += 1;
    /** 罡气先于气血抵消伤害。 */
    const shieldAbsorbed = target === 'player' && playerShield > 0 ? Math.min(playerShield, damage) : 0;
    if (shieldAbsorbed > 0) playerShield -= shieldAbsorbed;
    /** 敌方护盾同样先于气血抵消伤害；被击破时记一次「破盾」。 */
    const enemyShieldAbsorbed = target === 'enemy' && enemyShield > 0 ? Math.min(enemyShield, damage) : 0;
    let shieldBroken = false;
    if (enemyShieldAbsorbed > 0) {
      enemyShield -= enemyShieldAbsorbed;
      if (enemyShield <= 0) {
        enemyShield = 0;
        shieldBroken = true;
        stats.shieldsBroken += 1;
      }
    }
    const targetBefore = target === 'player' ? playerHp : enemyHp;
    const actualDamage = Math.min(targetBefore, Math.max(0, damage - shieldAbsorbed - enemyShieldAbsorbed));
    if (target === 'player') playerHp = Math.max(0, playerHp - actualDamage);
    else enemyHp = Math.max(0, enemyHp - actualDamage);
    if (source === 'player') {
      stats.playerHits += 1;
      stats.playerDamage += actualDamage;
      if (crit) stats.playerCrits += 1;
      if (kind === 'combo') stats.playerCombos += 1;
      if (kind === 'counter') stats.playerCounters += 1;
    } else {
      stats.enemyDamage += actualDamage;
      if (crit) stats.enemyCrits += 1;
      if (heavy && target === 'player') stats.heavyHitsOnPlayer += 1;
    }

    let heal = 0;
    const lifesteal = Math.min(0.8, Math.max(0, attacker.lifesteal));
    if (actualDamage > 0 && lifesteal > 0) {
      const sourceHp = source === 'player' ? playerHp : enemyHp;
      const sourceMax = source === 'player' ? playerMaxHp : enemyMaxHp;
      heal = Math.min(sourceMax - sourceHp, Math.round(actualDamage * lifesteal));
      if (heal > 0) {
        if (source === 'player') playerHp += heal;
        else enemyHp += heal;
        if (source === 'enemy') stats.enemyHealed += heal;
      }
    }

    const targetAfter = target === 'player' ? playerHp : enemyHp;
    let targetStunned = false;
    const stunChance = Math.min(0.8, Math.max(0, attacker.stun));
    if (targetAfter > 0 && !stunned[target] && stunChance > 0 && rand() < stunChance) {
      stunned[target] = true;
      targetStunned = true;
      if (target === 'player') stats.playerStunned += 1;
    }

    let text: string;
    if (kind === 'combo') text = `连击！${nameOf(source)}再击，${nameOf(target)}受到 ${damage} 点伤害`;
    else if (kind === 'counter') text = `${nameOf(source)}反击，${nameOf(target)}受到 ${damage} 点伤害`;
    else if (kind === 'skill') text = `战技·${skillName}！${nameOf(source)}破空一击，${nameOf(target)}受到 ${damage} 点伤害${crit ? '（暴击）' : ''}`;
    else text = crit
      ? `${nameOf(source)}暴击！${nameOf(target)}受到 ${damage} 点伤害`
      : `${nameOf(source)}出手，${nameOf(target)}受到 ${damage} 点伤害`;
    if (heavy) text = `${heavyLabel}！${nameOf(source)}蓄力重击，${nameOf(target)}受到 ${damage} 点伤害${crit ? '（暴击）' : ''}`;
    if (pierce > 0) text += '（破甲）';
    if (guarded) text += '（守势减伤）';
    if (shieldAbsorbed > 0) text += `（罡气抵消 ${shieldAbsorbed}）`;
    if (enemyShieldAbsorbed > 0) text += `（护盾抵消 ${enemyShieldAbsorbed}）`;
    if (targetStunned) text += '，击晕！';
    if (heal > 0) text += `，吸血 +${heal}`;
    push(source, target, kind, damage, crit, heal, targetStunned, text, shieldAbsorbed);
    if (shieldBroken) {
      push(source, target, 'shield', 0, false, 0, false, `${nameOf(target)}的护盾被击破了`);
    }
    // 战策·回春/镇岳在承伤后立即响应（每场一次）；裂空斩在 takeTurn 中按出手次数追加。
    if (target === 'player' && skillId === 'aegis' && !aegisUsed && playerHp <= 0) {
      aegisUsed = true;
      const saved = Math.max(1, Math.min(playerMaxHp, Math.round(playerMaxHp * 0.18)));
      playerHp = saved;
      push('player', 'player', 'skill', 0, false, saved, false, `战技·镇岳印！${player.name}于绝境中撑住，回复 ${saved} 点气血`);
    } else if (target === 'player' && skillId === 'renewal' && !renewalUsed && playerHp > 0 && playerHp <= playerMaxHp * 0.5) {
      renewalUsed = true;
      const healed = Math.max(1, Math.min(playerMaxHp - playerHp, Math.round(playerMaxHp * 0.24)));
      playerHp += healed;
      push('player', 'player', 'skill', 0, false, healed, false, `战技·青囊诀！青囊自启，${player.name}回复 ${healed} 点气血`);
    }
    return true;
  };

  const takeTurn = (who: TrialActor): void => {
    const target = other(who);
    const attacker = statOf(who);
    const defender = statOf(target);
    let heavy = false;
    let heavyLabel = '祟爆';
    let powerMultiplier = 1;
    if (who === 'enemy') {
      enemyTurns += 1;
      // 守势在自身再次出手时结束；上一轮亮出的意图在本次出手结算。
      enemyGuardPower = 0;
      const pending = intentPending;
      intentPending = null;
      if (pending) {
        if (pending.id === 'charge') {
          heavy = true;
          heavyLabel = pending.heavyLabel;
          powerMultiplier = pending.power;
        } else if (pending.id === 'pierce') {
          enemyPierce = pending.power;
        }
      }
    } else {
      playerActions += 1;
    }
    const mainLanded = dealHit(who, 'attack', heavy, powerMultiplier, false, heavyLabel);
    if (who === 'enemy' && mainLanded && (heavy || enemyPierce > 0)) stats.intentsLanded += 1;
    enemyPierce = 0;
    const targetAliveAfterMain = (target === 'player' ? playerHp : enemyHp) > 0;

    if (mainLanded && targetAliveAfterMain) {
      const counterChance = Math.min(0.8, Math.max(0, defender.counter));
      if (counterChance > 0 && rand() < counterChance) dealHit(target, 'counter');
    }

    const targetAlive = (target === 'player' ? playerHp : enemyHp) > 0;
    if (mainLanded && targetAlive) {
      const comboChance = Math.min(0.8, Math.max(0, attacker.combo));
      if (comboChance > 0 && rand() < comboChance) dealHit(who, 'combo');
    }

    if (who === 'player' && skillId === 'sunder' && playerActions % 3 === 0 && playerHp > 0 && enemyHp > 0) {
      dealHit('player', 'skill', false, 0.85, true);
    }

    // 读招：敌方下一次出手会落在第 N 击时，先亮出意图预告；截脉可当场截断。
    if (who === 'enemy' && telegraph && playerHp > 0 && enemyHp > 0 && enemyTurns % telegraph.every === telegraph.every - 1) {
      intentPending = telegraph;
      if (telegraph.id === 'guard') enemyGuardPower = telegraph.power;
      stats.intentsAnnounced += 1;
      push('enemy', 'enemy', 'intent', 0, false, 0, false, `${enemy.name}${telegraph.announce}`);
      if (skillId === 'interrupt' && interruptCharges > 0) {
        interruptCharges -= 1;
        intentPending = null;
        enemyGuardPower = 0;
        stats.interrupts += 1;
        push('player', 'enemy', 'skill', 0, false, 0, false, `战技·断势诀！${player.name}截断了「${telegraph.name}」`);
        // 截断后反震一击：无视闪避，不触发连击与反击。
        dealHit('player', 'skill', false, TRIAL_INTERRUPT_COUNTER_RATIO, true, '祟爆', '断势诀');
      }
    }

    // 地域场景修正：敌方按回合回复、护盾重凝（都只在传了 stage 时发生）。
    if (who === 'enemy' && playerHp > 0 && enemyHp > 0) {
      if (regenRatio > 0 && enemyTurns % regenEvery === 0 && enemyHp < enemyMaxHp) {
        const healed = Math.max(1, Math.min(enemyMaxHp - enemyHp, Math.round(enemyMaxHp * regenRatio)));
        enemyHp += healed;
        stats.enemyHealed += healed;
        push('enemy', 'enemy', 'regen', 0, false, healed, false, `${enemy.name}调息，回复 ${healed} 点气血`);
      }
      if (shieldRenewEvery > 0 && enemyShield <= 0 && enemyTurns % shieldRenewEvery === 0) {
        enemyShield = enemyShieldMax;
        push('enemy', 'enemy', 'shield', 0, false, 0, false, `${enemy.name}重新凝出 ${enemyShield} 点护盾`);
      }
    }
  };

  const checkBossEnrage = (): void => {
    if (!boss || bossEnraged || enemyHp <= 0 || playerHp <= 0) return;
    if (enemyHp > enemyMaxHp * boss.enrageAt) return;
    bossEnraged = true;
    e.attack = Math.round(e.attack * boss.enrageAttackMultiplier);
    e.lifesteal = Math.min(0.8, e.lifesteal + boss.enrageLifestealBonus);
    // phase 事件的 damage 暂存狂祟后的攻击面板数值，供 HUD 同步敌方攻击显示。
    push('enemy', 'enemy', 'phase', e.attack, false, 0, false, boss.enrageText);
  };

  let turn: TrialActor = p.agility >= e.agility ? 'player' : 'enemy';
  while (turns < turnCap && playerHp > 0 && enemyHp > 0) {
    if (stunned[turn]) {
      stunned[turn] = false;
      push(turn, turn, 'stunned', 0, false, 0, false, `${nameOf(turn)}被震住了，这一回合无法出手`);
    } else {
      takeTurn(turn);
    }
    turns += 1;
    checkBossEnrage();
    if (playerHp <= 0 || enemyHp <= 0) break;
    // 裂隙：敌方气血首次降到阈值以下后，每满一回合双方各掉一截气血（地域关卡专用）。
    if (riftRatio > 0 && playerHp > 0 && enemyHp > 0) {
      if (!riftActive && enemyHp <= enemyMaxHp * riftAt) {
        riftActive = true;
        push('enemy', 'enemy', 'phase', 0, false, 0, false, `${enemy.name}撕开裂隙——此后每回合双方各受 ${Math.round(riftRatio * 100)}% 最大气血伤害`);
      }
      if (riftActive && turns % 2 === 0) {
        const playerLoss = Math.min(playerHp, Math.max(1, Math.round(playerMaxHp * riftRatio)));
        const enemyLoss = Math.min(enemyHp, Math.max(1, Math.round(enemyMaxHp * riftRatio)));
        playerHp = Math.max(0, playerHp - playerLoss);
        enemyHp = Math.max(0, enemyHp - enemyLoss);
        stats.enemyDamage += playerLoss;
        push('enemy', 'player', 'rift', playerLoss, false, 0, false, `裂隙吞蚀：${player.name}失去 ${playerLoss} 点气血，${enemy.name}失去 ${enemyLoss} 点气血`);
        if (playerHp <= 0 || enemyHp <= 0) break;
      }
    }
    turn = other(turn);
  }

  const timedOut = playerHp > 0 && enemyHp > 0;
  return {
    victory: enemyHp <= 0 && playerHp > 0,
    timedOut,
    rounds: events.length > 0 ? events[events.length - 1].round : 1,
    events,
    playerHp,
    enemyHp,
    playerMaxHp,
    enemyMaxHp,
    playerShield,
    enemyShield,
    turns,
    turnCap,
    stats,
  };
}

function fnvHash(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeItemStats(value: unknown, fallback: () => ItemStats): ItemStats {
  if (!isRecord(value)) return fallback();
  const readNonNegative = (key: keyof ItemStats): number | null => {
    const raw = value[key];
    return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : null;
  };
  const attack = readNonNegative('attack');
  const hp = readNonNegative('hp');
  const defense = readNonNegative('defense');
  const agility = readNonNegative('agility');
  const combo = readNonNegative('combo');
  const crit = readNonNegative('crit');
  const stun = readNonNegative('stun');
  const dodge = readNonNegative('dodge');
  const lifesteal = readNonNegative('lifesteal');
  const counter = readNonNegative('counter');
  if (
    attack === null || hp === null || defense === null || agility === null ||
    combo === null || crit === null || stun === null || dodge === null ||
    lifesteal === null || counter === null
  ) {
    return fallback();
  }
  return {
    attack: Math.round(attack),
    hp: Math.round(hp),
    defense: Math.round(defense),
    agility: Math.round(agility),
    combo: roundRate(Math.min(1, combo)),
    crit: roundRate(Math.min(1, crit)),
    stun: roundRate(Math.min(1, stun)),
    dodge: roundRate(Math.min(1, dodge)),
    lifesteal: roundRate(Math.min(1, lifesteal)),
    counter: roundRate(Math.min(1, counter)),
  };
}

export interface GameState {
  version: 6;
  equipped: (Item | null)[];
  /** 十二器器位的淬炼阶位（0–10）；随器位永久保留，换装不丢。 */
  tempers: number[];
  ringProgress: number;
  essence: number;
  chops: number;
  drops: number;
  /** 建木根脉阶位，1–9。决定可掉落的最高品质与各品质概率。 */
  rootLevel: number;
  /** 角色境界下标，0 = 引气 … 8 = 真仙；由修为渡劫提升。 */
  realmLevel: number;
  /** 境界法相道途；结丹境前为 null，择定后随境界自动觉醒更高阶法相。 */
  evolutionPath: EvolutionPathId | null;
  /** 法相图录已点亮的道途阶段位掩码（3 途 × 4 阶 = 12 位）；选到高阶时整条链点亮。 */
  evolutionSeenMask: number;
  /** 遗物图录：十二器位 × 四器纹共 48 格，记录每格见过的最高品质（-1 未识）。 */
  relicCodex: number[];
  /** 异闻录三个分卷的领取位掩码（法相图录 / 祟影异闻 / 遗物图录）。 */
  codexClaimedMask: number;
  /** 战策：每场祟试前可重新选择；sunder 破军 / renewal 回春 / aegis 镇岳。 */
  trialSkill: TrialSkillId;
  /** 当前境界已积累的修为（封顶在当前境界的 requiredCultivation）。 */
  cultivation: number;
  /** 剩余砍树次数（桃露）；每次砍树消耗 1。 */
  chopCharges: number;
  /** 上一次桃露自然回气的记账时间（Unix 毫秒）；满额时暂停计时。 */
  chopChargeAt: number;
  /** 已领取每日晨露的本地日期 YYYY-MM-DD；空串表示这个新档还没领过。 */
  dailyDewDate: string;
  /** 每日修行的本地日期；跨日后计数器与领取标记清空。 */
  dailyDate: string;
  dailyChops: number;
  dailyLootActions: number;
  dailyUpgrades: number;
  dailyTrialWins: number;
  /** 位掩码：第 i 位为 1 表示 DAILY_TASKS[i] 今天已经领过奖励。 */
  dailyClaimedMask: number;
  /** 位掩码：第 i 位为 1 表示 JOURNEY_GOALS[i] 的奖励已经领取。行记是永久目标，不随日课重置。 */
  journeyClaimedMask: number;
  /** 祟试已经通过的最低层数（0 = 尚未开张，1 = 第一层已过，…，10 = 十层皆净 / 镇祟塔圆满）。 */
  towerCleared: number;
  /** 无尽祟途已经越过的最高层数（0 = 尚未越界；11 = 第 11 层已过）；失败不清零。 */
  endlessBest: number;
  /** 藏器匣：替换下来的旧遗物自动收入这里（最多 STASH_CAPACITY 件）。 */
  stash: Item[];
  /** 三套换装预设：保存整套十二器与器位器阶；null 表示空预设。 */
  gearPresets: (GearPresetSnapshot | null)[];
  /** 顶栏显示的称号；'auto' = 自动取已解锁里最高的一档。旧存档没有此字段时按 auto 处理。 */
  titleId: string;
  /** 四个地域的进度；地域玩法尚未接入时保持初始值。 */
  regions: Record<RegionId, RegionProgress>;
  /** 待玩家自选器位领取的地域猎获（关卡 id）；null 表示没有待领。 */
  pendingGearStageId: string | null;
  autoChop: boolean;
  soundOn: boolean;
}

export const STASH_CAPACITY = 24;
export const GEAR_PRESET_COUNT = 3;
export const GEAR_PRESET_NAMES = ['甲', '乙', '丙'] as const;
/** 一套换装预设的快照（与当前 equipped / tempers 独立，可整体交换）。 */
export interface GearPresetSnapshot {
  equipped: (Item | null)[];
  tempers: number[];
}

export const SAVE_KEY = 'jianmu-save-v6';
/** 已撤回的木灵版本 v7：只用于一次性把其进度迁回 v6，不再写入。 */
const ROLLBACK_SAVE_KEY = 'jianmu-save-v7';
/** v7 撤回时用于退还已喂木灵的灵髓：1→2 … 9→10。仅迁移用，不属于当前玩法。 */
const ROLLBACK_FEED_COSTS = [120, 220, 380, 600, 900, 1350, 1900, 2600, 3500] as const;
const LEGACY_SAVE_KEYS = [
  'jianmu-save-v5', 'jianmu-save-v4', 'jianmu-save-v3', 'jianmu-save-v2', 'jianmu-m0-save-v1',
] as const;
export const BASE_POWER = 12;
export const RING_NEED = 4;
/** 每刀的基础掉宝概率；年轮每多 1 点再加 7.5%，4 点封顶时为 36%。 */
export const DROP_CHANCE_BASE = 0.06;
export const DROP_CHANCE_PER_RING = 0.075;
export function dropChanceForRing(ringProgress: number): number {
  const ring = Math.min(RING_NEED, Math.max(0, ringProgress));
  return Math.min(1, DROP_CHANCE_BASE + ring * DROP_CHANCE_PER_RING);
}
/** 桃露（砍树次数）：自然回气、每日晨露与各种奖励共用这个上限。 */
export const CHOP_CHARGE_CAP = 30;
export const CHOP_CHARGE_INITIAL = 15;
/** 每 3 分钟自然回气 1 次；离线时间也会结算。 */
export const CHOP_CHARGE_INTERVAL_MS = 3 * 60 * 1000;
export const DAILY_DEW_CHARGES = 10;
export const TRIAL_FIRST_CLEAR_CHOP_CHARGES = 3;
export const ROOT_UPGRADE_CHOP_CHARGES = 3;
/** 打坐凝露：用灵髓换砍树次数（不涉及任何现实货币）。 */
export const CHARGE_EXCHANGE_COST = 24;
export const CHARGE_EXCHANGE_AMOUNT = 3;
/** 每日修行（日课）：按本地日历日重置，进度与领取记录存在 GameState 的 daily* 字段。 */
export type DailyTaskMetric = 'dailyChops' | 'dailyLootActions' | 'dailyUpgrades' | 'dailyTrialWins';
export interface DailyTaskDef {
  id: number;
  glyph: string;
  title: string;
  desc: string;
  metric: DailyTaskMetric;
  target: number;
  rewardCharges: number;
  rewardEssence: number;
}
export const DAILY_TASKS: readonly DailyTaskDef[] = [
  {
    id: 0,
    glyph: '斧',
    title: '挥斧',
    desc: '今日砍树 5 次',
    metric: 'dailyChops',
    target: 5,
    rewardCharges: 2,
    rewardEssence: 8,
  },
  {
    id: 1,
    glyph: '器',
    title: '择器',
    desc: '今日替换或分解 2 件遗物',
    metric: 'dailyLootActions',
    target: 2,
    rewardCharges: 1,
    rewardEssence: 15,
  },
  {
    id: 2,
    glyph: '炼',
    title: '精进',
    desc: '今日淬炼、洗炼或定向重铸 1 次',
    metric: 'dailyUpgrades',
    target: 1,
    rewardCharges: 1,
    rewardEssence: 20,
  },
  {
    id: 3,
    glyph: '祟',
    title: '试炼',
    desc: '今日在祟试中获胜 1 次',
    metric: 'dailyTrialWins',
    target: 1,
    rewardCharges: 3,
    rewardEssence: 20,
  },
];
/** 境界与渡劫首版：角色自身修炼线，独立于建木根脉（根脉管树形 / 品质 / 年轮技）。 */
export interface RealmDef {
  id: number;
  name: string;
  title: string;
  /** 从本境界渡劫到下一境界所需修为；最终境界为 null。 */
  requiredCultivation: number | null;
  /** 首次踏入本境界时永久增加的基础四维与道行（按境界逐级累加）。 */
  attack: number;
  hp: number;
  defense: number;
  agility: number;
  power: number;
  /** 渡劫踏入本境界时的一次性馈赠。 */
  rewardEssence: number;
  rewardCharges: number;
}
export const REALMS: readonly RealmDef[] = [
  { id: 0, name: '引气', title: '初闻玄息', requiredCultivation: 30, attack: 0, hp: 0, defense: 0, agility: 0, power: 0, rewardEssence: 0, rewardCharges: 0 },
  { id: 1, name: '筑基', title: '道基初成', requiredCultivation: 90, attack: 4, hp: 40, defense: 2, agility: 2, power: 24, rewardEssence: 20, rewardCharges: 3 },
  { id: 2, name: '结丹', title: '气结成丹', requiredCultivation: 220, attack: 6, hp: 60, defense: 3, agility: 3, power: 40, rewardEssence: 35, rewardCharges: 3 },
  { id: 3, name: '元婴', title: '丹破婴生', requiredCultivation: 480, attack: 9, hp: 90, defense: 4, agility: 4, power: 60, rewardEssence: 60, rewardCharges: 3 },
  { id: 4, name: '化神', title: '神游太虚', requiredCultivation: 900, attack: 12, hp: 130, defense: 6, agility: 5, power: 90, rewardEssence: 100, rewardCharges: 3 },
  { id: 5, name: '炼虚', title: '炼神返虚', requiredCultivation: 1600, attack: 16, hp: 180, defense: 8, agility: 6, power: 125, rewardEssence: 150, rewardCharges: 3 },
  { id: 6, name: '合体', title: '形神合一', requiredCultivation: 2800, attack: 20, hp: 240, defense: 10, agility: 8, power: 165, rewardEssence: 220, rewardCharges: 3 },
  { id: 7, name: '大乘', title: '万法将圆', requiredCultivation: 4800, attack: 26, hp: 320, defense: 13, agility: 10, power: 220, rewardEssence: 320, rewardCharges: 3 },
  { id: 8, name: '真仙', title: '脱凡入仙', requiredCultivation: null, attack: 40, hp: 500, defense: 18, agility: 15, power: 320, rewardEssence: 500, rewardCharges: 5 },
];
/** 砍树、掉宝与祟试胜利分别给修为；修为达到当前境界门槛后可渡劫。 */
export const CULTIVATION_PER_CHOP = 1;
export function dropCultivationGain(qualityIndex: number): number {
  const tier = Math.min(QUALITIES.length - 1, Math.max(0, Math.trunc(qualityIndex)));
  return 2 + tier;
}
export function trialCultivationGain(floorNumber: number): number {
  return 6 + Math.max(1, Math.trunc(floorNumber)) * 2;
}
export const MANUAL_CRIT_CHANCE = 0.18;
export const AUTO_CHOP_MS = 600;

const QUALITY_POWER_BASE = 10;
const QUALITY_POWER_STEP = 1.8;
const SAVE_VERSION = 6 as const;

export function createInitialState(): GameState {
  return {
    version: SAVE_VERSION,
    equipped: Array.from({ length: SLOTS.length }, () => null),
    tempers: Array.from({ length: SLOTS.length }, () => 0),
    ringProgress: 0,
    essence: 0,
    chops: 0,
    drops: 0,
    rootLevel: 1,
    realmLevel: 0,
    evolutionPath: null,
    evolutionSeenMask: 0,
    relicCodex: Array.from({ length: RELIC_CODEX_SIZE }, () => -1),
    codexClaimedMask: 0,
    trialSkill: 'sunder',
    cultivation: 0,
    chopCharges: CHOP_CHARGE_INITIAL,
    chopChargeAt: Date.now(),
    dailyDewDate: '',
    dailyDate: localDateKey(),
    dailyChops: 0,
    dailyLootActions: 0,
    dailyUpgrades: 0,
    dailyTrialWins: 0,
    dailyClaimedMask: 0,
    journeyClaimedMask: 0,
    towerCleared: 0,
    endlessBest: 0,
    stash: [],
    gearPresets: Array.from({ length: GEAR_PRESET_COUNT }, () => null),
    titleId: AUTO_TITLE_ID,
    regions: {
      jiuzhou: createRegionProgress(),
      yushan: createRegionProgress(),
      dahuang: createRegionProgress(),
      haoli: createRegionProgress(),
    },
    pendingGearStageId: null,
    autoChop: false,
    soundOn: true,
  };
}

/** 本地日历的 YYYY-MM-DD，用来限制每日晨露只能领一次。 */
export function localDateKey(now = Date.now()): string {
  const date = new Date(now);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * 结算离线/在线自然回气。每满一个 CHOP_CHARGE_INTERVAL_MS 增加 1 次，
 * 到 CHOP_CHARGE_CAP 停住。返回是否真的增加了次数（可据此存档与刷新界面）。
 */
export function refreshChopCharges(state: GameState, now = Date.now()): boolean {
  if (state.chopCharges >= CHOP_CHARGE_CAP) return false;
  if (!Number.isFinite(state.chopChargeAt) || state.chopChargeAt <= 0 || now < state.chopChargeAt) {
    state.chopChargeAt = now;
    return false;
  }
  const elapsed = now - state.chopChargeAt;
  const gained = Math.floor(elapsed / CHOP_CHARGE_INTERVAL_MS);
  if (gained < 1) return false;
  const next = Math.min(CHOP_CHARGE_CAP, state.chopCharges + gained);
  state.chopCharges = next;
  state.chopChargeAt = next >= CHOP_CHARGE_CAP ? now : state.chopChargeAt + gained * CHOP_CHARGE_INTERVAL_MS;
  return true;
}

/** 距离下一次自然回气还有多久；满额时为 null（不计时）。 */
export function nextChopChargeMs(state: GameState, now = Date.now()): number | null {
  if (state.chopCharges >= CHOP_CHARGE_CAP) return null;
  if (!Number.isFinite(state.chopChargeAt) || state.chopChargeAt <= 0) return CHOP_CHARGE_INTERVAL_MS;
  const elapsed = Math.max(0, now - state.chopChargeAt);
  return Math.max(0, CHOP_CHARGE_INTERVAL_MS - elapsed);
}

/** 跨到新的本地日历日时清零日课计数与领取标记；返回是否发生了变化。 */
export function ensureDailyReset(state: GameState, now = Date.now()): boolean {
  const today = localDateKey(now);
  if (state.dailyDate === today) return false;
  state.dailyDate = today;
  state.dailyChops = 0;
  state.dailyLootActions = 0;
  state.dailyUpgrades = 0;
  state.dailyTrialWins = 0;
  state.dailyClaimedMask = 0;
  return true;
}

/** 当前日课进度（封顶在目标值），用于界面进度与领取校验。 */
export function dailyTaskProgress(state: GameState, task: DailyTaskDef): number {
  return Math.min(task.target, Math.max(0, Math.trunc(state[task.metric])));
}

export function isDailyTaskClaimed(state: GameState, taskId: number): boolean {
  return (state.dailyClaimedMask & (1 << taskId)) !== 0;
}

/** 行记（永久阶段目标）：不重置、不新增货币，完成后手动领取桃露 / 灵髓。 */
export type JourneyGroupId = 'start' | 'gear' | 'rune' | 'realm' | 'tower' | 'stash';
export interface JourneyGroupDef {
  id: JourneyGroupId;
  title: string;
}
export const JOURNEY_GROUPS: readonly JourneyGroupDef[] = [
  { id: 'start', title: '初入建木' },
  { id: 'gear', title: '十二器' },
  { id: 'rune', title: '器纹流派' },
  { id: 'realm', title: '境界根脉' },
  { id: 'tower', title: '镇祟塔' },
  { id: 'stash', title: '藏器匣' },
];
export interface JourneyGoalDef {
  id: string;
  group: JourneyGroupId;
  title: string;
  desc: string;
  target: number;
  rewardCharges: number;
  rewardEssence: number;
  metric: (state: GameState) => number;
}
/** 顺序不可随意调整：journeyClaimedMask 按数组下标记位。 */
export const JOURNEY_GOALS: readonly JourneyGoalDef[] = [
  { id: 'first-chop', group: 'start', title: '第一斧', desc: '挥出第一斧，砍一次树', target: 1, rewardCharges: 1, rewardEssence: 8, metric: (s) => s.chops },
  { id: 'first-drop', group: 'start', title: '初识遗物', desc: '第一次结清一件掉落遗物', target: 1, rewardCharges: 1, rewardEssence: 10, metric: (s) => s.drops },
  { id: 'first-temper', group: 'start', title: '初淬', desc: '将任意器位淬炼到一阶', target: 1, rewardCharges: 1, rewardEssence: 12, metric: (s) => Math.max(0, ...s.tempers) },
  { id: 'first-preset', group: 'start', title: '未雨绸缪', desc: '在藏器匣保存一套换装预设', target: 1, rewardCharges: 1, rewardEssence: 15, metric: (s) => s.gearPresets.filter((preset) => preset !== null).length },
  { id: 'gear-six', group: 'gear', title: '半身器装', desc: '穿戴六件遗物', target: 6, rewardCharges: 1, rewardEssence: 15, metric: (s) => s.equipped.filter((item) => item !== null).length },
  { id: 'gear-twelve', group: 'gear', title: '十二器齐', desc: '十二个器位全部穿戴遗物', target: 12, rewardCharges: 2, rewardEssence: 40, metric: (s) => s.equipped.filter((item) => item !== null).length },
  { id: 'temper-ten', group: 'gear', title: '器阶十重', desc: '将任意器位淬炼到十阶', target: 10, rewardCharges: 2, rewardEssence: 80, metric: (s) => Math.max(0, ...s.tempers) },
  { id: 'quality-sheng', group: 'gear', title: '圣品入器', desc: '穿戴任意一件圣品或更高品质的遗物', target: 1, rewardCharges: 2, rewardEssence: 100, metric: (s) => s.equipped.filter((item) => item !== null && item.qualityIndex >= 7).length },
  { id: 'school-first', group: 'rune', title: '一脉初成', desc: '任意一种器纹共鸣达到一重（3 件）', target: 3, rewardCharges: 2, rewardEssence: 20, metric: (s) => Math.max(0, ...Object.values(runeCounts(s.equipped))) },
  { id: 'school-two', group: 'rune', title: '双脉并修', desc: '同时有两种器纹各达到 3 件', target: 2, rewardCharges: 2, rewardEssence: 30, metric: (s) => Object.values(runeCounts(s.equipped)).filter((count) => count >= 3).length },
  { id: 'resonance-nine', group: 'rune', title: '九纹同鸣', desc: '任意一种器纹达到三重（9 件）', target: 9, rewardCharges: 3, rewardEssence: 60, metric: (s) => Math.max(0, ...Object.values(runeCounts(s.equipped))) },
  { id: 'realm-first', group: 'realm', title: '初渡雷劫', desc: '首次渡劫，踏入筑基境', target: 1, rewardCharges: 2, rewardEssence: 30, metric: (s) => s.realmLevel },
  { id: 'realm-yuanying', group: 'realm', title: '元婴境', desc: '修至元婴境，丹破婴生', target: 3, rewardCharges: 2, rewardEssence: 60, metric: (s) => s.realmLevel },
  { id: 'realm-zhenxian', group: 'realm', title: '证得真仙', desc: '修至真仙境，脱凡入仙', target: 8, rewardCharges: 3, rewardEssence: 120, metric: (s) => s.realmLevel },
  { id: 'root-six', group: 'realm', title: '根深叶茂', desc: '建木根脉达到六阶', target: 6, rewardCharges: 2, rewardEssence: 60, metric: (s) => s.rootLevel },
  { id: 'root-nine', group: 'realm', title: '合道', desc: '建木根脉达到九阶', target: 9, rewardCharges: 3, rewardEssence: 120, metric: (s) => s.rootLevel },
  { id: 'tower-three', group: 'tower', title: '三层清净', desc: '首通镇祟塔第三层', target: 3, rewardCharges: 2, rewardEssence: 30, metric: (s) => s.towerCleared },
  { id: 'tower-nine', group: 'tower', title: '九层皆净', desc: '首通镇祟塔第九层', target: 9, rewardCharges: 2, rewardEssence: 60, metric: (s) => s.towerCleared },
  { id: 'tower-ten', group: 'tower', title: '镇祟塔圆满', desc: '击败终章镇祟王，十层皆净', target: 10, rewardCharges: 3, rewardEssence: 100, metric: (s) => s.towerCleared },
  { id: 'stash-first', group: 'stash', title: '旧器归匣', desc: '藏器匣中至少有一件旧器', target: 1, rewardCharges: 1, rewardEssence: 15, metric: (s) => s.stash.length },
  { id: 'stash-ten', group: 'stash', title: '藏器十格', desc: '藏器匣一次存有十件旧器', target: 10, rewardCharges: 2, rewardEssence: 35, metric: (s) => s.stash.length },
];
const JOURNEY_FULL_MASK = (1 << JOURNEY_GOALS.length) - 1;
/** 行记当前进度（封顶在目标值），用于界面与领取校验。 */
export function journeyGoalProgress(state: GameState, goal: JourneyGoalDef): number {
  const value = Number.isFinite(goal.metric(state)) ? Math.trunc(goal.metric(state)) : 0;
  return Math.min(goal.target, Math.max(0, value));
}
export function isJourneyGoalClaimed(state: GameState, goalIndex: number): boolean {
  return (state.journeyClaimedMask & (1 << goalIndex)) !== 0;
}
export function isJourneyGoalComplete(state: GameState, goal: JourneyGoalDef): boolean {
  return journeyGoalProgress(state, goal) >= goal.target;
}
export function journeyClaimableCount(state: GameState): number {
  let count = 0;
  for (let index = 0; index < JOURNEY_GOALS.length; index += 1) {
    if (!isJourneyGoalClaimed(state, index) && isJourneyGoalComplete(state, JOURNEY_GOALS[index])) count += 1;
  }
  return count;
}
export function journeyClaimedCount(state: GameState): number {
  return JOURNEY_GOALS.reduce((count, _goal, index) => count + (isJourneyGoalClaimed(state, index) ? 1 : 0), 0);
}
/** 二十一条行记全部领取后，获得称号「建木行者」与行者头像框。 */
export function isJourneyAllClaimed(state: GameState): boolean {
  return (state.journeyClaimedMask & JOURNEY_FULL_MASK) === JOURNEY_FULL_MASK;
}

/* ---------------------------------------------------------------- 货币（香火为预留位） */

/**
 * 货币注册表。所有奖励与消耗都通过 currency 字段声明，不写死「灵髓」。
 * 香火（incense）目前只是预留位：未启用前余额恒为 0、不能作为消耗；
 * 将来鬼市契迁到香火时，只需把对应条目改成 incense 并补上存档字段。
 */
export type CurrencyId = 'essence' | 'incense';
export interface CurrencyDef {
  id: CurrencyId;
  name: string;
  glyph: string;
  /** 是否已启用；未启用的货币余额恒为 0，也不会出现在任何奖励或消耗里。 */
  available: boolean;
  note: string;
}
export const CURRENCIES: readonly CurrencyDef[] = [
  { id: 'essence', name: '灵髓', glyph: '髓', available: true, note: '现行通用货币：养根、淬炼、洗炼、纳灵都用它。' },
  { id: 'incense', name: '香火', glyph: '香', available: false, note: '预留位：尚未启用。将来鬼市契可从灵髓迁到这里。' },
];
export function currencyDef(id: CurrencyId): CurrencyDef {
  return CURRENCIES.find((currency) => currency.id === id) ?? CURRENCIES[0];
}
export function isCurrencyAvailable(id: CurrencyId): boolean {
  return currencyDef(id).available;
}
/** 读取某种货币的余额；未启用的货币恒为 0。 */
export function currencyBalance(state: GameState, id: CurrencyId): number {
  if (!isCurrencyAvailable(id)) return 0;
  return id === 'essence' ? state.essence : 0;
}
/** 货币的展示文案，例如「灵髓 120」。 */
export function formatCurrencyAmount(id: CurrencyId, amount: number): string {
  return `${currencyDef(id).name} ${Math.max(0, Math.trunc(amount))}`;
}

/* ---------------------------------------------------------------- 地域进度（存档字段） */

export const REGION_IDS = ['jiuzhou', 'yushan', 'dahuang', 'haoli'] as const;
export type RegionId = (typeof REGION_IDS)[number];
/** 猎获度分档：丙 = 取胜；乙 / 甲 由地域关卡自己定义条件。 */
export const TIER_IDS = ['丙', '乙', '甲'] as const;
export type TierId = (typeof TIER_IDS)[number];
export const TIER_COUNT = TIER_IDS.length;

/** 单个地域的进度。关卡与分档按各自数据表的顺序编号，位掩码按序占位。 */
export interface RegionProgress {
  /** 已通过的最高关卡序号（0 = 一关未过）。 */
  cleared: number;
  /** 每关一个分档掩码：第 i 位为 1 表示 TIER_IDS[i] 已达成并领过奖励。 */
  tiers: number[];
  /** 区域状态机当前状态序号（0 = 初始）。 */
  state: number;
}
export function createRegionProgress(stageCount = 0): RegionProgress {
  return { cleared: 0, tiers: Array.from({ length: Math.max(0, stageCount) }, () => 0), state: 0 };
}
/**
 * 各地域状态机的状态序号。含义与跃迁条件写在 src/regions.ts 的区域定义里；
 * 这里只放序号，供存档与称号判定使用。
 */
export const REGION_STATE = {
  jiuzhou: { unvisited: 0, pacified: 1 },
  yushan: { unvisited: 0, bothForms: 1 },
  dahuang: { unvisited: 0, entered: 1, hunted: 2, kingBloodied: 3, riftSealed: 4 },
  haoli: { unvisited: 0, regular: 1 },
} as const;
export function regionProgressOf(state: GameState, regionId: RegionId): RegionProgress {
  return state.regions[regionId];
}
export function isTierGranted(progress: RegionProgress, stageIndex: number, tierIndex: number): boolean {
  const mask = progress.tiers[stageIndex] ?? 0;
  return (mask & (1 << tierIndex)) !== 0;
}
export function grantTier(progress: RegionProgress, stageIndex: number, tierIndex: number): boolean {
  const mask = progress.tiers[stageIndex] ?? 0;
  if ((mask & (1 << tierIndex)) !== 0) return false;
  progress.tiers[stageIndex] = mask | (1 << tierIndex);
  return true;
}

/* ---------------------------------------------------------------- 称号 */

/**
 * 称号注册表。玩家可自行选择顶栏显示哪一个（state.titleId，'auto' = 自动取最高一档）。
 * 地域称号的解锁条件由地域进度推导；地域尚未接入时保持未得。
 */
export type TitleId = 'xundao' | 'zhensui' | 'jianmu' | 'luyi' | 'kunlun' | 'liehuang' | 'guishi';
export const AUTO_TITLE_ID = 'auto';
export interface TitleDef {
  id: TitleId;
  name: string;
  /** 获得条件的一句话说明，界面上直接显示。 */
  condition: string;
  /** 自动模式下的优先级：数字大的优先显示。 */
  rank: number;
}
export const TITLES: readonly TitleDef[] = [
  { id: 'xundao', name: '寻道', condition: '初入建木残根即可使用', rank: 1 },
  { id: 'zhensui', name: '镇祟真人', condition: '镇祟塔十层皆净', rank: 2 },
  { id: 'jianmu', name: '建木行者', condition: '二十一条行记全部领取', rank: 3 },
  { id: 'luyi', name: '录异人', condition: '九州方国 · 旧录异司「已靖」', rank: 4 },
  { id: 'kunlun', name: '昆仑录客', condition: '玉山 · 昆仑旧祀双相录全', rank: 5 },
  { id: 'liehuang', name: '猎荒者', condition: '大荒 · 四极裂隙猎王甲档', rank: 6 },
  { id: 'guishi', name: '鬼市熟客', condition: '蒿里 · 幽都鬼市成交三张契', rank: 7 },
];
export function titleDefById(id: string): TitleDef | undefined {
  return TITLES.find((title) => title.id === id);
}
/** 某个称号是否已获得。 */
export function isTitleUnlocked(state: GameState, id: TitleId): boolean {
  switch (id) {
    case 'xundao':
      return true;
    case 'zhensui':
      return state.towerCleared >= TRIAL_FLOORS.length;
    case 'jianmu':
      return isJourneyAllClaimed(state);
    case 'luyi':
      return state.regions.jiuzhou.state >= REGION_STATE.jiuzhou.pacified;
    case 'kunlun':
      return state.regions.yushan.state >= REGION_STATE.yushan.bothForms;
    case 'liehuang':
      return state.regions.dahuang.state >= REGION_STATE.dahuang.riftSealed;
    case 'guishi':
      return state.regions.haoli.state >= REGION_STATE.haoli.regular;
    default:
      return false;
  }
}
export function unlockedTitles(state: GameState): TitleDef[] {
  return TITLES.filter((title) => isTitleUnlocked(state, title.id));
}
/** 玩家当前应当显示的称号：选了具体的就用具体的（未解锁则回落自动），否则取已解锁里 rank 最高的。 */
export function resolveTitle(state: GameState): TitleDef {
  const chosen = state.titleId === AUTO_TITLE_ID ? undefined : titleDefById(state.titleId);
  if (chosen && isTitleUnlocked(state, chosen.id)) return chosen;
  const unlocked = unlockedTitles(state);
  return unlocked.reduce<TitleDef>((best, title) => (title.rank > best.rank ? title : best), TITLES[0]);
}

export function clampRealmLevel(value: number): number {
  return Math.min(REALMS.length - 1, Math.max(0, Math.trunc(Number.isFinite(value) ? value : 0)));
}

export function realmDefAt(realmLevel: number): RealmDef {
  return REALMS[clampRealmLevel(realmLevel)];
}

/** 到下一境界还需多少修为；已至最终境界为 null。 */
export function cultivationRequired(realmLevel: number): number | null {
  return realmDefAt(realmLevel).requiredCultivation;
}

export interface RealmStatBonus {
  attack: number;
  hp: number;
  defense: number;
  agility: number;
  power: number;
}

/** 当前境界已累计获得的基础四维 / 道行加成（REALMS[1..realmLevel] 的逐级增量之和）。 */
export function realmStatBonus(realmLevel: number): RealmStatBonus {
  const max = clampRealmLevel(realmLevel);
  const total: RealmStatBonus = { attack: 0, hp: 0, defense: 0, agility: 0, power: 0 };
  for (let i = 1; i <= max; i += 1) {
    const realm = REALMS[i];
    total.attack += realm.attack;
    total.hp += realm.hp;
    total.defense += realm.defense;
    total.agility += realm.agility;
    total.power += realm.power;
  }
  return total;
}

/** 增加修为并封顶在当前境界门槛；已至最终境界或本境已满则不再增加。返回实际增加的修为。 */
export function addCultivation(state: GameState, amount: number): number {
  const required = cultivationRequired(state.realmLevel);
  if (required === null) return 0;
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const before = Math.max(0, Math.min(required, Math.trunc(state.cultivation)));
  const next = Math.min(required, before + Math.floor(amount));
  state.cultivation = next;
  return next - before;
}

export function totalPower(
  equipped: readonly (Item | null)[],
  tempers: readonly number[] = [],
  realmLevel = 0,
): number {
  return realmStatBonus(realmLevel).power + equipped.reduce(
    (sum, item, index) => sum + (item ? effectiveItemPower(item, tempers[index] ?? 0) : 0),
    BASE_POWER,
  );
}

export function clampRootLevel(value: number): number {
  return Math.min(ROOT_LEVELS.length, Math.max(1, Math.trunc(value)));
}

export function maxQualityForLevel(rootLevel: number): number {
  return clampRootLevel(rootLevel) - 1;
}

/** 根脉升到下一阶所需灵髓；已满阶返回 null。 */
export function rootUpgradeCost(rootLevel: number): number | null {
  const level = clampRootLevel(rootLevel);
  if (level >= ROOT_LEVELS.length) return null;
  return ROOT_UPGRADE_COSTS[level - 1];
}

/**
 * 按根脉权重掷品质。传了 minQuality 时只在不低于该品质的范围里重新归一化后掷，
 * 用来实现地域奖励的「品质下限保底」。
 */
export function rollQuality(rand: () => number = Math.random, rootLevel = 1, minQuality = 0): number {
  const weights = ROOT_LEVELS[clampRootLevel(rootLevel) - 1].weights;
  const floor = clampQuality(minQuality);
  const usable = weights.map((weight, index) => (index >= floor ? weight : 0));
  const total = usable.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) {
    // 根脉太低、该品质尚未解锁：直接给下限品质（保底优先于根脉上限）。
    return floor;
  }
  let roll = rand() * total;
  for (let i = 0; i < usable.length; i += 1) {
    if (usable[i] <= 0) continue;
    roll -= usable[i];
    if (roll <= 0) return i;
  }
  for (let i = usable.length - 1; i >= 0; i -= 1) {
    if (usable[i] > 0) return i;
  }
  return 0;
}

/** 定向掉落：品质下限、指定器位、指定器纹。地域奖励用；不传时与旧行为完全一致。 */
export interface DropOptions {
  /** 品质下限（0–8）；按根脉权重重新归一化后只在不低于该品质的范围里掷。 */
  minQuality?: number;
  slotId?: number;
  rune?: RuneId;
}

export function createDrop(
  rand: () => number = Math.random,
  forcedQuality?: number,
  rootLevel = 1,
  options: DropOptions = {},
): Item {
  const qualityIndex = clampQuality(
    forcedQuality ?? rollQuality(rand, rootLevel, options.minQuality ?? 0),
  );
  const slotId = options.slotId !== undefined && options.slotId >= 0 && options.slotId < SLOTS.length
    ? Math.trunc(options.slotId)
    : Math.floor(rand() * SLOTS.length);
  const prefix = DROP_PREFIXES[Math.floor(rand() * DROP_PREFIXES.length)];
  const basePower = QUALITY_POWER_BASE * Math.pow(QUALITY_POWER_STEP, qualityIndex);
  const power = Math.max(1, Math.round(basePower * (0.84 + rand() * 0.32)));
  const rune = options.rune ?? RUNE_IDS[Math.floor(rand() * RUNE_IDS.length)] ?? 'crit';
  const stats = makeItemStats(rand, slotId, qualityIndex, power);
  return {
    id: makeItemId(),
    slotId,
    qualityIndex,
    name: `${prefix}·${SLOTS[slotId].label}`,
    power,
    rune,
    stats,
    locked: false,
  };
}

function makeItemId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `item-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

export function clampQuality(value: number): number {
  return Math.min(QUALITIES.length - 1, Math.max(0, Math.trunc(value)));
}

/** 存档写入失败（隐私模式、配额）不能影响游戏继续运行。 */
export function saveState(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('存档写入失败，本次进度只保留在内存中。', error);
  }
}

export function loadState(): GameState {
  try {
    // 木灵版本 v7 已撤回：若找到 v7，先把它的所有非木灵进度迁回 v6 并删掉 v7 键，
    // 避免回退到更早、可能已过时的 v6 存档而丢进度。此分支只做迁移，不再生成 v7。
    const rollbackRaw = localStorage.getItem(ROLLBACK_SAVE_KEY);
    if (rollbackRaw !== null) {
      let rollbackValue: unknown = null;
      try {
        rollbackValue = JSON.parse(rollbackRaw);
      } catch {
        rollbackValue = null;
      }
      const reverted = parseSave(rollbackValue);
      if (reverted) {
        // 木灵已撤回：若 v7 中曾喂养过，按当时花费把灵髓退回，不让玩家为已移除的玩法付费。
        if (isRecord(rollbackValue) && typeof rollbackValue.companionLevel === 'number' && Number.isFinite(rollbackValue.companionLevel)) {
          const fedLevels = Math.min(ROLLBACK_FEED_COSTS.length, Math.max(0, Math.trunc(rollbackValue.companionLevel) - 1));
          reverted.essence += ROLLBACK_FEED_COSTS.slice(0, fedLevels).reduce((sum, cost) => sum + cost, 0);
        }
        saveState(reverted);
        try {
          localStorage.removeItem(ROLLBACK_SAVE_KEY);
        } catch {
          // 删不掉旧键也不影响本次已迁入内存的进度；下次加载仍会优先按 v7 迁移。
        }
        return reverted;
      }
    }
    const current = parseSave(JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null'));
    if (current) return current;
    for (const legacyKey of LEGACY_SAVE_KEYS) {
      const legacy = parseSave(JSON.parse(localStorage.getItem(legacyKey) ?? 'null'));
      if (legacy) {
        // 迁移旧存档：保留已有进度；缺失的器纹/属性/器阶由 parseSave 按规则补齐。
        saveState(legacy);
        return legacy;
      }
    }
  } catch {
    // 损坏或不可读的存档按新档处理。
  }
  return createInitialState();
}

function parseSave(raw: unknown): GameState | null {
  if (!isRecord(raw) || !Array.isArray(raw.equipped)) return null;
  // v1（最早 M0）到 v6（护纹/共鸣）都能读入；raw.version 7 只用于撤回木灵后迁回 v6。
  if (
    raw.version !== 1 &&
    raw.version !== 2 &&
    raw.version !== 3 &&
    raw.version !== 4 &&
    raw.version !== 5 &&
    raw.version !== 6 &&
    raw.version !== 7 &&
    raw.version !== SAVE_VERSION
  ) return null;
  const equipped = Array.from({ length: SLOTS.length }, (_, index) =>
    normalizeItem((raw.equipped as unknown[])[index]),
  );
  const rawTempers = Array.isArray(raw.tempers) ? raw.tempers : [];
  const towerCleared = clampInt(raw.towerCleared, 0, TRIAL_FLOORS.length, 0);
  const realmLevel = typeof raw.realmLevel === 'number' ? clampRealmLevel(raw.realmLevel) : 0;
  const realmNeed = cultivationRequired(realmLevel);
  const cultivation = realmNeed === null ? 0 : clampInt(raw.cultivation, 0, realmNeed, 0);
  const stash = (Array.isArray(raw.stash) ? raw.stash : [])
    .map((value) => normalizeItem(value))
    .filter((item): item is Item => item !== null)
    .slice(0, STASH_CAPACITY);
  const rawPresets = Array.isArray(raw.gearPresets) ? raw.gearPresets : [];
  const rawRelicCodex = Array.isArray(raw.relicCodex) ? raw.relicCodex : [];
  const relicCodex = Array.from({ length: RELIC_CODEX_SIZE }, (_, index) =>
    clampInt(rawRelicCodex[index], -1, QUALITIES.length - 1, -1),
  );
  const gearPresets: (GearPresetSnapshot | null)[] = Array.from({ length: GEAR_PRESET_COUNT }, (_, index) => {
    const preset = rawPresets[index];
    if (!isRecord(preset) || !Array.isArray(preset.equipped)) return null;
    const presetEquipped = preset.equipped;
    const presetTempers = Array.isArray(preset.tempers) ? preset.tempers : [];
    return {
      equipped: Array.from({ length: SLOTS.length }, (_, slot) => normalizeItem(presetEquipped[slot])),
      tempers: Array.from({ length: SLOTS.length }, (_, slot) =>
        typeof presetTempers[slot] === 'number' ? clampTemperLevel(presetTempers[slot]) : 0,
      ),
    };
  });
  return {
    version: SAVE_VERSION,
    equipped,
    tempers: Array.from({ length: SLOTS.length }, (_, index) =>
      typeof rawTempers[index] === 'number' ? clampTemperLevel(rawTempers[index]) : 0,
    ),
    ringProgress: clampInt(raw.ringProgress, 0, RING_NEED, 0),
    essence: clampInt(raw.essence, 0, Number.MAX_SAFE_INTEGER, 0),
    chops: clampInt(raw.chops, 0, Number.MAX_SAFE_INTEGER, 0),
    drops: clampInt(raw.drops, 0, Number.MAX_SAFE_INTEGER, 0),
    rootLevel: clampRootLevel(typeof raw.rootLevel === 'number' ? raw.rootLevel : 1),
    realmLevel,
    evolutionPath: raw.evolutionPath === 'verdant' || raw.evolutionPath === 'crimson' || raw.evolutionPath === 'lunar'
      ? raw.evolutionPath
      : null,
    evolutionSeenMask: clampInt(raw.evolutionSeenMask, 0, EVOLUTION_SEEN_MASK_MAX, 0),
    relicCodex,
    codexClaimedMask: clampInt(raw.codexClaimedMask, 0, (1 << CODEX_SECTIONS.length) - 1, 0),
    trialSkill: isTrialSkillId(raw.trialSkill) ? raw.trialSkill : 'sunder',
    cultivation,
    // 旧存档没有桃露字段：第一次升级到本版时补满 30 次；已领晨露日期默认未领。
    chopCharges: typeof raw.chopCharges === 'number'
      ? clampInt(raw.chopCharges, 0, CHOP_CHARGE_CAP, CHOP_CHARGE_CAP)
      : CHOP_CHARGE_CAP,
    chopChargeAt: typeof raw.chopChargeAt === 'number' && Number.isFinite(raw.chopChargeAt) && raw.chopChargeAt > 0
      ? Math.trunc(raw.chopChargeAt)
      : Date.now(),
    dailyDewDate: typeof raw.dailyDewDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dailyDewDate)
      ? raw.dailyDewDate
      : '',
    dailyDate: typeof raw.dailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dailyDate)
      ? raw.dailyDate
      : localDateKey(),
    dailyChops: clampInt(raw.dailyChops, 0, Number.MAX_SAFE_INTEGER, 0),
    dailyLootActions: clampInt(raw.dailyLootActions, 0, Number.MAX_SAFE_INTEGER, 0),
    dailyUpgrades: clampInt(raw.dailyUpgrades, 0, Number.MAX_SAFE_INTEGER, 0),
    dailyTrialWins: clampInt(raw.dailyTrialWins, 0, Number.MAX_SAFE_INTEGER, 0),
    dailyClaimedMask: clampInt(raw.dailyClaimedMask, 0, (1 << DAILY_TASKS.length) - 1, 0),
    journeyClaimedMask: clampInt(raw.journeyClaimedMask, 0, JOURNEY_FULL_MASK, 0),
    towerCleared,
    endlessBest: clampInt(raw.endlessBest, 0, Number.MAX_SAFE_INTEGER, 0),
    stash,
    gearPresets,
    titleId: normalizeTitleId(raw.titleId),
    regions: normalizeRegions(raw.regions),
    pendingGearStageId: typeof raw.pendingGearStageId === 'string' && raw.pendingGearStageId.length > 0 && raw.pendingGearStageId.length <= 64
      ? raw.pendingGearStageId
      : null,
    autoChop: raw.autoChop === true,
    soundOn: raw.soundOn !== false,
  };
}

/** 存档里的称号：只接受注册表里的 id 或 'auto'，其余一律按自动处理。 */
function normalizeTitleId(value: unknown): string {
  if (value === AUTO_TITLE_ID) return AUTO_TITLE_ID;
  return typeof value === 'string' && titleDefById(value) ? value : AUTO_TITLE_ID;
}

const MAX_REGION_STAGES = 16;
const MAX_REGION_STATE = 8;
/** 旧存档没有地域字段：全部按初始进度补齐，数组长度以存档为准（缺位按 0 处理）。 */
function normalizeRegions(value: unknown): Record<RegionId, RegionProgress> {
  const result = {} as Record<RegionId, RegionProgress>;
  for (const regionId of REGION_IDS) {
    const raw = isRecord(value) ? value[regionId] : undefined;
    if (!isRecord(raw)) {
      result[regionId] = createRegionProgress();
      continue;
    }
    const rawTiers = Array.isArray(raw.tiers) ? raw.tiers : [];
    result[regionId] = {
      cleared: clampInt(raw.cleared, 0, MAX_REGION_STAGES, 0),
      tiers: rawTiers.slice(0, MAX_REGION_STAGES).map((mask) => clampInt(mask, 0, (1 << TIER_COUNT) - 1, 0)),
      state: clampInt(raw.state, 0, MAX_REGION_STATE, 0),
    };
  }
  return result;
}

function normalizeItem(value: unknown): Item | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.slotId !== 'number' ||
    typeof value.qualityIndex !== 'number' ||
    typeof value.power !== 'number' ||
    typeof value.name !== 'string' ||
    !Number.isFinite(value.power) ||
    value.power <= 0
  ) {
    return null;
  }
  const slotId = Math.trunc(value.slotId);
  const qualityIndex = Math.trunc(value.qualityIndex);
  if (slotId < 0 || slotId >= SLOTS.length || qualityIndex < 0 || qualityIndex >= QUALITIES.length) {
    return null;
  }
  const id = typeof value.id === 'string' ? value.id : makeItemId();
  const power = Math.max(1, Math.round(value.power));
  const runeSeed = `${id}|${value.name}|${slotId}|${qualityIndex}`;
  const stats = normalizeItemStats(value.stats, () =>
    makeItemStats(
      seededRandom(fnvHash(`${runeSeed}|${power}|stats`)),
      slotId,
      qualityIndex,
      power,
    ),
  );
  return {
    id,
    slotId,
    qualityIndex,
    name: value.name,
    power,
    rune: normalizeRune(value.rune, runeSeed),
    stats,
    locked: value.locked === true,
  };
}

function normalizeRune(value: unknown, seed: string): RuneId {
  if (typeof value === 'string' && (RUNE_IDS as readonly string[]).includes(value)) {
    return value as RuneId;
  }
  // 旧存档里的遗物没有器纹：按 id/名字等做稳定哈希，重读不会变化。
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return RUNE_IDS[(hash >>> 0) % RUNE_IDS.length];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}
