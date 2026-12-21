// 《建木录》战斗数值平衡巡检（只读，不改任何游戏状态与源码）
//
// 运行（在 D:\work\建木录 下）：
//   node --experimental-strip-types scripts/balance-audit.mjs
//   node --experimental-strip-types scripts/balance-audit.mjs --out .tmp/balance-audit.md --loadouts 12 --sims 30
//
// 做法：直接 import ../src/rules.ts（纯规则、无 Phaser/DOM 依赖），按「典型练度档位」造 12 件遗物，
// 走与 controller.startTrialNow 相同的链路：
//   playerTrialUnit → applyEvolutionToTrialUnit → applyTrialBoons(开局签) → simulateTrial
// 对 塔 1–10 层与无尽 11–30 层 × 三套战策 批量模拟，统计胜率 / 回合 / 战技触发 / 剩余气血。
// 层间吉签不在基线内（吉签只会让玩家更强），所以这里的胜率是「不吃本趟吉签」的下限。

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const rules = await import(pathToFileURL(resolve(here, '../src/rules.ts')).href);

const {
  SLOTS,
  TRIAL_FLOORS,
  TRIAL_SKILLS,
  createDrop,
  playerTrialUnit,
  applyEvolutionToTrialUnit,
  applyTrialBoons,
  evolutionStageForRealm,
  evolutionStartingBoons,
  endlessFloorDef,
  simulateTrial,
  totalPower,
} = rules;

/* ------------------------------------------------------------------ 参数 */

