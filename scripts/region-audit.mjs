// 《建木录》地域关卡数值巡检（只读，不改任何游戏状态与源码）
//
// 运行（在 D:\work\建木录 下）：
//   node --experimental-strip-types scripts/region-audit.mjs
//   node --experimental-strip-types scripts/region-audit.mjs --out .tmp/region-audit.md --loadouts 8 --sims 20
//
// 做法与 balance-audit 相同：直接 import 纯规则模块，按四档练度造十二器，
// 走 playerTrialUnit → applyEvolutionToTrialUnit → applyTrialBoons → simulateTrial（带地域场景修正）。
// 统计：胜率 / 超时率 / 平均剩余回合 / 各档达成率（丙 / 乙 / 甲）。

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const rules = await import(pathToFileURL(resolve(here, '../src/rules.ts')).href);
const regions = await import(pathToFileURL(resolve(here, '../src/regions.ts')).href);

const {
  SLOTS,
  TRIAL_SKILLS,
  createDrop,
  playerTrialUnit,
  applyEvolutionToTrialUnit,
  applyTrialBoons,
  evolutionStageForRealm,
  evolutionStartingBoons,
  simulateTrial,
} = rules;

const { REGIONS, achievedTiers, stageOptionsOf, turnsLeftOf } = regions;

