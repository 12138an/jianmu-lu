import type Phaser from 'phaser';

/**
 * M0 的原创程序美术：全部用 Canvas 2D 画出，再注册成 Phaser 纹理。
 * 不加载任何外部图片。正式美术替换时，只要保持纹理 key 与尺寸约定，场景代码可以继续用。
 */

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;
type Point = [number, number];

const TAU = Math.PI * 2;

export function createAllTextures(scene: Phaser.Scene): void {
  makeTexture(scene, 'bg', 900, 1600, drawBackground);
  // 九阶根脉各有一棵树：同一套自然树生成器，按 stage 调整枝层、叶量、花实与灵光。
  for (let stage = 1; stage <= TREE_STAGE_STYLES.length; stage += 1) {
    makeTexture(scene, `tree-stage-${stage}`, 920, 900, (ctx, width, height) =>
      drawNaturalTree(ctx, width, height, stage),
    );
  }
  makeTexture(scene, 'treeShadow', 760, 180, (ctx, w, h) => drawShadow(ctx, w, h, 0.3));
  makeTexture(scene, 'charShadow', 260, 80, (ctx, w, h) => drawShadow(ctx, w, h, 0.38));
  makeTexture(scene, 'charBody', 220, 220, drawCharBody);
  makeTexture(scene, 'charHead', 220, 180, drawCharHead);
  makeTexture(scene, 'charHat', 220, 130, drawCharHat);
  makeTexture(scene, 'charArm', 90, 90, drawCharArm);
  makeTexture(scene, 'charTool', 200, 300, drawCharTool);
  makeTexture(scene, 'fxGlow', 256, 256, drawGlow);
  makeTexture(scene, 'fxBeam', 128, 560, drawBeam);
  makeTexture(scene, 'fxSpark', 48, 48, drawSpark);
  makeTexture(scene, 'fxLeaf', 44, 28, drawLeafTexture);
  makeTexture(scene, 'fxChip', 24, 14, drawChip);
  makeTexture(scene, 'fxDust', 72, 72, drawDust);
}

function makeTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  painter: (ctx: Ctx, width: number, height: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  painter(ctx, width, height);
  scene.textures.addCanvas(key, canvas);
}

/* ---------------------------------------------------------------- 基础工具 */