function readArg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index < 0) return fallback;
  const value = Number(process.argv[index + 1]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const LOADOUTS = readArg('loadouts', 12);
const SIMS = readArg('sims', 30);
const outIndex = process.argv.indexOf('--out');
const OUT_PATH = resolve(here, '..', outIndex >= 0 ? process.argv[outIndex + 1] : '.tmp/balance-audit.md');

const ENDLESS_MAX_FLOOR = 30;

/** 典型练度档位：品质 / 器阶 / 根脉 / 境界 / 法相道途（法相在结丹后才有）。 */
const TIERS = [
  { id: 'T0', label: '新档（凡品 · 器阶0 · 枯根 · 引气）', quality: 0, temper: 0, root: 1, realm: 0, paths: [null] },
  { id: 'T1', label: '结丹（玄品 · 器阶2 · 抽枝 · 结丹）', quality: 2, temper: 2, root: 3, realm: 2, paths: ['verdant', 'crimson', 'lunar'] },
  { id: 'T2', label: '化神（天品 · 器阶5 · 通神 · 化神）', quality: 4, temper: 5, root: 6, realm: 4, paths: ['verdant', 'crimson', 'lunar'] },
  { id: 'T3', label: '真仙（道品 · 器阶10 · 合道 · 真仙）', quality: 8, temper: 10, root: 9, realm: 8, paths: ['verdant', 'crimson', 'lunar'] },
];

/* ------------------------------------------------------------------ 随机源 */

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

/* ------------------------------------------------------------------ 造装 */

/** 用 createDrop 逐件抽到十二器位各一件（同一品质），器阶由 tempers 决定。 */
function makeLoadout(rand, tier) {
  const equipped = new Array(SLOTS.length).fill(null);
  let guard = 0;
  while (equipped.some((item) => item === null)) {
    const item = createDrop(rand, tier.quality, tier.root);
    if (equipped[item.slotId] === null) equipped[item.slotId] = item;
    guard += 1;
    if (guard > 4000) throw new Error('造装失败：迟迟抽不满十二器位');
  }
  const tempers = new Array(SLOTS.length).fill(tier.temper);
  return { equipped, tempers };
}

function makePlayer(tier, path, loadout) {
  const stage = evolutionStageForRealm(tier.realm);
  const base = playerTrialUnit(loadout.equipped, loadout.tempers, tier.root, tier.realm);
  const evolved = applyEvolutionToTrialUnit(base, path, stage);
  const boons = evolutionStartingBoons(path, stage);
  return { unit: applyTrialBoons(evolved, boons), boons };
}

/* ------------------------------------------------------------------ 模拟 */

function floorDef(floorNumber) {
  if (floorNumber <= TRIAL_FLOORS.length) {
    const floor = TRIAL_FLOORS[floorNumber - 1];
    return { enemy: floor.enemy, boss: floor.boss, intent: floor.intent, reward: floor.reward, label: floor.enemy.name };
  }
  const floor = endlessFloorDef(floorNumber);
  return { enemy: floor.enemy, boss: undefined, intent: floor.intent, reward: floor.reward, label: floor.enemy.name };
}

function simulateCell(tier, path, loadout, floorNumber, skillId, rand) {
  const { unit } = makePlayer(tier, path, loadout);
  const floor = floorDef(floorNumber);
  const result = simulateTrial(unit, floor.enemy, rand, floor.boss, skillId, floor.intent);
  const skillEvents = result.events.filter((event) => event.kind === 'skill').length;
  const intentEvents = result.events.filter((event) => event.kind === 'intent').length;
  return {
    victory: result.victory,
    timedOut: result.timedOut,
    rounds: result.rounds,
    skillEvents,
    intentEvents,
    hpLeft: result.playerMaxHp > 0 ? result.playerHp / result.playerMaxHp : 0,
  };
}

function aggregate(rows) {
  const n = rows.length || 1;
  const sum = (pick) => rows.reduce((acc, row) => acc + pick(row), 0);
  return {
    win: sum((r) => (r.victory ? 1 : 0)) / n,
    timeout: sum((r) => (r.timedOut ? 1 : 0)) / n,
    rounds: sum((r) => r.rounds) / n,
    skill: sum((r) => r.skillEvents) / n,
    hpLeft: sum((r) => r.hpLeft) / n,
    n: rows.length,
  };
}

/* ------------------------------------------------------------------ 主流程 */

const floors = [];
for (let floorNumber = 1; floorNumber <= ENDLESS_MAX_FLOOR; floorNumber += 1) floors.push(floorNumber);

const started = Date.now();
const table = new Map(); // key: tier|path|floor|skill -> rows
const loadoutInfo = [];

for (const tier of TIERS) {
  for (const path of tier.paths) {
    for (let k = 0; k < LOADOUTS; k += 1) {
      const rand = mulberry32(1000 + tier.quality * 97 + k * 13 + (path ? path.length * 7 : 0));
      const loadout = makeLoadout(rand, tier);
      if (k === 0) {
        const { unit } = makePlayer(tier, path, loadout);
        loadoutInfo.push({
          tier: tier.id,
          path: path ?? '无',
          power: totalPower(loadout.equipped, loadout.tempers, tier.realm),
          attack: unit.stats.attack,
          hp: unit.stats.hp,
          defense: unit.stats.defense,
          agility: unit.stats.agility,
          crit: unit.stats.crit,
          combo: unit.stats.combo,
          dodge: unit.stats.dodge,
          lifesteal: unit.stats.lifesteal,
          counter: unit.stats.counter,
          stun: unit.stats.stun,
        });
      }
      for (const floorNumber of floors) {
        for (const skill of TRIAL_SKILLS) {
          const rows = [];
          for (let s = 0; s < SIMS; s += 1) {
            rows.push(simulateCell(tier, path, loadout, floorNumber, skill.id, rand));
          }
          const key = `${tier.id}|${path ?? 'none'}|${floorNumber}|${skill.id}`;
          const existing = table.get(key);
          if (existing) existing.push(...rows);
          else table.set(key, rows);
        }
      }
    }
  }
}

const elapsedMs = Date.now() - started;

/* ------------------------------------------------------------------ 输出 */

const pct = (value) => `${(value * 100).toFixed(1)}%`;
const num = (value, digits = 1) => value.toFixed(digits);

const lines = [];
lines.push('# 建木录 · 战斗数值平衡巡检');
lines.push('');
lines.push(`- 生成时间：${new Date().toISOString()}`);
lines.push(`- 样本：每档每道途 ${LOADOUTS} 套随机十二器 × 每格 ${SIMS} 场；共 ${[...table.values()].reduce((a, rows) => a + rows.length, 0)} 场，耗时 ${(elapsedMs / 1000).toFixed(1)}s`);
lines.push('- 基线：只带法相开局签，不吃层间吉签；层间吉签只会让玩家更强，故此胜率是下限。');
lines.push('- 无尽 11–30 层按 `endlessFloorDef` 生成（含每 5 层轮换的祟厄词缀）。');
lines.push('');
lines.push('## 1. 档位样本（每档第一套装的玩家战斗单位）');
lines.push('');
lines.push('| 档位 | 道途 | 道行 | 攻 | 血 | 防 | 敏 | 暴击 | 连击 | 闪避 | 吸血 | 反击 | 击晕 |');
lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const info of loadoutInfo) {
  lines.push(
    `| ${info.tier} | ${info.path} | ${info.power} | ${info.attack} | ${info.hp} | ${info.defense} | ${info.agility} | ${pct(info.crit)} | ${pct(info.combo)} | ${pct(info.dodge)} | ${pct(info.lifesteal)} | ${pct(info.counter)} | ${pct(info.stun)} |`,
  );
}