function readArg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index < 0) return fallback;
  const value = Number(process.argv[index + 1]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const LOADOUTS = readArg('loadouts', 8);
const SIMS = readArg('sims', 20);
const outIndex = process.argv.indexOf('--out');
const OUT_PATH = resolve(here, '..', outIndex >= 0 ? process.argv[outIndex + 1] : '.tmp/region-audit.md');

// 塔的巡检只有四档，但大荒落在「化神之后、真仙之前」的宽区间里，
// 所以这里把中段再拆细两档，否则校准出来的数值会不是太松就是太死。
const TIERS = [
  { id: 'T2', label: '化神（天品 · 器阶5 · 通神 · 化神）', quality: 4, temper: 5, root: 6, realm: 4, paths: ['verdant', 'crimson', 'lunar'] },
  { id: 'T2.5', label: '炼虚（仙品 · 器阶7 · 归真 · 炼虚）', quality: 5, temper: 7, root: 8, realm: 5, paths: ['verdant', 'crimson', 'lunar'] },
  { id: 'T3-', label: '合体（神品 · 器阶8 · 归真 · 合体）', quality: 6, temper: 8, root: 8, realm: 6, paths: ['verdant', 'crimson', 'lunar'] },
  { id: 'T3', label: '真仙（道品 · 器阶10 · 合道 · 真仙）', quality: 8, temper: 10, root: 9, realm: 8, paths: ['verdant', 'crimson', 'lunar'] },
];

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function makeLoadout(rand, tier) {
  const equipped = new Array(SLOTS.length).fill(null);
  let guard = 0;
  while (equipped.some((item) => item === null)) {
    const item = createDrop(rand, tier.quality, tier.root);
    if (equipped[item.slotId] === null) equipped[item.slotId] = item;
    guard += 1;
    if (guard > 4000) throw new Error('造装失败');
  }
  return { equipped, tempers: new Array(SLOTS.length).fill(tier.temper) };
}

function makePlayer(tier, path, loadout) {
  const stage = evolutionStageForRealm(tier.realm);
  const base = playerTrialUnit(loadout.equipped, loadout.tempers, tier.root, tier.realm);
  const evolved = applyEvolutionToTrialUnit(base, path, stage);
  return applyTrialBoons(evolved, evolutionStartingBoons(path, stage));
}

const stages = REGIONS.flatMap((region) => region.stages);
const started = Date.now();
const table = new Map();

for (const tier of TIERS) {
  for (const path of tier.paths) {
    for (let k = 0; k < LOADOUTS; k += 1) {
      const rand = mulberry32(5000 + tier.quality * 131 + k * 17 + (path ? path.length * 11 : 0));
      const loadout = makeLoadout(rand, tier);
      const unit = makePlayer(tier, path, loadout);
      for (const stage of stages) {
        for (const skill of TRIAL_SKILLS) {
          const rows = [];
          for (let s = 0; s < SIMS; s += 1) {
            const result = simulateTrial(unit, stage.enemy, rand, undefined, skill.id, stage.intent, stageOptionsOf(stage));
            const achieved = achievedTiers(stage, result).map((tierDef) => tierDef.id);
            rows.push({
              victory: result.victory,
              timedOut: result.timedOut,
              turnsLeft: turnsLeftOf(result),
              hpLeft: result.playerMaxHp > 0 ? result.playerHp / result.playerMaxHp : 0,
              tiers: achieved,
            });
          }
          const key = `${tier.id}|${stage.id}|${skill.id}`;
          const existing = table.get(key);
          if (existing) existing.push(...rows);
          else table.set(key, rows);
        }
      }
    }
  }
}

const elapsedMs = Date.now() - started;
const pct = (value) => `${(value * 100).toFixed(1)}%`;
const num = (value, digits = 1) => value.toFixed(digits);

function aggregate(rows) {
  const n = rows.length || 1;
  const sum = (pick) => rows.reduce((acc, row) => acc + pick(row), 0);
  return {
    win: sum((r) => (r.victory ? 1 : 0)) / n,
    timeout: sum((r) => (r.timedOut ? 1 : 0)) / n,
    turnsLeft: sum((r) => r.turnsLeft) / n,
    hpLeft: sum((r) => r.hpLeft) / n,
    jia: sum((r) => (r.tiers.includes('甲') ? 1 : 0)) / n,
    yi: sum((r) => (r.tiers.includes('乙') ? 1 : 0)) / n,
  };
}

/* ------------------------------------------------------------------ 回归保护 */

/**
 * 塔与无尽不传场景修正时，行为必须与旧版逐位一致：
 * 这里对同一随机源、同一批楼层，比较「不传 stage」与「传空修正」的结果。
 * 任何一项不一致都直接判失败——地域玩法不允许改动塔与无尽。
 */
function assertTowerUnchanged() {
  const { TRIAL_FLOORS, endlessFloorDef } = rules;
  let compared = 0;
  for (const tier of TIERS) {
    const rand = mulberry32(4242 + tier.quality);
    const loadout = makeLoadout(rand, tier);
    const unit = makePlayer(tier, 'verdant', loadout);
    const floors = [
      ...TRIAL_FLOORS.map((floor) => ({ enemy: floor.enemy, boss: floor.boss, intent: floor.intent })),
      ...[11, 12, 13, 16, 21].map((number) => {
        const floor = endlessFloorDef(number);
        return { enemy: floor.enemy, boss: undefined, intent: floor.intent };
      }),
    ];
    for (const floor of floors) {
      for (const skill of TRIAL_SKILLS) {
        const plain = simulateTrial(unit, floor.enemy, mulberry32(99), floor.boss, skill.id, floor.intent);
        const withEmptyStage = simulateTrial(unit, floor.enemy, mulberry32(99), floor.boss, skill.id, floor.intent, { modifiers: [] });
        const same = plain.victory === withEmptyStage.victory
          && plain.playerHp === withEmptyStage.playerHp
          && plain.enemyHp === withEmptyStage.enemyHp
          && plain.turns === withEmptyStage.turns
          && plain.turnCap === withEmptyStage.turnCap
          && plain.events.length === withEmptyStage.events.length
          && plain.events.every((event, index) => event.text === withEmptyStage.events[index].text && event.damage === withEmptyStage.events[index].damage);
        if (!same) throw new Error(`塔/无尽回归失败：${tier.id} ${skill.id} 传空场景修正后结果不一致`);
        compared += 1;
      }
    }
  }
  return compared;
}

const regressionCells = assertTowerUnchanged();

const lines = [];
lines.push('# 建木录 · 地域关卡数值巡检');
lines.push('');
lines.push(`- 生成时间：${new Date().toISOString()}`);
lines.push(`- 样本：每档每道途 ${LOADOUTS} 套十二器 × 每格 ${SIMS} 场；耗时 ${(elapsedMs / 1000).toFixed(1)}s`);
lines.push('- 基线：只带法相开局签；地域战斗不吃层间吉签。');
lines.push(`- 回归保护：塔 1–10 与无尽 11/12/13/16/21 层在「不传 stage」与「传空修正」下逐事件比对，${regressionCells} 组全部一致。`);
lines.push('');

for (const tier of TIERS) {
  lines.push(`## ${tier.id} ${tier.label}`);
  lines.push('');
  lines.push('| 关卡 | 战策 | 胜率 | 超时率 | 平均剩余回合 | 乙档率 | 甲档率 | 平均剩余气血 |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const stage of stages) {
    for (const skill of TRIAL_SKILLS) {
      const rows = tier.paths.flatMap((path) => table.get(`${tier.id}|${stage.id}|${skill.id}`) ?? []);
      if (rows.length === 0) continue;
      const agg = aggregate(rows);
      lines.push(
        `| ${stage.name} | ${skill.name} | ${pct(agg.win)} | ${pct(agg.timeout)} | ${num(agg.turnsLeft)} | ${pct(agg.yi)} | ${pct(agg.jia)} | ${pct(agg.hpLeft)} |`,
      );
    }
  }
  lines.push('');
}

await mkdir(dirname(OUT_PATH), { recursive: true });
await writeFile(OUT_PATH, `${lines.join('\n')}\n`, 'utf8');
console.log(`地域巡检完成：${stages.length} 关 × ${TIERS.length} 档，塔/无尽回归 ${regressionCells} 组一致，耗时 ${(elapsedMs / 1000).toFixed(1)}s → ${OUT_PATH}`);