function seeded(seed: number): Rand {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function softEllipse(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rgb: string,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  gradient.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  gradient.addColorStop(0.52, `rgba(${rgb}, ${alpha * 0.55})`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function roundedRect(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function leaf(
  ctx: Ctx,
  x: number,
  y: number,
  length: number,
  width: number,
  rotation: number,
  fill: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.45, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.45, width, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/* ---------------------------------------------------------------- 背景 */

function drawBackground(ctx: Ctx, w: number, h: number): void {
  const rnd = seeded(20261220);

  // 墨青夜色：主舞台从纸本暖色换成《寻道大千》式的深青、墨绿与金辉。
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, '#06181b');
  base.addColorStop(0.22, '#0d2b2c');
  base.addColorStop(0.46, '#19463f');
  base.addColorStop(0.66, '#173b32');
  base.addColorStop(1, '#071512');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // 树冠后的淡金月轮与林间灵光
  softEllipse(ctx, 610, 310, 480, 450, '213, 231, 190', 0.18);
  const moon = ctx.createRadialGradient(610, 300, 5, 610, 300, 106);
  moon.addColorStop(0, 'rgba(252, 243, 204, 0.92)');
  moon.addColorStop(0.62, 'rgba(234, 226, 171, 0.66)');
  moon.addColorStop(1, 'rgba(210, 222, 178, 0.05)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(610, 300, 106, 0, TAU);
  ctx.fill();

  softEllipse(ctx, 180, 242, 300, 82, '211, 232, 220', 0.13);
  softEllipse(ctx, 730, 365, 390, 75, '204, 226, 207', 0.12);

  // 由远到近的三层青黛远山
  drawRidge(ctx, w, 468, 112, '#2f6165', 0.45, 1.05, 2.2, rnd);
  drawRidge(ctx, w, 548, 136, '#254e4d', 0.54, 1.3, 2.0, rnd);
  drawRidge(ctx, w, 632, 86, '#183d37', 0.6, 1.1, 2.5, rnd);

  // 山腰云气
  softEllipse(ctx, 160, 486, 420, 74, '199, 224, 204', 0.22);
  softEllipse(ctx, 690, 548, 520, 82, '203, 226, 209', 0.2);
  softEllipse(ctx, 420, 640, 620, 80, '196, 223, 204', 0.16);

  // 近处林地
  const ground = ctx.createLinearGradient(0, 700, 0, 980);
  ground.addColorStop(0, 'rgba(37, 87, 63, 0)');
  ground.addColorStop(0.38, 'rgba(35, 81, 59, 0.7)');
  ground.addColorStop(1, 'rgba(10, 32, 26, 0.96)');
  ctx.beginPath();
  ctx.moveTo(0, 754);
  ctx.bezierCurveTo(170, 712, 330, 752, 490, 738);
  ctx.bezierCurveTo(650, 720, 780, 744, w, 762);
  ctx.lineTo(w, 990);
  ctx.lineTo(0, 990);
  ctx.closePath();
  ctx.fillStyle = ground;
  ctx.fill();

  // 草丛、落英与碎石
  for (let i = 0; i < 150; i += 1) {
    const x = 16 + rnd() * (w - 32);
    const y = 766 + rnd() * 110;
    const height = 10 + rnd() * 24;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rnd() - 0.5) * 13, y - height * 0.6, x + (rnd() - 0.5) * 22, y - height);
    ctx.strokeStyle = `rgba(${80 + Math.floor(rnd() * 50)}, ${125 + Math.floor(rnd() * 55)}, ${84 + Math.floor(rnd() * 35)}, ${0.25 + rnd() * 0.3})`;
    ctx.lineWidth = 1.2 + rnd() * 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  for (let i = 0; i < 34; i += 1) {
    const x = 20 + rnd() * (w - 40);
    const y = 786 + rnd() * 88;
    const rx = 5 + rnd() * 18;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * (0.4 + rnd() * 0.24), rnd() * 0.6, 0, TAU);
    ctx.fillStyle = `rgba(8, 25, 21, ${0.2 + rnd() * 0.25})`;
    ctx.fill();
  }
  for (let i = 0; i < 26; i += 1) {
    leaf(ctx, 20 + rnd() * (w - 40), 772 + rnd() * 80, 4 + rnd() * 5, 2 + rnd() * 2, rnd() * TAU, i % 3 === 0 ? 'rgba(239, 195, 107, 0.56)' : 'rgba(145, 186, 121, 0.44)');
  }

  // 顶部垂下的墨色树影，为头像与月轮让出中央留白
  ctx.save();
  ctx.strokeStyle = 'rgba(5, 20, 18, 0.72)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, 190);
  ctx.bezierCurveTo(90, 220, 140, 286, 250, 318);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w + 20, 222);
  ctx.bezierCurveTo(812, 252, 744, 310, 650, 350);
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 17; i += 1) {
    const left = i % 2 === 0;
    const x = left ? 20 + rnd() * 230 : w - 260 + rnd() * 260;
    const y = 154 + rnd() * 186;
    softEllipse(ctx, x, y, 44 + rnd() * 42, 25 + rnd() * 18, '7, 27, 24', 0.34 + rnd() * 0.22);
  }

  // 远处的飞鸟
  drawBird(ctx, 706, 200, 17, 0.42);
  drawBird(ctx, 754, 229, 12, 0.34);
  drawBird(ctx, 778, 194, 9, 0.27);

  // 林间金色与青色灵屑
  for (let i = 0; i < 46; i += 1) {
    const x = 40 + rnd() * (w - 80);
    const y = 170 + rnd() * 660;
    const r = 1 + rnd() * 2.3;
    ctx.fillStyle = i % 3 === 0 ? `rgba(244, 216, 143, ${0.25 + rnd() * 0.45})` : `rgba(152, 220, 195, ${0.16 + rnd() * 0.32})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // 纸面颗粒与暗角
  for (let i = 0; i < 2800; i += 1) {
    const x = rnd() * w;
    const y = rnd() * h;
    const size = 0.3 + rnd() * 1.45;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, TAU);
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(237, 222, 176, 0.05)' : 'rgba(0, 12, 10, 0.055)';
    ctx.fill();
  }
  const vignette = ctx.createRadialGradient(w * 0.5, h * 0.3, 210, w * 0.5, h * 0.32, 1020);
  vignette.addColorStop(0, 'rgba(2, 12, 11, 0)');
  vignette.addColorStop(0.68, 'rgba(2, 12, 11, 0.14)');
  vignette.addColorStop(1, 'rgba(1, 8, 7, 0.5)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

function drawRidge(
  ctx: Ctx,
  width: number,
  baseY: number,
  amp: number,
  hexColor: string,
  alpha: number,
  freqA: number,
  freqB: number,
  rnd: Rand,
): void {
  const points: Point[] = [];
  const phaseA = rnd() * TAU;
  const phaseB = rnd() * TAU;
  for (let x = -100; x <= width + 100; x += 64) {
    const t = x / width;
    const y = baseY
      + Math.sin(t * TAU * freqA + phaseA) * amp * 0.55
      + Math.sin(t * TAU * freqB + phaseB + 1.7) * amp * 0.25
      + (rnd() - 0.5) * amp * 0.08;
    points.push([x, y]);
  }
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i += 1) {
    const [px, py] = points[i];
    const [nx, ny] = points[i + 1];
    ctx.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last[0], last[1]);
  ctx.lineTo(width + 100, 960);
  ctx.lineTo(-100, 960);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, baseY - amp, 0, baseY + 360);
  gradient.addColorStop(0, rgba(hexColor, alpha));
  gradient.addColorStop(0.55, rgba(hexColor, alpha * 0.65));
  gradient.addColorStop(1, rgba(hexColor, alpha * 0.05));
  ctx.fillStyle = gradient;
  ctx.fill();
}

function drawBird(ctx: Ctx, x: number, y: number, size: number, alpha: number): void {
  ctx.save();
  ctx.strokeStyle = `rgba(43, 38, 30, ${alpha})`;
  ctx.lineWidth = Math.max(1.2, size * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.quadraticCurveTo(x - size * 0.45, y - size * 0.55, x, y);
  ctx.quadraticCurveTo(x + size * 0.45, y - size * 0.55, x + size, y);
  ctx.stroke();
  ctx.restore();
}

/* ---------------------------------------------------------------- 建木 */

interface FoliagePalette {
  colors: string[];
  light: string;
  gold: string;
}

const FOLIAGE_BACK: FoliagePalette = {
  colors: ['#1f3328', '#2a4535', '#345640', '#44674d'],
  light: '#6f8b68',
  gold: '#b08f52',
};

const FOLIAGE_FRONT: FoliagePalette = {
  colors: ['#2a4636', '#3a5d46', '#4f7459', '#688b68'],
  light: '#a2b28a',
  gold: '#cfac60',
};

/** 枯根阶：低饱和的旧叶与赭色枝干；只有零星嫩芽透露生机。 */
const FOLIAGE_WITHERED_BACK: FoliagePalette = {
  colors: ['#342f26', '#41392b', '#4f4533', '#5c513c'],
  light: '#8b7c6a',
  gold: '#a98c58',
};

const FOLIAGE_WITHERED_FRONT: FoliagePalette = {
  colors: ['#4f4433', '#60523c', '#726148', '#857157'],
  light: '#b8a483',
  gold: '#c3a467',
};

/** 通神之后：绿色更沉、更透亮，金叶与灵光比例提高。 */
const FOLIAGE_RADIANT_BACK: FoliagePalette = {
  colors: ['#223f36', '#2d5245', '#3c6756', '#4f7c65'],
  light: '#a6b89a',
  gold: '#d8b66a',
};

const FOLIAGE_RADIANT_FRONT: FoliagePalette = {
  colors: ['#335f4b', '#477961', '#5f9072', '#7fa787'],
  light: '#c1ce9f',
  gold: '#ecd28a',
};

interface TreeStageStyle {
  /** 三条上方主枝/两条侧枝的最大分叉深度。 */
  upperDepth: number;
  lowerDepth: number;
  leafScale: number;
  backdropCount: number;
  blossomCount: number;
  fruitCount: number;
  /** 树冠背后的柔光强度。 */
  glow: number;
  /** 主枝长度倍率（擎天以后更高）。 */
  height: number;
  palette: 'withered' | 'green' | 'radiant';
  sproutCount: number;
  moteCount: number;
}

/**
 * 九阶根脉的树形阶段。数值是视觉效果，不是掉落概率。
 * 1 枯根（稀疏旧叶）→ 2 萌蘖（新芽）→ 3 抽枝 → 4 展叶 → 5 华盖（满树冠、初花）
 * → 6 擎天（更高）→ 7 通神（灵实与柔光）→ 8 归真 → 9 合道（金辉最盛）。
 */
const TREE_STAGE_STYLES: readonly TreeStageStyle[] = [
  { upperDepth: 1, lowerDepth: 1, leafScale: 0.42, backdropCount: 0, blossomCount: 0, fruitCount: 0, glow: 0, height: 0.93, palette: 'withered', sproutCount: 1, moteCount: 16 },
  { upperDepth: 1, lowerDepth: 1, leafScale: 0.56, backdropCount: 0, blossomCount: 0, fruitCount: 0, glow: 0.04, height: 0.95, palette: 'green', sproutCount: 2, moteCount: 24 },
  { upperDepth: 2, lowerDepth: 1, leafScale: 0.68, backdropCount: 1, blossomCount: 0, fruitCount: 0, glow: 0.06, height: 0.97, palette: 'green', sproutCount: 3, moteCount: 32 },
  { upperDepth: 2, lowerDepth: 2, leafScale: 0.8, backdropCount: 2, blossomCount: 0, fruitCount: 0, glow: 0.08, height: 0.99, palette: 'green', sproutCount: 3, moteCount: 40 },
  { upperDepth: 3, lowerDepth: 2, leafScale: 0.9, backdropCount: 6, blossomCount: 12, fruitCount: 0, glow: 0.1, height: 1, palette: 'green', sproutCount: 3, moteCount: 46 },
  { upperDepth: 3, lowerDepth: 2, leafScale: 0.95, backdropCount: 6, blossomCount: 18, fruitCount: 0, glow: 0.12, height: 1.035, palette: 'green', sproutCount: 4, moteCount: 50 },
  { upperDepth: 3, lowerDepth: 2, leafScale: 1, backdropCount: 6, blossomCount: 22, fruitCount: 10, glow: 0.2, height: 1.04, palette: 'radiant', sproutCount: 4, moteCount: 54 },
  { upperDepth: 3, lowerDepth: 2, leafScale: 1.04, backdropCount: 6, blossomCount: 26, fruitCount: 16, glow: 0.28, height: 1.045, palette: 'radiant', sproutCount: 4, moteCount: 58 },
  { upperDepth: 3, lowerDepth: 2, leafScale: 1.08, backdropCount: 6, blossomCount: 34, fruitCount: 24, glow: 0.38, height: 1.05, palette: 'radiant', sproutCount: 4, moteCount: 64 },
];

/** 早先的手绘占位树，保留作为风格参考；正式场景使用 drawNaturalTree。 */
export function drawLegacyTree(ctx: Ctx, _width: number, _height: number): void {
  const rnd = seeded(77113);

  // 后层树冠
  for (const [cx, cy, radius] of [
    [250, 252, 122],
    [382, 155, 150],
    [540, 136, 152],
    [700, 208, 148],
    [802, 304, 118],
    [344, 374, 98],
    [622, 344, 118],
  ] as Point3[]) {
    foliageCluster(ctx, rnd, cx, cy, radius, FOLIAGE_BACK, 1.14);
  }

  // 枝干（先画，干会压住根部）
  branch(ctx, [[430, 408], [356, 334], [282, 258], [228, 224]], 50);
  branch(ctx, [[524, 396], [610, 322], [698, 252], [766, 222]], 48);
  branch(ctx, [[474, 286], [486, 208], [528, 132], [538, 104]], 44);
  branch(ctx, [[394, 472], [326, 446], [264, 408], [222, 372]], 36);
  branch(ctx, [[568, 482], [636, 448], [696, 404], [730, 366]], 34);

  // 根
  branch(ctx, [[318, 850], [286, 884], [234, 892], [178, 884]], 40);
  branch(ctx, [[620, 850], [664, 884], [716, 892], [768, 880]], 40);
  branch(ctx, [[352, 876], [338, 898], [318, 910], [292, 914]], 26);
  branch(ctx, [[586, 876], [608, 898], [634, 908], [660, 912]], 26);

  // 主树干
  trunkPath(ctx);
  const trunkGradient = ctx.createLinearGradient(300, 420, 642, 730);
  trunkGradient.addColorStop(0, '#211a13');
  trunkGradient.addColorStop(0.3, '#382a1d');
  trunkGradient.addColorStop(0.58, '#6a5037');
  trunkGradient.addColorStop(0.82, '#4b3726');
  trunkGradient.addColorStop(1, '#221a13');
  ctx.fillStyle = trunkGradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(14, 10, 8, 0.72)';
  ctx.lineWidth = 6;
  ctx.stroke();

  // 树皮、年轮、苔藓与金脉
  ctx.save();
  trunkPath(ctx);
  ctx.clip();
  for (let i = 0; i < 34; i += 1) {
    const x = 332 + rnd() * 292;
    const y = 190 + rnd() * 650;
    const length = 34 + rnd() * 150;
    const drift = 10 + rnd() * 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - drift, y + length * 0.3, x + drift, y + length * 0.65, x - drift * 0.4, y + length);
    ctx.strokeStyle = `rgba(14, 10, 7, ${0.16 + rnd() * 0.24})`;
    ctx.lineWidth = 1.2 + rnd() * 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // 金色根脉
  ctx.lineCap = 'round';
  for (const [pathPoints, alpha] of [
    [[[432, 292], [438, 370], [418, 448], [437, 522]], 0.34],
    [[[504, 268], [516, 350], [498, 430], [516, 506]], 0.28],
    [[[388, 588], [372, 650], [386, 716], [368, 782]], 0.3],
    [[[540, 584], [560, 648], [548, 720], [572, 790]], 0.26],
  ] as Array<[Point[], number]>) {
    ctx.beginPath();
    ctx.moveTo(pathPoints[0][0], pathPoints[0][1]);
    for (let i = 1; i < pathPoints.length - 1; i += 1) {
      const [px, py] = pathPoints[i];
      const [nx, ny] = pathPoints[i + 1];
      ctx.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
    }
    ctx.strokeStyle = `rgba(210, 166, 85, ${alpha})`;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  // 苔
  for (let i = 0; i < 20; i += 1) {
    const x = 300 + rnd() * 350;
    const y = 680 + rnd() * 200;
    softEllipse(ctx, x, y, 14 + rnd() * 26, 8 + rnd() * 16, '67, 95, 65', 0.24 + rnd() * 0.22);
  }
  ctx.restore();

  // 年轮刻印（场景中的年轮进度环会对齐到这里）
  const knotX = 380;
  const knotY = 700;
  softEllipse(ctx, knotX, knotY, 120, 120, '210, 166, 85', 0.13);
  for (const radius of [52, 43, 34, 25]) {
    ctx.beginPath();
    ctx.arc(knotX, knotY, radius, 0, TAU);
    ctx.strokeStyle = 'rgba(24, 17, 11, 0.42)';
    ctx.lineWidth = radius === 52 ? 5 : 3.4;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(knotX, knotY, 18, 0, TAU);
  ctx.fillStyle = 'rgba(210, 166, 85, 0.16)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(knotX, knotY, 18, 0, TAU);
  ctx.strokeStyle = 'rgba(224, 186, 110, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 新芽
  drawSprout(ctx, 528, 430, 48, -0.65, 0.9);
  drawSprout(ctx, 462, 352, 38, -0.25, 0.8);
  drawSprout(ctx, 558, 596, 42, -0.75, 0.82);
  drawSprout(ctx, 392, 610, 28, 0.5, 0.7);

  // 前层树冠
  for (const [cx, cy, radius] of [
    [204, 292, 76],
    [330, 206, 92],
    [468, 118, 106],
    [626, 152, 88],
    [744, 258, 86],
    [704, 396, 72],
    [420, 332, 72],
  ] as Point3[]) {
    foliageCluster(ctx, rnd, cx, cy, radius, FOLIAGE_FRONT, 0.98);
  }

  // 树冠里的金色光点
  for (let i = 0; i < 26; i += 1) {
    const x = 180 + rnd() * 620;
    const y = 100 + rnd() * 330;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + rnd() * 2.2, 0, TAU);
    ctx.fillStyle = `rgba(226, 190, 116, ${0.35 + rnd() * 0.35})`;
    ctx.fill();
  }
}

interface TreeRibbon {
  p0: Point;
  control: Point;
  p1: Point;
  width0: number;
  width1: number;
}

interface TreeCluster {
  x: number;
  y: number;
  radius: number;
}

/**
 * 自然形态的建木：真正的主干—主枝—细枝层级、逐级变细的枝条、板根与前后两层树冠。
 * 树干、枝条由二次贝塞尔中心线 + 两侧偏移生成锥形带，不再是等粗的“鹿角”笔画。
 */
export function drawNaturalTree(ctx: Ctx, _width: number, _height: number, stage = 9): void {
  const rnd = seeded(74021);
  const style = TREE_STAGE_STYLES[Math.min(TREE_STAGE_STYLES.length, Math.max(1, Math.round(stage))) - 1];
  const backPalette =
    style.palette === 'withered'
      ? FOLIAGE_WITHERED_BACK
      : style.palette === 'radiant'
        ? FOLIAGE_RADIANT_BACK
        : FOLIAGE_BACK;
  const frontPalette =
    style.palette === 'withered'
      ? FOLIAGE_WITHERED_FRONT
      : style.palette === 'radiant'
        ? FOLIAGE_RADIANT_FRONT
        : FOLIAGE_FRONT;
  const limbs: TreeRibbon[] = [];
  const backClusters: TreeCluster[] = [];
  const frontClusters: TreeCluster[] = [];
  const rad = (deg: number): number => (deg * Math.PI) / 180;

  const grow = (
    x: number,
    y: number,
    angle: number,
    length: number,
    width: number,
    depth: number,
  ): void => {
    const bend = (rnd() - 0.5) * length * 0.26;
    const cx = x + Math.cos(angle) * length * 0.5 - Math.sin(angle) * bend;
    const cy = y + Math.sin(angle) * length * 0.5 + Math.cos(angle) * bend;
    const ex = x + Math.cos(angle) * length;
    const ey = y + Math.sin(angle) * length;
    const endWidth = Math.max(3.2, width * 0.56);
    limbs.push({
      p0: [x, y],
      control: [cx, cy],
      p1: [ex, ey],
      width0: width,
      width1: endWidth,
    });

    if (depth <= 0) {
      frontClusters.push({ x: ex, y: ey, radius: 46 + rnd() * 22 });
      return;
    }
    if (depth === 1) {
      frontClusters.push({ x: ex, y: ey, radius: 32 + rnd() * 14 });
    }
    if (depth === 2 && rnd() < 0.7) {
      backClusters.push({ x: ex, y: ey, radius: 68 + rnd() * 22 });
    }

    const childCount = rnd() < 0.72 ? 2 : 3;
    for (let i = 0; i < childCount; i += 1) {
      const spread = childCount === 2 ? 0.55 : 0.62;
      const t = (i / (childCount - 1)) * 2 - 1;
      let childAngle = angle + t * spread + (rnd() - 0.5) * 0.3;
      childAngle = Math.min(-0.16, Math.max(-Math.PI + 0.16, childAngle));
      grow(
        ex,
        ey,
        childAngle,
        length * (0.66 + rnd() * 0.1),
        Math.max(2.8, endWidth * (0.62 + rnd() * 0.06)),
        depth - 1,
      );
    }
  };

  const trunk: TreeRibbon = {
    p0: [460, 905],
    control: [492, 700],
    p1: [468, 470],
    width0: 270,
    width1: 126,
  };
  // 主枝从主干上端分出：中央为延续的顶枝，左右各一条大枝，低位再补两条细侧枝。
  grow(456, 500, rad(-136), 205 * style.height, 70, style.upperDepth);
  grow(468, 486, rad(-90), 200 * style.height, 82, style.upperDepth);
  grow(480, 500, rad(-44), 205 * style.height, 72, style.upperDepth);
  grow(438, 610, rad(-160), 145 * style.height, 34, style.lowerDepth);
  grow(496, 615, rad(-20), 150 * style.height, 34, style.lowerDepth);

  const roots: TreeRibbon[] = [
    { p0: [418, 852], control: [350, 880], p1: [238, 905], width0: 54, width1: 6 },
    { p0: [402, 848], control: [320, 852], p1: [210, 868], width0: 42, width1: 4 },
    { p0: [502, 852], control: [594, 888], p1: [724, 908], width0: 54, width1: 6 },
    { p0: [522, 848], control: [626, 848], p1: [748, 862], width0: 42, width1: 4 },
    { p0: [462, 885], control: [455, 922], p1: [446, 940], width0: 40, width1: 5 },
  ];

  const buildRibbon = (ribbon: TreeRibbon, expand = 0): { left: Point[]; right: Point[] } => {
    const left: Point[] = [];
    const right: Point[] = [];
    const samples = 30;
    for (let i = 0; i <= samples; i += 1) {
      const t = i / samples;
      const mt = 1 - t;
      const x = mt * mt * ribbon.p0[0] + 2 * mt * t * ribbon.control[0] + t * t * ribbon.p1[0];
      const y = mt * mt * ribbon.p0[1] + 2 * mt * t * ribbon.control[1] + t * t * ribbon.p1[1];
      const tx = 2 * mt * (ribbon.control[0] - ribbon.p0[0]) + 2 * t * (ribbon.p1[0] - ribbon.control[0]);
      const ty = 2 * mt * (ribbon.control[1] - ribbon.p0[1]) + 2 * t * (ribbon.p1[1] - ribbon.control[1]);
      const length = Math.hypot(tx, ty) || 1;
      const nx = -ty / length;
      const ny = tx / length;
      const taper = (ribbon.width0 + (ribbon.width1 - ribbon.width0) * t) / 2;
      // 轻微的宽窄起伏，让树干与枝条边缘不像用尺子画出来的等宽带子。
      const wobble = Math.sin(t * Math.PI * 5 + ribbon.p0[0] * 0.017) * ribbon.width0 * 0.035;
      const half = taper + wobble + expand;
      left.push([x + nx * half, y + ny * half]);
      right.push([x - nx * half, y - ny * half]);
    }
    return { left, right };
  };

  const traceRibbon = (ribbon: TreeRibbon, expand = 0): void => {
    const { left, right } = buildRibbon(ribbon, expand);
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < left.length; i += 1) {
      ctx.lineTo(left[i][0], left[i][1]);
    }
    for (let i = right.length - 1; i >= 0; i -= 1) {
      ctx.lineTo(right[i][0], right[i][1]);
    }
    ctx.closePath();
  };

  const fillLimb = (ribbon: TreeRibbon, dark: string, light: string): void => {
    traceRibbon(ribbon);
    const gradient = ctx.createLinearGradient(ribbon.p0[0], ribbon.p0[1], ribbon.p1[0], ribbon.p1[1]);
    gradient.addColorStop(0, dark);
    gradient.addColorStop(0.55, dark);
    gradient.addColorStop(1, light);
    ctx.fillStyle = gradient;
    ctx.fill();
  };

  // 树冠背后的柔光：根脉越高，灵光越明显。
  if (style.glow > 0) {
    softEllipse(ctx, 465, 250, 430, 300, '231, 190, 108', style.glow * 0.45);
  }

  // 后层树冠：早期只露中心一小团，抽枝展叶后逐步补全。
  const backdrops: Point3[] = [
    [470, 120, 160],
    [290, 230, 150],
    [660, 190, 145],
    [380, 390, 110],
    [805, 300, 110],
    [150, 345, 90],
  ];
  for (let i = 0; i < style.backdropCount; i += 1) {
    const [cx, cy, radius] = backdrops[i];
    foliageCluster(ctx, rnd, cx, cy, radius, backPalette, style.leafScale * 0.9);
  }
  for (const cluster of backClusters) {
    foliageCluster(ctx, rnd, cluster.x, cluster.y, cluster.radius, backPalette, style.leafScale * 0.9);
  }

  // 先整体描一圈深色外轮廓，再分别填色：内部接缝的轮廓线会被填色覆盖，
  // 只保留整棵树的外轮廓，避免枝条一根根“贴”在树干上的感觉。
  for (const ribbon of [...roots, trunk, ...limbs]) {
    traceRibbon(ribbon, 3.4);
    ctx.fillStyle = 'rgba(17, 12, 8, 0.74)';
    ctx.fill();
  }

  for (const root of roots) fillLimb(root, '#211810', '#3b2a1c');

  traceRibbon(trunk);
  const trunkGradient = ctx.createLinearGradient(315, 0, 615, 0);
  trunkGradient.addColorStop(0, '#1e1610');
  trunkGradient.addColorStop(0.26, '#3a2a1c');
  trunkGradient.addColorStop(0.52, '#6b5138');
  trunkGradient.addColorStop(0.76, '#4a3625');
  trunkGradient.addColorStop(1, '#1f1711');
  ctx.fillStyle = trunkGradient;
  ctx.fill();

  // 树皮与灵脉
  ctx.save();
  traceRibbon(trunk);
  ctx.clip();
  for (let i = 0; i < 52; i += 1) {
    const x = 326 + rnd() * 260;
    const y = 470 + rnd() * 420;
    const length = 28 + rnd() * 140;
    const drift = 7 + rnd() * 19;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - drift, y + length * 0.3, x + drift, y + length * 0.65, x - drift * 0.5, y + length);
    ctx.strokeStyle = `rgba(12, 8, 6, ${0.14 + rnd() * 0.26})`;
    ctx.lineWidth = 1 + rnd() * 2.7;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.lineCap = 'round';
  for (const [points, color, width] of [
    [[[432, 510], [424, 590], [438, 670], [421, 760]], 'rgba(210, 166, 85, 0.28)', 2.5],
    [[[512, 498], [524, 570], [509, 650], [526, 734]], 'rgba(210, 166, 85, 0.24)', 2.2],
    [[[466, 486], [455, 566], [468, 650], [452, 738]], 'rgba(99, 151, 141, 0.23)', 2.1],
    [[[390, 600], [374, 660], [388, 724], [368, 788]], 'rgba(99, 151, 141, 0.18)', 2],
  ] as Array<[Point[], string, number]>) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length - 1; i += 1) {
      const [px, py] = points[i];
      const [nx, ny] = points[i + 1];
      ctx.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  for (let i = 0; i < 26; i += 1) {
    const x = 330 + rnd() * 260;
    const y = 650 + rnd() * 240;
    softEllipse(ctx, x, y, 13 + rnd() * 25, 7 + rnd() * 15, '67, 95, 65', 0.22 + rnd() * 0.22);
  }
  ctx.restore();

  // 主枝最后压上，用更接近树干中间色的底色把分叉融进主干。
  for (const limb of limbs) {
    if (limb.width0 > 60) {
      fillLimb(limb, '#5a432d', '#6d5338');
    } else {
      fillLimb(limb, '#3a2b1d', '#5a432d');
    }
  }

  // 年轮刻印（与场景中的年轮进度环对齐到纹理 (410,700)）。
  const knotX = 410;
  const knotY = 700;
  softEllipse(ctx, knotX, knotY, 122, 122, '210, 166, 85', 0.12);
  for (const radius of [52, 43, 34, 25]) {
    ctx.beginPath();
    ctx.arc(knotX, knotY, radius, 0, TAU);
    ctx.strokeStyle = 'rgba(24, 17, 11, 0.42)';
    ctx.lineWidth = radius === 52 ? 5 : 3.4;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(knotX, knotY, 18, 0, TAU);
  ctx.fillStyle = 'rgba(210, 166, 85, 0.15)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(knotX, knotY, 18, 0, TAU);
  ctx.strokeStyle = 'rgba(224, 186, 110, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 主干上的新芽：枯根也留有一点生机，根脉越高越多。
  const sprouts: Array<[number, number, number, number, number]> = [
    [538, 620, 42, -0.7, 0.85],
    [408, 600, 32, -0.25, 0.76],
    [515, 548, 30, -0.6, 0.72],
    [470, 675, 28, 0.55, 0.7],
  ];
  for (let i = 0; i < style.sproutCount; i += 1) {
    const [x, y, size, angle, alpha] = sprouts[i];
    drawSprout(ctx, x, y, size, angle, alpha * (0.72 + style.leafScale * 0.22));
  }

  // 前层树冠
  for (const cluster of frontClusters) {
    foliageCluster(ctx, rnd, cluster.x, cluster.y, cluster.radius, frontPalette, style.leafScale);
  }

  // 花与灵实：只在前层树冠里点缀，不遮住枝干。
  for (let i = 0; i < style.blossomCount && frontClusters.length > 0; i += 1) {
    const cluster = frontClusters[Math.floor(rnd() * frontClusters.length)];
    const angle = rnd() * TAU;
    const distance = Math.sqrt(rnd()) * cluster.radius * 0.72;
    const fx = cluster.x + Math.cos(angle) * distance * 1.2;
    const fy = cluster.y + Math.sin(angle) * distance * 0.66;
    drawBlossom(ctx, fx, fy, 4.4 + rnd() * 3.2, 0.58 + rnd() * 0.3, rnd);
  }
  for (let i = 0; i < style.fruitCount && frontClusters.length > 0; i += 1) {
    const cluster = frontClusters[Math.floor(rnd() * frontClusters.length)];
    const angle = rnd() * TAU;
    const distance = Math.sqrt(rnd()) * cluster.radius * 0.64;
    const fx = cluster.x + Math.cos(angle) * distance * 1.18;
    const fy = cluster.y + Math.sin(angle) * distance * 0.68;
    drawSpiritFruit(ctx, fx, fy, 4.2 + rnd() * 3.8, 0.58 + rnd() * 0.3);
  }

  // 树冠里的金色光点
  for (let i = 0; i < style.moteCount; i += 1) {
    const x = 80 + rnd() * 760;
    const y = 60 + rnd() * 400;
    ctx.beginPath();
    ctx.arc(x, y, 1.3 + rnd() * 2.2, 0, TAU);
    ctx.fillStyle = `rgba(226, 190, 116, ${0.3 + rnd() * 0.35})`;
    ctx.fill();
  }

  // 合道：树冠外一层很淡的金环，像建木重新接通天光。
  if (stage >= 9) {
    ctx.beginPath();
    ctx.arc(465, 250, 322, 0, TAU);
    ctx.strokeStyle = 'rgba(236, 206, 132, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(465, 250, 344, 0, TAU);
    ctx.strokeStyle = 'rgba(236, 206, 132, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

type Point3 = [number, number, number];

function trunkPath(ctx: Ctx): void {
  ctx.beginPath();
  ctx.moveTo(298, 896);
  ctx.bezierCurveTo(310, 800, 340, 730, 356, 640);
  ctx.bezierCurveTo(368, 560, 348, 500, 368, 430);
  ctx.bezierCurveTo(382, 365, 392, 290, 438, 205);
  ctx.bezierCurveTo(452, 178, 480, 160, 500, 150);
  ctx.bezierCurveTo(512, 240, 530, 320, 542, 400);
  ctx.bezierCurveTo(556, 480, 575, 550, 583, 640);
  ctx.bezierCurveTo(592, 730, 618, 805, 638, 896);
  ctx.closePath();
}

function branch(ctx: Ctx, points: Point[], width: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i += 1) {
    const [px, py] = points[i];
    const [nx, ny] = points[i + 1];
    ctx.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last[0], last[1]);
  ctx.strokeStyle = '#2b2017';
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(132, 94, 60, 0.28)';
  ctx.lineWidth = Math.max(3, width * 0.24);
  ctx.stroke();
  ctx.restore();
}

function foliageCluster(
  ctx: Ctx,
  rnd: Rand,
  cx: number,
  cy: number,
  radius: number,
  palette: FoliagePalette,
  leafScale: number,
): void {
  for (let i = 0; i < 8; i += 1) {
    const angle = rnd() * TAU;
    const distance = Math.sqrt(rnd()) * radius * 0.72;
    const x = cx + Math.cos(angle) * distance * 1.25;
    const y = cy + Math.sin(angle) * distance * 0.72;
    const r = radius * (0.24 + rnd() * 0.24);
    softEllipse(ctx, x, y, r * 1.3, r * 0.82, '36, 56, 43', 0.16 + rnd() * 0.17);
  }

  const count = Math.round(radius * 0.72 * leafScale);
  for (let i = 0; i < count; i += 1) {
    const angle = rnd() * TAU;
    const distance = Math.pow(rnd(), 0.55) * radius * 1.12;
    const x = cx + Math.cos(angle) * distance * 1.25;
    const y = cy + Math.sin(angle) * distance * 0.72;
    const length = 11 + rnd() * 18;
    const width = length * (0.28 + rnd() * 0.13);
    const rotation = rnd() * TAU;
    let color: string;
    if (rnd() < 0.12) {
      color = rgba(palette.gold, 0.42 + rnd() * 0.25);
    } else if (rnd() < 0.24) {
      color = rgba(palette.light, 0.55 + rnd() * 0.28);
    } else {
      color = rgba(palette.colors[Math.floor(rnd() * palette.colors.length)], 0.76 + rnd() * 0.2);
    }
    leaf(ctx, x, y, length, width, rotation, color);
  }

  for (let i = 0; i < 5; i += 1) {
    const angle = rnd() * TAU;
    const distance = rnd() * radius * 0.8;
    const x = cx + Math.cos(angle) * distance * 1.2;
    const y = cy + Math.sin(angle) * distance * 0.7;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + rnd() * 1.5, 0, TAU);
    ctx.fillStyle = rgba(palette.gold, 0.4 + rnd() * 0.35);
    ctx.fill();
  }
}

function drawSprout(ctx: Ctx, x: number, y: number, size: number, angle: number, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = `rgba(111, 143, 104, ${alpha})`;
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(size * 0.15, -size * 0.5, size * 0.1, -size);
  ctx.stroke();
  leaf(ctx, size * 0.1, -size * 0.92, size * 0.55, size * 0.2, -0.7, `rgba(111, 155, 108, ${alpha})`);
  leaf(ctx, size * 0.1, -size * 0.88, size * 0.5, size * 0.18, 0.4, `rgba(166, 183, 127, ${alpha})`);
  ctx.restore();
}

function drawBlossom(ctx: Ctx, x: number, y: number, size: number, alpha: number, rnd: Rand): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rnd() * TAU);
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i / 5) * TAU);
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.58, size * 0.36, size * 0.62, 0, 0, TAU);
    ctx.fillStyle = `rgba(247, 226, 185, ${alpha * 0.82})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(140, 96, 44, ${alpha * 0.35})`;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.25, 0, TAU);
  ctx.fillStyle = `rgba(206, 156, 74, ${alpha})`;
  ctx.fill();
  ctx.restore();
}

function drawSpiritFruit(ctx: Ctx, x: number, y: number, radius: number, alpha: number): void {
  softEllipse(ctx, x, y, radius * 3.4, radius * 3.4, '248, 206, 112', alpha * 0.3);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = `rgba(255, 220, 137, ${alpha})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(150, 97, 36, ${alpha * 0.7})`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - radius * 0.3, y - radius * 0.35, radius * 0.3, 0, TAU);
  ctx.fillStyle = `rgba(255, 247, 212, ${alpha * 0.82})`;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - radius * 0.85);
  ctx.quadraticCurveTo(x + radius * 0.3, y - radius * 1.45, x + radius * 0.9, y - radius * 1.35);
  ctx.strokeStyle = `rgba(72, 98, 62, ${alpha * 0.8})`;
  ctx.lineWidth = Math.max(1.1, radius * 0.18);
  ctx.lineCap = 'round';
  ctx.stroke();
}

/* ---------------------------------------------------------------- 角色 */

function drawCharBody(ctx: Ctx, _w: number, _h: number): void {
  // 小根须
  for (const [x, y, rotation] of [
    [78, 195, -0.55],
    [142, 195, 0.55],
  ] as Point3[]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 24, 0, 0, TAU);
    ctx.fillStyle = '#16120e';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.ellipse(110, 200, 17, 20, 0, 0, TAU);
  ctx.fillStyle = '#16120e';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(110, 28);
  ctx.bezierCurveTo(170, 26, 192, 78, 190, 128);
  ctx.bezierCurveTo(188, 178, 158, 206, 110, 210);
  ctx.bezierCurveTo(62, 206, 32, 178, 30, 128);
  ctx.bezierCurveTo(28, 78, 50, 26, 110, 28);
  ctx.closePath();

  const gradient = ctx.createRadialGradient(84, 82, 12, 126, 154, 160);
  gradient.addColorStop(0, '#5a4c3c');
  gradient.addColorStop(0.34, '#3d3328');
  gradient.addColorStop(0.72, '#251f18');
  gradient.addColorStop(1, '#15110d');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 8, 6, 0.58)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.save();
  ctx.clip();
  softEllipse(ctx, 76, 164, 92, 78, '95, 128, 104', 0.3);
  softEllipse(ctx, 158, 176, 72, 66, '62, 105, 114', 0.2);
  softEllipse(ctx, 124, 148, 58, 70, '128, 108, 82', 0.16);

  ctx.strokeStyle = 'rgba(210, 166, 85, 0.42)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const [points] of [
    [[[104, 150], [94, 169], [102, 188], [94, 202]]],
    [[[121, 150], [134, 170], [124, 187], [136, 203]]],
    [[[95, 115], [88, 130], [96, 141]]],
  ] as Array<[Point[]]>) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length - 1; i += 1) {
      const [px, py] = points[i];
      const [nx, ny] = points[i + 1];
      ctx.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawCharHead(ctx: Ctx, _w: number, _h: number): void {
  ctx.beginPath();
  ctx.ellipse(110, 88, 84, 72, 0, 0, TAU);
  const gradient = ctx.createRadialGradient(86, 58, 10, 120, 110, 120);
  gradient.addColorStop(0, '#5c4d3c');
  gradient.addColorStop(0.4, '#3d3227');
  gradient.addColorStop(0.8, '#221c16');
  gradient.addColorStop(1, '#15110d');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 8, 6, 0.58)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.save();
  ctx.clip();
  softEllipse(ctx, 92, 48, 74, 48, '134, 110, 78', 0.22);
  softEllipse(ctx, 116, 112, 30, 22, '186, 78, 58', 0.16);
  softEllipse(ctx, 176, 110, 26, 20, '186, 78, 58', 0.14);
  softEllipse(ctx, 160, 160, 80, 32, '80, 112, 96', 0.2);
  ctx.restore();

  drawEye(ctx, 132, 88, 16, 21, 3);
  drawEye(ctx, 168, 86, 15, 20, 3);

  ctx.beginPath();
  ctx.moveTo(143, 126);
  ctx.quadraticCurveTo(151, 134, 160, 125);
  ctx.strokeStyle = 'rgba(75, 48, 34, 0.85)';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(108, 64, 5, 0, TAU);
  ctx.fillStyle = 'rgba(210, 166, 85, 0.52)';
  ctx.fill();
}

function drawEye(ctx: Ctx, x: number, y: number, rx: number, ry: number, shift: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = '#f6f0df';
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 13, 9, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(x + shift, y + 1, rx * 0.58, ry * 0.64, 0, 0, TAU);
  ctx.fillStyle = '#1a1410';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x + shift - rx * 0.18, y - ry * 0.26, Math.max(1.8, rx * 0.16), 0, TAU);
  ctx.fillStyle = 'rgba(255, 250, 236, 0.92)';
  ctx.fill();
}

function drawCharHat(ctx: Ctx, _w: number, _h: number): void {
  // 柄
  ctx.beginPath();
  ctx.moveTo(110, 70);
  ctx.quadraticCurveTo(118, 42, 108, 14);
  ctx.strokeStyle = '#456b56';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();

  // 顶芽
  leaf(ctx, 109, 26, 44, 12, -1.2, '#8eb08a');
  leaf(ctx, 108, 20, 34, 10, -0.2, '#c5b273');

  // 叶帽
  ctx.beginPath();
  ctx.moveTo(18, 92);
  ctx.bezierCurveTo(60, 42, 124, 20, 198, 56);
  ctx.bezierCurveTo(190, 88, 156, 108, 112, 107);
  ctx.bezierCurveTo(72, 106, 40, 102, 18, 92);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(40, 36, 160, 110);
  gradient.addColorStop(0, '#8eb089');
  gradient.addColorStop(0.45, '#5f886d');
  gradient.addColorStop(1, '#2d4d3e');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(17, 25, 18, 0.62)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(214, 189, 121, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 92);
  ctx.quadraticCurveTo(110, 34, 188, 58);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(98, 82);
  ctx.quadraticCurveTo(96, 54, 62, 48);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(128, 78);
  ctx.quadraticCurveTo(140, 48, 170, 50);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(20, 92);
  ctx.bezierCurveTo(62, 42, 126, 22, 196, 58);
  ctx.strokeStyle = 'rgba(214, 189, 121, 0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawCharArm(ctx: Ctx, _w: number, _h: number): void {
  softEllipse(ctx, 45, 48, 36, 34, '60, 49, 37', 0.45);
  ctx.beginPath();
  ctx.ellipse(45, 45, 26, 30, 0, 0, TAU);
  const gradient = ctx.createRadialGradient(36, 34, 4, 48, 56, 42);
  gradient.addColorStop(0, '#5e4e3c');
  gradient.addColorStop(0.55, '#342a20');
  gradient.addColorStop(1, '#17120e');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 8, 6, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

function drawCharTool(ctx: Ctx, _w: number, _h: number): void {
  // 柄
  roundedRect(ctx, 91, 118, 18, 176, 9);
  const handleGradient = ctx.createLinearGradient(91, 150, 109, 170);
  handleGradient.addColorStop(0, '#6f4a2c');
  handleGradient.addColorStop(0.5, '#a06e42');
  handleGradient.addColorStop(1, '#4d321f');
  ctx.fillStyle = handleGradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 16, 10, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(100, 152);
  ctx.lineTo(100, 280);
  ctx.strokeStyle = 'rgba(228, 191, 117, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 槌头
  roundedRect(ctx, 38, 60, 124, 66, 25);
  const headGradient = ctx.createLinearGradient(40, 64, 156, 126);
  headGradient.addColorStop(0, '#bf8a52');
  headGradient.addColorStop(0.35, '#8f5d35');
  headGradient.addColorStop(0.75, '#5c3a23');
  headGradient.addColorStop(1, '#362216');
  ctx.fillStyle = headGradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(17, 25, 20, 0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 金箍
  for (const x of [48, 134]) {
    roundedRect(ctx, x, 60, 18, 66, 8);
    const band = ctx.createLinearGradient(x, 60, x + 18, 126);
    band.addColorStop(0, '#8e6d34');
    band.addColorStop(0.45, '#efd184');
    band.addColorStop(1, '#8e6d34');
    ctx.fillStyle = band;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 29, 17, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // 中央云纹
  ctx.beginPath();
  ctx.arc(100, 93, 15, 0.2, TAU - 0.6);
  ctx.strokeStyle = 'rgba(222, 190, 115, 0.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(100, 93, 6, Math.PI, TAU + Math.PI);
  ctx.strokeStyle = 'rgba(222, 190, 115, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 穗子
  ctx.beginPath();
  ctx.moveTo(148, 124);
  ctx.quadraticCurveTo(166, 154, 153, 186);
  ctx.strokeStyle = 'rgba(150, 44, 36, 0.7)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(153, 190, 5, 0, TAU);
  ctx.fillStyle = '#c7a25a';
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(151 + i * 1.2, 195);
    ctx.quadraticCurveTo(146 + i * 3, 222, 150 + i * 3.5, 242);
    ctx.strokeStyle = `rgba(150, 44, 36, ${0.5 - i * 0.06})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

/* ---------------------------------------------------------------- 特效纹理 */

function drawShadow(ctx: Ctx, w: number, h: number, strength: number): void {
  softEllipse(ctx, w / 2, h / 2, w * 0.48, h * 0.4, '24, 18, 12', strength);
}

function drawGlow(ctx: Ctx, w: number, h: number): void {
  const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
  gradient.addColorStop(0.24, 'rgba(255, 255, 255, 0.42)');
  gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.12)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function drawBeam(ctx: Ctx, w: number, h: number): void {
  const vertical = ctx.createLinearGradient(0, 0, 0, h);
  vertical.addColorStop(0, 'rgba(255, 255, 255, 0)');
  vertical.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
  vertical.addColorStop(1, 'rgba(255, 255, 255, 0.84)');
  ctx.fillStyle = vertical;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = 'destination-in';
  const horizontal = ctx.createLinearGradient(0, 0, w, 0);
  horizontal.addColorStop(0, 'rgba(255, 255, 255, 0)');
  horizontal.addColorStop(0.36, 'rgba(255, 255, 255, 0.78)');
  horizontal.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
  horizontal.addColorStop(0.64, 'rgba(255, 255, 255, 0.78)');
  horizontal.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = horizontal;
  ctx.fillRect(0, 0, w, h);
}

function drawSpark(ctx: Ctx, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  softEllipse(ctx, cx, cy, 22, 22, '255, 255, 255', 0.5);
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * TAU - Math.PI / 2;
    const radius = i % 2 === 0 ? 20 : 5.5;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
}

function drawLeafTexture(ctx: Ctx, _w: number, _h: number): void {
  ctx.save();
  ctx.translate(5, 14);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(14, -12, 34, -2);
  ctx.quadraticCurveTo(16, 12, 0, 0);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, -8, 34, 8);
  gradient.addColorStop(0, '#7e9d72');
  gradient.addColorStop(0.55, '#587b60');
  gradient.addColorStop(1, '#b59757');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(29, 48, 35, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(3, 0);
  ctx.quadraticCurveTo(16, -3, 32, -1);
  ctx.strokeStyle = 'rgba(198, 178, 117, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawChip(ctx: Ctx, _w: number, _h: number): void {
  roundedRect(ctx, 2, 2, 20, 10, 4);
  const gradient = ctx.createLinearGradient(0, 0, 24, 14);
  gradient.addColorStop(0, '#a57748');
  gradient.addColorStop(1, '#4c3421');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 20, 12, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawDust(ctx: Ctx, w: number, h: number): void {
  softEllipse(ctx, w / 2, h / 2, w * 0.45, h * 0.4, '244, 233, 210', 0.22);
}
