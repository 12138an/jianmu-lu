/**
 * M0+ 浏览器验收：
 *  1. 页面启动无报错
 *  2. 点击 / 空格 能叩木并掉落；自动叩木能继续掉落
 *  3. 强制道品掉落会打开「新录」演出
 *  4. 建木根脉升阶会解锁下一品质并更新概率；九阶树纹理与树形切换
 *  5. 三阶「回环」、六阶「凝髓」、九阶「天成」的实际结算
 *  6. 刷新后进度保留（localStorage）
 *  7. 输出截图到 docs/screenshots/
 *
 * 用法：先启动 http://127.0.0.1:4173 或 http://127.0.0.1:5173，然后
 *   pnpm smoke
 * 可用 GAME_URL 指定地址。
 */
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(root, 'docs', 'screenshots');
mkdirSync(shots, { recursive: true });

const gameUrl = process.env.GAME_URL ?? 'http://127.0.0.1:4173';
const browserCandidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);
const executablePath = browserCandidates.find((candidate) => existsSync(candidate));
if (!executablePath) throw new Error('没有找到 Chrome / Edge，可通过 CHROME_PATH 指定。');

function check(condition, message) {
  if (!condition) throw new Error(`验收失败：${message}`);
}

async function gameState(page) {
  return page.evaluate(() => {
    const api = window.__JIANMU;
    if (!api) throw new Error('window.__JIANMU 不存在');
    return {
      state: api.controller.state,
      localStorage: window.localStorage.getItem('jianmu-save-v6'),
    };
  });
}

function powerOf(state) {
  return 12 + (REALM_POWER_BONUS[state.realmLevel ?? 0] ?? 0) + state.equipped.reduce(
    (sum, item, index) => sum + (item ? Math.round(item.power * (1 + 0.05 * (state.tempers?.[index] ?? 0))) : 0),
    0,
  );
}

const RUNE_IDS = ['crit', 'essence', 'ring', 'auto'];
const RUNE_NAMES = { crit: '灵心', essence: '凝髓', ring: '回响', auto: '通明' };
const RUNE_REFINE_COSTS = [12, 20, 32, 50, 80, 130, 210, 340, 560];
const RUNE_REFORGE_MULTIPLIER = 3;
const SLOT_GLYPHS = ['兵', '冠', '袍', '履', '带', '腕', '佩', '环', '符', '偶', '灯', '卷'];
const BATTLE_IDS = ['combo', 'crit', 'stun', 'dodge', 'lifesteal', 'counter'];
const BATTLE_NAMES = { combo: '连击', crit: '暴击', stun: '击晕', dodge: '闪避', lifesteal: '吸血', counter: '反击' };
const numberFormatter = new Intl.NumberFormat('zh-CN');
const BASE_ATTRIBUTES = { attack: 16, hp: 150, defense: 5, agility: 8 };
const REALM_POWER_BONUS = [0, 24, 64, 124, 214, 339, 504, 724, 1044];
const REALM_ATTRIBUTE_BONUS = [
  { attack: 0, hp: 0, defense: 0, agility: 0 },
  { attack: 4, hp: 40, defense: 2, agility: 2 },
  { attack: 10, hp: 100, defense: 5, agility: 5 },
  { attack: 19, hp: 190, defense: 9, agility: 9 },
  { attack: 31, hp: 320, defense: 15, agility: 14 },
  { attack: 47, hp: 500, defense: 23, agility: 20 },
  { attack: 67, hp: 740, defense: 33, agility: 28 },
  { attack: 93, hp: 1060, defense: 46, agility: 38 },
  { attack: 133, hp: 1560, defense: 64, agility: 53 },
];

/** 与 rules.characterAttributes 同口径：器阶每级 +5%，概率保留四位小数，最后逐项封顶。 */
function expectedAttributes(state) {
  const realmBonus = REALM_ATTRIBUTE_BONUS[state.realmLevel ?? 0] ?? REALM_ATTRIBUTE_BONUS[0];
  const totals = {
    attack: BASE_ATTRIBUTES.attack + realmBonus.attack,
    hp: BASE_ATTRIBUTES.hp + realmBonus.hp,
    defense: BASE_ATTRIBUTES.defense + realmBonus.defense,
    agility: BASE_ATTRIBUTES.agility + realmBonus.agility,
    combo: 0, crit: 0, stun: 0, dodge: 0, lifesteal: 0, counter: 0,
  };
  for (let i = 0; i < state.equipped.length; i += 1) {
    const item = state.equipped[i];
    if (!item) continue;
    const mult = 1 + 0.05 * (state.tempers?.[i] ?? 0);
    for (const key of ['attack', 'hp', 'defense', 'agility']) {
      totals[key] += Math.round(item.stats[key] * mult);
    }
    for (const key of BATTLE_IDS) {
      totals[key] += Math.round(item.stats[key] * mult * 10000) / 10000;
    }
  }
  for (const key of BATTLE_IDS) {
    totals[key] = Math.round(Math.min(key === 'combo' ? 0.75 : key === 'crit' ? 0.5 : 0.5, totals[key]) * 10000) / 10000;
  }
  return totals;
}

function formatRate(value) {
  return `${(value * 100).toFixed(1).replace(/\.0+$/, '')}%`;
}

function expectedCritChance(state) {
  let gearBonus = 0;
  let critCount = 0;
  for (const item of state.equipped) {
    if (item && item.rune === 'crit') {
      critCount += 1;
      gearBonus += 0.01 * (item.qualityIndex + 1);
    }
  }
  gearBonus += critCount >= 9 ? 0.03 : critCount >= 6 ? 0.02 : critCount >= 3 ? 0.01 : 0;
  gearBonus = Math.min(0.36, gearBonus);
  const rootBonus = state.rootLevel >= 9 ? 0.06 : 0;
  const attributes = expectedAttributes(state);
  return Math.min(1, 0.18 + rootBonus + gearBonus + attributes.crit);
}

async function waitForGame(page) {
  await page.waitForFunction(
    () => {
      const api = window.__JIANMU;
      return Boolean(api && api.game && api.game.isBooted && api.game.scene.isActive('ChopScene'));
    },
    undefined,
    { timeout: 15000 },
  );
  await page.waitForTimeout(450);
  // 首次打开会弹出「修行手札」；长流程验收先点「开始修行」收起，稍后专项重开手札检查。
  const guideAutoOpened = await page.evaluate(() => {
    const panel = document.getElementById('guide-panel');
    const visible = Boolean(panel && !panel.hidden);
    if (visible) document.getElementById('guide-cta')?.click();
    return visible;
  });
  await page.waitForTimeout(60);
  // 长流程自动验收默认沿用旧版系统：自动选择、四次固定掉宝、不消耗桃露。
  // 新增的“随机掉率 / 桃露次数”专用用例会临时关闭这些测试辅助，按正式玩法验证。
  await page.evaluate(() => {
    const controller = window.__JIANMU?.controller;
    controller?.setAutoResolveDropChoice?.(true);
    controller?.setLegacyDropTiming?.(true);
    controller?.setUnlimitedChopCharges?.(true);
    controller?.setAutoStartTrial?.(true);
  });
  return guideAutoOpened;
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--hide-scrollbars', '--mute-audio'],
});