lines.push('');
lines.push('## 2. 塔 1–10 层胜率（按档位 × 战策，道途取平均）');
lines.push('');
lines.push('| 档位 | 战策 | ' + floors.slice(0, TRIAL_FLOORS.length).map((f) => `第${f}层`).join(' | ') + ' |');
lines.push('| --- | --- | ' + floors.slice(0, TRIAL_FLOORS.length).map(() => '---:').join(' | ') + ' |');
for (const tier of TIERS) {
  for (const skill of TRIAL_SKILLS) {
    const cells = [];
    for (let floorNumber = 1; floorNumber <= TRIAL_FLOORS.length; floorNumber += 1) {
      const rows = tier.paths.flatMap((path) => table.get(`${tier.id}|${path ?? 'none'}|${floorNumber}|${skill.id}`) ?? []);
      cells.push(pct(aggregate(rows).win));
    }
    lines.push(`| ${tier.id} | ${skill.name} | ${cells.join(' | ')} |`);
  }
}

lines.push('');
lines.push('## 3. 无尽 11–30 层胜率（按档位 × 战策，道途取平均）');
lines.push('');
lines.push('| 档位 | 战策 | ' + floors.slice(TRIAL_FLOORS.length).map((f) => `第${f}层`).join(' | ') + ' |');
lines.push('| --- | --- | ' + floors.slice(TRIAL_FLOORS.length).map(() => '---:').join(' | ') + ' |');
for (const tier of TIERS) {
  for (const skill of TRIAL_SKILLS) {
    const cells = [];
    for (let floorNumber = TRIAL_FLOORS.length + 1; floorNumber <= ENDLESS_MAX_FLOOR; floorNumber += 1) {
      const rows = tier.paths.flatMap((path) => table.get(`${tier.id}|${path ?? 'none'}|${floorNumber}|${skill.id}`) ?? []);
      cells.push(pct(aggregate(rows).win));
    }
    lines.push(`| ${tier.id} | ${skill.name} | ${cells.join(' | ')} |`);
  }
}

lines.push('');
lines.push('## 4. 战策对比（每格最优战策与次优的胜率差）');
lines.push('');
lines.push('| 档位 | 层 | 最优战策 | 胜率 | 次优战策 | 胜率 | 差值 | 平均回合 | 战技触发(最优) | 剩余气血(最优) | 超时率 |');
lines.push('| --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const tier of TIERS) {
  for (const floorNumber of floors) {
    const ranked = TRIAL_SKILLS.map((skill) => {
      const rows = tier.paths.flatMap((path) => table.get(`${tier.id}|${path ?? 'none'}|${floorNumber}|${skill.id}`) ?? []);
      return { skill, agg: aggregate(rows) };
    }).sort((a, b) => b.agg.win - a.agg.win);
    const best = ranked[0];
    const second = ranked[1];
    lines.push(
      `| ${tier.id} | ${floorNumber} | ${best.skill.name} | ${pct(best.agg.win)} | ${second.skill.name} | ${pct(second.agg.win)} | ${pct(best.agg.win - second.agg.win)} | ${num(best.agg.rounds)} | ${num(best.agg.skill, 2)} | ${pct(best.agg.hpLeft)} | ${pct(best.agg.timeout)} |`,
    );
  }
}