const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 1600 } });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });

  await page.goto(gameUrl, { waitUntil: 'networkidle' });
  const guideAutoOpened = await waitForGame(page);

  // 固定随机种子：8 次手动叩击不会触发神/圣/道，避免验收中途被全屏演出打断。
  await page.evaluate(() => {
    let state = 19 >>> 0;
    const rand = () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    window.__JIANMU.controller.setRandom(rand);
  });

  check((await page.locator('#power').textContent()) === '12', '初始道行应为 12');
  check((await page.locator('.gear-cell').count()) === 12, '应有 12 个器位');
  check((await page.locator('#drop-log .log-empty').count()) === 1, '初始掉落日志应为空');
  check((await page.locator('#root-name').textContent())?.includes('枯根') === true, '初始建木根脉应为一阶枯根');
  check((await page.locator('#root-cap').textContent())?.includes('凡品') === true, '一阶只应解锁凡品');
  check(await page.locator('#root-upgrade-btn').isDisabled(), '灵髓不足时养根按钮应禁用');
  check((await page.locator('#crit-stat').textContent()) === '18%', '初始暴击率应为 18%');
  check((await gameState(page)).state.tempers?.every((level) => level === 0) === true, '初始十二器器阶应全为 0');
  check((await page.locator('#root-skill').textContent())?.includes('三阶解锁「回环」') === true, '一阶应预告三阶年轮技「回环」');
  const treeStagesReady = await page.evaluate(() =>
    Array.from({ length: 9 }, (_, index) => window.__JIANMU.game.textures.exists(`tree-stage-${index + 1}`)),
  );
  check(treeStagesReady.every(Boolean), '九阶根脉的建木纹理应全部生成');
  check(
    (await page.evaluate(() => window.__JIANMU.game.scene.getScene('ChopScene').treeImage.texture.key)) === 'tree-stage-1',
    '一阶枯根应显示第一棵树',
  );
  await page.screenshot({ path: join(shots, 'm0-01-initial.png') });

  // —— 打磨：首次手札自动弹出并在验收助手中收起；状态提示随当前目标变化 ——
  check(guideAutoOpened === true, '全新浏览器首次打开应自动弹出修行手札');
  check(!(await page.locator('#guide-panel').isVisible()), '点手札「开始修行」后应关闭手札');
  check(((await page.locator('#coach-tip').textContent()) ?? '').includes('点大斧砍树'), '空白新档的底部提示应先教玩家点大斧砍树');
  await page.locator('#guide-btn').click();
  await page.waitForSelector('#guide-panel:not([hidden])', { timeout: 1000 });
  await page.waitForTimeout(260);
  check((await page.locator('.guide-step').count()) === 4, '修行手札应包含四步修行路线');
  check(((await page.locator('#guide-advice').textContent()) ?? '').includes('先点中间的大斧砍树'), '手札的当前建议应针对空白新档给出砍树提示');
  await page.screenshot({ path: join(shots, 'm0-19-guide.png') });
  const beforeGuideSpace = await gameState(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(80);
  check((await gameState(page)).state.chops === beforeGuideSpace.state.chops, '手札打开时按空格不应触发砍树');
  await page.locator('#guide-cta').click();
  await page.waitForTimeout(80);
  check(!(await page.locator('#guide-panel').isVisible()), '手札「开始修行」按钮应关闭面板');
  check((await page.evaluate(() => localStorage.getItem('jianmu-guide-seen-v1'))) === '1', '收起手札后应记录已读，刷新不再打扰');

  // 键盘安全：任何面板打开时空格都不应在背后扣桃露；焦点在按钮上时让空格只激活按钮。
  await page.locator('#attr-btn').click();
  await page.waitForSelector('#character-panel:not([hidden])', { timeout: 1000 });
  const beforeAttrSpace = await gameState(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(90);
  check((await gameState(page)).state.chops === beforeAttrSpace.state.chops, '详细属性面板打开时按空格不应在背后砍树');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(90);
  check(!(await page.locator('#character-panel').isVisible()), 'Esc 应能关闭详细属性面板（键盘出口检查）');
  // 减少动态效果偏好：大卡与遮罩直接显示，不再播入场/闪白动画。
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('#guide-btn').click();
  await page.waitForTimeout(100);
  check((await page.locator('.guide-panel').evaluate((el) => getComputedStyle(el).animationName)) === 'none', '减少动态效果偏好下遮罩/大卡应关闭动画');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(70);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // 两次点击古树 + 六次空格，共 8 次；至少掉 2 件。
  for (let i = 0; i < 2; i += 1) {
    await page.mouse.click(450, 430);
    await page.waitForTimeout(230);
  }
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(230);
  }
  const afterManual = await gameState(page);
  check(afterManual.state.drops >= 2, `8 次叩击至少应掉 2 件，实际 ${afterManual.state.drops}`);
  check(powerOf(afterManual.state) > 12, '掉落后道行应上涨');
  check(Number(await page.locator('#power').textContent()) > 12, '界面道行应同步上涨');
  const equippedAfterManual = afterManual.state.equipped.filter(Boolean);
  check(equippedAfterManual.length > 0 && equippedAfterManual.every((item) => RUNE_IDS.includes(item.rune)), '每件已装备遗物都应带合法器纹');
  check(
    equippedAfterManual.every((item) => item.stats && BATTLE_IDS.every((id) => typeof item.stats[id] === 'number')),
    '每件已装备遗物都应带四维与战斗属性',
  );
  check(
    equippedAfterManual.every((item) => item.stats.attack > 0 && item.stats.hp > 0 && item.stats.defense > 0 && item.stats.agility > 0),
    '遗物的攻击、生命、防御、敏捷都应大于 0',
  );
  check(
    equippedAfterManual.every((item) => BATTLE_IDS.filter((id) => item.stats[id] > 0).length === 2),
    '每件遗物应随机带两项不同的战斗属性',
  );
  const manualAttributes = expectedAttributes(afterManual.state);
  for (const key of ['attack', 'hp', 'defense', 'agility']) {
    check(
      (await page.locator(`#stat-${key}`).textContent()) === numberFormatter.format(manualAttributes[key]),
      `顶部${key}属性应为已装备遗物的合计`,
    );
  }
  for (const key of BATTLE_IDS.filter((id) => id !== 'crit')) {
    check(
      (await page.locator(`#stat-${key}`).textContent()) === formatRate(manualAttributes[key]),
      `顶部${key}战斗属性应等于汇总值`,
    );
  }
  check(
    (await page.locator('#crit-stat').textContent()) === `${Math.round(expectedCritChance(afterManual.state) * 100)}%`,
    '暴击属性应包含已装备器纹与装备暴击的加成',
  );
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(shots, 'm0-02-after-chops.png') });

  // 自动叩木：约 0.6 秒一次，等 2.6 秒至少再掉一件。
  const beforeAuto = await gameState(page);
  await page.locator('#auto-btn').click();
  await page.waitForTimeout(2600);
  await page.locator('#auto-btn').click();
  const afterAuto = await gameState(page);
  check(afterAuto.state.drops > beforeAuto.state.drops, '自动叩木应继续掉落');
  check(afterAuto.state.autoChop === false, '再次点击后自动叩木应关闭');

  // 连点压力：30 次快速输入必须全部记入，不吞输入、不触发随机新录。
  await page.evaluate(() => {
    window.__JIANMU.controller.setRandom(() => 0.42);
  });
  const beforeStress = await gameState(page);
  for (let i = 0; i < 30; i += 1) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(10);
  }
  const afterStress = await gameState(page);
  const stressChops = afterStress.state.chops - beforeStress.state.chops;
  check(stressChops === 30, `30 次快速输入应全部生效，实际 ${stressChops}`);
  const logQualities = await page.locator('#drop-log .log-quality').allTextContents();
  check(logQualities.length > 0 && logQualities.every((text) => text === '凡品'), '根脉一阶期间掉落应全部为凡品');

  // 调试面板 -> 强制道品 -> 全屏「新录」
  await page.locator('#debug-btn').click();
  await page.locator('button[data-force="8"]').click();
  await page.waitForSelector('#reveal:not([hidden])', { timeout: 2500 });
  const revealQuality = (await page.locator('#reveal-quality').textContent()) ?? '';
  check(revealQuality.includes('道'), '强制道品应显示道品新录');
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(shots, 'm0-03-reveal.png') });
  await page.mouse.click(800, 500);
  await page.waitForSelector('#reveal', { state: 'hidden', timeout: 2500 });

  // 关闭调试面板，补给灵髓，验证根脉升阶解锁灵品并更新权重。
  await page.locator('#debug-btn').click();
  await page.evaluate(() => {
    window.__JIANMU.controller.debugGrantEssence(10000);
  });
  await page.waitForSelector('#root-upgrade-btn:not([disabled])', { timeout: 2000 });
  await page.locator('#root-upgrade-btn').click();
  await page.waitForFunction(() => window.__JIANMU.controller.state.rootLevel === 2, undefined, { timeout: 2000 });
  const afterUpgrade = await gameState(page);
  check(afterUpgrade.state.rootLevel === 2, '养根后根脉应升到二阶');
  check((await page.locator('#root-name').textContent())?.includes('萌蘖') === true, '二阶应显示萌蘖');
  check((await page.locator('#root-cap').textContent())?.includes('凡～灵') === true, '二阶应可出凡到灵');
  const rootTitle = (await page.locator('#root-block').getAttribute('title')) ?? '';
  check(rootTitle.includes('凡85%') && rootTitle.includes('灵15%'), '二阶概率应更新为凡85% / 灵15%');
  await page.waitForTimeout(1100);
  check(
    (await page.evaluate(() => window.__JIANMU.game.scene.getScene('ChopScene').treeImage.texture.key)) === 'tree-stage-2',
    '升到二阶后应换成萌蘖的树',
  );

  // 二阶 + 固定随机 0.9：下一件必为灵品（权重 85/15）。
  await page.evaluate(() => {
    window.__JIANMU.controller.setRandom(() => 0.9);
  });
  const currentState = await gameState(page);
  const pressesNeeded = 4 - currentState.state.ringProgress;
  for (let i = 0; i < pressesNeeded; i += 1) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(300);
  const latestQuality = (await page.locator('#drop-log .log-item .log-quality').first().textContent()) ?? '';
  check(latestQuality === '灵品', `二阶固定随机应掉出灵品，实际 ${latestQuality}`);
  await page.screenshot({ path: join(shots, 'm0-04-root-growth.png') });

  // 刷新后应保留进度。
  const beforeReload = await gameState(page);
  check(Boolean(beforeReload.state), '刷新前应有状态');
  await page.reload({ waitUntil: 'networkidle' });
  await waitForGame(page);
  const afterReload = await gameState(page);
  check(powerOf(afterReload.state) === powerOf(beforeReload.state), '刷新后道行应保留');
  check(afterReload.state.drops === beforeReload.state.drops, '刷新后掉落数应保留');
  check(afterReload.state.rootLevel === 2, '刷新后建木根脉阶位应保留');
  check(
    (await page.evaluate(() => window.__JIANMU.game.scene.getScene('ChopScene').treeImage.texture.key)) === 'tree-stage-2',
    '刷新后应恢复二阶树形',
  );

  // —— 年轮技与九阶树形 ——
  const upgradeRoot = async (targetLevel) => {
    await page.waitForSelector('#root-upgrade-btn:not([disabled])', { timeout: 2500 });
    await page.locator('#root-upgrade-btn').click();
    await page.waitForFunction((level) => window.__JIANMU.controller.state.rootLevel === level, targetLevel, { timeout: 2500 });
    await page.waitForTimeout(1100);
  };
  const sceneTreeKey = () => page.evaluate(() => window.__JIANMU.game.scene.getScene('ChopScene').treeImage.texture.key);

  await page.evaluate(() => window.__JIANMU.controller.debugGrantEssence(30000));
  await upgradeRoot(3);
  check((await page.locator('#root-skill').textContent())?.includes('1/3 · 回环') === true, '三阶应显示已悟「回环」');
  check((await sceneTreeKey()) === 'tree-stage-3', '三阶应显示抽枝的树');

  // 三阶「回环」：手动固定不暴击（18% > 0.3 为否），圆满掉落后仍应保留至少 1 点年轮。
  await page.evaluate(() => window.__JIANMU.controller.setRandom(() => 0.3));
  let ringSkillDrop = false;
  let ringSkillState = await gameState(page);
  const dropsBeforeRingSkill = ringSkillState.state.drops;
  for (let i = 0; i < 6 && !ringSkillDrop; i += 1) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(30);
    ringSkillState = await gameState(page);
    ringSkillDrop = ringSkillState.state.drops > dropsBeforeRingSkill;
  }
  check(ringSkillDrop, '三阶应能正常叩出下一件遗物');
  check(ringSkillState.state.ringProgress >= 1, '三阶「回环」掉落后应保留至少 1 点年轮');

  await upgradeRoot(4);
  await upgradeRoot(5);
  await upgradeRoot(6);
  check((await page.locator('#root-skill').textContent())?.includes('2/3 · 凝髓') === true, '六阶应显示已悟「凝髓」');
  check((await sceneTreeKey()) === 'tree-stage-6', '六阶应显示擎天的树');
  await page.screenshot({ path: join(shots, 'm0-05-root-six.png') });

  // 六阶「凝髓」：固定 0.3（不暴击、六阶权重下掉凡品，不会触发新录）。
  // 不管换装还是分解，圆满掉落时灵髓都必须额外 +2。
  await page.evaluate(() => window.__JIANMU.controller.setRandom(() => 0.3));
  const essenceBeforeSkillDrop = (await gameState(page)).state.essence;
  const dropsBeforeEssenceSkill = (await gameState(page)).state.drops;
  for (let i = 0; i < 7; i += 1) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(30);
    if ((await gameState(page)).state.drops > dropsBeforeEssenceSkill) break;
  }
  const afterEssenceSkillDrop = await gameState(page);
  check(afterEssenceSkillDrop.state.drops > dropsBeforeEssenceSkill, '六阶应能叩出下一次遗物');
  check(afterEssenceSkillDrop.state.essence >= essenceBeforeSkillDrop + 2, '六阶「凝髓」每轮应至少额外 +2 灵髓');

  await upgradeRoot(7);
  await upgradeRoot(8);
  await upgradeRoot(9);
  check((await page.locator('#root-skill').textContent())?.includes('3/3 · 天成') === true, '九阶应显示已悟「天成」');
  check((await sceneTreeKey()) === 'tree-stage-9', '九阶应显示合道的树');
  check((await page.locator('#root-upgrade-btn').textContent())?.includes('已圆满') === true, '九阶应显示已圆满');
  await page.screenshot({ path: join(shots, 'm0-06-root-nine.png') });

  // 九阶「天成」：第一次掷骰 0.01 必暴击（基础 18% + 天成 6% + 器纹/装备只高不低），
  // 第二次掷骰 0.99 保证不触发连击；暴击一次 +3 年轮，仍差 1 点到满环。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.state.ringProgress = 0;
    controller.debugGrantEssence(1);
    const rolls = [0.01, 0.99];
    let rollIndex = 0;
    controller.setRandom(() => rolls[Math.min(rollIndex++, rolls.length - 1)]);
  });
  const beforeTiancheng = await gameState(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(50);
  const afterTiancheng = await gameState(page);
  check(afterTiancheng.state.chops === beforeTiancheng.state.chops + 1, '天成测试的叩击应生效');
  check(afterTiancheng.state.ringProgress === 3, `九阶暴击应触发 +3 年轮，实际 ${afterTiancheng.state.ringProgress}`);
  check(afterTiancheng.state.drops === beforeTiancheng.state.drops, '3 点年轮尚不满环，不应掉落');

  // 再刷新一次：九阶根脉、树形与年轮技都从存档恢复。
  await page.reload({ waitUntil: 'networkidle' });
  await waitForGame(page);
  check((await gameState(page)).state.rootLevel === 9, '刷新后九阶根脉应保留');
  check((await sceneTreeKey()) === 'tree-stage-9', '刷新后九阶合道树应保留');
  check((await page.locator('#root-skill').textContent())?.includes('3/3 · 天成') === true, '刷新后年轮技应保留');

  // —— 详细属性面板：顶部只留四维摘要；连击/暴击等六项战斗属性在「属性」面板里 ——
  const beforePanel = await gameState(page);
  const panelAttributes = expectedAttributes(beforePanel.state);
  await page.locator('#attr-btn').click();
  await page.waitForSelector('#character-panel:not([hidden])', { timeout: 1500 });
  await page.waitForTimeout(320);
  check((await page.locator('#sheet-power').textContent()) === numberFormatter.format(powerOf(beforePanel.state)), '详细属性面板应显示当前道行');
  for (const key of ['attack', 'hp', 'defense', 'agility']) {
    const expected = numberFormatter.format(panelAttributes[key]);
    check((await page.locator(`#stat-${key}`).textContent()) === expected, `顶部四维摘要的${key}应等于汇总值`);
    check((await page.locator(`#sheet-${key}`).textContent()) === expected, `详细属性面板的${key}应等于汇总值`);
  }
  for (const key of BATTLE_IDS.filter((id) => id !== 'crit')) {
    check((await page.locator(`#stat-${key}`).textContent()) === formatRate(panelAttributes[key]), `详细属性面板的${key}应等于汇总值`);
  }
  check((await page.locator('#stat-combo').textContent()) === formatRate(panelAttributes.combo), '详细属性面板的连击应等于汇总值');
  check(
    (await page.locator('#crit-stat').textContent()) === `${Math.round(expectedCritChance(beforePanel.state) * 100)}%`,
    '详细属性面板的暴击应等于统一口径的总暴击率',
  );
  const resonanceCounts = { crit: 0, essence: 0, ring: 0, auto: 0 };
  for (const item of beforePanel.state.equipped) if (item) resonanceCounts[item.rune] += 1;
  check((await page.locator('#resonance-grid .resonance-item').count()) === 4, '详细属性面板应显示四条器纹共鸣');
  for (const [runeId, count] of Object.entries(resonanceCounts)) {
    const item = page.locator(`#resonance-grid .resonance-item[data-rune="${runeId}"]`);
    check((await item.locator('.resonance-count').textContent()) === `${count}/12`, `共鸣栏的${runeId}件数应等于已装备数量`);
    const tier = count >= 9 ? 3 : count >= 6 ? 2 : count >= 3 ? 1 : 0;
    check((await item.evaluate((el) => el.classList.contains('is-active'))) === (tier > 0), `共鸣栏应按${runeId}是否达 3 件显示激活`);
  }
  await page.screenshot({ path: join(shots, 'm0-09-character-panel.png') });
  await page.keyboard.press('Escape');
  await page.waitForSelector('#character-panel', { state: 'hidden', timeout: 1000 });
  await page.locator('#attr-cards').click();
  await page.waitForSelector('#character-panel:not([hidden])', { timeout: 1500 });
  await page.locator('#character-close').click();
  await page.waitForSelector('#character-panel', { state: 'hidden', timeout: 1000 });
  check((await page.locator('.quick-tile.is-locked').count()) === 0, '原来的图录占位应由可用的属性入口替代');

  // —— 器纹 / 器匣 / 淬炼 ——
  const beforeGear = await gameState(page);
  let targetSlot = -1;
  let bestPower = -1;
  beforeGear.state.equipped.forEach((item, index) => {
    if (item && item.power > bestPower) {
      bestPower = item.power;
      targetSlot = index;
    }
  });
  check(targetSlot >= 0, '九阶存档里应有可查看的遗物');
  const targetItem = beforeGear.state.equipped[targetSlot];
  check(RUNE_IDS.includes(targetItem.rune), '每件遗物都应带合法器纹');
  check(targetItem.stats && targetItem.stats.attack > 0 && targetItem.stats.hp > 0, '器匣中的遗物应带基础属性');
  check(Math.round(targetItem.power * 1.05) > targetItem.power, '验收用遗物的基础道行应足以体现 +5% 器阶加成');
  await page.evaluate(() => window.__JIANMU.controller.debugGrantEssence(500));
  const beforeTemper = await gameState(page);
  const powerBeforeTemper = powerOf(beforeTemper.state);
  await page.locator('.gear-cell').nth(targetSlot).click();
  await page.waitForSelector('#gear-detail:not([hidden])', { timeout: 1500 });
  await page.waitForTimeout(320);
  check((await page.locator('#detail-name').textContent()) === targetItem.name, '器匣应显示点击的遗物全名');
  check(((await page.locator('#detail-rune-glyph').textContent()) ?? '').length > 0, '器匣应显示器纹字形');
  check(((await page.locator('#detail-rune-desc').textContent()) ?? '').length > 0, '器匣应显示器纹说明');
  const detailPowerBefore = Number(((await page.locator('#detail-power').textContent()) ?? '').replaceAll(',', ''));
  check(detailPowerBefore === targetItem.power, '器阶为 0 时，器匣道行应等于遗物基础道行');
  for (const key of ['attack', 'hp', 'defense', 'agility']) {
    check(
      (await page.locator(`#detail-${key}`).textContent()) === numberFormatter.format(targetItem.stats[key]),
      `器匣应显示遗物的${key}基础属性`,
    );
  }
  const detailBattleText = (await page.locator('#detail-battle').textContent()) ?? '';
  for (const id of BATTLE_IDS.filter((key) => targetItem.stats[key] > 0)) {
    check(
      detailBattleText.includes(`${BATTLE_NAMES[id]} +${formatRate(targetItem.stats[id])}`),
      `器匣应显示遗物的${BATTLE_NAMES[id]}战斗属性`,
    );
  }
  await page.screenshot({ path: join(shots, 'm0-08-gear-detail.png') });
  // 器纹洗炼：固定随机 0 应换成候选里的第一条——最重要的是不重复当前器纹。
  await page.evaluate(() => window.__JIANMU.controller.setRandom(() => 0));
  const beforeRune = await gameState(page);
  const runeRefineCost = RUNE_REFINE_COSTS[targetItem.qualityIndex];
  const expectedRune = RUNE_IDS.filter((id) => id !== targetItem.rune)[0];
  check(runeRefineCost > 0, '器纹洗炼应有品质对应的灵髓花费');
  await page.locator('#detail-rune-btn').click();
  await page.waitForFunction(
    ([slot, oldRune]) => window.__JIANMU.controller.state.equipped[slot]?.rune !== oldRune,
    [targetSlot, targetItem.rune],
    { timeout: 1500 },
  );
  await page.waitForTimeout(150);
  const afterRune = await gameState(page);
  const refinedRune = afterRune.state.equipped[targetSlot].rune;
  check(refinedRune === expectedRune && refinedRune !== targetItem.rune, '洗炼应换到另一条器纹且不重复当前');
  check(afterRune.state.essence === beforeRune.state.essence - runeRefineCost, '洗炼应扣除品质对应的灵髓');
  check(afterRune.state.equipped[targetSlot].power === targetItem.power, '洗炼不改基础道行');
  check(afterRune.state.tempers[targetSlot] === beforeRune.state.tempers[targetSlot], '洗炼不改器阶');
  check((await page.locator('#detail-rune-name').textContent()) === RUNE_NAMES[refinedRune], '器匣应刷新洗炼后的器纹名');
  check(((await page.locator('#detail-rune-desc').textContent()) ?? '').length > 0, '器匣应刷新洗炼后的器纹说明');
  check(
    (await page.locator('#crit-stat').textContent()) === `${Math.round(expectedCritChance(afterRune.state) * 100)}%`,
    '洗炼后暴击显示应与新器纹一致',
  );
  // 定向重铸：点中意的器纹，花费三倍随机洗炼的灵髓，直接换成它。
  const targetedRune = RUNE_IDS.find((id) => id !== refinedRune);
  const reforgeCost = RUNE_REFINE_COSTS[targetItem.qualityIndex] * RUNE_REFORGE_MULTIPLIER;
  check(targetedRune && reforgeCost === runeRefineCost * RUNE_REFORGE_MULTIPLIER, '定向重铸应有三倍花费的候选器纹');
  check((await page.locator('#detail-reforge-cost').textContent()) === numberFormatter.format(reforgeCost), '器匣应显示定向重铸花费');
  await page.locator(`#detail-reforge-options .reforge-chip[data-rune="${targetedRune}"]`).click();
  await page.waitForFunction(
    ([slot, target]) => window.__JIANMU.controller.state.equipped[slot]?.rune === target,
    [targetSlot, targetedRune],
    { timeout: 1500 },
  );
  await page.waitForTimeout(140);
  const afterReforge = await gameState(page);
  check(afterReforge.state.equipped[targetSlot].rune === targetedRune, '定向重铸应直接得到选中的器纹');
  check(afterReforge.state.essence === afterRune.state.essence - reforgeCost, '定向重铸应扣除三倍随机洗炼的灵髓');
  check(powerOf(afterReforge.state) === powerOf(afterRune.state) && afterReforge.state.tempers[targetSlot] === afterRune.state.tempers[targetSlot], '定向重铸不应改道行或器阶');
  check((await page.locator('#detail-rune-name').textContent()) === RUNE_NAMES[targetedRune], '器匣应刷新定向重铸后的器纹名');
  check((await page.locator(`#detail-reforge-options .reforge-chip[data-rune="${targetedRune}"]`).count()) === 0, '定向重铸选项不应再提供当前器纹');
  check((await page.locator(`#detail-reforge-options .reforge-chip[data-rune="${refinedRune}"]`).count()) === 1, '定向重铸选项应包含刚换下来的旧器纹');
  check(
    (await page.locator('#crit-stat').textContent()) === `${Math.round(expectedCritChance(afterReforge.state) * 100)}%`,
    '定向重铸后暴击显示应与新器纹一致',
  );
  await page.locator('#detail-temper-btn').click();
  await page.waitForFunction((slot) => window.__JIANMU.controller.state.tempers?.[slot] === 1, targetSlot, { timeout: 2000 });
  await page.waitForTimeout(150);
  const afterTemper = await gameState(page);
  const expectedPowerGain = Math.round(targetItem.power * 1.05) - targetItem.power;
  check(afterTemper.state.essence === afterReforge.state.essence - 4, '首次淬炼应消耗 4 灵髓');
  check(powerOf(afterTemper.state) === powerBeforeTemper + expectedPowerGain, '淬炼后道行应按 +5% 增加');
  check((await page.locator('#detail-temper-level').textContent()) === '+1', '器匣器阶应刷成 +1');
  check((await page.locator('.gear-cell').nth(targetSlot).locator('.gear-temper').textContent()) === '+1', '器格角标应显示 +1');
  check(
    (await page.locator('#detail-attack').textContent()) === numberFormatter.format(Math.round(targetItem.stats.attack * 1.05)),
    '器匣攻击应随器阶 +5% 刷新',
  );
  check(
    (await page.locator('#stat-attack').textContent()) === numberFormatter.format(expectedAttributes(afterTemper.state).attack),
    '顶部攻击合计应随淬炼刷新',
  );
  // 护纹：锁定后自动换装不替换；同时收起洗炼/重铸入口，避免误改。解锁可再锁。
  const beforeLock = await gameState(page);
  await page.locator('#detail-lock-btn').click();
  await page.waitForFunction((slot) => window.__JIANMU.controller.state.equipped[slot]?.locked === true, targetSlot, { timeout: 1500 });
  await page.waitForTimeout(120);
  const afterLock = await gameState(page);
  check(afterLock.state.equipped[targetSlot].locked === true, '护纹后遗物应被标记为锁定');
  check(afterLock.state.essence === beforeLock.state.essence && powerOf(afterLock.state) === powerOf(beforeLock.state), '护纹开关不应消耗灵髓或改道行');
  check((await page.locator('#detail-lock-btn').textContent()) === '已护纹', '护纹按钮应显示已护纹');
  check((await page.locator('#detail-lock-btn').getAttribute('aria-pressed')) === 'true', '护纹按钮应更新 aria-pressed');
  check(await page.locator('#detail-rune-btn').isDisabled(), '已护纹时随机洗炼按钮应禁用');
  check((await page.locator('#detail-reforge-options .reforge-chip:enabled').count()) === 0, '已护纹时定向重铸选项应禁用');
  check((await page.locator('.gear-cell').nth(targetSlot).locator('.gear-lock').textContent()) === '护', '护纹器格应显示护字标记');
  await page.locator('#detail-lock-btn').click();
  await page.waitForFunction((slot) => window.__JIANMU.controller.state.equipped[slot]?.locked === false, targetSlot, { timeout: 1500 });
  await page.waitForTimeout(100);
  check((await page.locator('#detail-lock-btn').textContent()) === '护纹', '解锁后护纹按钮应显示护纹');
  check(await page.locator('#detail-rune-btn').isEnabled(), '解锁后随机洗炼按钮应恢复可用');
  check((await page.locator('#detail-reforge-options .reforge-chip:enabled').count()) === 3, '解锁后定向重铸三条选项应恢复可用');
  await page.locator('#detail-lock-btn').click();
  await page.waitForFunction((slot) => window.__JIANMU.controller.state.equipped[slot]?.locked === true, targetSlot, { timeout: 1500 });
  await page.waitForTimeout(100);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#gear-detail', { state: 'hidden', timeout: 1000 });

  // 刷新后器阶、道行、属性与 v6 存档都保留。
  const beforeGearReload = await gameState(page);
  await page.reload({ waitUntil: 'networkidle' });
  await waitForGame(page);
  const afterGearReload = await gameState(page);
  check(afterGearReload.state.tempers?.[targetSlot] === 1, '刷新后器阶应保留');
  check(afterGearReload.state.equipped[targetSlot]?.rune === targetedRune, '刷新后重铸后的器纹应保留');
  check(afterGearReload.state.equipped[targetSlot]?.locked === true, '刷新后护纹锁定应保留');
  check(afterGearReload.state.essence === beforeGearReload.state.essence, '刷新后洗炼花费后的灵髓应保留');
  check(powerOf(afterGearReload.state) === powerOf(beforeGearReload.state), '刷新后道行（含器阶加成）应保留');
  check(afterGearReload.state.rootLevel === 9, '淬炼刷新后根脉仍为九阶');
  check(afterGearReload.localStorage !== null, '存档应写入 jianmu-save-v6');
  check(
    (await page.locator('#stat-attack').textContent()) === numberFormatter.format(expectedAttributes(afterGearReload.state).attack),
    '刷新后顶部攻击仍等于含器阶的有效合计',
  );

  // 护纹真正挡住自动换装：用固定随机在同一槽位丢一件更强道品，应散为灵髓并弹出新录，但不能换走锁定件。
  const beforeLockedDrop = await gameState(page);
  const lockedItemBeforeDrop = beforeLockedDrop.state.equipped[targetSlot];
  const lockedSlotRoll = (targetSlot + 0.5) / 12;
  await page.evaluate((slotRoll) => {
    const controller = window.__JIANMU.controller;
    const rolls = [slotRoll, 0.95, 0.95];
    let index = 0;
    controller.setRandom(() => rolls[Math.min(index++, rolls.length - 1)]);
    controller.forceDrop(8);
  }, lockedSlotRoll);
  await page.waitForSelector('#reveal:not([hidden])', { timeout: 2500 });
  const afterLockedDrop = await gameState(page);
  check(afterLockedDrop.state.equipped[targetSlot]?.id === lockedItemBeforeDrop.id, '护纹锁定期间更高道行的道品不应替换该遗物');
  check(afterLockedDrop.state.equipped[targetSlot]?.locked === true, '挡下道品后锁定标记应保留');
  check(afterLockedDrop.state.essence > beforeLockedDrop.state.essence, '被护纹挡下的道品应分解为灵髓');
  await page.waitForTimeout(250);
  await page.mouse.click(800, 500);
  await page.waitForSelector('#reveal', { state: 'hidden', timeout: 2500 });

  // 连击：第一次掷骰 0.99（不暴击），第二次极小（必连击）→ 基础 +1 与连击 +1 共 2 点年轮，不满环。
  const comboChance = expectedAttributes(afterGearReload.state).combo;
  check(comboChance > 0, '九阶验收存档应带有连击战斗属性');
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.state.ringProgress = 0;
    controller.debugGrantEssence(1);
    const rolls = [0.99, 0.000001];
    let rollIndex = 0;
    controller.setRandom(() => rolls[Math.min(rollIndex++, rolls.length - 1)]);
  });
  const beforeCombo = await gameState(page);
  await page.keyboard.press('Space');
  await page.waitForTimeout(80);
  const afterCombo = await gameState(page);
  check(afterCombo.state.chops === beforeCombo.state.chops + 1, '连击验收的叩击应生效');
  check(
    afterCombo.state.ringProgress === 2 && afterCombo.state.drops === beforeCombo.state.drops,
    `触发连击应额外 +1 年轮（期望 2，实际 ${afterCombo.state.ringProgress}）`,
  );

  // —— 祟试：第一层可被当前练度一击拿下；首胜发灵髓、推进层数，再进第二层并跳过演出 ——
  await page.evaluate(() => window.__JIANMU.controller.setRandom(() => 0.5));
  const beforeTrial = await gameState(page);
  check(beforeTrial.state.towerCleared === 0, '祟试应从第一层开始');
  await page.locator('#trial-btn').click();
  await page.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  check((await page.locator('#trial-player-name').textContent()) === '灵猿小妖', '祟试应显示灵猿小妖');
  check((await page.locator('#trial-player-glyph').textContent()) === '灵', '祟试应显示玩家字形');
  check((await page.locator('#trial-player-hp-max').textContent()) !== '0', '祟试应显示玩家气血');
  const firstTrialAttack = Number(((await page.locator('#trial-player-atk').textContent()) ?? '0').replace(/,/g, ''));
  check((await page.locator('#trial-floor-label').textContent())?.includes('第 1 层 / 共 10 层') === true, '祟试第一层标题应为第 1 层 / 共 10 层');
  check((await page.locator('#trial-enemy-name').textContent()) === '窃叶魇', '第一层敌人应为窃叶魇');
  const duringTrial = await gameState(page);
  check(duringTrial.state.towerCleared === 1, '第一层首胜后 towerCleared 应变为 1');
  check(duringTrial.state.essence === beforeTrial.state.essence + 30, '第一层首胜应发 30 灵髓');
  await page.waitForSelector('#trial-result:not([hidden])', { timeout: 4000 });
  check((await page.locator('#trial-result-seal').textContent()) === '胜', '第一层应胜利');
  check((await page.locator('#trial-result-reward').textContent())?.includes('灵髓 +30') === true, '胜利结果应显示首胜灵髓 +30');
  check(await page.locator('#trial-next').isVisible(), '首胜后应出现「下一层」');
  await page.waitForTimeout(320);
  await page.screenshot({ path: join(shots, 'm0-10-trial.png') });

  await page.locator('#trial-next').click();
  await page.waitForSelector('#trial-boon-overlay:not([hidden])', { timeout: 1200 });
  check((await page.locator('#trial-boon-options .trial-boon-option').count()) === 3, '层间择签应呈现三张吉签');
  await page.waitForTimeout(180);
  await page.screenshot({ path: join(shots, 'm0-15-trial-boons.png') });
  await page.locator('#trial-boon-options [data-boon="edge"]').click();
  await page.waitForFunction(
    () => document.querySelector('#trial-floor-label')?.textContent?.includes('第 2 层 / 共 10 层') === true,
    undefined,
    { timeout: 1500 },
  );
  check(((await page.locator('#trial-boons').innerText()) ?? '').includes('破锋签'), '第二层应显示已选的破锋签');
  const boostedTrialAttack = Number(((await page.locator('#trial-player-atk').textContent()) ?? '0').replace(/,/g, ''));
  check(boostedTrialAttack > firstTrialAttack, '破锋签应使本次祟试的玩家攻击高于第一层');
  check((await page.locator('#trial-enemy-name').textContent()) === '衔环鸦', '第二层敌人应为衔环鸦');
  await page.locator('#trial-skip').click();
  await page.waitForSelector('#trial-result:not([hidden])', { timeout: 1500 });
  const afterTrial = await gameState(page);
  check(afterTrial.state.towerCleared === 2, '第二层首胜后 towerCleared 应为 2');
  check(afterTrial.state.essence === beforeTrial.state.essence + 30 + 60, '第二层首胜应再发 60 灵髓');
  check((await page.locator('#trial-result-reward').textContent())?.includes('灵髓 +60') === true, '第二层结果应显示首胜灵髓 +60');
  // 第三层故意不跳过：苔衣魈会还手，演出要能连续播完多次攻击、扣血与日志。
  await page.locator('#trial-next').click();
  await page.waitForSelector('#trial-boon-overlay:not([hidden])', { timeout: 1200 });
  await page.locator('#trial-boon-options [data-boon="guard"]').click();
  await page.waitForFunction(
    () => document.querySelector('#trial-floor-label')?.textContent?.includes('第 3 层 / 共 10 层') === true,
    undefined,
    { timeout: 1500 },
  );
  await page.waitForSelector('#trial-result:not([hidden])', { timeout: 4500 });
  const playedTrial = await gameState(page);
  check(playedTrial.state.towerCleared === 3, '完整播放第三层后 towerCleared 应为 3');
  check(playedTrial.state.essence === beforeTrial.state.essence + 30 + 60 + 110, '第三层首胜应再发 110 灵髓');
  check((await page.locator('#trial-result-reward').textContent())?.includes('灵髓 +110') === true, '第三层结果应显示首胜灵髓 +110');
  const playedLogLines = await page.locator('#trial-log .trial-log-line').allTextContents();
  check(playedLogLines.length >= 1 && playedLogLines.length <= 3 && playedLogLines.some((line) => line.includes('苔衣魈')), '连续演出应在日志里留下战报（最多三行，带吉签后回合数可变）');
  check(((await page.locator('#trial-boons').innerText()) ?? '').includes('镇岳签'), '第三层应继续显示叠加的吉签');
  await page.screenshot({ path: join(shots, 'm0-10-trial.png') });
  await page.locator('#trial-done').click();
  await page.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });
  check((await page.locator('#trial-tile-state').textContent()) === '第4层', '关闭祟试后快捷格应显示下一层');
  await page.reload({ waitUntil: 'networkidle' });
  await waitForGame(page);
  const afterTrialReload = await gameState(page);
  check(afterTrialReload.state.towerCleared === 3, '刷新后祟试层数应保留');
  check((await page.locator('#trial-tile-state').textContent()) === '第4层', '刷新后祟试快捷格应恢复第4层');

  // —— 寻道式掉落选择：砍出装备后停在对比面板，玩家决定“分解”还是“替换” ——
  const choiceSlot = afterTrialReload.state.equipped.findIndex((item) => !item)
    >= 0
    ? afterTrialReload.state.equipped.findIndex((item) => !item)
    : afterTrialReload.state.equipped.findIndex((item, index) => item && index !== targetSlot && !item.locked);
  check(choiceSlot >= 0, '掉落选择验收应有一个可用器位');
  const choiceSlotRoll = (choiceSlot + 0.5) / 12;
  await page.evaluate(({ slotRoll }) => {
    const controller = window.__JIANMU.controller;
    controller.setAutoResolveDropChoice(false);
    controller.state.autoChop = false;
    controller.state.ringProgress = 3;
    const rolls = [0.5, 0.5, 0.5, slotRoll];
    let index = 0;
    controller.setRandom(() => rolls[Math.min(index++, rolls.length - 1)] ?? 0.5);
  }, { slotRoll: choiceSlotRoll });
  const beforeChoice = await gameState(page);
  await page.locator('#chop-btn').click();
  await page.waitForSelector('#drop-choice:not([hidden])', { timeout: 2000 });
  await page.waitForTimeout(320);
  const atChoice = await gameState(page);
  check(atChoice.state.chops === beforeChoice.state.chops + 1, '砍出待选遗物应计一次叩击');
  check(atChoice.state.drops === beforeChoice.state.drops, '待选择的掉落不应提前计入已得');
  check(atChoice.state.equipped[choiceSlot]?.id === beforeChoice.state.equipped[choiceSlot]?.id, '待选择时不应提前换装');
  check(atChoice.state.ringProgress === 1, '三阶回环下本次圆满应保留 1 点年轮');
  const pendingChoiceName = (await page.locator('#drop-choice-name').textContent()) ?? '';
  check(pendingChoiceName.length > 0 && (await page.locator('#drop-choice-glyph').textContent()) === SLOT_GLYPHS[choiceSlot], '对比面板应显示候选遗物名称与器位字形');
  check((await page.locator('#drop-choice-stats .choice-stat').count()) === 4, '对比面板应显示攻击/生命/防御/敏捷四维');
  check((await page.locator('#drop-choice-equip').isVisible()) && (await page.locator('#drop-choice-dismantle').isVisible()), '对比面板应有替换与分解两个按钮');
  check(((await page.locator('#drop-choice-delta').textContent()) ?? '').includes('道行'), '对比面板应显示道行变化');
  check(((await page.locator('#drop-choice-rune').textContent()) ?? '').includes('器纹'), '对比面板应显示候选器纹');
  await page.screenshot({ path: join(shots, 'm0-11-drop-choice.png') });
  const chopsAtChoice = (await gameState(page)).state.chops;
  await page.evaluate(() => window.__JIANMU.controller.chop('manual'));
  check((await gameState(page)).state.chops === chopsAtChoice, '待选择期间继续砍树应被拦下');
  const dismantleLabel = (await page.locator('#drop-choice-essence').textContent()) ?? '';
  const dismantleAmount = Number(dismantleLabel.replace(/[^0-9]/g, ''));
  check(dismantleAmount > 0, '分解按钮应显示可得灵髓');
  await page.locator('#drop-choice-dismantle').click();
  await page.waitForSelector('#drop-choice', { state: 'hidden', timeout: 1500 });
  await page.waitForTimeout(200);
  const afterDismantle = await gameState(page);
  check(afterDismantle.state.equipped[choiceSlot]?.id === atChoice.state.equipped[choiceSlot]?.id, '选择分解后不应改换器位');
  check(afterDismantle.state.drops === atChoice.state.drops + 1 && afterDismantle.state.essence === atChoice.state.essence + dismantleAmount, '选择分解应增加已得并只增加对应灵髓');
  check(((await page.locator('#drop-log .log-item').first().textContent()) ?? '').includes(pendingChoiceName), '分解后最近所得应记录刚选择的遗物');

  // 第二次：选“替换”，应实际换上候选并刷新道行。
  await page.evaluate(({ slotRoll }) => {
    const controller = window.__JIANMU.controller;
    controller.state.ringProgress = 3;
    const rolls = [0.5, 0.5, 0.5, slotRoll, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
    let index = 0;
    controller.setRandom(() => rolls[Math.min(index++, rolls.length - 1)] ?? 0.5);
  }, { slotRoll: choiceSlotRoll });
  const beforeEquipChoice = await gameState(page);
  await page.locator('#chop-btn').click();
  await page.waitForSelector('#drop-choice:not([hidden])', { timeout: 2000 });
  await page.waitForTimeout(220);
  check(await page.locator('#drop-choice-equip').isEnabled(), '未护纹的空器位应可替换');
  const equipChoiceName = (await page.locator('#drop-choice-name').textContent()) ?? '';
  const deltaAtEquip = (await page.locator('#drop-choice-delta').textContent()) ?? '';
  const expectedEquipDelta = Number(deltaAtEquip.replace(/[^0-9-]/g, ''));
  await page.locator('#drop-choice-equip').click();
  await page.waitForSelector('#drop-choice', { state: 'hidden', timeout: 1500 });
  await page.waitForTimeout(220);
  const afterEquipChoice = await gameState(page);
  check(afterEquipChoice.state.equipped[choiceSlot]?.name === equipChoiceName, '选择替换后候选遗物应进入对应器位');
  check(afterEquipChoice.state.drops === beforeEquipChoice.state.drops + 1, '替换也应增加一次已得');
  check(powerOf(afterEquipChoice.state) === powerOf(beforeEquipChoice.state) + expectedEquipDelta, '替换后的道行应按面板显示的增量变化');
  check(((await page.locator('#drop-log .log-item').first().textContent()) ?? '').includes(equipChoiceName), '替换后最近所得应记录新遗物');
  check((await page.locator('.gear-cell').nth(choiceSlot).getAttribute('class'))?.includes('filled') === true, '替换后对应器格应亮起');
  await page.evaluate(() => window.__JIANMU.controller.setAutoResolveDropChoice(true));

  // —— 正式玩法：年轮只提高掉宝概率，满 4 点也并非必掉 ——
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.setAutoResolveDropChoice(true);
    controller.setLegacyDropTiming(false);
    controller.setUnlimitedChopCharges(false);
    controller.state.autoChop = false;
    controller.state.ringProgress = 0;
    controller.setRandom(() => 0.99);
    controller.debugSetChopCharges(8);
  });
  await page.waitForTimeout(140);
  const beforeRandomMode = await gameState(page);
  check(beforeRandomMode.state.chopCharges === 8 && beforeRandomMode.state.ringProgress === 0, '随机掉率用例应从 8 次桃露、0 年轮开始');
  check((await page.locator('#ring-chance').textContent()) === '掉率 14%', '0 年轮时下一刀保底掉率应显示 14%');
  check(((await page.locator('#ring-row').getAttribute('title')) ?? '').includes('并非必掉'), '年轮悬停提示应说明 4 点并非必掉');
  for (let i = 0; i < 4; i += 1) {
    await page.locator('#chop-btn').click();
    await page.waitForTimeout(75);
  }
  await page.waitForTimeout(120);
  const afterRandomMisses = await gameState(page);
  check(afterRandomMisses.state.drops === beforeRandomMode.state.drops, '年轮已到 4 点但随机值 0.99 未命中掉率，不应掉落');
  check(afterRandomMisses.state.ringProgress === 4, `连续随机未掉时年轮应累积到 4 点，实际 ${afterRandomMisses.state.ringProgress}`);
  check(afterRandomMisses.state.chops === beforeRandomMode.state.chops + 4, '四次随机未掉落也应计四次砍树');
  check(afterRandomMisses.state.chopCharges === 4, '每次砍树应消耗 1 次桃露（8→4）');
  check((await page.locator('#ring-chance').textContent()) === '掉率 36%', '4 点年轮时下一刀掉率应显示 36%');
  check((await page.locator('#ring-pips i.active').count()) === 4, '年轮四格应全部点亮');
  check((await page.locator('#chop-charges').textContent()) === '4', '桃露库存应同步到顶部胶囊');
  check((await page.locator('#chop-btn .chop-hint').textContent()) === '余 4 次', '大斧下方应显示剩余砍树次数');

  // 同样的 4 点年轮，换一个随机值 0.35 命中 36% 掉率才真正掉落；并非固定四刀。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const firstRolls = [0.99, 0.99, 0.35, 0.01];
    let index = 0;
    controller.setRandom(() => firstRolls[index++] ?? 0.99);
  });
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(260);
  const afterRandomHit = await gameState(page);
  check(afterRandomHit.state.drops === afterRandomMisses.state.drops + 1, '4 点年轮、随机值 0.35 命中 36% 掉率，应掉 1 件');
  check(afterRandomHit.state.chopCharges === 3 && afterRandomHit.state.chops === afterRandomMisses.state.chops + 1, '掉宝这一刀仍应扣 1 次桃露');
  const expectedRingAfterRandomDrop = afterRandomHit.state.rootLevel >= 3 ? 1 : 0;
  check(afterRandomHit.state.ringProgress === expectedRingAfterRandomDrop, `随机掉落后年轮应归零（三阶回环保留 1 点），实际 ${afterRandomHit.state.ringProgress}`);
  check((await page.locator('#chop-charges').textContent()) === '3', '掉落后面板桃露应为 3');

  // —— 桃露耗尽：不再能砍；自动恢复、晨露、灵髓兑换都能补充 ——
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.state.ringProgress = 0;
    controller.setRandom(() => 0.99);
    controller.debugSetChopCharges(2);
  });
  await page.waitForTimeout(100);
  const beforeLastCharges = await gameState(page);
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(70);
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(180);
  const afterLastCharges = await gameState(page);
  check(afterLastCharges.state.chopCharges === 0 && afterLastCharges.state.chops === beforeLastCharges.state.chops + 2, '两次桃露应各支持一次砍树');
  check((await page.locator('#chop-charges').textContent()) === '0', '桃露耗尽时顶部胶囊应显示 0');
  check(((await page.locator('#charges-btn').getAttribute('class')) ?? '').includes('is-empty'), '桃露耗尽时顶部桃露胶囊应进入空态');
  check(((await page.locator('#chop-btn').getAttribute('class')) ?? '').includes('is-empty'), '桃露耗尽时大斧按钮应进入空态');
  check((await page.locator('#chop-btn .chop-hint').textContent()) === '桃露不足', '桃露耗尽时大斧下方应提示桃露不足');
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(160);
  const afterBlockedChop = await gameState(page);
  check(afterBlockedChop.state.chops === afterLastCharges.state.chops && afterBlockedChop.state.chopCharges === 0, '桃露为 0 时继续点击不应增加砍树次数或消耗');
  check((await page.locator('#hud-toast').isVisible()) && (((await page.locator('#hud-toast').textContent()) ?? '').includes('桃露不足')), '桃露不足时应弹出获取途径提示');

  // 自然回气：把记账时间拨回 181 秒，等待一次每秒结算的 tick；应恢复 1 次。
  const regenBaseNow = Date.now();
  await page.evaluate((now) => {
    const controller = window.__JIANMU.controller;
    controller.state.chopChargeAt = now - 181000;
    controller.saveNow();
  }, regenBaseNow);
  await page.waitForTimeout(1400);
  const afterRegenTick = await gameState(page);
  check(afterRegenTick.state.chopCharges >= 1, `桃露应在 3 分钟后自然回气，实际 ${afterRegenTick.state.chopCharges}`);
  check((await page.locator('#chop-charges').textContent()) === String(afterRegenTick.state.chopCharges), '自然回气后顶部桃露数应同步');
  check(!((await page.locator('#chop-btn').getAttribute('class')) ?? '').includes('is-empty'), '自然回气后大斧按钮应解除空态');

  // 晨露、打坐凝露与面板倒计时。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.state.ringProgress = 0;
    controller.debugSetChopCharges(5);
    controller.debugGrantEssence(100);
  });
  await page.locator('#charges-btn').click();
  await page.waitForTimeout(260);
  check(await page.locator('#charge-panel').isVisible(), '点击顶部桃露胶囊应打开桃露面板');
  check((await page.locator('#charge-panel-count').textContent()) === '5', '桃露面板应显示当前 5 次');
  check(/下一滴桃露 \d{2}:\d{2} 后/.test((await page.locator('#charge-panel-timer').textContent()) ?? ''), '桃露面板应显示下一滴的回气倒计时');
  check((await page.locator('#daily-dew-btn').textContent()) === '领取 +10', '未领今日晨露时应显示领取 +10');
  await page.screenshot({ path: join(shots, 'm0-12-charge-panel.png') });
  const beforeDew = await gameState(page);
  await page.locator('#daily-dew-btn').click();
  await page.waitForTimeout(220);
  const afterDew = await gameState(page);
  check(afterDew.state.chopCharges === 15 && afterDew.state.essence === beforeDew.state.essence, '每日晨露应 +10 次且不扣灵髓');
  check(/^\d{4}-\d{2}-\d{2}$/.test(afterDew.state.dailyDewDate), '领取晨露后应记录当天本地日期');
  check((await page.locator('#daily-dew-btn').isDisabled()) && (await page.locator('#daily-dew-btn').textContent()) === '今日已领', '当天已领后晨露按钮应禁用');
  check(((await page.locator('#hud-toast').textContent()) ?? '').includes('晨露'), '领取晨露应有奖励提示');
  check((await page.locator('#charge-panel-count').textContent()) === '15', '领取晨露后桃露面板应即时刷新为 15');
  const beforeChargeExchange = await gameState(page);
  check(await page.locator('#buy-charge-btn').isEnabled(), '灵髓足够且未满 30 时打坐凝露应可点');
  await page.locator('#buy-charge-btn').click();
  await page.waitForTimeout(220);
  const afterChargeExchange = await gameState(page);
  check(afterChargeExchange.state.chopCharges === beforeChargeExchange.state.chopCharges + 3 && afterChargeExchange.state.essence === beforeChargeExchange.state.essence - 24, '打坐凝露应扣 24 灵髓换 3 次砍树机会');
  check((await page.locator('#charge-panel-count').textContent()) === String(afterChargeExchange.state.chopCharges), '兑换后桃露面板数量应刷新');
  check((await page.locator('#buy-charge-btn').textContent()) === '纳灵 +3', '兑换后按钮应恢复「纳灵 +3」');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(140);
  check(!(await page.locator('#charge-panel').isVisible()), 'Esc 应关闭桃露面板');

  // 养根晋阶附赠桃露 +3；祟试首通每层附赠 +3。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.state.rootLevel = 2;
    controller.debugGrantEssence(100000);
  });
  const beforeChargeUpgrade = await gameState(page);
  check(await page.locator('#root-upgrade-btn').isEnabled(), '灵髓足够时应可养根，检查晋阶附赠桃露');
  await page.locator('#root-upgrade-btn').click();
  await page.waitForTimeout(240);
  const afterChargeUpgrade = await gameState(page);
  check(afterChargeUpgrade.state.rootLevel === beforeChargeUpgrade.state.rootLevel + 1, '养根应晋一阶');
  check(afterChargeUpgrade.state.chopCharges === beforeChargeUpgrade.state.chopCharges + 3, '养根晋阶应附赠 3 次砍树机会');
  check(((await page.locator('#hud-toast').textContent()) ?? '').includes('养根晋阶 · 砍树次数 +3'), '养根晋阶时应提示桃露 +3');
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.setRandom(() => 0.5);
    controller.state.towerCleared = 0;
    controller.debugSetChopCharges(5);
  });
  const beforeChargeTrial = await gameState(page);
  await page.locator('#trial-btn').click();
  await page.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  const duringChargeTrial = await gameState(page);
  check(duringChargeTrial.state.towerCleared === 1, '桃露用例的祟试首层应胜利并推进层数');
  check(duringChargeTrial.state.chopCharges === 8, '祟试首通应附赠 3 次砍树机会');
  await page.locator('#trial-skip').click();
  await page.waitForSelector('#trial-result:not([hidden])', { timeout: 1500 });
  check(((await page.locator('#trial-result-reward').textContent()) ?? '').includes('砍树次数 +3'), '祟试首通结果应显示砍树次数 +3');
  await page.locator('#trial-done').click();
  await page.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });

  // —— 每日修行：真实行为推进日课，领取桃露 / 灵髓；跨日由每秒 tick 清零 ——
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.setRandom(() => 0.99);
    controller.setAutoResolveDropChoice(true);
    controller.debugSetDaily({
      dailyDate: '2000-01-01',
      dailyChops: 0,
      dailyLootActions: 0,
      dailyUpgrades: 0,
      dailyTrialWins: 0,
      dailyClaimedMask: 0,
    });
    controller.debugSetChopCharges(10);
  });
  await page.waitForTimeout(1300);
  const afterDailyRollover = await gameState(page);
  check(afterDailyRollover.state.dailyDate !== '2000-01-01' && /^\d{4}-\d{2}-\d{2}$/.test(afterDailyRollover.state.dailyDate), '跨日后每秒 tick 应把日课日期切回本地今天');
  check(afterDailyRollover.state.dailyChops === 0 && afterDailyRollover.state.dailyLootActions === 0 && afterDailyRollover.state.dailyUpgrades === 0 && afterDailyRollover.state.dailyTrialWins === 0 && afterDailyRollover.state.dailyClaimedMask === 0, '跨日后日课计数与领取标记应清零');
  check((await page.locator('#daily-badge').textContent()) === '0/4', '顶部修行条应显示已领 0/4');
  check(((await page.locator('#daily-summary').textContent()) ?? '').includes('已完成 0/4'), '顶部修行条应显示今日完成进度');
  await page.locator('#daily-btn').click();
  await page.waitForTimeout(200);
  check(await page.locator('#daily-panel').isVisible(), '点击顶部修行条应打开今日日课面板');
  check((await page.locator('.daily-task').count()) === 4, '今日日课应有四项');
  check((await page.locator('.daily-claim[data-task="0"]').isDisabled()) && (await page.locator('.daily-claim[data-task="0"]').textContent()) === '未完成', '未完成的日课领取按钮应禁用');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  check(!(await page.locator('#daily-panel').isVisible()), 'Esc 应关闭今日日课面板');

  // 真实砍 5 刀：只累积 dailyChops，不直接发奖。
  for (let i = 0; i < 5; i += 1) {
    await page.locator('#chop-btn').click();
    await page.waitForTimeout(75);
  }
  const afterDailyChops = await gameState(page);
  check(afterDailyChops.state.dailyChops === 5 && afterDailyChops.state.dailyClaimedMask === 0, '砍 5 次应只推进日课进度，奖励须手动领取');
  check(((await page.locator('#daily-summary').textContent()) ?? '').includes('已完成 1/4'), '砍树日课完成后顶部应显示已完成 1/4');

  // 两次真实随机掉宝（并自动结算）推进「择器」到 2/2；品质随机值取 0.01，走凡品，不触发新录。
  for (let i = 0; i < 2; i += 1) {
    await page.evaluate(() => {
      const controller = window.__JIANMU.controller;
      const rolls = [0.99, 0.99, 0.01, 0.01];
      let index = 0;
      controller.setRandom(() => rolls[index++] ?? 0.99);
    });
    await page.locator('#chop-btn').click();
    await page.waitForTimeout(240);
  }
  const afterDailyLoot = await gameState(page);
  check(afterDailyLoot.state.dailyLootActions === 2, `两次真实掉落结算应把择器推进到 2/2，实际 ${afterDailyLoot.state.dailyLootActions}`);
  check(afterDailyLoot.state.drops === afterDailyChops.state.drops + 2, '两次随机命中应新增两件遗物');

  // 真实淬炼一次推进「精进」；桃露另有祟试首通 +3。
  const temperSlotForDaily = await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const slot = controller.state.equipped.findIndex((item, index) => item && controller.state.tempers[index] < 10);
    if (slot >= 0) window.__JIANMU.bus.emit('ui:temper-slot', slot);
    return slot;
  });
  await page.waitForTimeout(160);
  const afterDailyUpgrade = await gameState(page);
  check(temperSlotForDaily >= 0 && afterDailyUpgrade.state.dailyUpgrades === 1, '成功淬炼一次应把精进推进到 1/1');
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.setRandom(() => 0.5);
    controller.state.towerCleared = 0;
    controller.debugSetChopCharges(10);
  });
  await page.locator('#trial-btn').click();
  await page.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  const afterDailyTrialStart = await gameState(page);
  check(afterDailyTrialStart.state.dailyTrialWins === 1 && afterDailyTrialStart.state.chopCharges === 13, '祟试胜利应把试炼推进到 1/1 并触发首通桃露 +3');
  await page.locator('#trial-skip').click();
  await page.waitForSelector('#trial-result:not([hidden])', { timeout: 1500 });
  await page.locator('#trial-done').click();
  await page.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });
  check(((await page.locator('#daily-summary').textContent()) ?? '').includes('已完成 4/4'), '四种真实行为完成后顶部应显示已完成 4/4');
  check((await page.locator('#daily-badge').textContent()) === '0/4', '未领奖励前顶部已领计数应仍为 0/4');
  check(((await page.locator('#coach-tip').textContent()) ?? '').includes('今日日课有奖可领'), '有未领日课奖励时底部提示应引导点顶部「修行」');

  await page.locator('#daily-btn').click();
  await page.waitForTimeout(240);
  check(await page.locator('#daily-panel').isVisible(), '应能打开完成四项后的今日日课面板');
  check((await page.locator('.daily-task.is-complete').count()) === 4, '四项日课都应进入完成态');
  check((await page.locator('.daily-claim:not(:disabled)').count()) === 4, '四项完成且未领时四个领取按钮都应可用');
  await page.screenshot({ path: join(shots, 'm0-13-daily-panel.png') });
  const dailyRewards = [[2, 8], [1, 15], [1, 20], [3, 20]];
  for (let i = 0; i < 4; i += 1) {
    const beforeDailyClaim = await gameState(page);
    await page.locator(`.daily-claim[data-task="${i}"]`).click();
    await page.waitForTimeout(160);
    const afterDailyClaim = await gameState(page);
    check((afterDailyClaim.state.dailyClaimedMask & (1 << i)) !== 0, `领取第 ${i} 项日课后应置位领取标记`);
    check(afterDailyClaim.state.chopCharges === beforeDailyClaim.state.chopCharges + dailyRewards[i][0], `第 ${i} 项日课应发对应桃露奖励`);
    check(afterDailyClaim.state.essence === beforeDailyClaim.state.essence + dailyRewards[i][1], `第 ${i} 项日课应发对应灵髓奖励`);
    check((await page.locator(`.daily-claim[data-task="${i}"]`).isDisabled()) && (await page.locator(`.daily-claim[data-task="${i}"]`).textContent()) === '已领', '领取后按钮应变为已领并禁用');
  }
  const afterDailyClaims = await gameState(page);
  check(afterDailyClaims.state.dailyClaimedMask === 15, '四项日课领完后领取掩码应为 1111');
  check((await page.locator('#daily-progress').textContent()) === '4 / 4', '面板应显示今日已领 4 / 4');
  check((await page.locator('#daily-badge').textContent()) === '4/4' && ((await page.locator('#daily-btn').getAttribute('class')) ?? '').includes('is-all-claimed'), '领完四项后顶部修行条应进入圆满态');
  check(((await page.locator('#daily-summary').textContent()) ?? '').includes('今日修行圆满'), '领完四项后顶部应显示今日修行圆满');
  const claimedAgain = await gameState(page);
  await page.locator('#daily-close').click();
  await page.waitForTimeout(120);
  check(!(await page.locator('#daily-panel').isVisible()), '× 应关闭今日日课面板');
  check(claimedAgain.state.dailyClaimedMask === 15, '重复关闭打开不应重复发奖');

  // —— 境界与渡劫：修为来自砍树 / 掉宝 / 祟试胜利；满后渡劫，提升四维与道行 ——
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.setRandom(() => 0.99);
    controller.setAutoResolveDropChoice(true);
    controller.state.autoChop = false;
    controller.state.ringProgress = 0;
    controller.debugSetChopCharges(10);
    controller.debugSetCultivation(0, 0);
  });
  await page.waitForTimeout(140);
  check((await page.locator('#realm-name').textContent()) === '引气' && (await page.locator('#cultivation-count').textContent()) === '0 / 30', '初始境界应为引气，修为 0 / 30');
  check(await page.locator('#breakthrough-btn').isDisabled(), '修为未满时渡劫按钮应禁用');
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(140);
  const afterCultivationChop = await gameState(page);
  check(afterCultivationChop.state.realmLevel === 0 && afterCultivationChop.state.cultivation === 1, '有效砍树一次应获得 1 修为');
  check((await page.locator('#cultivation-count').textContent()) === '1 / 30', '砍树获得的修为应同步到修为条');
  check(!(((await page.locator('#realm-strip').getAttribute('class')) ?? '').includes('is-ready')), '修为未满时境界条不应进入可渡劫态');

  // 真实随机掉宝一次：这一刀 +1 修为、掉宝结算再 +(2 + 品质档位=0) = 2，合计从 1 到 4。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const rolls = [0.99, 0.99, 0.01, 0.01];
    let index = 0;
    controller.setRandom(() => rolls[index++] ?? 0.99);
  });
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(240);
  const afterCultivationDrop = await gameState(page);
  check(afterCultivationDrop.state.drops === afterCultivationChop.state.drops + 1, '境界验收的随机掉宝应命中');
  check(afterCultivationDrop.state.cultivation === 4, `砍树 +1 与凡品掉宝 +2 修为后应为 4，实际 ${afterCultivationDrop.state.cultivation}`);

  // 祟试首层胜利：6 + 层数 1×2 = 8 修为；从 4 到 12。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.setRandom(() => 0.5);
    controller.state.towerCleared = 0;
  });
  await page.locator('#trial-btn').click();
  await page.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  const afterCultivationTrial = await gameState(page);
  check(afterCultivationTrial.state.towerCleared === 1 && afterCultivationTrial.state.cultivation === 12, '祟试胜利应额外获得 8 修为（4→12）');
  await page.locator('#trial-skip').click();
  await page.waitForSelector('#trial-result:not([hidden])', { timeout: 1500 });
  await page.locator('#trial-done').click();
  await page.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });
  check((await page.locator('#cultivation-count').textContent()) === '12 / 30', '验收三来源后修为条应显示 12 / 30');

  // 修为满 30 → 渡劫；比较渡劫前后四维、道行、奖励与界面。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.debugSetChopCharges(10);
    controller.debugSetCultivation(30, 0);
  });
  await page.waitForTimeout(180);
  const beforeBreakthrough = await gameState(page);
  const beforeBreakthroughPower = powerOf(beforeBreakthrough.state);
  const beforeBreakthroughAttrs = expectedAttributes(beforeBreakthrough.state);
  check((await page.locator('#breakthrough-btn').isEnabled()), '修为满后渡劫按钮应可点');
  check(((await page.locator('#coach-tip').textContent()) ?? '').includes('修为已满'), '修为已满时底部提示应引导点「渡劫」');
  check((await page.locator('#realm-strip').getAttribute('class'))?.includes('is-ready') === true, '修为满后境界条应进入 is-ready');
  check(((await page.locator('#realm-strip').getAttribute('title')) ?? '').includes('当前境界：引气'), '境界条 title 应显示当前境界');
  check(Number(((await page.locator('#stat-attack').textContent()) ?? '').replace(/,/g, '')) === beforeBreakthroughAttrs.attack, '渡劫前顶部攻击应等于境界加成汇总');
  await page.locator('#breakthrough-btn').click();
  await page.waitForTimeout(360);
  const afterBreakthrough = await gameState(page);
  check(afterBreakthrough.state.realmLevel === 1 && afterBreakthrough.state.cultivation === 0, '渡劫后应进入筑基并清空修为');
  check(afterBreakthrough.state.essence === beforeBreakthrough.state.essence + 20, '首次渡劫应奖励灵髓 +20');
  check(afterBreakthrough.state.chopCharges === beforeBreakthrough.state.chopCharges + 3, '首次渡劫应奖励桃露 +3');
  check(powerOf(afterBreakthrough.state) === beforeBreakthroughPower + 24, '进入筑基应让道行增加 24');
  check((await page.locator('#realm-name').textContent()) === '筑基' && (await page.locator('#cultivation-count').textContent()) === '0 / 90', '渡劫后境界条应变为筑基 0 / 90');
  check(await page.locator('#breakthrough-btn').isDisabled(), '渡劫后修为清零，渡劫按钮应再次禁用');
  check(await page.locator('#breakthrough-overlay').isVisible(), '渡劫时应出现境界突破演出');
  check((await page.locator('#breakthrough-realm').textContent()) === '筑基' && (await page.locator('#breakthrough-title').textContent()) === '道基初成', '突破演出应显示新境界「筑基 / 道基初成」');
  check(((await page.locator('#breakthrough-reward').textContent()) ?? '').includes('灵髓 +20') && ((await page.locator('#breakthrough-reward').textContent()) ?? '').includes('桃露 +3'), '突破演出应显示灵髓 +20 与桃露 +3');
  await page.screenshot({ path: join(shots, 'm0-14-breakthrough.png') });
  await page.waitForTimeout(900);
  const afterBreakthroughAttrs = expectedAttributes(afterBreakthrough.state);
  check(Number(((await page.locator('#power').textContent()) ?? '').replace(/,/g, '')) === powerOf(afterBreakthrough.state), '渡劫后顶部道行应与含境界加成的总道行一致');
  check(
    Number(((await page.locator('#stat-attack').textContent()) ?? '').replace(/,/g, '')) === afterBreakthroughAttrs.attack
      && Number(((await page.locator('#stat-hp').textContent()) ?? '').replace(/,/g, '')) === afterBreakthroughAttrs.hp,
    '渡劫后顶部攻击与生命应包含境界加成',
  );
  await page.waitForTimeout(850);
  check(!(await page.locator('#breakthrough-overlay').isVisible()), '突破演出应自动结束');
  const beforeRepeatBreak = await gameState(page);
  await page.evaluate(() => window.__JIANMU.bus.emit('ui:breakthrough'));
  await page.waitForTimeout(80);
  check((await gameState(page)).state.realmLevel === beforeRepeatBreak.state.realmLevel, '修为不足时再次请求渡劫不应生效');

  // 直接拨到「大乘」且修为满，验证最终「真仙」与圆满禁用态。
  await page.evaluate(() => window.__JIANMU.controller.debugSetCultivation(4800, 7));
  await page.waitForTimeout(160);
  check((await page.locator('#realm-name').textContent()) === '大乘' && await page.locator('#breakthrough-btn').isEnabled(), '大乘修为满时应可渡劫真仙');
  await page.locator('#breakthrough-btn').click();
  await page.waitForTimeout(240);
  const afterFinalBreak = await gameState(page);
  check(afterFinalBreak.state.realmLevel === 8 && afterFinalBreak.state.cultivation === 0, '最终渡劫应进入真仙');
  check((await page.locator('#realm-name').textContent()) === '真仙' && (await page.locator('#cultivation-count').textContent()) === '道法圆满', '最终境界应显示真仙与道法圆满');
  check((await page.locator('#breakthrough-btn').isDisabled()) && (await page.locator('#breakthrough-btn').textContent()) === '已证真仙', '真仙后渡劫按钮应禁用并显示已证真仙');
  check((await page.locator('#breakthrough-overlay').isVisible()) && (await page.locator('#breakthrough-realm').textContent()) === '真仙', '真仙突破演出应显示真仙');
  await page.waitForTimeout(2100);

  // —— 器纹流派深化：3 件起的行为效果（灵心 / 回响 / 凝髓 / 通明）与对比面板流派预告 ——
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.setRandom(() => 0.99);
    controller.setAutoResolveDropChoice(true);
    controller.state.autoChop = false;
    controller.debugSetCultivation(0, 0);
    controller.debugSetChopCharges(10);
  });
  await page.waitForTimeout(120);
  const setSchoolRunes = async (target, rest = 'essence') => {
    await page.evaluate(({ target, rest }) => {
      const controller = window.__JIANMU.controller;
      const slots = controller.state.equipped.map((item, index) => (item ? index : -1)).filter((index) => index >= 0);
      if (slots.length < 3) throw new Error('流派验收需要至少三件已装备遗物');
      slots.forEach((slot, order) => {
        if (controller.state.equipped[slot]) controller.state.equipped[slot].rune = order < 3 ? target : rest;
      });
      controller.state.ringProgress = 0;
      controller.debugSetChopCharges(10);
    }, { target, rest });
    await page.waitForTimeout(100);
  };

  // 灵心 · 破势：3 件 → 暴击时额外 +1 年轮。用 [0.01,0.99,0.99] 强制暴击、不连击、不掉宝 → 年轮 3（无流派为 1+1=2）。
  await setSchoolRunes('crit');
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const rolls = [0.01, 0.99, 0.99];
    let index = 0;
    controller.setRandom(() => rolls[Math.min(index++, rolls.length - 1)]);
  });
  const beforeCritSchool = await gameState(page);
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(160);
  const afterCritSchool = await gameState(page);
  check(afterCritSchool.state.chops === beforeCritSchool.state.chops + 1 && afterCritSchool.state.ringProgress === 3, `灵心·破势应让本次暴击年轮额外 +1（期望 3，实际 ${afterCritSchool.state.ringProgress}）`);

  // 回响 · 连流：3 件 → 连击时额外 +1 年轮。临时拉高连击概率，用 [0.99,0.01,0.99] 强制连击、不掉宝 → 1+1+1=3。
  await setSchoolRunes('ring');
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const item = controller.state.equipped.find(Boolean);
    window.__schoolSavedCombo = item.stats.combo;
    item.stats.combo = 0.75;
    const rolls = [0.99, 0.01, 0.99];
    let index = 0;
    controller.setRandom(() => rolls[Math.min(index++, rolls.length - 1)]);
  });
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(160);
  const afterComboSchool = await gameState(page);
  check(afterComboSchool.state.ringProgress === 3, `回响·连流应让本次连击年轮额外 +1（期望 3，实际 ${afterComboSchool.state.ringProgress}）`);
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const item = controller.state.equipped.find(Boolean);
    item.stats.combo = window.__schoolSavedCombo;
  });

  // 凝髓 · 积微：3 件 → 每次掉宝额外 +1 灵髓。真实掉凡品一次，从 chop-result 读取流派灵髓。
  await setSchoolRunes('essence', 'crit');
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.debugSetCultivation(0, 0);
    const rolls = [0.99, 0.99, 0.01, 0.01];
    let index = 0;
    controller.setRandom(() => rolls[index++] ?? 0.99);
    window.__schoolResult = null;
    window.__schoolHandler = (result) => {
      window.__schoolResult = { schoolEssenceGain: result.schoolEssenceGain, essenceGain: result.essenceGain, dropped: Boolean(result.drop) };
      window.__JIANMU.bus.off('chop-result', window.__schoolHandler);
    };
    window.__JIANMU.bus.on('chop-result', window.__schoolHandler);
  });
  await page.locator('#chop-btn').click();
  await page.waitForTimeout(240);
  const essenceSchoolResult = await page.evaluate(() => window.__schoolResult);
  check(essenceSchoolResult && essenceSchoolResult.dropped && essenceSchoolResult.schoolEssenceGain === 1, '凝髓·积微应让本次掉宝额外获得 1 点灵髓');

  // 通明 · 回流：3 件 → 自动砍树 10% 概率返还桃露。用首掷 0 必中返还，之后 0.99 避免暴击/掉宝。
  await setSchoolRunes('auto', 'essence');
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.debugSetChopCharges(10);
    const rolls = [0, 0.99, 0.99];
    let index = 0;
    controller.setRandom(() => rolls[Math.min(index++, rolls.length - 1)]);
    window.__autoSchoolResult = null;
    window.__autoSchoolHandler = (result) => {
      window.__autoSchoolResult = { chargeRefunded: result.chargeRefunded };
      window.__JIANMU.bus.off('chop-result', window.__autoSchoolHandler);
    };
    window.__JIANMU.bus.on('chop-result', window.__autoSchoolHandler);
    controller.state.autoChop = true;
    controller.chop('auto');
    controller.state.autoChop = false;
    controller.syncAutoTimer();
  });
  await page.waitForTimeout(160);
  const afterAutoSchool = await gameState(page);
  const autoSchoolResult = await page.evaluate(() => window.__autoSchoolResult);
  check(autoSchoolResult?.chargeRefunded === true && afterAutoSchool.state.chopCharges === 10, '通明·回流应在自动砍树时返还本次桃露');

  // 掉宝对比面板：已有 2 件灵心，新遗物是第 3 件 → 应预告「点亮灵心·破势」。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const slots = controller.state.equipped.map((item, index) => (item ? index : -1)).filter((index) => index >= 0);
    const base = controller.state.equipped[slots[0]];
    slots.forEach((slot, order) => {
      const item = controller.state.equipped[slot];
      if (item) item.rune = order < 2 ? 'crit' : 'essence';
    });
    const candidate = JSON.parse(JSON.stringify(base));
    candidate.id = 'preview-only';
    candidate.rune = 'crit';
    candidate.name = '听雨 · 兵刃';
    window.__JIANMU.bus.emit('drop-choice', {
      item: candidate,
      current: null,
      canEquip: true,
      powerBefore: 1000,
      powerOnEquip: 1012,
      powerOnDismantle: 1000,
      essenceOnDismantle: 10,
      state: controller.state,
    });
  });
  await page.waitForTimeout(150);
  const schoolPreview = (await page.locator('#drop-choice-school').textContent()) ?? '';
  check(schoolPreview.includes('点亮「灵心·破势」') && schoolPreview.includes('暴击时额外得 1 点年轮'), '对比面板应预告第三件灵心会点亮破势流派');
  // 这是直接广播的纯 UI 预览，没有真实 pendingDrop（真实面板本来就必须选择，不能 Esc 跳过）；读出预告后手动收起。
  await page.evaluate(() => { document.getElementById('drop-choice').hidden = true; });
  await page.waitForTimeout(100);
  check(!(await page.locator('#drop-choice').isVisible()), '流派对比预览读出后应收起');

  // 便捷连砍：桃露面板一键连砍至多 5 刀（每 160ms 一刀），中途遇待选会停；这里用 0.99 随机避免掉宝。
  await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.setRandom(() => 0.99);
    controller.setAutoResolveDropChoice(true);
    controller.state.autoChop = false;
    controller.state.ringProgress = 0;
    controller.debugSetChopCharges(10);
  });
  const beforeMultiChop = await gameState(page);
  await page.locator('#charges-btn').click();
  await page.waitForSelector('#charge-panel:not([hidden])', { timeout: 1000 });
  check((await page.locator('#multi-chop-btn').textContent()) === '连砍 5 次' && await page.locator('#multi-chop-btn').isEnabled(), '桃露充足时应显示可点的连砍 5 次按钮');
  await page.locator('#multi-chop-btn').click();
  await page.waitForTimeout(1050);
  const afterMultiChop = await gameState(page);
  check(afterMultiChop.state.chops === beforeMultiChop.state.chops + 5, '一键连砍应连续完成 5 刀');
  check(afterMultiChop.state.chopCharges === beforeMultiChop.state.chopCharges - 5, '一键连砍应消耗 5 次桃露');
  check(!(await page.locator('#charge-panel').isVisible()), '点连砍后应关闭桃露面板让出舞台');

  // —— 藏器匣与换装预设：替换旧器入匣、匣内换装/分解、三套预设保存与交换 ——
  const stashReplace = await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.state.stash = [];
    controller.state.gearPresets = [null, null, null];
    controller.state.autoChop = false;
    const slot = controller.state.equipped.findIndex((item) => Boolean(item));
    const oldItem = JSON.parse(JSON.stringify(controller.state.equipped[slot]));
    const candidate = JSON.parse(JSON.stringify(oldItem));
    candidate.id = 'stash-test-strong';
    candidate.name = '藏匣验收 · 强器';
    candidate.power = oldItem.power + 500;
    candidate.qualityIndex = Math.min(8, oldItem.qualityIndex + 1);
    candidate.locked = false;
    candidate.slotId = slot;
    const resolved = controller.resolveDrop(candidate, 0);
    controller.saveNow();
    controller.emitState('settings');
    return {
      slot,
      oldId: oldItem.id,
      newId: candidate.id,
      outcome: resolved.outcome,
      stashLength: controller.state.stash.length,
      stashFirst: controller.state.stash[0]?.id ?? null,
      equippedId: controller.state.equipped[slot]?.id ?? null,
    };
  });
  check(stashReplace.outcome === 'better' && stashReplace.stashLength === 1 && stashReplace.stashFirst === stashReplace.oldId, '替换成功后旧遗物应自动收入藏器匣');
  check(stashReplace.equippedId === stashReplace.newId, '替换后的新遗物应穿在当前器位');
  await page.waitForTimeout(160);
  check((await page.locator('#stash-count').textContent()) === '1', '顶部藏器匣按钮应显示已存 1 件');
  check(((await page.locator('#coach-tip').textContent()) ?? '').includes('藏器匣有 1 件旧器'), '有旧器进匣时底部提示应提醒查看藏器匣');
  await page.locator('#stash-btn').click();
  await page.waitForSelector('#stash-panel:not([hidden])', { timeout: 1000 });
  check((await page.locator('#stash-capacity').textContent()) === '1 / 24', '藏器匣应显示 1 / 24');
  check((await page.locator('#preset-list .preset-card').count()) === 3, '换装预设应有三套');
  check((await page.locator('#stash-list .stash-item').count()) === 1, '藏器匣应渲染 1 件旧器');
  await page.locator('#stash-list .stash-item[data-stash-index="0"]').click();
  await page.waitForTimeout(100);
  check(((await page.locator('#stash-detail-text').textContent()) ?? '').includes('当前器位：藏匣验收 · 强器'), '选中藏器后详情应显示当前器位对比');
  check((await page.locator('#stash-equip-btn').textContent()) === '换装（交换）', '有空位可交换时按钮应显示换装（交换）');
  await page.locator('#stash-equip-btn').click();
  await page.waitForTimeout(160);
  const stashAfterEquip = await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    return {
      equippedId: controller.state.equipped.find((item) => Boolean(item))?.id ?? null,
      stashFirst: controller.state.stash[0]?.id ?? null,
      stashLength: controller.state.stash.length,
    };
  });
  check(stashAfterEquip.equippedId === stashReplace.oldId && stashAfterEquip.stashFirst === stashReplace.newId && stashAfterEquip.stashLength === 1, '匣内换装应与当前器位交换且不改变匣容量');
  check(await page.locator('#stash-panel').isVisible(), '匣内换装后藏器面板应保持打开并刷新');

  // 存入预设甲，当前器装保持在身；然后改动当前器装的道行，再点穿戴把预设换回来。
  await page.locator('#preset-list .preset-card[data-preset="0"] .preset-action[data-preset-action="save"]').click();
  await page.waitForTimeout(160);
  const presetSaved = await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const preset = controller.state.gearPresets[0];
    const first = preset?.equipped.find((item) => Boolean(item)) ?? null;
    return { exists: Boolean(preset), firstId: first?.id ?? null, firstPower: first?.power ?? 0, temperSum: preset?.tempers.reduce((sum, value) => sum + value, 0) ?? 0 };
  });
  check(presetSaved.exists && presetSaved.firstId === stashReplace.oldId, '存入预设甲应保存当前整套十二器');
  check((await page.locator('#preset-list .preset-card.is-saved').count()) === 1, '保存后预设甲应显示已存与穿戴按钮');
  await page.screenshot({ path: join(shots, 'm0-16-stash.png') });
  const presetMutation = await page.evaluate((power) => {
    const controller = window.__JIANMU.controller;
    const item = controller.state.equipped.find((entry) => Boolean(entry));
    item.power += 777;
    controller.saveNow();
    controller.emitState('settings');
    return { id: item.id, power: item.power, oldPower: power };
  }, presetSaved.firstPower);
  await page.waitForTimeout(160);
  await page.locator('#preset-list .preset-card[data-preset="0"] .preset-action[data-preset-action="apply"]').click();
  await page.waitForTimeout(180);
  const presetApplied = await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const active = controller.state.equipped.find((item) => Boolean(item));
    const stored = controller.state.gearPresets[0]?.equipped.find((item) => Boolean(item)) ?? null;
    return { activeId: active?.id ?? null, activePower: active?.power ?? 0, storedId: stored?.id ?? null, storedPower: stored?.power ?? 0 };
  });
  check(presetApplied.activeId === presetSaved.firstId && presetApplied.activePower < presetMutation.power, '穿戴预设应把整套器装与器阶换回保存时的快照');
  check(presetApplied.storedId === presetMutation.id && presetApplied.storedPower === presetMutation.power, '被换下来的当前整套器装应存入同一预设以便再换回');
  check((await page.locator('#preset-list .preset-card[data-preset="0"] .preset-action[data-preset-action="apply"]').count()) === 1, '交换后预设甲仍可再次穿戴');

  // 分解一件藏器：从匣中移除并按凝髓加成获得灵髓。
  await page.locator('#stash-list .stash-item[data-stash-index="0"]').click();
  await page.waitForTimeout(80);
  const beforeStashDismantle = await gameState(page);
  const stashDetailBeforeDismantle = (await page.locator('#stash-detail-text').textContent()) ?? '';
  check(stashDetailBeforeDismantle.includes('藏匣验收 · 强器'), '交换后藏器匣里应是刚换下来的强器');
  await page.locator('#stash-dismantle-btn').click();
  await page.waitForTimeout(160);
  const afterStashDismantle = await gameState(page);
  check(afterStashDismantle.state.stash.length === 0 && afterStashDismantle.state.essence > beforeStashDismantle.state.essence, '分解藏器应从匣中移除并把灵髓入账');
  check(await page.locator('#stash-empty').isVisible(), '分解完最后一件后应显示藏器匣为空提示');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  check(!(await page.locator('#stash-panel').isVisible()), 'Esc 应关闭藏器匣');

  // —— 祟试终章：第 10 层镇祟王（半血狂祟 + 每三次出手祟爆重击）与首通称号 / 头像框 ——
  const beforeBoss = await page.evaluate(() => {
    const controller = window.__JIANMU.controller;
    // 这套验收存档只有中段练度，凑不出真实终局满装；临时换一把「镇祟试炼」测试器，
    // 让固定随机 0.5 下也能撑到半血狂祟并触发至少一次祟爆重击（只改主页面测试状态，迁移用独立 context）。
    const template = controller.state.equipped.find((item) => Boolean(item));
    const testWeapon = JSON.parse(JSON.stringify(template));
    testWeapon.id = 'boss-test-weapon';
    testWeapon.name = '镇祟试炼 · 斩祟斧';
    testWeapon.slotId = 0;
    testWeapon.qualityIndex = 8;
    testWeapon.power = 6500;
    testWeapon.rune = 'ring';
    testWeapon.locked = false;
    testWeapon.stats = { attack: 5200, hp: 36000, defense: 1500, agility: 900, combo: 0.3, crit: 0.3, stun: 0, dodge: 0, lifesteal: 0, counter: 0 };
    controller.state.equipped = Array.from({ length: 12 }, () => null);
    controller.state.equipped[0] = testWeapon;
    controller.state.tempers = Array.from({ length: 12 }, () => 0);
    controller.setRandom(() => 0.5);
    controller.state.autoChop = false;
    controller.state.towerCleared = 9;
    controller.debugSetCultivation(0, 8);
    controller.debugSetChopCharges(10);
    controller.saveNow();
    controller.emitState('settings');
    window.__bossResult = null;
    window.__bossHandler = (payload) => {
      window.__bossResult = {
        victory: payload.result.victory,
        rounds: payload.result.rounds,
        events: payload.result.events.map((event) => ({ kind: event.kind, text: event.text, round: event.round })),
        floorNumber: payload.floorNumber,
        firstClear: payload.firstClear,
        reward: payload.reward,
        hasNextFloor: payload.hasNextFloor,
        towerCleared: payload.state.towerCleared,
        chopChargesGain: payload.chopChargesGain,
      };
      window.__JIANMU.bus.off('trial-started', window.__bossHandler);
    };
    window.__JIANMU.bus.on('trial-started', window.__bossHandler);
    return { essence: controller.state.essence, chopCharges: controller.state.chopCharges, towerCleared: controller.state.towerCleared, realmLevel: controller.state.realmLevel };
  });
  await page.waitForTimeout(100);
  await page.locator('#trial-btn').click();
  await page.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  await page.waitForTimeout(180);
  const bossResult = await page.evaluate(() => window.__bossResult);
  check(bossResult !== null && bossResult.floorNumber === 10, '镇祟塔第 10 层应进入镇祟王战');
  check((await page.locator('#trial-floor-label').textContent())?.includes('第 10 层 / 共 10 层') === true, '终章祟试标题应为第 10 层 / 共 10 层');
  check((await page.locator('#trial-enemy-name').textContent()) === '镇祟王', '终章敌人应为镇祟王');
  check(bossResult.victory === true, `当前终局练度应能击败镇祟王（实际 rounds=${bossResult.rounds}）`);
  const bossPhaseEvents = bossResult.events.filter((event) => event.kind === 'phase');
  const bossHeavyEvents = bossResult.events.filter((event) => event.text.startsWith('祟爆！'));
  check(bossPhaseEvents.length === 1 && bossPhaseEvents[0].text.includes('狂祟'), '镇祟王半血时应触发一次狂祟阶段事件');
  check(bossHeavyEvents.length >= 1, '镇祟王应至少打出一次祟爆蓄力重击');
  check(bossResult.firstClear === true && bossResult.reward === 5200 && bossResult.hasNextFloor === false, '镇祟王首通应发 5200 灵髓且没有下一层');
  const afterBossState = await gameState(page);
  check(afterBossState.state.towerCleared === 10, '击败镇祟王后 towerCleared 应到 10');
  check(afterBossState.state.essence === beforeBoss.essence + 5200, '镇祟王首通应发 5200 灵髓');
  check(afterBossState.state.chopCharges === beforeBoss.chopCharges + 3, '镇祟王首通应附赠 3 次桃露');
  check((await page.locator('#honor-title').textContent()) === '镇祟真人', '通关镇祟塔后应有镇祟真人称号');
  check((await page.locator('#honor-title').getAttribute('class'))?.includes('is-honor') === true, '镇祟真人称号应带高亮样式');
  check((await page.locator('.hud-avatar').getAttribute('class'))?.includes('is-zhensu') === true, '通关后头像应带上镇祟金框');
  check((await page.locator('#trial-tile-state').textContent()) === '无尽', '通关后祟试快捷格应显示无尽，提示可继续挑战');
  // 等待战斗演出推进到狂祟阶段，截下 Boss 狂祟与阶段提示。
  await page.waitForSelector('#trial-enemy-side.is-enraged', { timeout: 12000 });
  await page.waitForTimeout(140);
  await page.screenshot({ path: join(shots, 'm0-17-boss.png') });
  check((await page.locator('#trial-enemy-side').getAttribute('class'))?.includes('is-enraged') === true, '狂祟阶段敌方头像区应保持 is-enraged');
  await page.locator('#trial-skip').click();
  await page.waitForSelector('#trial-result:not([hidden])', { timeout: 1500 });
  check((await page.locator('#trial-result-title').textContent()) === '镇祟塔圆满', '终章胜利结果应显示镇祟塔圆满');
  check(((await page.locator('#trial-result-reward').textContent()) ?? '').includes('灵髓 +5,200'), '终章结果应显示 5200 灵髓首胜奖励');
  check(((await page.locator('#trial-tip').textContent()) ?? '').includes('十层皆净'), '终章提示应显示十层皆净');
  check(await page.locator('#trial-next').isHidden(), '终章胜利后不应再有下一层按钮');
  check(await page.locator('#trial-endless').isVisible(), '终章胜利后应出现「踏入无尽」按钮并解锁无尽祟途');
  await page.locator('#trial-done').click();
  await page.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });
  await page.waitForTimeout(150);
  check((await page.locator('#trial-btn').getAttribute('title'))?.includes('已清净') === true, '通关后镇祟塔入口提示应变为已清净');
  await page.screenshot({ path: join(shots, 'm0-18-victory.png') });

  // —— 应用内检查更新：最新不扰民；远端有更新时显示金色更新胶囊，点击后带版本参数重载 ——
  check((await page.evaluate(() => window.__JIANMU.update?.version)) === '0.3.0', '页面应暴露当前应用版本 0.3.0');
  await page.locator('#guide-btn').click();
  await page.waitForSelector('#guide-panel:not([hidden])', { timeout: 1000 });
  await page.waitForTimeout(260);
  await page.locator('#update-btn').click();
  await page.waitForFunction(
    () => {
      const el = document.getElementById('hud-toast');
      return Boolean(el && !el.hidden && (el.textContent ?? '').includes('已是最新版本'));
    },
    undefined,
    { timeout: 4000 },
  );
  check((await page.locator('#update-pill').isHidden()), '没有新版本时不应出现更新胶囊');
  await page.waitForFunction(() => !document.getElementById('update-btn').disabled, undefined, { timeout: 2000 });
  await page.route('**/version.json**', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ version: '9.9.9', build: 'smoke-update-build', builtAt: '2026-12-21T23:59:00Z', notes: 'smoke update' }),
  }));
  await page.locator('#update-btn').click();
  await page.waitForURL((url) => url.searchParams.get('v') === 'smoke-update-build', { timeout: 6000 });
  await waitForGame(page);
  await page.waitForSelector('#update-pill:not([hidden])', { timeout: 5000 });
  check(((await page.locator('#update-pill').textContent()) ?? '').includes('9.9.9'), '远端构建更新时更新胶囊应显示新版本号');
  await page.screenshot({ path: join(shots, 'm0-20-update.png') });
  await page.unroute('**/version.json**');
  await page.goto(gameUrl, { waitUntil: 'networkidle' });
  await waitForGame(page);
  await page.waitForTimeout(300);
  check(await page.locator('#update-pill').isHidden(), '回到最新构建后更新胶囊应隐藏');

  // —— 应用内自动更新（Android 壳 / 手机）：远端有新构建时弹出底部提示层；面板开着先不打扰；点「稍后」后同一构建不再弹 ——
  let updateAppDialog = false;
  let updateAppDismissed = false;
  const updateAppContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const updateAppPage = await updateAppContext.newPage();
  const updateAppErrors = [];
  updateAppPage.on('pageerror', (error) => updateAppErrors.push(`pageerror: ${error.message}`));
  await updateAppPage.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', {
      get: () => 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 JianmuLuApp/0.3.0',
      configurable: true,
    });
  });
  await updateAppPage.route('**/version.json**', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ version: '9.9.9', build: 'smoke-app-update-build', builtAt: '2026-12-22T00:00:00Z', notes: 'smoke app update' }),
  }));
  await updateAppPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  // 这里不能用 waitForGame：它会顺手收起「修行手札」，而本段要验证「面板开着时不打扰」。
  await updateAppPage.waitForFunction(
    () => {
      const api = window.__JIANMU;
      return Boolean(api && api.game && api.game.isBooted && api.game.scene.isActive('ChopScene'));
    },
    undefined,
    { timeout: 15000 },
  );
  await updateAppPage.waitForSelector('#guide-panel:not([hidden])', { timeout: 4000 });
  await updateAppPage.waitForTimeout(2600);
  const updateDuringGuide = await updateAppPage.evaluate(() => ({
    dialogHidden: document.getElementById('update-dialog').hidden,
    pillHidden: document.getElementById('update-pill').hidden,
  }));
  check(updateDuringGuide.dialogHidden && !updateDuringGuide.pillHidden, '新手引导打开时不应弹更新提示层，只显示顶部胶囊');
  await updateAppPage.locator('#guide-cta').click();
  await updateAppPage.waitForSelector('#update-dialog:not([hidden])', { timeout: 8000 });
  const updateAppInfo = await updateAppPage.evaluate(() => {
    const card = document.querySelector('.update-dialog-card').getBoundingClientRect();
    const go = document.getElementById('update-dialog-go').getBoundingClientRect();
    const later = document.getElementById('update-dialog-later').getBoundingClientRect();
    return {
      shell: window.__JIANMU.update?.shell ?? null,
      appShell: window.__JIANMU.update?.appShell === true,
      version: document.getElementById('update-dialog-version').textContent ?? '',
      notes: document.getElementById('update-dialog-notes').textContent ?? '',
      hint: document.getElementById('update-dialog-hint').textContent ?? '',
      cardInside: card.left >= 0 && card.right <= 390 && card.bottom <= 844,
      goHeight: Math.round(go.height),
      laterHeight: Math.round(later.height),
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
  updateAppDialog = updateAppInfo.appShell && updateAppInfo.shell === '0.3.0'
    && updateAppInfo.version.includes('9.9.9') && updateAppInfo.notes.includes('smoke app update')
    && updateAppInfo.hint.includes('0.3.0')
    && updateAppInfo.cardInside && updateAppInfo.goHeight >= 44 && updateAppInfo.laterHeight >= 44
    && updateAppInfo.scrollWidth <= 390;
  check(updateAppDialog, 'App 内发现新版本应弹出底部更新提示层：识别壳版本、显示新版本号与说明、按钮不小于 44px 且不横向溢出');
  await updateAppPage.waitForTimeout(300); // 等淡入动画结束再截图，避免截到半透明的一帧
  await updateAppPage.screenshot({ path: join(shots, 'm0-51-update-app-dialog.png') });
  await updateAppPage.locator('#update-dialog-later').click();
  await updateAppPage.waitForTimeout(200);
  const updateAfterLater = await updateAppPage.evaluate(() => ({
    dialogHidden: document.getElementById('update-dialog').hidden,
    pillHidden: document.getElementById('update-pill').hidden,
    dismissed: localStorage.getItem('jianmu-update-dismissed-build'),
  }));
  await updateAppPage.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await updateAppPage.waitForTimeout(400);
  const updateRecheck = await updateAppPage.evaluate(() => document.getElementById('update-dialog').hidden);
  updateAppDismissed = updateAfterLater.dialogHidden && !updateAfterLater.pillHidden
    && updateAfterLater.dismissed === 'smoke-app-update-build' && updateRecheck;
  check(updateAppDismissed, '点「稍后再说」后提示层应关闭、记住该构建，再次检查不再打扰，顶部胶囊仍可更新');
  check(updateAppErrors.length === 0, `应用内更新流程不应有页面错误：${updateAppErrors.join(' | ')}`);
  await updateAppContext.close();

  // —— 手机竖屏重排（390×844）：不再缩小 900 设计稿，顶部/底部和所有区块互不重叠 ——
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobileContext.newPage();
  const mobileErrors = [];
  mobilePage.on('pageerror', (error) => mobileErrors.push(`pageerror: ${error.message}`));
  await mobilePage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  const mobileGuideOpened = await waitForGame(mobilePage);
  await mobilePage.waitForTimeout(250);
  check(mobileGuideOpened === true, '手机端首次打开也应弹出可读的手札（单列布局）');
  const mobileLayout = await mobilePage.evaluate(() => {
    const rect = (selector) => {
      const box = document.querySelector(selector).getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, left: box.left, right: box.right, width: box.width, height: box.height };
    };
    return {
      inner: [window.innerWidth, window.innerHeight],
      scrollWidth: document.documentElement.scrollWidth,
      uiTransform: getComputedStyle(document.getElementById('ui')).transform,
      shell: rect('#shell'),
      root: rect('.root-block'),
      realm: rect('#realm-strip'),
      progress: rect('.progress-line'),
      equip: rect('.equip-board'),
      meta: rect('.bottom-meta'),
      nav: rect('.bottom-nav'),
      coachFont: parseFloat(getComputedStyle(document.getElementById('coach-tip')).fontSize),
      gearCells: document.querySelectorAll('.gear-cell').length,
    };
  });
  check(mobileLayout.uiTransform === 'none', '手机竖屏不应再把 900px 设计稿整体缩小，UI transform 应为 none');
  check(mobileLayout.shell.top === 0 && Math.abs(mobileLayout.shell.bottom - 844) < 1 && Math.abs(mobileLayout.shell.width - 390) < 1, '手机端页面应铺满整个 390×844 视口，不留上下黑边');
  check(mobileLayout.scrollWidth <= 390, '手机主界面不应出现横向溢出');
  check(mobileLayout.coachFont >= 10.5, `手机端提示字号应可读（至少 10.5px，实际 ${mobileLayout.coachFont}）`);
  check(mobileLayout.gearCells === 12, '手机端仍应保留全部 12 个器格');
  check(
    mobileLayout.root.bottom <= mobileLayout.realm.top + 0.5 &&
      mobileLayout.realm.bottom <= mobileLayout.progress.top + 0.5 &&
      mobileLayout.progress.bottom <= mobileLayout.equip.top + 0.5 &&
      mobileLayout.equip.bottom <= mobileLayout.meta.top + 0.5 &&
      mobileLayout.meta.bottom <= mobileLayout.nav.top + 0.5,
    '手机端顶部/根脉/境界/年轮/十二器/底部提示与导航区块应顺序排列且互不重叠',
  );
  // 手机端可读性下限（mobile-first）：主界面任何可见文本都不得小于 10.5px。
  const mobileTinyText = await mobilePage.evaluate(() => {
    const visible = (el) => {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    };
    const out = [];
    for (const el of document.querySelectorAll('#ui *')) {
      if (!visible(el) || el.children.length > 0) continue;
      const text = (el.textContent ?? '').trim();
      if (!text) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 10.5) out.push({ cls: typeof el.className === 'string' ? el.className : '', size, text: text.slice(0, 8) });
    }
    return out;
  });
  check(mobileTinyText.length === 0, `手机主界面不应有小于 10.5px 的可见文本：${JSON.stringify(mobileTinyText.slice(0, 5))}`);
  await mobilePage.screenshot({ path: join(shots, 'm0-21-mobile.png') });
  const mobileBefore = await gameState(mobilePage);
  await mobilePage.locator('#chop-btn').tap();
  await mobilePage.waitForTimeout(160);
  check((await gameState(mobilePage)).state.chops === mobileBefore.state.chops + 1, '手机触摸大斧应能正常砍树');
  await mobilePage.locator('#daily-btn').tap();
  await mobilePage.waitForSelector('#daily-panel:not([hidden])', { timeout: 1000 });
  await mobilePage.waitForTimeout(260);
  const mobileDailyFit = await mobilePage.evaluate(() => {
    const panel = document.getElementById('daily-panel');
    const card = panel.querySelector('.daily-card');
    const desc = panel.querySelector('.daily-desc');
    const box = card.getBoundingClientRect();
    return { left: box.left, right: box.right, width: box.width, scrollWidth: card.scrollWidth, clientWidth: card.clientWidth, descOverflow: desc ? desc.scrollWidth > desc.clientWidth + 1 : false };
  });
  check(mobileDailyFit.left >= 0 && mobileDailyFit.right <= 390 && mobileDailyFit.scrollWidth <= mobileDailyFit.clientWidth + 1, '手机端今日日课面板应完整收在视口内');
  check(!mobileDailyFit.descOverflow, '手机端日课说明应自动换到第二行，不应被截成省略号');
  await mobilePage.screenshot({ path: join(shots, 'm0-22-mobile-daily.png') });
  await mobilePage.locator('#daily-close').tap();
  await mobilePage.waitForTimeout(120);
  check(!(await mobilePage.locator('#daily-panel').isVisible()), '手机端点 × 应关闭日课面板');
  await mobilePage.locator('#journey-btn').tap();
  await mobilePage.waitForSelector('#journey-panel:not([hidden])', { timeout: 1000 });
  await mobilePage.waitForTimeout(220);
  const mobileJourneyFit = await mobilePage.evaluate(() => {
    const panel = document.getElementById('journey-panel');
    const card = panel.querySelector('.journey-card');
    const box = card.getBoundingClientRect();
    return {
      left: box.left,
      right: box.right,
      scrollWidth: card.scrollWidth,
      clientWidth: card.clientWidth,
      rows: document.querySelectorAll('.journey-item').length,
      groups: document.querySelectorAll('.journey-group').length,
      badge: document.getElementById('journey-badge').textContent,
    };
  });
  check(mobileJourneyFit.left >= 0 && mobileJourneyFit.right <= 390 && mobileJourneyFit.scrollWidth <= mobileJourneyFit.clientWidth + 1, '手机端行记面板应完整收在视口内，不横向溢出');
  check(mobileJourneyFit.rows === 21 && mobileJourneyFit.groups === 6, '行记应有 21 条目标、6 个主题分组');
  check(mobileJourneyFit.badge === '1', '手机砍出第一斧后，行记入口应出现 1 个可领徽标');
  const mobileJourneyBefore = await gameState(mobilePage);
  await mobilePage.locator('button.journey-claim[data-journey="0"]').tap();
  await mobilePage.waitForTimeout(240);
  const mobileJourneyAfter = await gameState(mobilePage);
  check((mobileJourneyAfter.state.journeyClaimedMask & 1) === 1, '领取「第一斧」后应写入永久领取位');
  check(mobileJourneyAfter.state.essence === mobileJourneyBefore.state.essence + 8, '「第一斧」应发放灵髓 +8');
  check(((await mobilePage.locator('#hud-toast').textContent()) ?? '').includes('行记「第一斧」完成 · 桃露 +1 · 灵髓 +8'), '手机上领取行记后应提示奖励明细');
  check((await mobilePage.locator('#journey-claimed').textContent()) === '1', '手机行记汇总的已领取数应更新为 1');
  await mobilePage.screenshot({ path: join(shots, 'm0-24-mobile-journey.png') });
  await mobilePage.locator('#journey-close').tap();
  await mobilePage.waitForTimeout(120);
  check(!(await mobilePage.locator('#journey-panel').isVisible()), '手机端点 × 应关闭行记面板');
  await mobilePage.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await mobilePage.waitForFunction(() => Boolean(window.__JIANMU?.game?.isBooted), undefined, { timeout: 30000 });
  await mobilePage.waitForTimeout(350);
  check((await gameState(mobilePage)).state.journeyClaimedMask === 1, '行记领取位应在手机刷新后永久保留');
  await mobilePage.evaluate(() => window.__JIANMU.controller.debugSetCultivation(0, 2));
  await mobilePage.waitForTimeout(220);
  check((await mobilePage.locator('#evolution-badge').textContent()) === '!' && await mobilePage.locator('#evolution-badge').isVisible(), '手机到结丹且未择道时法相入口应出现提示徽标');
  await mobilePage.locator('#evolution-btn').tap();
  await mobilePage.waitForSelector('#evolution-panel:not([hidden])', { timeout: 1000 });
  await mobilePage.waitForTimeout(240);
  const mobileEvolutionFit = await mobilePage.evaluate(() => {
    const card = document.querySelector('.evolution-card');
    const box = card.getBoundingClientRect();
    return {
      left: box.left,
      right: box.right,
      scrollWidth: card.scrollWidth,
      clientWidth: card.clientWidth,
      paths: document.querySelectorAll('.evolution-path').length,
      enabled: document.querySelectorAll('.evolution-choose:not(:disabled)').length,
    };
  });
  check(mobileEvolutionFit.left >= 0 && mobileEvolutionFit.right <= 390 && mobileEvolutionFit.scrollWidth <= mobileEvolutionFit.clientWidth + 1, '手机端法相面板应全宽可滚动且不横向溢出');
  check(mobileEvolutionFit.paths === 3 && mobileEvolutionFit.enabled === 3, '手机法相面板应显示三条可选进化道途');
  await mobilePage.screenshot({ path: join(shots, 'm0-37-mobile-evolution.png') });
  await mobilePage.locator('.evolution-choose[data-path="crimson"]').tap();
  await mobilePage.waitForTimeout(260);
  const mobileEvolutionChosen = await gameState(mobilePage);
  check(mobileEvolutionChosen.state.evolutionPath === 'crimson', '手机端点选赤霄道后应保存 evolutionPath=crimson');
  check(await mobilePage.locator('#evolution-badge').isHidden(), '择定道途后法相入口提示徽标应隐藏');
  check(await mobilePage.locator('.hud-avatar.evo-crimson.is-evolved').count() === 1, '手机择定赤霄道后头像应带赤霄道法相标识');
  await mobilePage.locator('#evolution-close').tap();
  await mobilePage.waitForTimeout(160);
  check(!(await mobilePage.locator('#evolution-panel').isVisible()), '手机端点 × 应关闭法相面板');
  const mobileEvoVisual = await mobilePage.evaluate(() => {
    const scene = window.__JIANMU.game.scene.getScene('ChopScene');
    return { key: scene.evolutionVisualKey, model: scene.evolutionModelKey, texture: scene.hero?.texture?.key ?? '' };
  });
  check(mobileEvoVisual.key === 'crimson:1' && mobileEvoVisual.model === 'evo-crimson-1' && mobileEvoVisual.texture === 'evo-crimson-1', '手机择定赤霄道后应真正整身加载 evolution_crimson_1 模型');
  check(mobileErrors.length === 0, `手机端不应有页面错误：${mobileErrors.join(' | ')}`);
  await mobileContext.close();

  // —— 行记（永久阶段目标）：21 条 / 6 组；领取校验、奖励、全部领取后称号与头像框 ——
  const journeyContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const journeyPage = await journeyContext.newPage();
  const journeyErrors = [];
  journeyPage.on('pageerror', (error) => journeyErrors.push(`pageerror: ${error.message}`));
  await journeyPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(journeyPage);
  await journeyPage.waitForTimeout(200);
  await journeyPage.locator('#journey-btn').click();
  await journeyPage.waitForSelector('#journey-panel:not([hidden])', { timeout: 1000 });
  await journeyPage.waitForTimeout(220);
  const journeyInitial = await journeyPage.evaluate(() => ({
    rows: document.querySelectorAll('.journey-item').length,
    groups: document.querySelectorAll('.journey-group').length,
    complete: document.getElementById('journey-complete').textContent,
    total: document.getElementById('journey-total').textContent,
    claimed: document.getElementById('journey-claimed').textContent,
    disabled: document.querySelectorAll('button.journey-claim:disabled').length,
    visible: !document.getElementById('journey-panel').hidden,
  }));
  check(journeyInitial.visible && journeyInitial.rows === 21 && journeyInitial.groups === 6, '桌面行记应打开并显示 21 条目标、6 个分组');
  check(journeyInitial.complete === '0' && journeyInitial.claimed === '0' && journeyInitial.total === '21' && journeyInitial.disabled === 21, '新档行记应为 0 完成 / 0 领取，全部目标未达成时不可领取');
  await journeyPage.screenshot({ path: join(shots, 'm0-23-journey.png') });
  await journeyPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    const stats = { attack: 100, hp: 500, defense: 20, agility: 30, combo: 0.05, crit: 0.05, stun: 0, dodge: 0.03, lifesteal: 0.02, counter: 0.03 };
    const makeItem = (slot) => ({ id: `journey-base-${slot}`, slotId: slot, qualityIndex: 8, name: `行者试器 ${slot + 1}`, power: 888, rune: slot < 9 ? 'crit' : 'essence', stats: { ...stats }, locked: false });
    c.state.equipped = Array.from({ length: 12 }, (_, index) => makeItem(index));
    c.state.tempers = Array.from({ length: 12 }, () => 10);
    c.state.stash = Array.from({ length: 10 }, (_, index) => ({ ...makeItem(0), id: `journey-stash-${index}` }));
    c.state.gearPresets[0] = { equipped: c.state.equipped.map((item) => (item ? { ...item, stats: { ...item.stats } } : null)), tempers: [...c.state.tempers] };
    c.state.chops = 1;
    c.state.drops = 1;
    c.state.rootLevel = 9;
    c.state.realmLevel = 8;
    c.state.cultivation = 0;
    c.state.towerCleared = 10;
    c.state.journeyClaimedMask = 0;
    c.state.essence = 0;
    c.state.chopCharges = 1;
    c.saveNow();
    c.emitState('charges');
  });
  await journeyPage.waitForTimeout(280);
  const journeyReady = await journeyPage.evaluate(() => ({
    complete: document.getElementById('journey-complete').textContent,
    claimed: document.getElementById('journey-claimed').textContent,
    enabled: document.querySelectorAll('button.journey-claim:not(:disabled)').length,
    badge: document.getElementById('journey-badge').hidden ? '' : document.getElementById('journey-badge').textContent,
  }));
  check(journeyReady.complete === '21' && journeyReady.claimed === '0' && journeyReady.enabled === 21, '所有条件达成后 21 条行记应全部可领取');
  check(journeyReady.badge === '21', '行记入口徽标应显示 21 项可领');
  const essenceBeforeJourney = (await gameState(journeyPage)).state.essence;
  for (let goalIndex = 0; goalIndex < 21; goalIndex += 1) {
    await journeyPage.locator(`button.journey-claim[data-journey="${goalIndex}"]`).click();
    await journeyPage.waitForTimeout(35);
  }
  await journeyPage.waitForTimeout(250);
  const journeyAfterAll = await gameState(journeyPage);
  check(journeyAfterAll.state.journeyClaimedMask === (1 << 21) - 1, '逐条领取后行记 21 位领取掩码应全部置位');
  check(journeyAfterAll.state.essence === essenceBeforeJourney + 1020, '全部行记应累计发放灵髓 1020');
  check((await journeyPage.locator('#journey-claimed').textContent()) === '21', '行记汇总应显示已领取 21');
  check((await journeyPage.locator('#honor-title').textContent()) === '建木行者', '全部行记领取后称号应变为「建木行者」');
  check(await journeyPage.locator('.hud-avatar.is-journeyman').count() === 1, '全部行记领取后应点亮行者头像框');
  check(await journeyPage.locator('#journey-badge').isHidden(), '全部领取后行记入口徽标应隐藏');
  await journeyPage.screenshot({ path: join(shots, 'm0-25-journey-all-claimed.png') });
  await journeyPage.locator('#journey-close').click();
  await journeyPage.waitForTimeout(180);
  check(!(await journeyPage.locator('#journey-panel').isVisible()), '桌面点 × 应关闭行记面板');
  await journeyPage.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await journeyPage.waitForFunction(() => Boolean(window.__JIANMU?.game?.isBooted), undefined, { timeout: 30000 });
  await journeyPage.waitForTimeout(350);
  const journeyAfterReload = await gameState(journeyPage);
  check(journeyAfterReload.state.journeyClaimedMask === (1 << 21) - 1, '行记领取状态应在重载后保留');
  check((await journeyPage.locator('#honor-title').textContent()) === '建木行者', '重载后「建木行者」称号与行者头像框仍应生效');
  check(await journeyPage.locator('.hud-avatar.is-journeyman').count() === 1, '重载后行者头像框仍应生效');
  await journeyPage.screenshot({ path: join(shots, 'm0-26-journey-title.png') });
  check(journeyErrors.length === 0, `行记流程不应有页面错误：${journeyErrors.join(' | ')}`);
  await journeyContext.close();

  // —— 无尽祟途：十层圆满入口、第 11 层起、每 5 层换祟厄、吉签继承、最高层与五层碑重入 ——
  const endlessContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const endlessPage = await endlessContext.newPage();
  const endlessErrors = [];
  endlessPage.on('pageerror', (error) => endlessErrors.push(`pageerror: ${error.message}`));
  await endlessPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(endlessPage);
  await endlessPage.waitForTimeout(160);
  await endlessPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    const stats = { attack: 500000, hp: 5000000, defense: 100000, agility: 5000, combo: 0.3, crit: 0.5, stun: 0.2, dodge: 0.2, lifesteal: 0.3, counter: 0.2 };
    c.state.equipped = Array.from({ length: 12 }, (_, index) => ({ id: `endless-${index}`, slotId: index, qualityIndex: 8, name: `无尽试器 ${index + 1}`, power: 9999, rune: index < 9 ? 'crit' : 'essence', stats: { ...stats }, locked: false }));
    c.state.tempers = Array.from({ length: 12 }, () => 10);
    c.state.towerCleared = 10;
    c.state.endlessBest = 0;
    c.state.rootLevel = 9;
    c.state.realmLevel = 8;
    c.state.cultivation = 0;
    c.state.journeyClaimedMask = 0;
    c.state.essence = 0;
    c.state.chopCharges = 15;
    c.saveNow();
    c.emitState('charges');
    window.__endlessLogs = [];
    window.__JIANMU.bus.on('trial-started', (payload) => {
      window.__endlessLogs.push({
        mode: payload.mode,
        floorNumber: payload.floorNumber,
        recordAvailable: payload.recordAvailable,
        reward: payload.reward,
        firstClear: payload.firstClear,
        victory: payload.result.victory,
        rounds: payload.result.rounds,
        affixId: payload.affix?.id ?? null,
        affixName: payload.affix?.name ?? '',
        boons: [...payload.boons],
        endlessBest: payload.endlessBest,
        towerCleared: payload.state.towerCleared,
      });
    });
  });
  await endlessPage.waitForTimeout(160);
  await endlessPage.locator('#trial-btn').click();
  await endlessPage.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  await endlessPage.waitForTimeout(240);
  const endlessFirst = await endlessPage.evaluate(() => ({
    last: window.__endlessLogs.at(-1),
    kicker: document.getElementById('trial-kicker').textContent,
    floorLabel: document.getElementById('trial-floor-label').textContent,
    rewardLabel: document.getElementById('trial-reward-label').textContent,
    reward: document.getElementById('trial-reward').textContent,
    affixBarVisible: !document.getElementById('trial-affix-bar').hidden,
    affixName: document.getElementById('trial-affix-name').textContent,
  }));
  check(endlessFirst.last?.mode === 'endless' && endlessFirst.last.floorNumber === 11, '十层圆满后点祟试应直接进入无尽祟途第 11 层');
  check(endlessFirst.last.affixId === 'frenzy' && endlessFirst.last.recordAvailable === true, '第 11 层应挂狂祟词缀且仍是新界首胜');
  check(endlessFirst.kicker.includes('无尽祟途') && endlessFirst.floorLabel.includes('无尽 · 第 11 层'), '无尽战斗标题应显示无尽祟途与当前层数');
  check(endlessFirst.affixBarVisible && endlessFirst.affixName === '狂祟', '无尽战斗应显示当前祟厄词条（第 11 层为狂祟）');
  check(endlessFirst.rewardLabel === '新界' && endlessFirst.reward.replace(/,/g, '') === String(endlessFirst.last.reward), '无尽新界首胜应显示本层灵髓奖励');
  await endlessPage.screenshot({ path: join(shots, 'm0-27-endless.png') });
  const endlessRoundLog = [];
  for (let floor = 11; floor <= 16; floor += 1) {
    await endlessPage.waitForFunction((target) => {
      const panel = document.getElementById('trial-panel');
      const label = document.getElementById('trial-floor-label');
      return Boolean(panel && !panel.hidden && label && label.textContent.includes(`第 ${target} 层`));
    }, floor, { timeout: 5000 });
    await endlessPage.waitForTimeout(90);
    if (floor === 16) await endlessPage.screenshot({ path: join(shots, 'm0-29-endless-bulwark.png') });
    const skipBtn = endlessPage.locator('#trial-skip');
    if (await skipBtn.isVisible()) await skipBtn.click();
    await endlessPage.waitForSelector('#trial-result:not([hidden])', { timeout: 4000 });
    await endlessPage.waitForTimeout(100);
    const round = await endlessPage.evaluate(() => ({
      ...window.__endlessLogs.at(-1),
      title: document.getElementById('trial-result-title').textContent,
      rewardText: document.getElementById('trial-result-reward').textContent,
      nextHidden: document.getElementById('trial-next').hidden,
      nextText: document.getElementById('trial-next').textContent,
    }));
    endlessRoundLog.push(round);
    check(round.mode === 'endless' && round.floorNumber === floor && round.victory === true, `无尽第 ${floor} 层应正常结算并胜利`);
    check(round.firstClear === true && round.endlessBest === floor, `无尽新纪录应推进到第 ${floor} 层并发放首胜`);
    check(round.recordAvailable === true, `无尽第 ${floor} 层应为可刷新纪录的新界`);
    if (floor === 11) {
      check(round.title === '新界已越' && round.rewardText.includes('新界首胜') && round.rewardText.includes('最高 11 层'), '第 11 层首胜结果应显示新界已越与最高 11 层');
      await endlessPage.screenshot({ path: join(shots, 'm0-28-endless-victory.png') });
    }
    check(!round.nextHidden && round.nextText === '择签 · 下一层', `无尽第 ${floor} 层胜利后应提供择签下一层`);
    if (floor < 16) {
      await endlessPage.locator('#trial-next').click();
      await endlessPage.waitForSelector('#trial-boon-overlay:not([hidden])', { timeout: 1000 });
      await endlessPage.locator('#trial-boon-options button[data-boon="edge"]').click();
    }
  }
  check(endlessRoundLog.slice(0, 5).every((round) => round.affixId === 'frenzy'), '无尽第 11–15 层应保持狂祟词缀');
  check(endlessRoundLog[5].affixId === 'bulwark' && endlessRoundLog[5].affixName === '坚壁', '无尽第 16 层起应轮换为坚壁词缀');
  check(endlessRoundLog.every((round, index) => round.boons.length === index), '无尽连续通关应逐层继承之前选择的吉签');
  check(endlessRoundLog[5].boons.every((boon) => boon === 'edge'), '连续选择破锋签应记入本趟祟途吉签');
  const endlessSumRewards = endlessRoundLog.reduce((sum, round) => sum + round.reward, 0);
  const afterEndlessRun = await gameState(endlessPage);
  check(afterEndlessRun.state.endlessBest === 16 && afterEndlessRun.state.towerCleared === 10, '无尽第 16 层胜利后 endlessBest 应为 16 且不影响十层 towerCleared');
  check(afterEndlessRun.state.essence === endlessSumRewards, '无尽新界首胜灵髓应与各层奖励合计一致');
  await endlessPage.locator('#trial-done').click();
  await endlessPage.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });
  await endlessPage.waitForTimeout(120);
  await endlessPage.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await endlessPage.waitForFunction(() => Boolean(window.__JIANMU?.game?.isBooted), undefined, { timeout: 30000 });
  await endlessPage.waitForTimeout(300);
  await endlessPage.evaluate(() => window.__JIANMU.controller.setAutoStartTrial(true));
  const afterEndlessReload = await gameState(endlessPage);
  check(afterEndlessReload.state.endlessBest === 16 && afterEndlessReload.state.towerCleared === 10, '无尽最高层纪录应在刷新后保留');
  check((await endlessPage.locator('#trial-btn').getAttribute('title')).includes('无尽祟途') && (await endlessPage.locator('#trial-btn').getAttribute('title')).includes('最高 16 层'), '通关祟试入口提示应显示已解锁无尽与最高纪录');
  await endlessPage.evaluate(() => {
    window.__endlessLogs = [];
    window.__JIANMU.bus.on('trial-started', (payload) => {
      window.__endlessLogs.push({
        mode: payload.mode,
        floorNumber: payload.floorNumber,
        recordAvailable: payload.recordAvailable,
        reward: payload.reward,
        firstClear: payload.firstClear,
        victory: payload.result.victory,
        rounds: payload.result.rounds,
        affixId: payload.affix?.id ?? null,
        affixName: payload.affix?.name ?? '',
        boons: [...payload.boons],
        endlessBest: payload.endlessBest,
        towerCleared: payload.state.towerCleared,
      });
    });
  });
  // 从五层碑重入：最高 16 层 → 从第 16 层出发，旧层不再发首胜。
  await endlessPage.locator('#trial-btn').click();
  await endlessPage.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  await endlessPage.waitForTimeout(240);
  const endlessReplay = await endlessPage.evaluate(() => ({
    last: window.__endlessLogs.at(-1),
    rewardLabel: document.getElementById('trial-reward-label').textContent,
    reward: document.getElementById('trial-reward').textContent,
    affixName: document.getElementById('trial-affix-name').textContent,
    best: document.getElementById('trial-best').textContent,
  }));
  check(endlessReplay.last?.mode === 'endless' && endlessReplay.last.floorNumber === 16, '失败或止步后重入应从五层碑第 16 层出发');
  check(endlessReplay.last.recordAvailable === false && endlessReplay.last.reward === 0, '重游已越过的旧层不应再发新界首胜灵髓');
  check(endlessReplay.rewardLabel === '已越' && endlessReplay.reward === '0', '旧层战斗头部应标明已越、灵髓 0');
  check(endlessReplay.last.affixId === 'bulwark' && endlessReplay.affixName === '坚壁', '重入第 16 层仍应面对同一坚壁词缀');
  if (await endlessPage.locator('#trial-skip').isVisible()) await endlessPage.locator('#trial-skip').click();
  await endlessPage.waitForSelector('#trial-result:not([hidden])', { timeout: 4000 });
  await endlessPage.waitForTimeout(100);
  const endlessReplayResult = await endlessPage.evaluate(() => ({
    title: document.getElementById('trial-result-title').textContent,
    reward: document.getElementById('trial-result-reward').textContent,
    nextHidden: document.getElementById('trial-next').hidden,
    done: document.getElementById('trial-done').textContent,
  }));
  check(endlessReplayResult.title === '祟退' && endlessReplayResult.reward.includes('此界已越') && !endlessReplayResult.reward.includes('灵髓 +'), '重游旧层胜利应显示此界已越且无首胜灵髓');
  check(!endlessReplayResult.nextHidden && endlessReplayResult.done === '止步', '重游旧层胜利仍可继续择签或止步');
  const replayState = await gameState(endlessPage);
  check(replayState.state.endlessBest === 16, '重游旧层不改变最高 16 层纪录');
  await endlessPage.locator('#trial-done').click();
  await endlessPage.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });
  await endlessPage.waitForTimeout(120);
  await endlessPage.screenshot({ path: join(shots, 'm0-30-endless-record.png') });
  // 弱器装从五层碑重入 → 失败保留最高纪录，可再入祟途（从第 16 层出发，吉签已清空）。
  await endlessPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.state.equipped = Array.from({ length: 12 }, () => null);
    c.state.tempers = Array.from({ length: 12 }, () => 0);
    c.state.rootLevel = 1;
    c.state.realmLevel = 0;
    c.state.cultivation = 0;
    c.saveNow();
    c.emitState('charges');
  });
  await endlessPage.waitForTimeout(150);
  await endlessPage.locator('#trial-btn').click();
  await endlessPage.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  await endlessPage.waitForTimeout(230);
  const endlessWeakStart = await endlessPage.evaluate(() => window.__endlessLogs.at(-1));
  check(endlessWeakStart?.floorNumber === 16 && endlessWeakStart.mode === 'endless', '失败前仍从五层碑第 16 层出发');
  if (await endlessPage.locator('#trial-skip').isVisible()) await endlessPage.locator('#trial-skip').click();
  await endlessPage.waitForSelector('#trial-result:not([hidden])', { timeout: 4000 });
  await endlessPage.waitForTimeout(100);
  const endlessDefeat = await endlessPage.evaluate(() => ({
    title: document.getElementById('trial-result-title').textContent,
    reward: document.getElementById('trial-result-reward').textContent,
    tip: document.getElementById('trial-tip').textContent,
    retryHidden: document.getElementById('trial-retry').hidden,
    retryText: document.getElementById('trial-retry').textContent,
    nextHidden: document.getElementById('trial-next').hidden,
    done: document.getElementById('trial-done').textContent,
  }));
  check(endlessDefeat.title === '力有不逮' || endlessDefeat.title === '劫数已尽', '弱器装挑战无尽高层应失败并显示败因');
  check(endlessDefeat.reward.includes('最高 16 层保留') && !endlessDefeat.retryHidden && endlessDefeat.retryText === '再入祟途' && endlessDefeat.nextHidden, '无尽失败应保留最高纪录并显示再入祟途');
  const afterEndlessDefeat = await gameState(endlessPage);
  check(afterEndlessDefeat.state.endlessBest === 16 && afterEndlessDefeat.state.towerCleared === 10, '失败不得清空最高层纪录或十层圆满进度');
  await endlessPage.screenshot({ path: join(shots, 'm0-31-endless-defeat.png') });
  await endlessPage.locator('#trial-retry').click();
  await endlessPage.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
  await endlessPage.waitForTimeout(230);
  const endlessRetryStart = await endlessPage.evaluate(() => window.__endlessLogs.at(-1));
  check(endlessRetryStart?.mode === 'endless' && endlessRetryStart.floorNumber === 16 && endlessRetryStart.boons.length === 0, '点再入祟途应从第 16 层重新开始且清空本趟吉签');
  await endlessPage.locator('#trial-close').click();
  await endlessPage.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });
  check(endlessErrors.length === 0, `无尽祟途流程不应有页面错误：${endlessErrors.join(' | ')}`);
  await endlessContext.close();

  // —— 境界法相：结丹自动弹出三选一、首次免费/转修灵髓48、三条道途的被动+开局吉签与外观进化 ——
  const evolutionContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const evolutionPage = await evolutionContext.newPage();
  const evolutionErrors = [];
  evolutionPage.on('pageerror', (error) => evolutionErrors.push(`pageerror: ${error.message}`));
  await evolutionPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(evolutionPage);
  await evolutionPage.waitForTimeout(160);
  const readHeroVisual = () => evolutionPage.evaluate(() => {
    const scene = window.__JIANMU.game.scene.getScene('ChopScene');
    return { key: scene.evolutionVisualKey, stage: scene.evolutionStage, model: scene.evolutionModelKey, texture: scene.hero?.texture?.key ?? '' };
  });
  await evolutionPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    const stats = { attack: 1200, hp: 9000, defense: 400, agility: 300, combo: 0, crit: 0, stun: 0, dodge: 0, lifesteal: 0, counter: 0 };
    c.state.realmLevel = 1;
    c.state.cultivation = 90;
    c.state.evolutionPath = null;
    c.state.rootLevel = 3;
    c.state.equipped = Array.from({ length: 12 }, (_, index) => ({ id: `evo-${index}`, slotId: index, qualityIndex: 8, name: `法相试器 ${index + 1}`, power: 666, rune: 'ring', stats: { ...stats }, locked: false }));
    c.state.tempers = Array.from({ length: 12 }, () => 10);
    c.state.towerCleared = 0;
    c.state.endlessBest = 0;
    c.state.journeyClaimedMask = 0;
    c.state.essence = 500;
    c.state.chopCharges = 10;
    c.saveNow();
    c.emitState('charges');
    window.__evoLogs = [];
    window.__JIANMU.bus.on('trial-started', (payload) => {
      window.__evoLogs.push({
        mode: payload.mode,
        floorNumber: payload.floorNumber,
        title: payload.player.title,
        stats: { ...payload.player.stats },
        boons: [...payload.boons],
        evolutionPath: payload.evolutionPath,
        evolutionStage: payload.evolutionStage,
        victory: payload.result.victory,
      });
    });
  });
  await evolutionPage.waitForTimeout(180);
  check((await readHeroVisual()).key === 'unbound:1', '筑基未择道时角色只有金环道基外观');
  check((await evolutionPage.locator('#evolution-badge').isHidden()), '结丹前不应出现法相提醒徽标');
  check(((await evolutionPage.locator('#evolution-btn').getAttribute('title')) ?? '').includes('结成金丹后解锁'), '结丹前法相入口提示应说明结成金丹后解锁');
  await evolutionPage.locator('#breakthrough-btn').click();
  await evolutionPage.waitForSelector('#breakthrough-overlay:not([hidden])', { timeout: 1000 });
  await evolutionPage.waitForTimeout(120);
  check((await evolutionPage.locator('#breakthrough-realm').textContent()) === '结丹', '结丹突破演出应显示结丹');
  check(((await evolutionPage.locator('#breakthrough-reward').textContent()) ?? '').includes('可择定法相道途'), '结丹突破演出应提示可择定法相道途');
  await evolutionPage.waitForSelector('#evolution-panel:not([hidden])', { timeout: 4500 });
  await evolutionPage.waitForTimeout(220);
  const evolutionReady = await evolutionPage.evaluate(() => ({
    realm: window.__JIANMU.controller.state.realmLevel,
    path: window.__JIANMU.controller.state.evolutionPath,
    paths: document.querySelectorAll('.evolution-path').length,
    enabled: document.querySelectorAll('.evolution-choose:not(:disabled)').length,
    badge: document.getElementById('evolution-badge').hidden ? '' : document.getElementById('evolution-badge').textContent,
    current: document.getElementById('evolution-current').textContent,
  }));
  check(evolutionReady.realm === 2 && evolutionReady.path === null, '突破到结丹后尚未择道（path=null）');
  check(evolutionReady.paths === 3 && evolutionReady.enabled === 3 && evolutionReady.badge === '!', '结丹后应自动弹出三条可选道途与法相提醒');
  check(evolutionReady.current.includes('尚未择定道途') && evolutionReady.current.includes('首次择道免费'), '未择道时法相面板应提示首次免费');
  check((await readHeroVisual()).key === 'unbound:2', '结丹未择道时角色应显示法器灵环的未择道外观');
  await evolutionPage.screenshot({ path: join(shots, 'm0-32-evolution-panel.png') });
  const essenceBeforeFirstChoice = (await gameState(evolutionPage)).state.essence;
  await evolutionPage.locator('.evolution-choose[data-path="verdant"]').click();
  await evolutionPage.waitForTimeout(320);
  const evolutionFirstChoice = await gameState(evolutionPage);
  check(evolutionFirstChoice.state.evolutionPath === 'verdant', '点击青木道应保存 evolutionPath=verdant');
  check(evolutionFirstChoice.state.essence === essenceBeforeFirstChoice, '首次择定道途应免费，不扣灵髓');
  check(((await evolutionPage.locator('#hud-toast').textContent()) ?? '').includes('择定道途·青木道 · 青芽初萌'), '首次择道应提示道途与当前法相名');
  check(await evolutionPage.locator('#evolution-badge').isHidden(), '择定道途后提醒徽标应消失');
  check(await evolutionPage.locator('.hud-avatar.evo-verdant.is-evolved').count() === 1 && (await evolutionPage.locator('.hud-avatar').textContent()) === '木', '择定青木道后头像应换成青木法相印「木」与绿色光环');
  check(((await evolutionPage.locator('.hero-line').textContent()) ?? '').includes('青芽初萌'), '主界面称号行应显示青木道当前法相「青芽初萌」');
  check((await readHeroVisual()).key === 'verdant:1', '青木初相应切换为 verdant:1 角色外观');
  const verdantStage1Visual = await readHeroVisual();
  check(verdantStage1Visual.stage === 1 && verdantStage1Visual.model === 'evo-verdant-1' && verdantStage1Visual.texture === 'evo-verdant-1', '青木初相应真正整身替换为 evolution_verdant_1 模型，而不是原模型加叠层');
  await evolutionPage.locator('#evolution-close').click();
  await evolutionPage.waitForTimeout(150);
  await evolutionPage.evaluate(() => { document.getElementById('hud-toast').hidden = true; });
  await evolutionPage.waitForTimeout(2100);
  await evolutionPage.screenshot({ path: join(shots, 'm0-33-hero-verdant-stage1.png') });

  const startTrialAndRead = async () => {
    await evolutionPage.locator('#trial-btn').click();
    await evolutionPage.waitForSelector('#trial-panel:not([hidden])', { timeout: 1500 });
    await evolutionPage.waitForTimeout(280);
    const payload = await evolutionPage.evaluate(() => window.__evoLogs.at(-1));
    await evolutionPage.locator('#trial-close').click();
    await evolutionPage.waitForSelector('#trial-panel', { state: 'hidden', timeout: 1000 });
    await evolutionPage.waitForTimeout(220);
    return payload;
  };
  const essenceAfterVerdantChoice = (await gameState(evolutionPage)).state.essence;
  const trialVerdant = await startTrialAndRead();
  const essenceAfterVerdantTrial = (await gameState(evolutionPage)).state.essence;
  check(trialVerdant?.evolutionPath === 'verdant' && trialVerdant.evolutionStage === 1 && trialVerdant.title === '青木道 · 青芽初萌', '祟试应携带青木道·青芽初萌法相与1阶标记');
  check(JSON.stringify(trialVerdant.boons) === '["guard"]', '青木初相每趟祟试应额外携带1张镇岳签');
  check(trialVerdant.victory === true && essenceAfterVerdantTrial > essenceAfterVerdantChoice, '青木初相祟试应胜利并正常获得首胜灵髓');
  await evolutionPage.locator('#evolution-btn').click();
  await evolutionPage.waitForSelector('#evolution-panel:not([hidden])', { timeout: 1000 });
  await evolutionPage.waitForTimeout(180);
  const essenceBeforeCrimsonSwitch = (await gameState(evolutionPage)).state.essence;
  await evolutionPage.locator('.evolution-choose[data-path="crimson"]').click();
  await evolutionPage.waitForTimeout(300);
  const essenceAfterCrimsonSwitch = (await gameState(evolutionPage)).state.essence;
  check(essenceBeforeCrimsonSwitch - essenceAfterCrimsonSwitch === 48, '转修另一条道途应扣除灵髓 48');
  check((await gameState(evolutionPage)).state.evolutionPath === 'crimson', '转修后应保存 evolutionPath=crimson');
  await evolutionPage.locator('#evolution-close').click();
  await evolutionPage.waitForTimeout(140);
  const trialCrimson = await startTrialAndRead();
  check(trialCrimson?.evolutionPath === 'crimson' && trialCrimson.title === '赤霄道 · 丹火凝芒', '祟试应切换为赤霄道·丹火凝芒法相');
  check(JSON.stringify(trialCrimson.boons) === '["edge"]', '赤霄初相每趟祟试应额外携带1张破锋签');
  await evolutionPage.locator('#evolution-btn').click();
  await evolutionPage.waitForSelector('#evolution-panel:not([hidden])', { timeout: 1000 });
  await evolutionPage.waitForTimeout(180);
  const essenceBeforeLunarSwitch = (await gameState(evolutionPage)).state.essence;
  await evolutionPage.locator('.evolution-choose[data-path="lunar"]').click();
  await evolutionPage.waitForTimeout(300);
  check((await gameState(evolutionPage)).state.evolutionPath === 'lunar' && essenceBeforeLunarSwitch - (await gameState(evolutionPage)).state.essence === 48, '第二次转修到玄月道也应扣灵髓 48 并保存路径');
  await evolutionPage.locator('#evolution-close').click();
  await evolutionPage.waitForTimeout(140);
  const trialLunar = await startTrialAndRead();
  check(trialLunar?.evolutionPath === 'lunar' && trialLunar.title === '玄月道 · 月华入怀', '祟试应切换为玄月道·月华入怀法相');
  check(JSON.stringify(trialLunar.boons) === '["wind"]', '玄月初相每趟祟试应额外携带1张流云签');
  check(trialVerdant.stats.hp > trialCrimson.stats.hp && trialVerdant.stats.defense > trialCrimson.stats.defense && trialVerdant.stats.counter > trialCrimson.stats.counter, '青木道被动应提高生命/防御/反击（相比赤霄）');
  check(trialCrimson.stats.attack > trialVerdant.stats.attack && trialCrimson.stats.crit > trialVerdant.stats.crit, '赤霄道被动应提高攻击/暴击（相比青木）');
  check(trialLunar.stats.agility > trialCrimson.stats.agility && trialLunar.stats.combo > trialVerdant.stats.combo && trialLunar.stats.lifesteal > trialVerdant.stats.lifesteal, '玄月道被动应提高敏捷/连击/吸血（相比其他道途）');
  await evolutionPage.evaluate(() => window.__JIANMU.controller.debugSetCultivation(0, 3));
  await evolutionPage.waitForTimeout(200);
  const lunarStage2 = await readHeroVisual();
  check(lunarStage2.key === 'lunar:2' && lunarStage2.stage === 2 && lunarStage2.model === 'evo-lunar-2' && lunarStage2.texture === 'evo-lunar-2', '元婴境玄月法相应整身替换为 evolution_lunar_2 模型');
  check((await evolutionPage.locator('.hud-avatar.evo-lunar').count()) === 1 && ((await evolutionPage.locator('.hero-line').textContent()) ?? '').includes('星纱踏影'), '元婴境应显示玄月道法相头像与星纱踏影称号行');
  await evolutionPage.evaluate(() => window.__JIANMU.controller.debugSetCultivation(0, 5));
  await evolutionPage.waitForTimeout(200);
  const lunarStage3 = await readHeroVisual();
  check(lunarStage3.key === 'lunar:3' && lunarStage3.stage === 3 && lunarStage3.model === 'evo-lunar-3' && lunarStage3.texture === 'evo-lunar-3', '炼虚境玄月法相应整身替换为 evolution_lunar_3 模型');
  await evolutionPage.evaluate(() => window.__JIANMU.controller.debugSetCultivation(0, 8));
  await evolutionPage.waitForTimeout(300);
  const lunarStage4 = await readHeroVisual();
  check(lunarStage4.key === 'lunar:4' && lunarStage4.stage === 4 && lunarStage4.model === 'evo-lunar-4' && lunarStage4.texture === 'evo-lunar-4', '大乘/真仙境界玄月法相应整身替换为 evolution_lunar_4 模型');
  check(((await evolutionPage.locator('.hero-line').textContent()) ?? '').includes('归月道果'), '真仙境玄月法相称号行应显示归月道果');
  await evolutionPage.evaluate(() => { document.getElementById('hud-toast').hidden = true; });
  await evolutionPage.waitForTimeout(2100);
  await evolutionPage.screenshot({ path: join(shots, 'm0-36-hero-lunar.png') });
  await evolutionPage.locator('#evolution-btn').click();
  await evolutionPage.waitForSelector('#evolution-panel:not([hidden])', { timeout: 1000 });
  await evolutionPage.waitForTimeout(180);
  await evolutionPage.locator('.evolution-choose[data-path="crimson"]').click();
  await evolutionPage.waitForTimeout(260);
  await evolutionPage.locator('#evolution-close').click();
  await evolutionPage.waitForTimeout(160);
  await evolutionPage.evaluate(() => { document.getElementById('hud-toast').hidden = true; });
  await evolutionPage.waitForTimeout(2100);
  const crimsonStage4 = await readHeroVisual();
  check(crimsonStage4.key === 'crimson:4' && crimsonStage4.model === 'evo-crimson-4' && crimsonStage4.texture === 'evo-crimson-4', '真仙境转修赤霄道应整身替换为 evolution_crimson_4 模型');
  check(await evolutionPage.locator('.hud-avatar.evo-crimson').count() === 1, '转修赤霄后头像应换成赤霄焰印');
  await evolutionPage.screenshot({ path: join(shots, 'm0-35-hero-crimson.png') });
  await evolutionPage.locator('#evolution-btn').click();
  await evolutionPage.waitForSelector('#evolution-panel:not([hidden])', { timeout: 1000 });
  await evolutionPage.waitForTimeout(180);
  await evolutionPage.locator('.evolution-choose[data-path="verdant"]').click();
  await evolutionPage.waitForTimeout(260);
  await evolutionPage.locator('#evolution-close').click();
  await evolutionPage.waitForTimeout(160);
  await evolutionPage.evaluate(() => { document.getElementById('hud-toast').hidden = true; });
  await evolutionPage.waitForTimeout(2100);
  const verdantStage4 = await readHeroVisual();
  check(verdantStage4.key === 'verdant:4' && verdantStage4.model === 'evo-verdant-4' && verdantStage4.texture === 'evo-verdant-4', '真仙境转修青木道应整身替换为 evolution_verdant_4 模型');
  check(await evolutionPage.locator('.hud-avatar.evo-verdant.is-evolved').count() === 1, '转修青木后头像应换成青木叶印');
  await evolutionPage.screenshot({ path: join(shots, 'm0-34-hero-verdant.png') });
  const evolutionBeforeReload = await gameState(evolutionPage);
  await evolutionPage.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await evolutionPage.waitForFunction(() => Boolean(window.__JIANMU?.game?.isBooted), undefined, { timeout: 30000 });
  await evolutionPage.waitForTimeout(450);
  const evolutionAfterReload = await gameState(evolutionPage);
  const reloadedVisual = await readHeroVisual();
  check(evolutionAfterReload.state.evolutionPath === 'verdant' && evolutionAfterReload.state.realmLevel === 8, '法相道途与境界应在刷新后保留');
  check(reloadedVisual.key === 'verdant:4' && reloadedVisual.model === 'evo-verdant-4' && reloadedVisual.texture === 'evo-verdant-4', '刷新后仍应加载青木极境整身模型');
  check(((await evolutionPage.locator('.hero-line').textContent()) ?? '').includes('长生道果'), '刷新后称号行仍显示长生道果');
  check(await evolutionPage.locator('.hud-avatar.evo-verdant.is-evolved').count() === 1 && (await evolutionPage.locator('#evolution-badge').isHidden()), '刷新后青木头像与无提醒徽标状态应保留');
  check(evolutionBeforeReload.state.essence === evolutionAfterReload.state.essence, '刷新不应改变法相转修后的灵髓');
  check(evolutionErrors.length === 0, `境界法相流程不应有页面错误：${evolutionErrors.join(' | ')}`);
  await evolutionContext.close();

  // —— 异闻录：行记/异闻录切换、三卷图鉴、真实掉落发现、法相逐阶点亮、整身大图、分卷奖励、持久化与手机适配 ——
  const codexContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const codexPage = await codexContext.newPage();
  const codexErrors = [];
  codexPage.on('pageerror', (error) => codexErrors.push(`pageerror: ${error.message}`));
  await codexPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(codexPage);
  await codexPage.locator('#journey-btn').click();
  await codexPage.waitForSelector('#journey-panel:not([hidden])', { timeout: 1000 });
  await codexPage.waitForTimeout(180);
  check((await codexPage.locator('#journey-title').textContent()) === '行记', '默认打开行记面板时应停留在行记页');
  await codexPage.locator('#journey-tab-codex').click();
  await codexPage.waitForFunction(() => document.getElementById('codex-view') && !document.getElementById('codex-view').hidden, undefined, { timeout: 1000 });
  await codexPage.waitForTimeout(240);
  const codexInitial = await codexPage.evaluate(() => ({
    title: document.getElementById('journey-title')?.textContent,
    kicker: document.getElementById('journey-kicker')?.textContent,
    goalsHidden: Boolean(document.getElementById('journey-goals-view')?.hidden),
    viewHidden: Boolean(document.getElementById('codex-view')?.hidden),
    goalTabActive: document.getElementById('journey-tab-goals')?.classList.contains('is-active') === true,
    codexTabActive: document.getElementById('journey-tab-codex')?.classList.contains('is-active') === true,
    tabs: [...document.querySelectorAll('.codex-tab')].map((el) => el.textContent ?? ''),
    evoCards: document.querySelectorAll('.codex-evo-card').length,
    evoLocked: document.querySelectorAll('.codex-evo-card.is-locked').length,
    claimDisabled: document.querySelectorAll('.codex-claim:disabled').length,
  }));
  check(codexInitial.title === '异闻录' && codexInitial.goalsHidden && !codexInitial.viewHidden && codexInitial.codexTabActive && !codexInitial.goalTabActive, '行记面板内切到异闻录后应切换标题、页签与内容区');
  check((codexInitial.kicker ?? '').includes('建木异闻') && codexInitial.tabs.length === 3, '异闻录应显示建木异闻标题与三个分卷页签');
  check(codexInitial.tabs[0]?.includes('0 / 12') && codexInitial.tabs[1]?.includes('0 / 18') && codexInitial.tabs[2]?.includes('0 / 48'), '新档三卷图鉴计数应分别为 0/12、0/18、0/48');
  check(codexInitial.evoCards === 12 && codexInitial.evoLocked === 12 && codexInitial.claimDisabled === 1, '新档法相图录应有 12 张未点亮卡片，未集齐时领取按钮禁用');

  // 真实掉落发现：forceDrop 产出遗物后，器位×器纹组合及品质应写进图录（不再要求额外领取徽章）。
  await codexPage.evaluate(() => window.__JIANMU.controller.forceDrop(1));
  await codexPage.waitForTimeout(420);
  const codexAfterDrop = await gameState(codexPage);
  const codexRelicDiscoveredByDrop = codexAfterDrop.state.relicCodex.filter((quality) => quality >= 0).length === 1;
  check(codexRelicDiscoveredByDrop, '获得一件遗物后遗物图录应记录其器位×器纹组合');
  await codexPage.waitForFunction(() => [...document.querySelectorAll('.codex-tab')].some((el) => (el.textContent ?? '').includes('1 / 48')), undefined, { timeout: 1500 });
  await codexPage.locator('.codex-tab[data-codex-tab="relic"]').click();
  await codexPage.waitForTimeout(160);
  check(await codexPage.locator('.codex-relic-card:not(.is-locked)').count() === 1, '遗物图录对应格应点亮，其余 47 格保持未识');

  // 法相图录真实随道途与境界点亮（通过 debugSetCultivation 触发正式的 markCurrentEvolutionSeen）。
  await codexPage.locator('.codex-tab[data-codex-tab="evolution"]').click();
  await codexPage.waitForTimeout(140);
  await codexPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.state.evolutionPath = 'verdant';
    c.state.evolutionSeenMask = 0;
    c.state.realmLevel = 2;
    c.debugSetCultivation(0, 2);
  });
  await codexPage.waitForTimeout(240);
  check(await codexPage.locator('.codex-evo-card:not(.is-locked)').count() === 1 && await codexPage.locator('.codex-evo-card:not(.is-locked)[data-path="verdant"][data-stage="1"]').count() === 1, '结丹择青木后法相图录只点亮 verdant 1 阶');
  await codexPage.evaluate(() => window.__JIANMU.controller.debugSetCultivation(0, 8));
  await codexPage.waitForTimeout(240);
  check(await codexPage.locator('.codex-evo-card:not(.is-locked)').count() === 4, '青木到真仙应点亮该道途 1–4 阶整条进化链');
  await codexPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.state.evolutionPath = 'lunar';
    c.debugSetCultivation(0, 8);
  });
  await codexPage.waitForTimeout(260);
  check(await codexPage.locator('.codex-evo-card:not(.is-locked)').count() === 8, '转修玄月到真仙应再点亮玄月 1–4 阶，已点亮的青木四阶保留');

  // 完整图鉴状态：验证三卷计数、奖励按钮、整身大图，再逐卷领取奖励。
  await codexPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.state.evolutionSeenMask = 4095;
    c.state.towerCleared = 10;
    c.state.endlessBest = 26;
    c.state.relicCodex = Array.from({ length: 48 }, (_, index) => ((index * 5) % 9));
    c.state.codexClaimedMask = 0;
    c.saveNow();
    c.emitState('charges');
  });
  await codexPage.waitForTimeout(360);
  const codexReady = await codexPage.evaluate(() => ({
    tabs: [...document.querySelectorAll('.codex-tab')].map((el) => el.textContent ?? ''),
    evoUnlocked: document.querySelectorAll('.codex-evo-card:not(.is-locked)').length,
    evoLocked: document.querySelectorAll('.codex-evo-card.is-locked').length,
    claimEnabled: document.querySelectorAll('.codex-claim:not(:disabled)').length,
    claimText: document.querySelector('.codex-claim')?.textContent ?? '',
  }));
  check(codexReady.evoUnlocked === 12 && codexReady.evoLocked === 0 && codexReady.claimEnabled === 1, '集齐法相图录后 12 张整身模型应全部点亮且领取按钮启用');
  check(codexReady.tabs[0]?.includes('12 / 12') && codexReady.tabs[1]?.includes('18 / 18') && codexReady.tabs[2]?.includes('48 / 48') && codexReady.claimText.includes('桃露 +3') && codexReady.claimText.includes('灵髓 +60'), '三卷集齐计数与法相图录分卷奖励文案应正确');
  await codexPage.screenshot({ path: join(shots, 'm0-38-codex-evolution.png') });

  await codexPage.locator('.codex-tab[data-codex-tab="shadow"]').click();
  await codexPage.waitForTimeout(220);
  const codexShadowReady = await codexPage.evaluate(() => ({
    total: document.querySelectorAll('.codex-shadow-card').length,
    unlocked: document.querySelectorAll('.codex-shadow-card:not(.is-locked)').length,
    tower: document.querySelectorAll('.codex-shadow-card:not(.is-locked) .codex-status').length,
    claimEnabled: document.querySelectorAll('.codex-claim:not(:disabled)').length,
  }));
  check(codexShadowReady.total === 18 && codexShadowReady.unlocked === 18 && codexShadowReady.claimEnabled === 1, '塔十层、四祟厄、四座无尽碑全部解锁后祟影异闻应点亮 18 条并可领奖');
  await codexPage.screenshot({ path: join(shots, 'm0-39-codex-shadow.png') });

  await codexPage.locator('.codex-tab[data-codex-tab="relic"]').click();
  await codexPage.waitForTimeout(220);
  check(await codexPage.locator('.codex-relic-card').count() === 48 && await codexPage.locator('.codex-relic-card:not(.is-locked)').count() === 48, '遗物图录应显示 12 器位×4 器纹共 48 格且可全部点亮');
  await codexPage.screenshot({ path: join(shots, 'm0-40-codex-relic.png') });

  await codexPage.locator('.codex-tab[data-codex-tab="evolution"]').click();
  await codexPage.waitForTimeout(180);
  await codexPage.locator('.codex-evo-card[data-path="lunar"][data-stage="4"]').click();
  await codexPage.waitForFunction(() => !document.getElementById('codex-lightbox').hidden, undefined, { timeout: 1000 });
  await codexPage.waitForTimeout(260);
  const codexLightbox = await codexPage.evaluate(() => ({
    visible: !document.getElementById('codex-lightbox').hidden,
    src: document.getElementById('codex-lightbox-img').getAttribute('src') ?? '',
    title: document.getElementById('codex-lightbox-title')?.textContent ?? '',
    desc: document.getElementById('codex-lightbox-desc')?.textContent ?? '',
  }));
  check(codexLightbox.visible && codexLightbox.src.includes('evolution_lunar_4') && codexLightbox.title.includes('归月道果'), '点击已点亮法相大卡应弹出对应整身模型大图');
  check(codexLightbox.desc.includes('满月星河') && codexLightbox.desc.includes('每趟祟试开局'), '法相大图应显示形象说明、当前被动与开局吉签');
  await codexPage.screenshot({ path: join(shots, 'm0-41-codex-lightbox.png') });
  await codexPage.keyboard.press('Escape');
  await codexPage.waitForTimeout(180);
  check(await codexPage.locator('#codex-lightbox').isHidden() && await codexPage.locator('#journey-panel').isVisible(), 'Escape 应先关闭法相大图并保留异闻录面板');

  const codexEssenceBeforeClaims = (await gameState(codexPage)).state.essence;
  await codexPage.locator('.codex-claim:not(:disabled)').click();
  await codexPage.waitForTimeout(260);
  const codexAfterEvolutionClaim = await gameState(codexPage);
  check(codexAfterEvolutionClaim.state.codexClaimedMask === 1 && codexAfterEvolutionClaim.state.essence === codexEssenceBeforeClaims + 60, '领取法相图录分卷奖励应发灵髓 +60 并置位领取掩码');
  check((await codexPage.locator('.codex-claim').textContent()) === '已领分卷奖励' && await codexPage.locator('.codex-claim').isDisabled(), '领取后法相图录奖励按钮应变为已领并禁用');
  await codexPage.locator('.codex-tab[data-codex-tab="shadow"]').click();
  await codexPage.waitForTimeout(180);
  await codexPage.locator('.codex-claim:not(:disabled)').click();
  await codexPage.waitForTimeout(240);
  await codexPage.locator('.codex-tab[data-codex-tab="relic"]').click();
  await codexPage.waitForTimeout(180);
  await codexPage.locator('.codex-claim:not(:disabled)').click();
  await codexPage.waitForTimeout(280);
  const codexAfterClaims = await gameState(codexPage);
  check(codexAfterClaims.state.codexClaimedMask === 7 && codexAfterClaims.state.essence === codexEssenceBeforeClaims + 340, '三卷奖励合计应发灵髓 +340 并把领取掩码置为 7');
  check(await codexPage.locator('.codex-claim').isDisabled() && (await codexPage.locator('.codex-claim').textContent()) === '已领分卷奖励', '第三卷领取后按钮也应显示已领并禁止重复领取');

  await codexPage.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(codexPage);
  await codexPage.waitForTimeout(260);
  const codexReload = await gameState(codexPage);
  check(codexReload.state.evolutionSeenMask === 4095 && codexReload.state.towerCleared === 10 && codexReload.state.endlessBest === 26 && codexReload.state.codexClaimedMask === 7, '刷新后法相图录、祟影解锁进度与分卷领取掩码应完整保留');
  check(codexReload.state.relicCodex.length === 48 && codexReload.state.relicCodex.filter((quality) => Number.isInteger(quality) && quality >= 0 && quality < 9).length === 48, '刷新后遗物图录 48 格记录应保留');
  await codexPage.locator('#journey-btn').click();
  await codexPage.waitForSelector('#journey-panel:not([hidden])', { timeout: 1000 });
  await codexPage.waitForTimeout(160);
  await codexPage.locator('#journey-tab-codex').click();
  await codexPage.waitForTimeout(220);
  check((await codexPage.locator('.codex-tab').allTextContents()).join('|').includes('12 / 12') && await codexPage.locator('.codex-evo-card:not(.is-locked)').count() === 12, '刷新后重新打开异闻录应仍显示完整三卷记录');
  check(await codexPage.locator('.codex-claim').isDisabled() && (await codexPage.locator('.codex-claim').textContent()) === '已领分卷奖励', '刷新后法相图录已领状态应保留');
  await codexPage.locator('#journey-tab-goals').click();
  await codexPage.waitForTimeout(160);
  check((await codexPage.locator('#journey-title').textContent()) === '行记' && await codexPage.locator('#journey-goals-view').isVisible() && await codexPage.locator('#codex-view').isHidden(), '切回行记页签应恢复行记内容与标题');
  check(codexErrors.length === 0, `异闻录流程不应有页面错误：${codexErrors.join(' | ')}`);
  await codexContext.close();

  // 手机端异闻录：390×844、触屏切换、三卷页签与法相卡片不得横向溢出。
  const codexMobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const codexMobilePage = await codexMobileContext.newPage();
  const codexMobileErrors = [];
  codexMobilePage.on('pageerror', (error) => codexMobileErrors.push(`pageerror: ${error.message}`));
  await codexMobilePage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(codexMobilePage);
  await codexMobilePage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.state.realmLevel = 8;
    c.state.evolutionPath = 'verdant';
    c.state.evolutionSeenMask = 4095;
    c.state.towerCleared = 10;
    c.state.endlessBest = 26;
    c.state.relicCodex = Array.from({ length: 48 }, (_, index) => ((index * 5) % 9));
    c.state.codexClaimedMask = 0;
    c.saveNow();
    c.emitState('charges');
  });
  await codexMobilePage.waitForTimeout(220);
  await codexMobilePage.locator('#journey-btn').tap();
  await codexMobilePage.waitForSelector('#journey-panel:not([hidden])', { timeout: 1000 });
  await codexMobilePage.locator('#journey-tab-codex').tap();
  await codexMobilePage.waitForTimeout(280);
  const codexMobileFit = await codexMobilePage.evaluate(() => {
    const card = document.querySelector('.journey-card');
    const box = card.getBoundingClientRect();
    const view = document.getElementById('codex-view');
    const tabs = [...document.querySelectorAll('.codex-tab')].map((el) => { const r = el.getBoundingClientRect(); return { text: el.textContent ?? '', left: r.left, right: r.right }; });
    return {
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      left: box.left,
      right: box.right,
      top: box.top,
      bottom: box.bottom,
      scrollWidth: document.documentElement.scrollWidth,
      viewOverflow: view.scrollWidth - view.clientWidth,
      tabs,
      evoCards: document.querySelectorAll('.codex-evo-card').length,
      evoUnlocked: document.querySelectorAll('.codex-evo-card:not(.is-locked)').length,
      title: document.getElementById('journey-title')?.textContent,
    };
  });
  check(codexMobileFit.title === '异闻录' && codexMobileFit.evoCards === 12 && codexMobileFit.evoUnlocked === 12, '手机端点异闻录后应显示 12 张已点亮法相卡片');
  check(codexMobileFit.scrollWidth <= 390 && codexMobileFit.viewOverflow <= 1 && codexMobileFit.left >= 0 && codexMobileFit.right <= 390, '手机异闻录面板、页签与法相卡片不得横向溢出 390px 视口');
  check(codexMobileFit.tabs.length === 3 && codexMobileFit.tabs.every((tab) => tab.left >= 0 && tab.right <= 390), '手机三卷页签应全部留在视口内');
  await codexMobilePage.screenshot({ path: join(shots, 'm0-42-mobile-codex.png') });
  await codexMobilePage.locator('.codex-tab[data-codex-tab="shadow"]').tap();
  await codexMobilePage.waitForTimeout(200);
  check(await codexMobilePage.locator('.codex-shadow-card').count() === 18, '手机祟影异闻应显示 18 条记录');
  await codexMobilePage.locator('.codex-tab[data-codex-tab="relic"]').tap();
  await codexMobilePage.waitForTimeout(200);
  check(await codexMobilePage.locator('.codex-relic-card').count() === 48, '手机遗物图录应显示 48 格');
  await codexMobilePage.locator('.codex-tab[data-codex-tab="evolution"]').tap();
  await codexMobilePage.waitForTimeout(180);
  await codexMobilePage.locator('.codex-evo-card:not(.is-locked)').first().tap();
  await codexMobilePage.waitForTimeout(240);
  check(await codexMobilePage.locator('#codex-lightbox').isVisible() && await codexMobilePage.evaluate(() => document.documentElement.scrollWidth <= 390), '手机点击已点亮法相应打开大图且不产生横向溢出');
  await codexMobilePage.locator('#codex-lightbox-close').tap();
  await codexMobilePage.waitForTimeout(140);
  check(await codexMobilePage.locator('#codex-lightbox').isHidden(), '手机点 × 应关闭法相大图');
  check(codexMobileErrors.length === 0, `手机异闻录流程不应有页面错误：${codexMobileErrors.join(' | ')}`);
  await codexMobileContext.close();
  const codexTest = {
    tabs: 3,
    evolution: 12,
    shadow: 18,
    relic: 48,
    relicDiscoveredByDrop: codexRelicDiscoveredByDrop,
    evolutionSeenByStage: true,
    lightboxOpened: true,
    claimedMask: codexAfterClaims.state.codexClaimedMask,
    rewardEssence: codexAfterClaims.state.essence - codexEssenceBeforeClaims,
    reloadPersisted: true,
    mobileFit: codexMobileFit.scrollWidth <= 390 && codexMobileFit.viewOverflow <= 1,
    mobileTabs: 3,
  };

  // —— 战策：战前择策（破军/回春/镇岳）、战中战技日志、跨层重择、存档记忆与手机布局 ——
  let battleRenewalTriggered = false;
  let battleSunderTriggered = false;
  let battleAegisTriggered = false;
  let battleNextFloorPrepared = false;
  let battleSkillPersisted = false;
  let battleMobileFit = false;
  let battlePrepOptions = 0;
  let battleBulwarkTriggered = false;
  let battleInterruptTriggered = false;
  let battleIntentPreview = false;

  const attachBattleLogs = async (page) => page.evaluate(() => {
    window.__battleLogs = [];
    window.__prepLogs = [];
    window.__JIANMU.bus.on('trial-prepared', (payload) => {
      window.__prepLogs.push({
        floor: payload.floorNumber, skillId: payload.skillId, mode: payload.mode,
        enemy: payload.floor.enemy.name, intent: payload.intent ? payload.intent.name : null,
      });
    });
    window.__JIANMU.bus.on('trial-started', (payload) => {
      window.__battleLogs.push({
        floor: payload.floorNumber, skillId: payload.skillId, mode: payload.mode,
        victory: payload.result.victory, rounds: payload.result.rounds,
        skillEvents: payload.result.events.filter((event) => event.kind === 'skill').map((event) => ({
          round: event.round, text: event.text, damage: event.damage, heal: event.heal, hpPlayer: event.hpPlayer,
        })),
        intentEvents: payload.result.events.filter((event) => event.kind === 'intent').map((event) => ({ round: event.round, text: event.text })),
        shieldHits: payload.result.events.filter((event) => event.shield > 0).length,
        playerShield: payload.result.playerShield,
      });
    });
  });

  // 1) 新玩家正式路径：点祟试先开战前择策；选回春开打，实战触发青囊诀并回血。
  const battleContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const battlePage = await battleContext.newPage();
  const battleErrors = [];
  battlePage.on('pageerror', (error) => battleErrors.push(`pageerror: ${error.message}`));
  await battlePage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(battlePage);
  await battlePage.evaluate(() => window.__JIANMU.controller.setAutoStartTrial(false));
  await attachBattleLogs(battlePage);
  await battlePage.locator('#trial-btn').click();
  await battlePage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await battlePage.waitForTimeout(260);
  const battlePrep = await battlePage.evaluate(() => ({
    panel: !document.getElementById('trial-panel').hidden,
    prepHidden: document.getElementById('trial-prep-overlay').hidden,
    title: document.getElementById('trial-prep-kicker')?.textContent ?? '',
    sub: document.getElementById('trial-prep-sub')?.textContent ?? '',
    options: [...document.querySelectorAll('.trial-skill')].map((el) => ({ id: el.getAttribute('data-skill'), text: el.textContent ?? '', selected: el.classList.contains('is-selected') })),
    prepLogs: window.__prepLogs,
    battleLogs: window.__battleLogs,
    resultHidden: document.getElementById('trial-result').hidden,
  }));
  const battlePrepIntent = await battlePage.evaluate(() => ({
    hidden: document.getElementById('trial-prep-intent').hidden,
    text: document.getElementById('trial-prep-intent').textContent ?? '',
  }));
  battlePrepOptions = battlePrep.options.length;
  check(battlePrep.panel && !battlePrep.prepHidden && battlePrep.options.length === 5 && battlePrep.battleLogs.length === 0, '正式点祟试应先进入战前择策（五策），不直接模拟战斗');
  check(
    battlePrep.options[0]?.id === 'sunder' && battlePrep.options[0]?.selected
      && ['renewal', 'aegis', 'bulwark', 'interrupt'].every((id) => battlePrep.options.some((option) => option.id === id)),
    '新档战前应有五张战策卡（破军/回春/镇岳/磐石/截脉），默认选中破军',
  );
  check(
    battlePrepIntent.hidden && battlePrep.prepLogs[0]?.intent === null
      && battlePrep.options.some((option) => option.id === 'interrupt' && option.text.includes('此层无意图可截')),
    '第 1 层敌人不亮意图：战前不显示意图条，截脉卡应提示此层无意图可截',
  );
  check(battlePrep.title.includes('第 1 层') && battlePrep.sub.includes('窃叶魇') && battlePrep.prepLogs.length === 1 && battlePrep.prepLogs[0].skillId === 'sunder', '战前页面应显示敌方情报与当前战策，且尚未开始战斗');
  await battlePage.screenshot({ path: join(shots, 'm0-43-trial-prep.png') });
  await battlePage.locator('.trial-skill[data-skill="renewal"]').click();
  await battlePage.waitForTimeout(120);
  check(await battlePage.locator('.trial-skill.is-selected[data-skill="renewal"]').count() === 1, '点选回春战策后选中态应切到青囊诀');
  await battlePage.locator('#trial-prep-start').click();
  await battlePage.waitForFunction(() => window.__battleLogs.length === 1, undefined, { timeout: 2500 });
  await battlePage.waitForSelector('#trial-skill-bar.is-triggered', { timeout: 12000 });
  await battlePage.waitForTimeout(120);
  const battleRenewal = await battlePage.evaluate(() => ({
    log: window.__battleLogs[0],
    prepHidden: document.getElementById('trial-prep-overlay').hidden,
    skillName: document.getElementById('trial-skill-name')?.textContent ?? '',
    skillDesc: document.getElementById('trial-skill-desc')?.textContent ?? '',
    skillCount: document.getElementById('trial-skill-count')?.textContent ?? '',
    stateSkill: window.__JIANMU.controller.state.trialSkill,
    float: [...document.querySelectorAll('#trial-player-side .trial-float')].map((el) => el.textContent ?? ''),
    logLines: [...document.querySelectorAll('.trial-log-line')].map((el) => el.className + '|' + (el.textContent ?? '')),
  }));
  const renewalSkillEvent = battleRenewal.log.skillEvents.find((event) => event.heal > 0 && event.text.includes('青囊诀'));
  battleRenewalTriggered = Boolean(renewalSkillEvent) && battleRenewal.log.skillId === 'renewal';
  check(battleRenewal.prepHidden && battleRenewal.log.skillId === 'renewal' && battleRenewal.stateSkill === 'renewal', '择回春后入阵应隐藏战前页，按所选战策模拟并保存 trialSkill=renewal');
  check(Boolean(renewalSkillEvent) && renewalSkillEvent?.heal > 0 && renewalSkillEvent?.text.includes('青囊诀'), '回春战策在实战中低于半血应触发青囊诀并回血');
  check(
    battleRenewal.skillName.includes('回春') && battleRenewal.skillDesc.includes('24%') && battleRenewal.skillCount.includes('已触发')
      && battleRenewal.logLines.some((line) => line.includes('trial-log-line--skill') && line.includes('青囊诀'))
      && battleRenewal.float.some((text) => text.includes('青囊诀')),
    '战中战策条应显示回春、战技说明与触发次数，并写入战技日志、飘出回血战技飘字',
  );
  await battlePage.screenshot({ path: join(shots, 'm0-44-trial-skill-battle.png') });
  await battlePage.locator('#trial-skip').click();
  await battlePage.waitForSelector('#trial-result:not([hidden])', { timeout: 2000 });
  const battleRenewalResult = await battlePage.evaluate(() => ({
    count: document.getElementById('trial-skill-count')?.textContent ?? '',
    triggered: document.getElementById('trial-skill-bar')?.classList.contains('is-triggered'),
    stateSkill: window.__JIANMU.controller.state.trialSkill,
  }));
  check(battleRenewalResult.triggered && battleRenewalResult.count === `已触发 ${battleRenewal.log.skillEvents.length} 次`, '跳过演出后战策条仍应显示本场战技触发次数');
  await battlePage.locator('#trial-close').click();
  await battlePage.waitForTimeout(140);
  await battlePage.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(battlePage);
  await battlePage.evaluate(() => window.__JIANMU.controller.setAutoStartTrial(false));
  await attachBattleLogs(battlePage);
  await battlePage.locator('#trial-btn').click();
  await battlePage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await battlePage.waitForTimeout(160);
  const battlePersistedPrep = await battlePage.evaluate(() => ({
    stateSkill: window.__JIANMU.controller.state.trialSkill,
    selected: document.querySelector('.trial-skill.is-selected')?.getAttribute('data-skill'),
    prepLogs: window.__prepLogs,
  }));
  battleSkillPersisted = battlePersistedPrep.stateSkill === 'renewal' && battlePersistedPrep.selected === 'renewal' && battlePersistedPrep.prepLogs[0]?.skillId === 'renewal';
  check(battleSkillPersisted, '刷新后战前择策应记住上次选择的回春·青囊诀');
  await battlePage.locator('#trial-prep-cancel').click();
  await battlePage.waitForTimeout(140);
  check(await battlePage.locator('#trial-panel').isHidden(), '战前择策阶段点「暂退」应能正常取消并关闭祟试');
  check(battleErrors.length === 0, `战策/回春流程不应有页面错误：${battleErrors.join(' | ')}`);
  await battleContext.close();

  // 2) 破军：强器装保证首层胜利，每第3次出手的裂空斩应出现并可续到下一层再择策。
  const sunderContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const sunderPage = await sunderContext.newPage();
  const sunderErrors = [];
  sunderPage.on('pageerror', (error) => sunderErrors.push(`pageerror: ${error.message}`));
  await sunderPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(sunderPage);
  await sunderPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.setAutoStartTrial(false);
    c.state.equipped = Array.from({ length: 12 }, (_, index) => index === 0 ? {
      id: 'sunder-test-blade', slotId: 0, qualityIndex: 1, name: '试炼·断祟刃', power: 300, rune: 'crit',
      stats: { attack: 32, hp: 10000, defense: 200, agility: 100, combo: 0, crit: 0, stun: 0, dodge: 0, lifesteal: 0, counter: 0 }, locked: false,
    } : null);
    c.state.tempers = Array.from({ length: 12 }, () => 0);
    c.saveNow();
    c.emitState('charges');
  });
  await attachBattleLogs(sunderPage);
  await sunderPage.locator('#trial-btn').click();
  await sunderPage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await sunderPage.locator('#trial-prep-start').click();
  await sunderPage.waitForFunction(() => window.__battleLogs.length === 1, undefined, { timeout: 2500 });
  const sunderLog = await sunderPage.evaluate(() => window.__battleLogs[0]);
  const sunderFirst = sunderLog.skillEvents.find((event) => event.text.includes('裂空斩') && event.damage > 0);
  battleSunderTriggered = Boolean(sunderFirst) && sunderLog.skillId === 'sunder' && sunderLog.victory;
  check(Boolean(sunderFirst) && sunderLog.skillId === 'sunder' && sunderLog.victory, '破军战策应在每第3次出手追加无视闪避的裂空斩并拿到首胜');
  await sunderPage.waitForSelector('#trial-skip:not([hidden])', { timeout: 2000 });
  await sunderPage.locator('#trial-skip').click();
  await sunderPage.waitForSelector('#trial-result:not([hidden])', { timeout: 2500 });
  await sunderPage.locator('#trial-next').click();
  await sunderPage.waitForSelector('#trial-boon-overlay:not([hidden])', { timeout: 1500 });
  await sunderPage.locator('button[data-boon]').first().click();
  await sunderPage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await sunderPage.waitForTimeout(200);
  const sunderNextPrep = await sunderPage.evaluate(() => ({
    prepLogs: window.__prepLogs,
    selected: document.querySelector('.trial-skill.is-selected')?.getAttribute('data-skill'),
    kicker: document.getElementById('trial-prep-kicker')?.textContent ?? '',
    floorLabel: document.getElementById('trial-floor-label')?.textContent ?? '',
  }));
  battleNextFloorPrepared = sunderNextPrep.prepLogs.length === 2 && sunderNextPrep.prepLogs[1]?.floor === 2 && sunderNextPrep.prepLogs[1]?.skillId === 'sunder' && sunderNextPrep.selected === 'sunder';
  check(battleNextFloorPrepared && sunderNextPrep.kicker.includes('第 2 层'), '塔层获胜择签后下一层应再次打开战前择策，沿用上次破军并显示第 2 层');
  await sunderPage.locator('#trial-prep-cancel').click();
  await sunderPage.waitForTimeout(120);
  check(sunderErrors.length === 0, `破军/续层战策流程不应有页面错误：${sunderErrors.join(' | ')}`);
  await sunderContext.close();

  // 3) 镇岳：弱点器装进第6层，首次致命伤应触发镇岳印回血（随后可正常败北/重试）。
  const aegisContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const aegisPage = await aegisContext.newPage();
  const aegisErrors = [];
  aegisPage.on('pageerror', (error) => aegisErrors.push(`pageerror: ${error.message}`));
  await aegisPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(aegisPage);
  await aegisPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.setAutoStartTrial(false);
    c.state.towerCleared = 5;
    c.saveNow();
    c.emitState('charges');
  });
  await attachBattleLogs(aegisPage);
  await aegisPage.locator('#trial-btn').click();
  await aegisPage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await aegisPage.locator('.trial-skill[data-skill="aegis"]').click();
  await aegisPage.locator('#trial-prep-start').click();
  await aegisPage.waitForFunction(() => window.__battleLogs.length === 1, undefined, { timeout: 2500 });
  const aegisLog = await aegisPage.evaluate(() => window.__battleLogs[0]);
  const aegisEvent = aegisLog.skillEvents.find((event) => event.text.includes('镇岳印') && event.heal > 0);
  battleAegisTriggered = Boolean(aegisEvent) && aegisLog.skillId === 'aegis';
  check(battleAegisTriggered && aegisLog.floor === 6 && aegisEvent?.hpPlayer > 0, '镇岳战策在首次致命伤时应触发镇岳印，回复气血并继续存活');
  await aegisPage.waitForSelector('#trial-skip:not([hidden])', { timeout: 2000 });
  await aegisPage.locator('#trial-skip').click();
  await aegisPage.waitForSelector('#trial-result:not([hidden])', { timeout: 2500 });
  const aegisResult = await aegisPage.evaluate(() => ({
    count: document.getElementById('trial-skill-count')?.textContent ?? '',
    skillName: document.getElementById('trial-skill-name')?.textContent ?? '',
  }));
  check(aegisResult.skillName.includes('镇岳') && aegisResult.count === `已触发 ${aegisLog.skillEvents.length} 次`, '镇岳战斗结算时应保留镇岳印触发次数');
  await aegisPage.screenshot({ path: join(shots, 'm0-45-trial-aegis.png') });
  await aegisPage.locator('#trial-close').click();
  await aegisPage.waitForTimeout(120);
  check(aegisErrors.length === 0, `镇岳战策流程不应有页面错误：${aegisErrors.join(' | ')}`);
  await aegisContext.close();

  // 4) 手机战前择策：三张战策卡、入阵按钮在 390×844 内，可触屏选回春并开打。
  const battleMobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const battleMobilePage = await battleMobileContext.newPage();
  const battleMobileErrors = [];
  battleMobilePage.on('pageerror', (error) => battleMobileErrors.push(`pageerror: ${error.message}`));
  await battleMobilePage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(battleMobilePage);
  await battleMobilePage.evaluate(() => window.__JIANMU.controller.setAutoStartTrial(false));
  await attachBattleLogs(battleMobilePage);
  await battleMobilePage.locator('#trial-btn').tap();
  await battleMobilePage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await battleMobilePage.waitForTimeout(250);
  const battleMobilePrep = await battleMobilePage.evaluate(() => {
    const sheet = document.querySelector('.trial-prep-sheet');
    const start = document.getElementById('trial-prep-start').getBoundingClientRect();
    return {
      width: document.documentElement.scrollWidth,
      sheetOverflow: sheet.scrollWidth - sheet.clientWidth,
      cards: [...document.querySelectorAll('.trial-skill')].map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, text: el.textContent ?? '' }; }),
      start: { left: start.left, right: start.right, top: start.top, bottom: start.bottom },
    };
  });
  battleMobileFit = battleMobilePrep.width <= 390 && battleMobilePrep.sheetOverflow <= 1 && battleMobilePrep.cards.length === 5 && battleMobilePrep.cards.every((card) => card.left >= 0 && card.right <= 390) && battleMobilePrep.start.left >= 0 && battleMobilePrep.start.right <= 390 && battleMobilePrep.start.bottom <= 844;
  check(battleMobileFit, '手机战前择策五张卡、按钮应在 390×844 内且不横向溢出');
  await battleMobilePage.screenshot({ path: join(shots, 'm0-46-mobile-trial-prep.png') });
  await battleMobilePage.locator('.trial-skill[data-skill="renewal"]').tap();
  await battleMobilePage.waitForTimeout(140);
  check(await battleMobilePage.locator('.trial-skill.is-selected[data-skill="renewal"]').count() === 1, '手机点击回春卡后应切换选中态');
  await battleMobilePage.locator('#trial-prep-start').tap();
  await battleMobilePage.waitForFunction(() => window.__battleLogs.length === 1, undefined, { timeout: 2500 });
  const battleMobileStarted = await battleMobilePage.evaluate(() => ({
    prepHidden: document.getElementById('trial-prep-overlay').hidden,
    skillName: document.getElementById('trial-skill-name')?.textContent ?? '',
    stateSkill: window.__JIANMU.controller.state.trialSkill,
  }));
  check(battleMobileStarted.prepHidden && battleMobileStarted.skillName.includes('回春') && battleMobileStarted.stateSkill === 'renewal', '手机点入阵开战应以回春战策进入战斗');
  await battleMobilePage.waitForSelector('#trial-skip:not([hidden])', { timeout: 2000 });
  await battleMobilePage.locator('#trial-skip').tap();
  await battleMobilePage.waitForSelector('#trial-result:not([hidden])', { timeout: 2500 });
  await battleMobilePage.locator('#trial-close').tap();
  await battleMobilePage.waitForTimeout(140);
  check(await battleMobilePage.locator('#trial-panel').isHidden(), '手机战斗后点 × 应能关闭祟试');
  check(battleMobileErrors.length === 0, `手机战策流程不应有页面错误：${battleMobileErrors.join(' | ')}`);
  await battleMobileContext.close();

  // 5) 读招 + 截脉：第 5 层铜炉祟每第 3 击前亮出「蓄势」；战前情报应写出意图，选截脉应截断预告并反震。
  const interruptContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const interruptPage = await interruptContext.newPage();
  const interruptErrors = [];
  interruptPage.on('pageerror', (error) => interruptErrors.push(`pageerror: ${error.message}`));
  await interruptPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(interruptPage);
  await interruptPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.setAutoStartTrial(false);
    c.state.towerCleared = 4;
    c.state.equipped = Array.from({ length: 12 }, (_, index) => index === 0 ? {
      id: 'intent-test-blade', slotId: 0, qualityIndex: 2, name: '试炼·照势刃', power: 300, rune: 'crit',
      stats: { attack: 300, hp: 8000, defense: 200, agility: 120, combo: 0, crit: 0, stun: 0, dodge: 0, lifesteal: 0, counter: 0 }, locked: false,
    } : null);
    c.state.tempers = Array.from({ length: 12 }, () => 0);
    c.saveNow();
    c.emitState('charges');
  });
  await attachBattleLogs(interruptPage);
  await interruptPage.locator('#trial-btn').click();
  await interruptPage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await interruptPage.waitForTimeout(200);
  const interruptPrep = await interruptPage.evaluate(() => ({
    intentHidden: document.getElementById('trial-prep-intent').hidden,
    intentText: document.getElementById('trial-prep-intent').textContent ?? '',
    interruptCard: document.querySelector('.trial-skill[data-skill="interrupt"]')?.textContent ?? '',
    prepLogs: window.__prepLogs,
  }));
  battleIntentPreview = !interruptPrep.intentHidden && interruptPrep.intentText.includes('蓄势') && interruptPrep.intentText.includes('每第 3 击前')
    && interruptPrep.prepLogs[0]?.intent === '蓄势' && !interruptPrep.interruptCard.includes('此层无意图可截');
  check(battleIntentPreview, '第 5 层战前情报应显示敌方意图「蓄势」及其规则，截脉卡不再提示无意图可截');
  await interruptPage.screenshot({ path: join(shots, 'm0-48-trial-intent-prep.png') });
  await interruptPage.locator('.trial-skill[data-skill="interrupt"]').click();
  await interruptPage.locator('#trial-prep-start').click();
  await interruptPage.waitForFunction(() => window.__battleLogs.length === 1, undefined, { timeout: 2500 });
  const interruptLog = await interruptPage.evaluate(() => window.__battleLogs[0]);
  const interruptEvent = interruptLog.skillEvents.find((event) => event.text.includes('断势诀'));
  const interruptCounter = interruptLog.skillEvents.find((event) => event.text.includes('断势诀') && event.damage > 0);
  battleInterruptTriggered = interruptLog.skillId === 'interrupt' && interruptLog.intentEvents.length >= 1 && Boolean(interruptEvent) && Boolean(interruptCounter);
  check(
    battleInterruptTriggered && interruptLog.intentEvents.every((event) => event.text.includes('蓄势')),
    '敌方应亮出「蓄势」预告，截脉应截断预告并反震一击',
  );
  await interruptPage.waitForSelector('#trial-skip:not([hidden])', { timeout: 2000 });
  await interruptPage.locator('#trial-skip').click();
  await interruptPage.waitForSelector('#trial-result:not([hidden])', { timeout: 2500 });
  const interruptResult = await interruptPage.evaluate(() => ({
    count: document.getElementById('trial-skill-count')?.textContent ?? '',
    skillName: document.getElementById('trial-skill-name')?.textContent ?? '',
  }));
  check(interruptResult.skillName.includes('截脉') && interruptResult.count === `已触发 ${interruptLog.skillEvents.length} 次`, '截脉战斗结算应显示战策名与触发次数');
  await interruptPage.screenshot({ path: join(shots, 'm0-49-trial-interrupt.png') });
  await interruptPage.locator('#trial-close').click();
  await interruptPage.waitForTimeout(120);
  check(interruptErrors.length === 0, `读招/截脉流程不应有页面错误：${interruptErrors.join(' | ')}`);
  await interruptContext.close();

  // 6) 磐石：入阵凝出罡气，优先抵消伤害（承伤事件应带 shield）。
  const bulwarkContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const bulwarkPage = await bulwarkContext.newPage();
  const bulwarkErrors = [];
  bulwarkPage.on('pageerror', (error) => bulwarkErrors.push(`pageerror: ${error.message}`));
  await bulwarkPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(bulwarkPage);
  await bulwarkPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.setAutoStartTrial(false);
    c.state.towerCleared = 4;
    c.state.equipped = Array.from({ length: 12 }, (_, index) => index === 0 ? {
      id: 'bulwark-test-blade', slotId: 0, qualityIndex: 2, name: '试炼·守势刃', power: 300, rune: 'crit',
      stats: { attack: 200, hp: 6000, defense: 150, agility: 60, combo: 0, crit: 0, stun: 0, dodge: 0, lifesteal: 0, counter: 0 }, locked: false,
    } : null);
    c.state.tempers = Array.from({ length: 12 }, () => 0);
    c.saveNow();
    c.emitState('charges');
  });
  await attachBattleLogs(bulwarkPage);
  await bulwarkPage.locator('#trial-btn').click();
  await bulwarkPage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await bulwarkPage.locator('.trial-skill[data-skill="bulwark"]').click();
  await bulwarkPage.locator('#trial-prep-start').click();
  await bulwarkPage.waitForFunction(() => window.__battleLogs.length === 1, undefined, { timeout: 2500 });
  const bulwarkLog = await bulwarkPage.evaluate(() => window.__battleLogs[0]);
  const bulwarkEvent = bulwarkLog.skillEvents.find((event) => event.text.includes('不动罡'));
  battleBulwarkTriggered = bulwarkLog.skillId === 'bulwark' && Boolean(bulwarkEvent) && bulwarkLog.shieldHits >= 1;
  check(battleBulwarkTriggered, '磐石战策入阵应凝出罡气，并在承伤时优先抵消伤害');
  await bulwarkPage.waitForSelector('#trial-skip:not([hidden])', { timeout: 2000 });
  await bulwarkPage.locator('#trial-skip').click();
  await bulwarkPage.waitForSelector('#trial-result:not([hidden])', { timeout: 2500 });
  await bulwarkPage.screenshot({ path: join(shots, 'm0-50-trial-bulwark.png') });
  await bulwarkPage.locator('#trial-close').click();
  await bulwarkPage.waitForTimeout(120);
  check(bulwarkErrors.length === 0, `磐石战策流程不应有页面错误：${bulwarkErrors.join(' | ')}`);
  await bulwarkContext.close();

  const battleTest = {
    prepOptions: battlePrepOptions,
    renewalTriggered: battleRenewalTriggered,
    sunderTriggered: battleSunderTriggered,
    aegisTriggered: battleAegisTriggered,
    bulwarkTriggered: battleBulwarkTriggered,
    interruptTriggered: battleInterruptTriggered,
    intentPreview: battleIntentPreview,
    nextFloorPrepared: battleNextFloorPrepared,
    skillPersisted: battleSkillPersisted,
    mobileFit: battleMobileFit,
  };

  // v2 → v6：旧存档缺 tempers、器纹与属性，读入补默认并写回 v6，不丢进度。
  const migrationContext = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(gameUrl).origin,
          localStorage: [
            {
              name: 'jianmu-save-v2',
              value: JSON.stringify({
        version: 2,
        equipped: [null, null, { id: 'legacy-robe', slotId: 2, qualityIndex: 3, name: '旧录·法袍', power: 123 }],
        ringProgress: 2,
        essence: 321,
        chops: 45,
        drops: 7,
        rootLevel: 5,
        autoChop: false,
        soundOn: true,
      }),
            },
          ],
        },
      ],
    },
  });
  const migrationPage = await migrationContext.newPage();
  await migrationPage.goto(gameUrl, { waitUntil: 'networkidle' });
  await waitForGame(migrationPage);
  const migrated = await migrationPage.evaluate(() => ({
    state: window.__JIANMU.controller.state,
    v6: localStorage.getItem('jianmu-save-v6'),
  }));
  check(migrated.state.version === 6 && migrated.state.rootLevel === 5, 'v2 存档应迁移为 v6 并保留根脉阶位');
  check(migrated.state.towerCleared === 0, 'v2 迁移后祟试应从第一层开始');
  check(migrated.state.evolutionPath === null && migrated.state.endlessBest === 0, 'v2 旧档迁移后法相未择道且无尽最高层默认为 0');
  check(migrated.state.essence === 321 && migrated.state.equipped[2]?.name === '旧录·法袍', 'v2 迁移应保留灵髓与装备');
  check(Array.isArray(migrated.state.tempers) && migrated.state.tempers.length === 12 && migrated.state.tempers.every((level) => level === 0), 'v2 迁移后器阶默认全为 0');
  check(RUNE_IDS.includes(migrated.state.equipped[2]?.rune), 'v2 迁移的遗物应获得合法器纹');
  const migratedStats = migrated.state.equipped[2]?.stats;
  check(
    migratedStats && migratedStats.attack > 0 && migratedStats.hp > 0 &&
      BATTLE_IDS.every((id) => typeof migratedStats[id] === 'number') &&
      BATTLE_IDS.filter((id) => migratedStats[id] > 0).length === 2,
    'v2 迁移的遗物应补齐四维与两项战斗属性',
  );
  check(migrated.v6 !== null, 'v2 迁移后应写出 jianmu-save-v6');
  await migrationContext.close();

  // v3 → v6：已经有的器纹与器阶要保留，补齐属性与默认的祟试层数。
  const v3Tempers = Array.from({ length: 12 }, (_, index) => (index === 1 ? 2 : 0));
  const migrationV3Context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(gameUrl).origin,
          localStorage: [
            {
              name: 'jianmu-save-v3',
              value: JSON.stringify({
                version: 3,
                equipped: [null, { id: 'v3-crown', slotId: 1, qualityIndex: 4, name: '三录·冠冕', power: 250, rune: 'auto' }],
                tempers: v3Tempers,
                ringProgress: 1,
                essence: 999,
                chops: 70,
                drops: 12,
                rootLevel: 6,
                autoChop: false,
                soundOn: true,
              }),
            },
          ],
        },
      ],
    },
  });
  const migrationV3Page = await migrationV3Context.newPage();
  await migrationV3Page.goto(gameUrl, { waitUntil: 'networkidle' });
  await waitForGame(migrationV3Page);
  const migratedV3 = await migrationV3Page.evaluate(() => ({
    state: window.__JIANMU.controller.state,
    v6: localStorage.getItem('jianmu-save-v6'),
  }));
  check(migratedV3.state.version === 6 && migratedV3.state.rootLevel === 6 && migratedV3.state.essence === 999, 'v3 存档迁移应保留根脉与灵髓');
  check(migratedV3.state.towerCleared === 0, 'v3 迁移后祟试应从第一层开始');
  check(migratedV3.state.tempers?.[1] === 2, 'v3 迁移应保留已有器阶');
  check(migratedV3.state.equipped[1]?.rune === 'auto' && migratedV3.state.equipped[1]?.power === 250, 'v3 迁移应保留已有器纹与道行');
  check(
    migratedV3.state.equipped[1]?.stats?.attack > 0 && migratedV3.state.equipped[1]?.stats?.hp > 0 &&
      BATTLE_IDS.filter((id) => migratedV3.state.equipped[1].stats[id] > 0).length === 2,
    'v3 迁移应为旧遗物补齐四维与两项战斗属性',
  );
  check(migratedV3.v6 !== null, 'v3 迁移后应写出 jianmu-save-v6');
  await migrationV3Context.close();

  // v4 → v6：保留已有属性、器纹与器阶，补默认的祟试层数（towerCleared: 0）与 locked:false。
  const v4Tempers = Array.from({ length: 12 }, (_, index) => (index === 7 ? 3 : 0));
  const v4Stats = { attack: 400, hp: 1800, defense: 60, agility: 290, combo: 0.04, crit: 0.02, stun: 0, dodge: 0, lifesteal: 0, counter: 0 };
  const migrationV4Context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(gameUrl).origin,
          localStorage: [
            {
              name: 'jianmu-save-v4',
              value: JSON.stringify({
                version: 4,
                equipped: [null, null, null, null, null, null, null, { id: 'v4-ring', slotId: 7, qualityIndex: 5, name: '四录·指环', power: 480, rune: 'crit', stats: v4Stats }],
                tempers: v4Tempers,
                ringProgress: 2,
                essence: 1234,
                chops: 88,
                drops: 20,
                rootLevel: 7,
                autoChop: false,
                soundOn: true,
              }),
            },
          ],
        },
      ],
    },
  });
  const migrationV4Page = await migrationV4Context.newPage();
  await migrationV4Page.goto(gameUrl, { waitUntil: 'networkidle' });
  await waitForGame(migrationV4Page);
  const migratedV4 = await migrationV4Page.evaluate(() => ({
    state: window.__JIANMU.controller.state,
    v6: localStorage.getItem('jianmu-save-v6'),
  }));
  check(migratedV4.state.version === 6 && migratedV4.state.rootLevel === 7 && migratedV4.state.essence === 1234, 'v4 存档迁移应保留根脉与灵髓');
  check(migratedV4.state.towerCleared === 0, 'v4 迁移后祟试层数应默认从 0 开始');
  check(migratedV4.state.tempers?.[7] === 3, 'v4 迁移应保留已有器阶');
  check(migratedV4.state.equipped[7]?.rune === 'crit' && migratedV4.state.equipped[7]?.power === 480, 'v4 迁移应保留已有器纹与道行');
  check(migratedV4.state.equipped[7]?.stats?.attack === 400 && migratedV4.state.equipped[7]?.stats?.combo === 0.04, 'v4 迁移应原样保留已有属性');
  check(migratedV4.state.equipped[7]?.locked === false, 'v4 迁移应给旧遗物补 locked:false');
  check(migratedV4.v6 !== null, 'v4 迁移后应写出 jianmu-save-v6');
  await migrationV4Context.close();

  // v5 → v6：属性与祟试进度都在；旧遗物补 locked:false。
  const v5Equipped = Array.from({ length: 12 }, () => null);
  v5Equipped[0] = {
    id: 'v5-blade', slotId: 0, qualityIndex: 6, name: '五录·兵刃', power: 777, rune: 'ring',
    stats: { attack: 610, hp: 2100, defense: 110, agility: 240, combo: 0.05, crit: 0.015, stun: 0, dodge: 0.02, lifesteal: 0.01, counter: 0 },
  };
  const v5Tempers = Array.from({ length: 12 }, (_, index) => (index === 0 ? 4 : 0));
  const migrationV5Context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(gameUrl).origin,
          localStorage: [
            {
              name: 'jianmu-save-v5',
              value: JSON.stringify({
                version: 5,
                equipped: v5Equipped,
                tempers: v5Tempers,
                ringProgress: 3,
                essence: 4321,
                chops: 100,
                drops: 30,
                rootLevel: 9,
                towerCleared: 4,
                autoChop: false,
                soundOn: true,
              }),
            },
          ],
        },
      ],
    },
  });
  const migrationV5Page = await migrationV5Context.newPage();
  await migrationV5Page.goto(gameUrl, { waitUntil: 'networkidle' });
  await waitForGame(migrationV5Page);
  const migratedV5 = await migrationV5Page.evaluate(() => ({
    state: window.__JIANMU.controller.state,
    v6: localStorage.getItem('jianmu-save-v6'),
  }));
  check(migratedV5.state.version === 6 && migratedV5.state.rootLevel === 9 && migratedV5.state.essence === 4321, 'v5 存档迁移应保留根脉与灵髓');
  check(migratedV5.state.towerCleared === 4, 'v5 迁移应保留已有祟试层数');
  check(migratedV5.state.tempers?.[0] === 4, 'v5 迁移应保留已有器阶');
  check(migratedV5.state.equipped[0]?.rune === 'ring' && migratedV5.state.equipped[0]?.power === 777, 'v5 迁移应保留已有器纹与道行');
  check(migratedV5.state.equipped[0]?.stats?.attack === 610 && migratedV5.state.equipped[0]?.locked === false, 'v5 迁移应保留属性并给旧遗物补 locked:false');
  check(migratedV5.v6 !== null, 'v5 迁移后应写出 jianmu-save-v6');
  await migrationV5Context.close();

  // v7 → v6 撤回迁移：v7（木灵版本）的最新进度优先于旧 v6 存档；已喂到 3 级退回 120+220 灵髓；删掉 v7 键且不再有 companionLevel。
  const rollbackEquipped = Array.from({ length: 12 }, () => null);
  rollbackEquipped[0] = {
    id: 'v7-crown', slotId: 0, qualityIndex: 7, name: '七录·冠冕', power: 888, rune: 'crit', locked: true,
    stats: { attack: 700, hp: 2500, defense: 130, agility: 260, combo: 0.04, crit: 0.02, stun: 0, dodge: 0.03, lifesteal: 0, counter: 0.01 },
  };
  const rollbackTempers = Array.from({ length: 12 }, (_, index) => (index === 0 ? 6 : 0));
  const staleV6Equipped = Array.from({ length: 12 }, () => null);
  staleV6Equipped[0] = { id: 'stale', slotId: 0, qualityIndex: 0, name: '旧录·兵刃', power: 10, rune: 'auto', stats: { attack: 1, hp: 10, defense: 1, agility: 1, combo: 0, crit: 0, stun: 0, dodge: 0, lifesteal: 0, counter: 0 } };
  const rollbackContext = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(gameUrl).origin,
          localStorage: [
            {
              name: 'jianmu-save-v7',
              value: JSON.stringify({
                version: 7,
                equipped: rollbackEquipped,
                tempers: rollbackTempers,
                ringProgress: 2,
                essence: 6789,
                chops: 120,
                drops: 50,
                rootLevel: 9,
                towerCleared: 4,
                companionLevel: 3,
                autoChop: false,
                soundOn: true,
              }),
            },
            {
              name: 'jianmu-save-v6',
              value: JSON.stringify({
                version: 6,
                equipped: staleV6Equipped,
                tempers: Array.from({ length: 12 }, () => 0),
                ringProgress: 0,
                essence: 111,
                chops: 1,
                drops: 1,
                rootLevel: 1,
                towerCleared: 0,
                autoChop: false,
                soundOn: true,
              }),
            },
          ],
        },
      ],
    },
  });
  const rollbackPage = await rollbackContext.newPage();
  await rollbackPage.goto(gameUrl, { waitUntil: 'networkidle' });
  await waitForGame(rollbackPage);
  const rolledBack = await rollbackPage.evaluate(() => ({
    state: window.__JIANMU.controller.state,
    v6: localStorage.getItem('jianmu-save-v6'),
    v7: localStorage.getItem('jianmu-save-v7'),
    hasCompanion: Object.prototype.hasOwnProperty.call(window.__JIANMU.controller.state, 'companionLevel'),
  }));
  check(rolledBack.state.version === 6 && rolledBack.state.rootLevel === 9 && rolledBack.state.essence === 6789 + 120 + 220, 'v7 撤回应以 v7 最新进度迁回 v6（不被旧 v6 覆盖），并退回已花喂养灵髓 340');
  check(rolledBack.state.towerCleared === 4, 'v7 撤回迁移应保留祟试层数');
  check(rolledBack.state.tempers?.[0] === 6 && rolledBack.state.equipped[0]?.locked === true, 'v7 撤回迁移应保留器阶与护纹锁定');
  check(rolledBack.state.equipped[0]?.rune === 'crit' && rolledBack.state.equipped[0]?.stats?.attack === 700, 'v7 撤回迁移应保留器纹与属性');
  check(rolledBack.hasCompanion === false, '撤回后状态不应再有 companionLevel');
  check(rolledBack.v7 === null, '撤回迁移后应删除 jianmu-save-v7');
  const rolledBackV6 = rolledBack.v6 ? JSON.parse(rolledBack.v6) : null;
  check(rolledBackV6?.version === 6 && rolledBackV6.essence === 6789 + 120 + 220 && !('companionLevel' in rolledBackV6), '撤回后写出的 v6 存档应含退回灵髓且不含木灵字段');
  await rollbackContext.close();

  // —— 启动性能：首帧启动页、启动时不请求 12 张法相模型、内联基础主角不发起图片请求、法相按需补载 ——
  const bootContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const bootPage = await bootContext.newPage();
  const bootErrors = [];
  bootPage.on('pageerror', (error) => bootErrors.push(`pageerror: ${error.message}`));
  let delayedBootScript = false;
  await bootPage.route(/(\/src\/main\.ts(?:\?|$)|\/assets\/index-[^/]+\.js(?:\?|$))/, async (route) => {
    if (!delayedBootScript) {
      delayedBootScript = true;
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    await route.continue();
  });
  await bootPage.goto(gameUrl, { waitUntil: 'commit', timeout: 30000 });
  await bootPage.waitForSelector('#boot-splash', { state: 'visible', timeout: 5000 });
  const bootSplashShown = await bootPage.evaluate(() => {
    const el = document.getElementById('boot-splash');
    const style = el ? getComputedStyle(el) : null;
    return {
      title: document.querySelector('.boot-splash-title')?.textContent ?? '',
      sub: document.querySelector('.boot-splash-sub')?.textContent ?? '',
      display: style?.display ?? '',
      opacity: style?.opacity ?? '',
      rect: el ? { width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height } : null,
    };
  });
  check(Boolean(delayedBootScript) && bootSplashShown.title === '建木录' && bootSplashShown.sub.includes('正在唤醒建木') && bootSplashShown.display !== 'none' && bootSplashShown.opacity !== '0' && bootSplashShown.rect?.width === 900 && bootSplashShown.rect?.height === 1600, '脚本尚未加载完成时应立即显示全屏建木录启动页');
  await bootPage.screenshot({ path: join(shots, 'm0-47-boot-splash.png') });
  await waitForGame(bootPage);
  await bootPage.waitForTimeout(450);
  const bootReady = await bootPage.evaluate(() => {
    const scene = window.__JIANMU.game.scene.getScene('ChopScene');
    const resources = performance.getEntriesByType('resource').map((entry) => entry.name);
    const evoKeys = ['verdant', 'crimson', 'lunar'].flatMap((path) => [1, 2, 3, 4].map((stage) => `evo-${path}-${stage}`));
    return {
      splashHidden: document.getElementById('boot-splash')?.hidden === true,
      splashExists: Boolean(document.getElementById('boot-splash')),
      heroTexture: scene?.hero?.texture?.key ?? '',
      modelKey: scene?.evolutionModelKey ?? '',
      evoTextures: evoKeys.filter((key) => scene?.textures?.exists(key)).length,
      evoRequests: resources.filter((name) => /evolution_(verdant|crimson|lunar)_[1-4]/.test(name)).length,
      heroAssetRequests: resources.filter((name) => /char_hero_ink/.test(name)).length,
      resourceKinds: resources.map((name) => name.split('/').pop()),
    };
  });
  check(bootReady.splashExists && bootReady.splashHidden, '启动页应在 ChopScene 激活后自动淡出并隐藏');
  check(bootReady.heroTexture === 'inkHero' && bootReady.modelKey === 'inkHero', '启动就绪后应立即显示内联的基础小猿妖模型');
  check(bootReady.evoTextures === 0 && bootReady.evoRequests === 0, '启动时不得预载或请求任何一张法相整身模型（12 张应全部按需加载）');
  check(bootReady.heroAssetRequests === 0, '基础主角 WebP 应内联在脚本中，启动时不得再单独请求 char_hero_ink 图片');
  await bootPage.evaluate(() => {
    const c = window.__JIANMU.controller;
    c.state.realmLevel = 2;
    c.state.evolutionPath = 'verdant';
    c.debugSetCultivation(0, 2);
  });
  await bootPage.waitForFunction(() => window.__JIANMU.game.scene.getScene('ChopScene').evolutionModelKey === 'evo-verdant-1', undefined, { timeout: 6000 });
  await bootPage.waitForTimeout(180);
  const bootLazy = await bootPage.evaluate(() => {
    const scene = window.__JIANMU.game.scene.getScene('ChopScene');
    const evoNames = performance.getEntriesByType('resource').map((entry) => entry.name).filter((name) => /evolution_(verdant|crimson|lunar)_[1-4]/.test(name)).map((name) => name.split('/').pop());
    const evoLoaded = ['verdant', 'crimson', 'lunar'].flatMap((path) => [1, 2, 3, 4].map((stage) => `evo-${path}-${stage}`)).filter((key) => scene.textures.exists(key));
    return { modelKey: scene.evolutionModelKey, textureKey: scene.hero?.texture?.key ?? '', evoNames, evoLoaded };
  });
  check(bootLazy.modelKey === 'evo-verdant-1' && bootLazy.textureKey === 'evo-verdant-1' && bootLazy.evoLoaded.length === 1, '择定青木 1 阶后应只补载并显示 evolution_verdant_1 这一张模型');
  check(bootLazy.evoNames.length === 1 && bootLazy.evoNames[0].includes('evolution_verdant_1'), '首张法相只应产生一次对应图片请求，不触发其余 11 张');
  check(bootErrors.length === 0, `启动性能流程不应有页面错误：${bootErrors.join(' | ')}`);
  await bootContext.close();
  const loadTest = {
    splashShown: true,
    splashHiddenAfterReady: bootReady.splashHidden,
    evoTexturesAtBoot: bootReady.evoTextures,
    evoRequestsAtBoot: bootReady.evoRequests,
    heroAssetRequestsAtBoot: bootReady.heroAssetRequests,
    lazyLoadedModel: bootLazy.modelKey,
    lazyEvolutionRequests: bootLazy.evoNames.length,
    lazyTextures: bootLazy.evoLoaded.length,
  };

  // —— 称号自选 + 大荒地域（2026-12-21 新增）——
  const regionContext = await browser.newContext({ viewport: { width: 900, height: 1600 } });
  const regionPage = await regionContext.newPage();
  const regionErrors = [];
  regionPage.on('pageerror', (error) => regionErrors.push(`pageerror: ${error.message}`));
  await regionPage.goto(gameUrl, { waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(regionPage);
  await regionPage.evaluate(() => {
    const api = window.__JIANMU;
    api.controller.setAutoStartTrial(false);
    window.__regionLogs = [];
    api.bus.on('trial-started', (payload) => {
      window.__regionLogs.push({
        mode: payload.mode,
        stageId: payload.region?.stage.id ?? null,
        victory: payload.result.victory,
        turns: payload.result.turns,
        turnCap: payload.result.turnCap,
        enemyShieldSeen: payload.result.events.some((event) => event.enemyShield > 0),
        riftEvents: payload.result.events.filter((event) => event.kind === 'rift').length,
        achieved: (payload.region?.achieved ?? []).map((tier) => tier.id),
        granted: (payload.region?.granted ?? []).map((tier) => tier.id),
        rewardTexts: payload.region?.rewardTexts ?? [],
        pendingSlotChoice: payload.region?.pendingSlotChoice ?? false,
        newTitles: payload.region?.newTitles ?? [],
        stateAfter: payload.region?.stateAfter ?? null,
      });
    });
  });

  // 1) 称号面板：1 个自动 + 7 个称号；未获得的不可选；顶栏默认自动显示「寻道」
  await regionPage.locator('#honor-title').click();
  await regionPage.waitForSelector('#title-panel:not([hidden])', { timeout: 2000 });
  await regionPage.waitForTimeout(220);
  const titlePanelInitial = await regionPage.evaluate(() => ({
    honor: document.getElementById('honor-title')?.textContent ?? '',
    options: [...document.querySelectorAll('#title-list .title-option')].map((el) => ({
      id: el.getAttribute('data-title'),
      disabled: el.disabled,
      selected: el.classList.contains('is-selected'),
      note: el.querySelector('.title-option-note')?.textContent ?? '',
    })),
  }));
  const lockedTitleIds = ['zhensui', 'jianmu', 'luyi', 'kunlun', 'liehuang', 'guishi'];
  check(titlePanelInitial.options.length === 8, '称号面板应有 1 个「自动」+ 7 个称号');
  check(
    titlePanelInitial.honor === '寻道'
      && titlePanelInitial.options[0]?.id === 'auto'
      && titlePanelInitial.options[0]?.selected
      && lockedTitleIds.every((id) => titlePanelInitial.options.find((option) => option.id === id)?.disabled === true),
    '新档应自动显示「寻道」，且未获得的六个称号不可选',
  );
  await regionPage.screenshot({ path: join(shots, 'm0-52-title-panel.png') });
  await regionPage.evaluate(() => window.__JIANMU.bus.emit('ui:set-title', 'liehuang'));
  await regionPage.waitForTimeout(120);
  check(
    (await regionPage.evaluate(() => window.__JIANMU.controller.state.titleId)) === 'auto',
    '直接请求未获得的称号应被拒绝，存档仍为自动',
  );

  // 2) 解锁「镇祟真人」后自动显示它；手动改选「寻道」；再回到自动
  await regionPage.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.state.towerCleared = 10;
    controller.saveNow();
    controller.emitState('charges');
  });
  await regionPage.waitForTimeout(120);
  const honorAfterTower = await regionPage.evaluate(() => document.getElementById('honor-title')?.textContent ?? '');
  check(honorAfterTower === '镇祟真人', '塔十层皆净后自动模式应显示「镇祟真人」');
  await regionPage.locator('#title-list .title-option[data-title="xundao"]').click();
  await regionPage.waitForTimeout(120);
  const honorManual = await regionPage.evaluate(() => ({
    text: document.getElementById('honor-title')?.textContent ?? '',
    titleId: window.__JIANMU.controller.state.titleId,
  }));
  check(honorManual.text === '寻道' && honorManual.titleId === 'xundao', '手动选择「寻道」后顶栏应立即改显示「寻道」并写入存档');
  await regionPage.locator('#title-list .title-option[data-title="auto"]').click();
  await regionPage.waitForTimeout(120);
  check(
    (await regionPage.evaluate(() => document.getElementById('honor-title')?.textContent ?? '')) === '镇祟真人',
    '选回「自动」后应重新显示已获得的最高称号',
  );
  await regionPage.locator('#title-close').click();
  await regionPage.waitForTimeout(140);

  // 3) 地域面板：大荒已解锁（塔 8 层门槛已过），第 1 关可入阵、其余未解锁
  await regionPage.locator('#region-btn').click();
  await regionPage.waitForSelector('#region-panel:not([hidden])', { timeout: 2000 });
  await regionPage.waitForTimeout(220);
  const regionPanelInitial = await regionPage.evaluate(() => ({
    tabs: [...document.querySelectorAll('#region-tabs .region-tab')].map((el) => ({
      id: el.getAttribute('data-region'),
      tag: el.querySelector('span')?.textContent ?? '',
      active: el.classList.contains('is-active'),
    })),
    title: document.querySelector('.region-summary-title')?.textContent ?? '',
    gates: [...document.querySelectorAll('.region-gate')].map((el) => el.textContent ?? ''),
    stages: [...document.querySelectorAll('#region-stages .region-stage')].map((el) => ({
      name: el.querySelector('.region-stage-info b')?.textContent ?? '',
      button: el.querySelector('.region-fight-btn')?.textContent ?? '',
      disabled: el.querySelector('.region-fight-btn')?.disabled ?? true,
      tiers: el.querySelectorAll('.region-tier').length,
    })),
  }));
  check(regionPanelInitial.tabs.length === 4 && regionPanelInitial.tabs[0]?.id === 'dahuang' && regionPanelInitial.tabs[0]?.active, '地域面板应有四个地域页签，默认停在大荒');
  check(regionPanelInitial.title.includes('大荒') && regionPanelInitial.stages.length === 5, '大荒应显示 5 关（壹/贰/叁/肆/猎王）');
  check(
    regionPanelInitial.stages[0]?.disabled === false && regionPanelInitial.stages.slice(1).every((stage) => stage.disabled === true),
    '只有第 1 关可入阵，其余关卡需先通过上一关',
  );
  check(regionPanelInitial.stages.every((stage) => stage.tiers === 3), '每关应列出丙 / 乙 / 甲三档');
  await regionPage.screenshot({ path: join(shots, 'm0-53-region-panel.png') });

  // 4) 注入一套极强的测试器装（仅测试，不代表数值平衡），保证稳定取胜
  await regionPage.evaluate(() => {
    const controller = window.__JIANMU.controller;
    controller.state.realmLevel = 8;
    controller.state.rootLevel = 9;
    controller.state.tempers = new Array(12).fill(10);
    controller.state.equipped = Array.from({ length: 12 }, (_, index) => ({
      id: `region-test-${index}`,
      slotId: index,
      qualityIndex: 8,
      name: `试炼·器${index}`,
      power: 4000,
      rune: 'crit',
      stats: { attack: 500000, hp: 5000000, defense: 100000, agility: 5000, combo: 0.3, crit: 0.5, stun: 0, dodge: 0.2, lifesteal: 0.3, counter: 0.2 },
      locked: false,
    }));
    controller.state.essence = 0;
    controller.state.chopCharges = 5;
    controller.state.stash = [];
    controller.saveNow();
    controller.emitState('charges');
  });

  // 5) 大荒·壹：战前页显示限时与三档条件 → 入阵 → 跳过演出 → 结算发奖
  await regionPage.locator('#region-stages .region-fight-btn[data-stage="dahuang-1"]').click();
  await regionPage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await regionPage.waitForTimeout(220);
  const regionPrep = await regionPage.evaluate(() => ({
    panel: !document.getElementById('trial-panel').hidden,
    kicker: document.getElementById('trial-prep-kicker')?.textContent ?? '',
    sub: document.getElementById('trial-prep-sub')?.textContent ?? '',
    floorLabel: document.getElementById('trial-floor-label')?.textContent ?? '',
    rewardLabel: document.getElementById('trial-reward-label')?.textContent ?? '',
    regionHidden: document.getElementById('region-panel').hidden,
  }));
  check(
    regionPrep.panel && regionPrep.regionHidden && regionPrep.kicker.includes('大荒')
      && regionPrep.floorLabel.includes('大荒·壹') && regionPrep.rewardLabel === '猎获度'
      && regionPrep.sub.includes('40 回合') && regionPrep.sub.includes('甲：'),
    '地域战前页应显示关卡名、猎获度、40 回合上限与三档条件',
  );
  await regionPage.screenshot({ path: join(shots, 'm0-54-region-prep.png') });
  await regionPage.locator('#trial-prep-start').click();
  await regionPage.waitForFunction(() => window.__regionLogs.length === 1, undefined, { timeout: 3000 });
  await regionPage.waitForTimeout(400);
  await regionPage.screenshot({ path: join(shots, 'm0-55-region-battle.png') });
  await regionPage.locator('#trial-skip').click();
  await regionPage.waitForSelector('#trial-result:not([hidden])', { timeout: 2500 });
  const regionFirst = await regionPage.evaluate(() => ({
    log: window.__regionLogs[0],
    resultTitle: document.getElementById('trial-result-title')?.textContent ?? '',
    resultReward: document.getElementById('trial-result-reward')?.textContent ?? '',
    tip: document.getElementById('trial-tip')?.textContent ?? '',
    state: {
      essence: window.__JIANMU.controller.state.essence,
      chopCharges: window.__JIANMU.controller.state.chopCharges,
      cleared: window.__JIANMU.controller.state.regions.dahuang.cleared,
      tiers: window.__JIANMU.controller.state.regions.dahuang.tiers,
      regionState: window.__JIANMU.controller.state.regions.dahuang.state,
      stash: window.__JIANMU.controller.state.stash.length,
    },
  }));
  check(regionFirst.log.mode === 'region' && regionFirst.log.stageId === 'dahuang-1' && regionFirst.log.turnCap === 40, '大荒·壹应以地域模式开打，回合上限 40（塔与无尽仍为 60）');
  check(regionFirst.log.victory && regionFirst.log.granted.length === 3, '首猎大荒·壹应一次达成丙 / 乙 / 甲三档并全部发奖');
  check(
    regionFirst.state.cleared === 1 && regionFirst.state.tiers[0] === 7 && regionFirst.state.regionState === 1,
    '首猎后大荒进度应为已通 1 关、壹关三档掩码 7、区域状态「入荒」',
  );
  check(
    regionFirst.state.essence === 1600 && regionFirst.state.chopCharges === 7 && regionFirst.state.stash === 1,
    '丙档灵髓 1600、乙档桃露 2、甲档天品以上遗物入藏器匣',
  );
  check(regionFirst.resultTitle.includes('猎获') && regionFirst.resultReward.includes('灵髓 1600'), '结算应显示猎获档位与本次奖励');
  await regionPage.screenshot({ path: join(shots, 'm0-56-region-result.png') });
  await regionPage.locator('#trial-done').click();
  await regionPage.waitForTimeout(200);

  // 6) 每档只发一次：复猎同一关不再发任何奖励
  await regionPage.locator('#region-btn').click();
  await regionPage.waitForSelector('#region-panel:not([hidden])', { timeout: 2000 });
  await regionPage.waitForTimeout(200);
  const regionPanelPassed = await regionPage.evaluate(() => ({
    button: document.querySelector('#region-stages .region-fight-btn[data-stage="dahuang-1"]')?.textContent ?? '',
    granted: [...document.querySelectorAll('#region-stages .region-stage:first-child .region-tier')].map((el) => el.classList.contains('is-granted')),
  }));
  check(regionPanelPassed.button === '再猎一次' && regionPanelPassed.granted.every(Boolean), '已通过的关卡应显示「再猎一次」，三档标记为已猎获');
  await regionPage.locator('#region-stages .region-fight-btn[data-stage="dahuang-1"]').click();
  await regionPage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await regionPage.locator('#trial-prep-start').click();
  await regionPage.waitForFunction(() => window.__regionLogs.length === 2, undefined, { timeout: 3000 });
  await regionPage.locator('#trial-skip').click();
  await regionPage.waitForSelector('#trial-result:not([hidden])', { timeout: 2500 });
  const regionReplay = await regionPage.evaluate(() => ({
    log: window.__regionLogs[1],
    resultReward: document.getElementById('trial-result-reward')?.textContent ?? '',
    essence: window.__JIANMU.controller.state.essence,
    chopCharges: window.__JIANMU.controller.state.chopCharges,
    stash: window.__JIANMU.controller.state.stash.length,
    tiers: window.__JIANMU.controller.state.regions.dahuang.tiers,
  }));
  check(
    regionReplay.log.victory && regionReplay.log.granted.length === 0
      && regionReplay.essence === 1600 && regionReplay.chopCharges === 7 && regionReplay.stash === 1
      && regionReplay.tiers[0] === 7 && regionReplay.resultReward.includes('已领过'),
    '复猎同一关不应再发任何奖励（每档只发一次），灵髓 / 桃露 / 藏器匣都不变',
  );
  await regionPage.locator('#trial-done').click();
  await regionPage.waitForTimeout(200);

  // 7) 猎王：裂隙机关 + 整身立绘 + 甲档「器位自选」+ 称号「猎荒者」
  await regionPage.evaluate(() => {
    const controller = window.__JIANMU.controller;
    const progress = controller.state.regions.dahuang;
    progress.cleared = 4;
    progress.tiers = [7, 7, 7, 7, 0];
    controller.saveNow();
    controller.emitState('charges');
  });
  await regionPage.locator('#region-btn').click();
  await regionPage.waitForSelector('#region-panel:not([hidden])', { timeout: 2000 });
  await regionPage.waitForTimeout(200);
  await regionPage.locator('#region-stages .region-fight-btn[data-stage="dahuang-king"]').click();
  await regionPage.waitForSelector('#trial-prep-overlay:not([hidden])', { timeout: 2000 });
  await regionPage.waitForTimeout(200);
  const kingPrep = await regionPage.evaluate(() => ({
    sub: document.getElementById('trial-prep-sub')?.textContent ?? '',
  }));
  check(kingPrep.sub.includes('裂隙') && kingPrep.sub.includes('双方'), '猎王战前应说明裂隙机关（半血后每回合双方各掉血）');
  await regionPage.locator('#trial-prep-start').click();
  await regionPage.waitForFunction(() => window.__regionLogs.length === 3, undefined, { timeout: 3000 });
  await regionPage.waitForTimeout(450);
  const kingBattle = await regionPage.evaluate(() => ({
    portraitHidden: document.getElementById('trial-enemy-portrait').hidden,
    portraitSrc: document.getElementById('trial-enemy-portrait').getAttribute('src') ?? '',
    hasPortrait: document.getElementById('trial-enemy-side').classList.contains('has-portrait'),
    name: document.getElementById('trial-enemy-name')?.textContent ?? '',
  }));
  check(
    kingBattle.hasPortrait && !kingBattle.portraitHidden && kingBattle.portraitSrc.includes('char_wuming') && kingBattle.name === '无名巨兽',
    '猎王应显示整身立绘位图（char_wuming），而不是字形徽',
  );
  await regionPage.screenshot({ path: join(shots, 'm0-57-region-king.png') });
  await regionPage.locator('#trial-skip').click();
  await regionPage.waitForSelector('#trial-result:not([hidden])', { timeout: 2500 });
  const kingResult = await regionPage.evaluate(() => ({
    log: window.__regionLogs[2],
    pending: window.__JIANMU.controller.state.pendingGearStageId,
    regionState: window.__JIANMU.controller.state.regions.dahuang.state,
    badgeHidden: document.getElementById('region-badge').hidden,
  }));
  check(
    kingResult.log.victory && kingResult.log.granted.length === 3 && kingResult.log.pendingSlotChoice
      && kingResult.pending === 'dahuang-king' && kingResult.regionState === 4 && kingResult.log.newTitles.includes('liehuang'),
    '猎王甲档应留下「器位自选」的待领猎获、把区域状态推到「裂隙暂合」并解锁称号「猎荒者」',
  );
  check(!kingResult.badgeHidden, '有待领猎获时地域入口应亮角标');
  await regionPage.locator('#trial-done').click();
  await regionPage.waitForSelector('#slot-picker:not([hidden])', { timeout: 2000 });
  await regionPage.waitForTimeout(220);
  await regionPage.screenshot({ path: join(shots, 'm0-58-slot-picker.png') });
  await regionPage.locator('#slot-picker-options .slot-picker-option[data-slot="0"]').click();
  await regionPage.waitForTimeout(220);
  const kingLoot = await regionPage.evaluate(() => ({
    pending: window.__JIANMU.controller.state.pendingGearStageId,
    stash: window.__JIANMU.controller.state.stash.map((item) => ({ slotId: item.slotId, quality: item.qualityIndex })),
    pickerHidden: document.getElementById('slot-picker').hidden,
    badgeHidden: document.getElementById('region-badge').hidden,
  }));
  const kingItem = kingLoot.stash[kingLoot.stash.length - 1];
  check(
    kingLoot.pending === null && kingLoot.pickerHidden && kingLoot.badgeHidden
      && kingItem?.slotId === 0 && kingItem.quality >= 7,
    '选定器位后应立即把圣品以上的遗物放进藏器匣，并清掉待领标记',
  );

  // 8) 称号「猎荒者」可自选并持久化
  await regionPage.locator('#honor-title').click();
  await regionPage.waitForSelector('#title-panel:not([hidden])', { timeout: 2000 });
  await regionPage.waitForTimeout(200);
  const liehuangOption = await regionPage.evaluate(() => {
    const el = document.querySelector('#title-list .title-option[data-title="liehuang"]');
    return { disabled: el?.disabled ?? true, note: el?.querySelector('.title-option-note')?.textContent ?? '' };
  });
  check(
    liehuangOption.disabled === false && (liehuangOption.note === '已获得' || liehuangOption.note === '当前显示'),
    '猎王甲档后「猎荒者」应变为可选（自动模式下它已是当前显示）',
  );
  await regionPage.locator('#title-list .title-option[data-title="liehuang"]').click();
  await regionPage.waitForTimeout(140);
  const honorLiehuang = await regionPage.evaluate(() => document.getElementById('honor-title')?.textContent ?? '');
  check(honorLiehuang === '猎荒者', '选中后顶栏应显示「猎荒者」');
  await regionPage.locator('#title-close').click();
  await regionPage.reload({ waitUntil: 'networkidle', timeout: 30000 });
  await waitForGame(regionPage);
  const regionPersisted = await regionPage.evaluate(() => ({
    titleId: window.__JIANMU.controller.state.titleId,
    honor: document.getElementById('honor-title')?.textContent ?? '',
    regionState: window.__JIANMU.controller.state.regions.dahuang.state,
    cleared: window.__JIANMU.controller.state.regions.dahuang.cleared,
  }));
  check(
    regionPersisted.titleId === 'liehuang' && regionPersisted.honor === '猎荒者'
      && regionPersisted.regionState === 4 && regionPersisted.cleared === 5,
    `刷新后自选称号与地域进度都应保留（实际 ${JSON.stringify(regionPersisted)}）`,
  );
  check(regionErrors.length === 0, `地域 / 称号流程不应有页面错误：${regionErrors.join(' | ')}`);
  await regionContext.close();
  const regionTest = {
    titles: titlePanelInitial.options.length,
    lockedTitles: lockedTitleIds.length,
    autoShowsHighest: honorAfterTower === '镇祟真人',
    manualTitle: honorManual.text,
    regionStages: regionPanelInitial.stages.length,
    roundCap: regionFirst.log.turnCap,
    firstHuntTiers: regionFirst.log.granted,
    firstHuntEssence: regionFirst.state.essence,
    replayGranted: regionReplay.log.granted.length,
    kingPortrait: kingBattle.portraitSrc.includes('char_wuming'),
    kingRiftEvents: kingResult.log.riftEvents,
    kingPendingSlot: kingResult.pending === 'dahuang-king',
    kingLootQuality: kingItem?.quality ?? -1,
    regionStateAfterKing: kingResult.regionState,
    titlePersisted: regionPersisted.titleId,
  };

  check(errors.length === 0, `控制台出现报错：\n${errors.join('\n')}`);

  console.log(
    JSON.stringify(
      {
        url: gameUrl,
        afterManual: { power: powerOf(afterManual.state), drops: afterManual.state.drops },
        afterAuto: { power: powerOf(afterAuto.state), drops: afterAuto.state.drops },
        stressChops,
        rootLevelAfterUpgrade: afterUpgrade.state.rootLevel,
        ringSkillAfterDrop: ringSkillState.state.ringProgress,
        essenceSkillGain: afterEssenceSkillDrop.state.essence - essenceBeforeSkillDrop,
        tianchengRingGain: afterTiancheng.state.ringProgress,
        finalRootLevelAfterReload: (await gameState(page)).state.rootLevel,
        temperedSlot: targetSlot,
        tempersAfterReload: afterGearReload.state.tempers,
        runeRefineTest: { from: targetItem.rune, to: refinedRune, cost: runeRefineCost },
        runeReforgeTest: { to: targetedRune, cost: reforgeCost, locked: afterLock.state.equipped[targetSlot].locked },
        lockedDropKept: afterLockedDrop.state.equipped[targetSlot].id === lockedItemBeforeDrop.id,
        powerBeforeTemper,
        powerAfterTemper: powerOf(afterTemper.state),
        attributesAfterReload: expectedAttributes(afterGearReload.state),
        comboTestChance: comboChance,
        comboTestRing: afterCombo.state.ringProgress,
        randomDropTest: {
          afterFourMisses: { ring: afterRandomMisses.state.ringProgress, drops: afterRandomMisses.state.drops, charges: afterRandomMisses.state.chopCharges },
          afterHit: { ring: afterRandomHit.state.ringProgress, drops: afterRandomHit.state.drops, charges: afterRandomHit.state.chopCharges },
        },
        chargeTest: {
          afterDew: afterDew.state.chopCharges,
          afterExchange: afterChargeExchange.state.chopCharges,
          afterRootUpgrade: afterChargeUpgrade.state.chopCharges,
          afterTrialFirstClear: duringChargeTrial.state.chopCharges,
        },
        dailyTest: {
          rolloverDate: afterDailyRollover.state.dailyDate,
          afterChops: afterDailyChops.state.dailyChops,
          afterLoot: afterDailyLoot.state.dailyLootActions,
          afterUpgrade: afterDailyUpgrade.state.dailyUpgrades,
          afterTrial: afterDailyTrialStart.state.dailyTrialWins,
          afterClaimsMask: afterDailyClaims.state.dailyClaimedMask,
          afterClaimsCharges: afterDailyClaims.state.chopCharges,
        },
        realmTest: {
          afterChop: afterCultivationChop.state.cultivation,
          afterDrop: afterCultivationDrop.state.cultivation,
          afterTrial: afterCultivationTrial.state.cultivation,
          firstBreakRealm: afterBreakthrough.state.realmLevel,
          firstBreakPower: powerOf(afterBreakthrough.state),
          finalRealm: afterFinalBreak.state.realmLevel,
        },
        trialBoonTest: {
          firstAttack: firstTrialAttack,
          boostedAttack: boostedTrialAttack,
        },
        schoolTest: {
          critRing: afterCritSchool.state.ringProgress,
          comboRing: afterComboSchool.state.ringProgress,
          essenceBonus: essenceSchoolResult?.schoolEssenceGain ?? 0,
          autoRefund: autoSchoolResult?.chargeRefunded === true,
        },
        multiChopTest: {
          chops: afterMultiChop.state.chops - beforeMultiChop.state.chops,
          charges: afterMultiChop.state.chopCharges,
        },
        stashTest: {
          replaceOutcome: stashReplace.outcome,
          stashAfterReplace: stashReplace.stashLength,
          stashAfterSwap: stashAfterEquip.stashLength,
          presetSaved: presetSaved.exists,
          presetSwapped: presetApplied.storedPower === presetMutation.power,
          dismantledStash: afterStashDismantle.state.stash.length,
        },
        bossTest: {
          victory: bossResult.victory,
          rounds: bossResult.rounds,
          phaseEvents: bossPhaseEvents.length,
          heavyEvents: bossHeavyEvents.length,
          towerCleared: afterBossState.state.towerCleared,
          reward: bossResult.reward,
        },
        guideTest: {
          autoOpened: guideAutoOpened,
          steps: 4,
          coachTip: await page.locator('#coach-tip').textContent(),
        },
        updateTest: {
          currentVersion: '0.3.0',
          latestToast: true,
          remoteManifestVersion: '9.9.9',
          reloadedToLatest: true,
          appShellDialog: updateAppDialog,
          appShellDismissed: updateAppDismissed,
        },
        mobileTest: {
          viewport: '390x844',
          tinyText: mobileTinyText.length,
          uiTransform: mobileLayout.uiTransform,
          shell: mobileLayout.inner,
          scrollWidth: mobileLayout.scrollWidth,
          coachFont: mobileLayout.coachFont,
          blocksOrdered: true,
          gearCells: mobileLayout.gearCells,
        },
        journeyTest: {
          goals: 21,
          groups: 6,
          firstClaimMask: 1,
          mobilePersistence: true,
          allClaimed: true,
          totalRewardEssence: 1020,
          finalTitle: '建木行者',
          journeymanFrame: true,
          reloadPersisted: true,
        },
        endlessTest: {
          unlockTowerCleared: 10,
          startFloor: 11,
          floorsCleared: 16,
          best: 16,
          affixSequence: endlessRoundLog.map((round) => round.affixId),
          boonsCarry: true,
          rewardsTotal: endlessSumRewards,
          oldFloorRewardZero: true,
          checkpointReplayFloor: 16,
          defeatKeptBest: true,
          retryClearsBoons: true,
          reloadPersisted: true,
        },
        evolutionTest: {
          choiceRealm: 2,
          paths: evolutionReady.paths,
          firstChoiceFree: true,
          switchCost: 48,
          trialBoons: {
            verdant: trialVerdant.boons,
            crimson: trialCrimson.boons,
            lunar: trialLunar.boons,
          },
          trialStats: {
            verdant: { hp: trialVerdant.stats.hp, defense: trialVerdant.stats.defense, attack: trialVerdant.stats.attack, crit: trialVerdant.stats.crit, counter: trialVerdant.stats.counter },
            crimson: { hp: trialCrimson.stats.hp, defense: trialCrimson.stats.defense, attack: trialCrimson.stats.attack, crit: trialCrimson.stats.crit, counter: trialCrimson.stats.counter },
            lunar: { agility: trialLunar.stats.agility, combo: trialLunar.stats.combo, lifesteal: trialLunar.stats.lifesteal },
          },
          stageKeys: [verdantStage1Visual.key, lunarStage2.key, lunarStage3.key, lunarStage4.key, crimsonStage4.key, verdantStage4.key],
          modelKeys: [verdantStage1Visual.model, lunarStage2.model, lunarStage3.model, lunarStage4.model, crimsonStage4.model, verdantStage4.model, reloadedVisual.model],
          reloadPersisted: true,
        },
        codexTest,
        battleTest,
        loadTest,
        trialEssenceGain: afterTrialReload.state.essence - beforeTrial.state.essence,
        towerClearedAfterReload: afterTrialReload.state.towerCleared,
        rootProbabilityTitle: rootTitle,
        latestQualityAfterUpgrade: latestQuality,
        revealQuality,
        afterReload: {
          power: powerOf(afterReload.state),
          drops: afterReload.state.drops,
          rootLevel: afterReload.state.rootLevel,
        },
        regionTest,
        screenshots: [
          'm0-01-initial.png',
          'm0-02-after-chops.png',
          'm0-03-reveal.png',
          'm0-04-root-growth.png',
          'm0-05-root-six.png',
          'm0-06-root-nine.png',
          'm0-08-gear-detail.png',
          'm0-09-character-panel.png',
          'm0-10-trial.png',
          'm0-11-drop-choice.png',
          'm0-12-charge-panel.png',
          'm0-13-daily-panel.png',
          'm0-14-breakthrough.png',
          'm0-15-trial-boons.png',
          'm0-16-stash.png',
          'm0-17-boss.png',
          'm0-18-victory.png',
          'm0-19-guide.png',
          'm0-20-update.png',
          'm0-21-mobile.png',
          'm0-22-mobile-daily.png',
          'm0-23-journey.png',
          'm0-24-mobile-journey.png',
          'm0-25-journey-all-claimed.png',
          'm0-26-journey-title.png',
          'm0-27-endless.png',
          'm0-28-endless-victory.png',
          'm0-29-endless-bulwark.png',
          'm0-30-endless-record.png',
          'm0-31-endless-defeat.png',
          'm0-32-evolution-panel.png',
          'm0-33-hero-verdant-stage1.png',
          'm0-34-hero-verdant.png',
          'm0-35-hero-crimson.png',
          'm0-36-hero-lunar.png',
          'm0-37-mobile-evolution.png',
          'm0-38-codex-evolution.png',
          'm0-39-codex-shadow.png',
          'm0-40-codex-relic.png',
          'm0-41-codex-lightbox.png',
          'm0-42-mobile-codex.png',
          'm0-43-trial-prep.png',
          'm0-44-trial-skill-battle.png',
          'm0-45-trial-aegis.png',
          'm0-46-mobile-trial-prep.png',
          'm0-47-boot-splash.png',
          'm0-48-trial-intent-prep.png',
          'm0-49-trial-interrupt.png',
          'm0-50-trial-bulwark.png',
          'm0-51-update-app-dialog.png',
          'm0-52-title-panel.png',
          'm0-53-region-panel.png',
          'm0-54-region-prep.png',
          'm0-55-region-battle.png',
          'm0-56-region-result.png',
          'm0-57-region-king.png',
          'm0-58-slot-picker.png',
        ],
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