lines.push('');
lines.push('## 5. 法相三途对比（真仙档 T3，破军战策）');
lines.push('');
lines.push('| 道途 | ' + [8, 9, 10, 11, 16, 21, 26, 30].map((f) => `第${f}层`).join(' | ') + ' |');
lines.push('| --- | ' + [8, 9, 10, 11, 16, 21, 26, 30].map(() => '---:').join(' | ') + ' |');
for (const path of ['verdant', 'crimson', 'lunar']) {
  const cells = [8, 9, 10, 11, 16, 21, 26, 30].map((floorNumber) => {
    const rows = table.get(`T3|${path}|${floorNumber}|sunder`) ?? [];
    return pct(aggregate(rows).win);
  });
  lines.push(`| ${path} | ${cells.join(' | ')} |`);
}

lines.push('');
lines.push('## 6. 逐格明细（胜率 / 平均回合 / 战技触发 / 剩余气血 / 超时率）');
lines.push('');
lines.push('| 档位 | 道途 | 层 | 战策 | 胜率 | 回合 | 战技 | 剩余气血 | 超时率 | 样本 |');
lines.push('| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const tier of TIERS) {
  for (const path of tier.paths) {
    for (const floorNumber of floors) {
      for (const skill of TRIAL_SKILLS) {
        const rows = table.get(`${tier.id}|${path ?? 'none'}|${floorNumber}|${skill.id}`) ?? [];
        const agg = aggregate(rows);
        lines.push(
          `| ${tier.id} | ${path ?? '无'} | ${floorNumber} | ${skill.name} | ${pct(agg.win)} | ${num(agg.rounds)} | ${num(agg.skill, 2)} | ${pct(agg.hpLeft)} | ${pct(agg.timeout)} | ${agg.n} |`,
        );
      }
    }
  }
}

await mkdir(dirname(OUT_PATH), { recursive: true });
await writeFile(OUT_PATH, `${lines.join('\n')}\n`, 'utf8');

/* 控制台摘要：只打印最需要人看的部分。 */
console.log(`样本 ${[...table.values()].reduce((a, rows) => a + rows.length, 0)} 场，耗时 ${(elapsedMs / 1000).toFixed(1)}s`);
console.log(`报告已写入 ${OUT_PATH}`);
console.log('');
console.log('—— 塔层关键格（胜率，格式 档位/层：破军｜回春｜镇岳）——');
for (const tier of TIERS) {
  for (const floorNumber of [1, 3, 5, 7, 9, 10]) {
    const cells = TRIAL_SKILLS.map((skill) => {
      const rows = tier.paths.flatMap((path) => table.get(`${tier.id}|${path ?? 'none'}|${floorNumber}|${skill.id}`) ?? []);
      return pct(aggregate(rows).win).padStart(6);
    });
    console.log(`${tier.id} 第${String(floorNumber).padStart(2)} 层：${cells.join(' ｜ ')}`);
  }
}
console.log('');
console.log('—— 无尽关键格 ——');
for (const tier of TIERS) {
  for (const floorNumber of [11, 16, 21, 26, 30]) {
    const cells = TRIAL_SKILLS.map((skill) => {
      const rows = tier.paths.flatMap((path) => table.get(`${tier.id}|${path ?? 'none'}|${floorNumber}|${skill.id}`) ?? []);
      return pct(aggregate(rows).win).padStart(6);
    });
    console.log(`${tier.id} 第${String(floorNumber).padStart(2)} 层：${cells.join(' ｜ ')}`);
  }
}
