import Phaser from 'phaser';
// 首屏唯一必需的主角立绘：68KB WebP 以 data URL 内联进主脚本，省掉一次慢网络图片请求。
import heroUrl from '../assets/char_hero_ink.webp?inline';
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
import { bus, EVENTS } from '../bus';
import type { BreakthroughPayload, ChopResult, DropChoicePayload, EvolutionChangedPayload, RootUpgradedPayload, StateSyncPayload } from '../controller';
import {
  QUALITIES,
  RING_NEED,
  ROOT_LEVELS,
  SLOTS,
  evolutionPathById,
  evolutionStageForRealm,
  unlockedRingSkills,
  type EvolutionPathId,
  type GameState,
  type Item,
} from '../rules';
import { createAllTextures } from './art';

const DESIGN_WIDTH = 900;
const DESIGN_HEIGHT = 1600;
/** 竖屏主舞台：顶部栏、器格区与底部导航由 DOM 覆盖；只有中间林间舞台接收点击。 */
const CHOP_AREA_MIN_Y = 150;
const CHOP_AREA_MAX_Y = 960;

const TREE_X = 405;
const TREE_Y = 820;
/** 整棵建木（含年轮环）比原先略小；树干在纹理里单独收细。 */
const TREE_SCALE = 0.86;
const TREE_TEXTURE_WIDTH = 920;
const TREE_TEXTURE_HEIGHT = 900;
/** 树干年轮刻印在纹理里的坐标；场景环必须与它对齐。 */
const TREE_KNOT_X = 410;
const TREE_KNOT_Y = 700;
const RING_LOCAL_X = (TREE_KNOT_X - TREE_TEXTURE_WIDTH / 2) * TREE_SCALE;
const RING_LOCAL_Y = (TREE_KNOT_Y - TREE_TEXTURE_HEIGHT) * TREE_SCALE;
const RING_X = TREE_X + RING_LOCAL_X;
const RING_Y = TREE_Y + RING_LOCAL_Y;

const CHAR_X = 708;
const CHAR_Y = 776;
const HERO_HEIGHT = 350;

const FONT_FAMILY = '"KaiTi", "STKaiti", "Noto Serif CJK SC", serif';

interface EvolutionPalette {
  main: number;
  bright: number;
  deep: number;
  accent: number;
  aura: number;
}

const EVO_PALETTES: Record<EvolutionPathId, EvolutionPalette> = {
  verdant: { main: 0x8fdf9e, bright: 0xdcffc0, deep: 0x245d49, accent: 0xffe0a0, aura: 0x8fdf9e },
  crimson: { main: 0xff8d62, bright: 0xffe0a0, deep: 0x8e3424, accent: 0xffe39b, aura: 0xff9a6e },
  lunar: { main: 0x9dbbff, bright: 0xe8f0ff, deep: 0x36488b, accent: 0xf3e6ab, aura: 0x9dbbff },
};

const EVOLUTION_HERO_URLS: Record<EvolutionPathId, readonly [string, string, string, string]> = {
  verdant: [evoVerdant1Url, evoVerdant2Url, evoVerdant3Url, evoVerdant4Url],
  crimson: [evoCrimson1Url, evoCrimson2Url, evoCrimson3Url, evoCrimson4Url],
  lunar: [evoLunar1Url, evoLunar2Url, evoLunar3Url, evoLunar4Url],
};
/** 每条进化链四阶整身模型：初相、法相、道域、极境。 */
const EVOLUTION_HERO_HEIGHT_LIMITS = [368, 398, 426, 456] as const;
const EVOLUTION_HERO_WIDTH_LIMITS = [320, 370, 410, 440] as const;

/**
 * 只负责表现：背景、建木、小妖、粒子、年轮弧、掉落光柱与震屏。
 * 状态结算在 controller 里；通过 bus 接收结果事件。
 */
export class ChopScene extends Phaser.Scene {
  private treeRoot!: Phaser.GameObjects.Container;
  private treeImage!: Phaser.GameObjects.Image;
  private treeStage = 1;
  private treeTransition: {
    incoming: Phaser.GameObjects.Image;
    outgoing: Phaser.GameObjects.Image;
    reveal: { t: number };
  } | null = null;
  private ringGfx!: Phaser.GameObjects.Graphics;
  private guideGlow!: Phaser.GameObjects.Image;
  private impactGlow!: Phaser.GameObjects.Image;
  private charRoot!: Phaser.GameObjects.Container;
  private charRig!: Phaser.GameObjects.Container;
  private hero!: Phaser.GameObjects.Image;
  private heroAura!: Phaser.GameObjects.Image;
  private heroBack!: Phaser.GameObjects.Graphics;
  private heroFront!: Phaser.GameObjects.Graphics;
  private heroAuraTween: Phaser.Tweens.Tween | null = null;
  /** 当前法相外观键（调试/自动验收可读）：mortal / unbound:N / verdant:N 等。 */
  private evolutionVisualKey = 'mortal:0';
  public evolutionStage = 0;
  /** 自动验收可读：当前加载的整身模型纹理 key（inkHero 或 evo-<path>-<stage>）。 */
  public evolutionModelKey = 'inkHero';
  /** 法相模型按需加载：只拉取当前道途/阶段的 1 张，不再启动时预载全部 12 张。 */
  private readonly pendingHeroImages = new Map<string, HTMLImageElement>();
  private wantedEvolutionPath: EvolutionPathId | null = null;
  private wantedEvolutionStage = 0;

  private leafEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private chipEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private dustEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  private firstChop = true;
  private perfAccumulator = 0;
  /** 同一位置、同一文案的飘字合并：新的替换旧的，避免连点/自动砍树叠成一片。 */
  private readonly activeFloats = new Map<string, Phaser.GameObjects.Text>();
  /** 尊重系统的「减少动态效果」偏好：保留结算与文字，省略强闪白 / 震屏 / 斧光。 */
  private reducedMotion = false;

  constructor() {
    super('ChopScene');
  }

  public preload(): void {
    this.load.image('inkHero', heroUrl);
  }

  public create(): void {
    createAllTextures(this);
    this.reducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.add.image(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, 'bg').setDepth(0);

    // 建木与脚下阴影
    this.add.image(TREE_X, TREE_Y + 18, 'treeShadow').setDepth(2).setScale(TREE_SCALE);
    this.treeRoot = this.add.container(TREE_X, TREE_Y).setDepth(10).setScale(TREE_SCALE);
    this.treeImage = this.add.image(0, 0, this.treeTextureKey(1)).setOrigin(0.5, 1);
    this.guideGlow = this.add
      .image(RING_LOCAL_X, RING_LOCAL_Y, 'fxGlow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xd2a655)
      .setScale(0.86)
      .setAlpha(0.14);
    this.impactGlow = this.add
      .image(RING_LOCAL_X, RING_LOCAL_Y, 'fxGlow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xf3d28c)
      .setScale(0.5)
      .setAlpha(0);
    this.ringGfx = this.add.graphics().setPosition(RING_LOCAL_X, RING_LOCAL_Y);
    this.treeRoot.add([this.treeImage, this.guideGlow, this.impactGlow, this.ringGfx]);

    this.tweens.add({
      targets: this.guideGlow,
      alpha: { from: 0.13, to: 0.34 },
      scale: { from: 0.82, to: 1.0 },
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 环境光尘
    this.add
      .particles(0, 0, 'fxSpark', {
        x: { min: 60, max: 1080 },
        y: { min: 220, max: 840 },
        lifespan: { min: 5000, max: 11000 },
        speedY: { min: -12, max: -3 },
        speedX: { min: -8, max: 8 },
        scale: { start: 0.12, end: 0.02 },
        alpha: { start: 0.42, end: 0 },
        frequency: 520,
        quantity: 1,
        blendMode: 'ADD',
        emitting: true,
      })
      .setDepth(3);

    // 小妖（整张原创立绘，靠整体姿态变化来演出，不再拼接头、身、手、帽）
    this.add.image(CHAR_X + 8, CHAR_Y + 14, 'charShadow').setDepth(16).setScale(0.92, 0.8);
    this.charRoot = this.add.container(CHAR_X, CHAR_Y).setDepth(20);
    this.charRig = this.add.container(0, 0);
    this.charRoot.add(this.charRig);

    this.heroAura = this.add
      .image(0, -175, 'fxGlow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    this.heroBack = this.add.graphics();
    this.hero = this.add.image(0, 0, 'inkHero').setOrigin(0.5, 1);
    this.hero.setScale(HERO_HEIGHT / this.hero.height);
    this.hero.setFlipX(true);
    this.heroFront = this.add.graphics();
    this.charRig.add([this.heroAura, this.heroBack, this.hero, this.heroFront]);
    this.updateHeroAppearance({ realmLevel: 0, evolutionPath: null });

    this.tweens.add({
      targets: this.charRig,
      y: { from: 0, to: -3 },
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.createEmitters();
    this.drawRing(0);
    this.bindBus();
    this.input.on('pointerdown', this.handlePointerDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown);

    // 控制器收到后会回发 state-sync，场景把当前年轮进度画出来。
    bus.emit(EVENTS.sceneReady);
  }

  public update(_time: number, delta: number): void {
    this.perfAccumulator += delta;
    if (this.perfAccumulator >= 500) {
      this.perfAccumulator = 0;
      bus.emit(EVENTS.perf, { fps: this.game.loop.actualFps });
    }
  }

  private createEmitters(): void {
    this.leafEmitter = this.add
      .particles(0, 0, 'fxLeaf', {
        lifespan: { min: 900, max: 1500 },
        speed: { min: 80, max: 220 },
        angle: { min: 200, max: 340 },
        gravityY: 380,
        rotate: { min: -200, max: 200 },
        scale: { start: 0.9, end: 0.3 },
        alpha: { start: 0.95, end: 0 },
        quantity: 1,
        emitting: false,
      })
      .setDepth(32);

    this.chipEmitter = this.add
      .particles(0, 0, 'fxChip', {
        lifespan: { min: 500, max: 900 },
        speed: { min: 160, max: 320 },
        angle: { min: 220, max: 320 },
        gravityY: 700,
        rotate: { min: -180, max: 180 },
        scale: { start: 0.8, end: 0.25 },
        alpha: { start: 1, end: 0 },
        quantity: 1,
        emitting: false,
      })
      .setDepth(33);

    this.sparkEmitter = this.add
      .particles(0, 0, 'fxSpark', {
        lifespan: { min: 500, max: 900 },
        speed: { min: 35, max: 150 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.55, end: 0 },
        alpha: { start: 1, end: 0 },
        quantity: 1,
        blendMode: 'ADD',
        emitting: false,
      })
      .setDepth(34);

    this.dustEmitter = this.add
      .particles(0, 0, 'fxDust', {
        lifespan: { min: 600, max: 1000 },
        speed: { min: 10, max: 45 },
        angle: { min: 180, max: 360 },
        scale: { start: 0.6, end: 1.4 },
        alpha: { start: 0.45, end: 0 },
        quantity: 1,
        emitting: false,
      })
      .setDepth(31);
  }

  private bindBus(): void {
    bus.on(EVENTS.chopResult, this.handleChopResult);
    bus.on(EVENTS.stateSync, this.handleStateSync);
    bus.on(EVENTS.rootUpgraded, this.handleRootUpgraded);
    bus.on(EVENTS.breakthrough, this.handleBreakthrough);
    bus.on(EVENTS.evolutionChanged, this.handleEvolutionChanged);
    bus.on(EVENTS.dropChoice, this.handleDropChoice);
  }

  private handleShutdown = (): void => {
    bus.off(EVENTS.chopResult, this.handleChopResult);
    bus.off(EVENTS.stateSync, this.handleStateSync);
    bus.off(EVENTS.rootUpgraded, this.handleRootUpgraded);
    bus.off(EVENTS.breakthrough, this.handleBreakthrough);
    bus.off(EVENTS.evolutionChanged, this.handleEvolutionChanged);
    bus.off(EVENTS.dropChoice, this.handleDropChoice);
    this.input.off('pointerdown', this.handlePointerDown);
  };

  private handlePointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (!pointer.leftButtonDown()) return;
    if (pointer.y < CHOP_AREA_MIN_Y || pointer.y > CHOP_AREA_MAX_Y) return;
    bus.emit(EVENTS.chop, 'manual');
  };

  private handleStateSync = (payload: StateSyncPayload): void => {
    this.setTreeStage(payload.state.rootLevel, false);
    this.drawRing(payload.state.ringProgress);
    this.updateHeroAppearance(payload.state);
  };

  private handleBreakthrough = (payload: BreakthroughPayload): void => {
    this.updateHeroAppearance(payload.state);
    const breakthroughPath = payload.state.evolutionPath ? evolutionPathById(payload.state.evolutionPath) : undefined;
    const haloColor = breakthroughPath ? EVO_PALETTES[breakthroughPath.id].aura : 0xffe4a3;
    const pillarColor = breakthroughPath ? EVO_PALETTES[breakthroughPath.id].accent : 0xffe7ad;
    if (!this.reducedMotion) {
      this.cameras.main.flash(360, 255, 240, 196);
      this.cameras.main.shake(360, 0.006);
    }
    const halo = this.add
      .image(CHAR_X, CHAR_Y - 155, 'fxGlow')
      .setDepth(17)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(haloColor)
      .setAlpha(0.95)
      .setScale(0.42);
    this.tweens.add({
      targets: halo,
      alpha: 0,
      scale: 3.2,
      duration: 780,
      ease: 'Cubic.easeOut',
      onComplete: () => halo.destroy(),
    });
    const pillar = this.add
      .image(CHAR_X, CHAR_Y + 8, 'fxBeam')
      .setOrigin(0.5, 1)
      .setDepth(16)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(pillarColor)
      .setAlpha(0.95)
      .setScale(0.85, 0.06);
    this.tweens.add({
      targets: pillar,
      scaleX: 1.05,
      scaleY: 1.1,
      alpha: 0,
      duration: 700,
      ease: 'Cubic.easeOut',
      onComplete: () => pillar.destroy(),
    });
    this.floatText(`境界突破 · ${payload.realmName}`, TREE_X, RING_Y - 228, '#FFE6A6', 42, 1900);
    this.time.delayedCall(420, () => {
      this.floatText(payload.realmTitle, TREE_X, RING_Y - 184, '#F3D68E', 26, 1500);
    });
    this.sparkEmitter.emitParticleAt(CHAR_X, CHAR_Y - 155, 26);
    this.leafEmitter.emitParticleAt(TREE_X + 60, TREE_Y - 300, 18);
    this.time.delayedCall(280, () => this.sparkEmitter.emitParticleAt(CHAR_X, CHAR_Y - 210, 20));
  };

  /**
   * 境界法相外观：引气=原形，筑基=金环道基，结丹后按道途与阶段绘制法相。
   * 图形都画在原有小猿妖立绘前后，不替换、不改变角色碰撞与操作区域。
   */
  private updateHeroAppearance(state: Pick<GameState, 'realmLevel' | 'evolutionPath'>): void {
    const stage = evolutionStageForRealm(state.realmLevel);
    const pathDef = state.evolutionPath && stage > 0 ? evolutionPathById(state.evolutionPath) : undefined;
    const key = pathDef ? `${pathDef.id}:${stage}` : state.realmLevel >= 1 ? `unbound:${state.realmLevel}` : 'mortal:0';
    if (key === this.evolutionVisualKey) return;
    this.wantedEvolutionPath = pathDef?.id ?? null;
    this.wantedEvolutionStage = pathDef ? Math.max(1, Math.min(4, stage)) : 0;
    this.evolutionVisualKey = key;
    this.evolutionStage = stage;
    this.heroBack.clear();
    this.heroFront.clear();
    if (this.heroAuraTween) {
      this.heroAuraTween.stop();
      this.heroAuraTween = null;
    }
    let auraColor = 0xf2d28c;
    let auraAlpha = 0;
    let auraScale = 1.36;
    if (pathDef) {
      const palette = EVO_PALETTES[pathDef.id];
      auraColor = palette.aura;
      auraAlpha = [0.24, 0.3, 0.36, 0.42][Math.max(0, Math.min(3, stage - 1))];
      auraScale = [1.7, 2.0, 2.32, 2.68][Math.max(0, Math.min(3, stage - 1))];
      this.applyEvolutionHeroModel(pathDef.id, stage);
    } else {
      this.applyBaseHeroModel();
      if (state.realmLevel >= 1) {
        auraAlpha = state.realmLevel === 1 ? 0.16 : 0.23;
        auraScale = state.realmLevel === 1 ? 1.36 : 1.56;
        this.drawUnboundHero(state.realmLevel);
      }
    }
    if (auraAlpha > 0) {
      this.heroAura
        .setVisible(true)
        .setPosition(0, -175)
        .setTint(auraColor)
        .setScale(auraScale)
        .setAlpha(auraAlpha);
      if (!this.reducedMotion) {
        this.heroAuraTween = this.tweens.add({
          targets: this.heroAura,
          scale: auraScale * 1.07,
          alpha: Math.min(0.6, auraAlpha * 1.26),
          duration: 2600,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    } else {
      this.heroAura.setVisible(false);
    }
  }

  /**
   * 法相立绘按需加载：启动时只加载 inkHero；玩家择道/升阶时才用原生 Image 拉取当前那一张，
   * 加载完成后 addImage 进 Phaser 纹理缓存。切换很快时旧请求不会覆盖新形态，之后切回可直接复用。
   */
  private requestEvolutionHeroTexture(path: EvolutionPathId, stage: number): void {
    const textureKey = `evo-${path}-${Math.max(1, Math.min(4, stage))}`;
    if (this.textures.exists(textureKey) || this.pendingHeroImages.has(textureKey)) return;
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      this.pendingHeroImages.delete(textureKey);
      if (!this.textures.exists(textureKey)) this.textures.addImage(textureKey, image);
      if (this.wantedEvolutionPath === path && this.wantedEvolutionStage === stage) {
        this.applyEvolutionHeroModel(path, stage);
      }
    };
    image.onerror = () => {
      this.pendingHeroImages.delete(textureKey);
    };
    this.pendingHeroImages.set(textureKey, image);
    image.src = EVOLUTION_HERO_URLS[path][Math.max(0, Math.min(3, stage - 1))];
  }

  /** 真正整身替换模型：每条进化链的四阶各自使用完整的透明立绘 PNG。 */
  private applyEvolutionHeroModel(path: EvolutionPathId, stage: number): void {
    const textureKey = `evo-${path}-${Math.max(1, Math.min(4, stage))}`;
    if (!this.textures.exists(textureKey)) {
      this.applyBaseHeroModel();
      this.requestEvolutionHeroTexture(path, stage);
      return;
    }
    if (this.hero.texture.key !== textureKey) this.hero.setTexture(textureKey);
    this.evolutionModelKey = textureKey;
    this.hero.setFlipX(true);
    const index = Math.max(0, Math.min(3, stage - 1));
    const scale = Math.min(EVOLUTION_HERO_HEIGHT_LIMITS[index] / this.hero.height, EVOLUTION_HERO_WIDTH_LIMITS[index] / this.hero.width);
    this.hero.setScale(scale);
    const displayWidth = this.hero.width * scale;
    this.hero.setX(-Math.max(0, (displayWidth - 270) * 0.44));
  }

  private applyBaseHeroModel(): void {
    if (this.hero.texture.key !== 'inkHero') this.hero.setTexture('inkHero');
    this.evolutionModelKey = 'inkHero';
    this.hero.setFlipX(true);
    this.hero.setScale(HERO_HEIGHT / this.hero.height);
    this.hero.setX(0);
  }

  private handleEvolutionChanged = (payload: EvolutionChangedPayload): void => {
    this.updateHeroAppearance(payload.state);
    const def = evolutionPathById(payload.pathId);
    if (!def) return;
    const palette = EVO_PALETTES[def.id];
    const stage = Math.min(4, Math.max(1, payload.stage));
    const halo = this.add
      .image(CHAR_X, CHAR_Y - 175, 'fxGlow')
      .setDepth(17)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(palette.aura)
      .setAlpha(0.95)
      .setScale(0.5);
    this.tweens.add({
      targets: halo,
      alpha: 0,
      scale: 3.6,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => halo.destroy(),
    });
    const pillar = this.add
      .image(CHAR_X, CHAR_Y + 8, 'fxBeam')
      .setOrigin(0.5, 1)
      .setDepth(16)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(palette.accent)
      .setAlpha(0.92)
      .setScale(0.86, 0.06);
    this.tweens.add({
      targets: pillar,
      scaleX: 1.15,
      scaleY: 1.28,
      alpha: 0,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => pillar.destroy(),
    });
    this.floatText(payload.switching ? `转修法相 · ${def.name}` : `法相觉醒 · ${def.name}`, TREE_X, RING_Y - 228, def.color, 34, 1800);
    this.time.delayedCall(420, () => this.floatText(def.stageTitles[stage - 1], TREE_X, RING_Y - 180, '#F3D68E', 28, 1500));
    this.sparkEmitter.emitParticleAt(CHAR_X, CHAR_Y - 170, 30);
    if (def.id === 'verdant') this.leafEmitter.emitParticleAt(CHAR_X - 70, CHAR_Y - 270, 20);
    else if (def.id === 'crimson') this.sparkEmitter.emitParticleAt(CHAR_X, CHAR_Y - 260, 22);
    else this.sparkEmitter.emitParticleAt(CHAR_X - 50, CHAR_Y - 300, 22);
    if (!this.reducedMotion) this.cameras.main.shake(240, 0.003);
  };

  private drawUnboundHero(realmLevel: number): void {
    const back = this.heroBack;
    const front = this.heroFront;
    const bright = 0xffedb8;
    const gold = 0xf1d290;
    const ringCount = realmLevel >= 2 ? 2 : 1;
    for (let index = 0; index < ringCount; index += 1) {
      this.strokeHeroRing(back, 0, -264, 84 + index * 15, index === 0 ? gold : bright, index === 0 ? 0.44 : 0.24, index === 0 ? 2.4 : 1.5);
    }
    if (realmLevel >= 2) {
      for (const [x, y, size] of [[-118, -302, 8], [118, -302, 8], [-140, -195, 6], [140, -195, 6]] as Array<[number, number, number]>) {
        this.drawHeroStar(back, x, y, size, size * 0.42, 4, bright, 0.7);
      }
    }
    const mark = realmLevel >= 2 ? 10 : 7;
    this.drawHeroDiamond(front, 0, -166, mark, bright, 0.88, gold);
    this.drawHeroStar(front, 0, -300, mark, mark * 0.36, 4, bright, 0.88);
  }

  private drawHeroPolygon(
    g: Phaser.GameObjects.Graphics,
    points: Array<[number, number]>,
    fill: number,
    fillAlpha: number,
    stroke?: number,
    strokeAlpha = 0.8,
    lineWidth = 1.5,
  ): void {
    if (points.length < 3) return;
    g.fillStyle(fill, fillAlpha);
    g.beginPath();
    g.moveTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index += 1) g.lineTo(points[index][0], points[index][1]);
    g.closePath();
    g.fillPath();
    if (stroke !== undefined) {
      g.lineStyle(lineWidth, stroke, strokeAlpha);
      g.beginPath();
      g.moveTo(points[0][0], points[0][1]);
      for (let index = 1; index < points.length; index += 1) g.lineTo(points[index][0], points[index][1]);
      g.closePath();
      g.strokePath();
    }
  }

  private strokeHeroRing(g: Phaser.GameObjects.Graphics, cx: number, cy: number, radius: number, color: number, alpha: number, width: number): void {
    g.lineStyle(width, color, alpha);
    g.beginPath();
    g.arc(cx, cy, radius, 0, Math.PI * 2);
    g.strokePath();
  }

  private drawHeroDiamond(g: Phaser.GameObjects.Graphics, cx: number, cy: number, size: number, fill: number, fillAlpha: number, stroke: number, strokeAlpha = 0.9): void {
    this.drawHeroPolygon(g, [[cx, cy - size], [cx + size * 0.72, cy], [cx, cy + size], [cx - size * 0.72, cy]], fill, fillAlpha, stroke, strokeAlpha, 1.4);
  }

  private drawHeroStar(g: Phaser.GameObjects.Graphics, cx: number, cy: number, outer: number, inner: number, points: number, color: number, alpha: number, rotation = 0): void {
    const starPoints: Array<[number, number]> = [];
    for (let index = 0; index < points * 2; index += 1) {
      const radius = index % 2 === 0 ? outer : inner;
      const angle = -Math.PI / 2 + rotation + (index * Math.PI) / points;
      starPoints.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
    }
    this.drawHeroPolygon(g, starPoints, color, alpha);
  }

  private handleRootUpgraded = (payload: RootUpgradedPayload): void => {
    const info = ROOT_LEVELS[payload.level - 1];
    const quality = QUALITIES[payload.level - 1] ?? QUALITIES[0];
    const color = Phaser.Display.Color.HexStringToColor(quality.color).color;
    const newSkills = unlockedRingSkills(payload.level).filter((skill) => skill.level > payload.previousLevel);

    this.setTreeStage(payload.level, true);
    this.floatText(`根脉晋阶 · ${info.title}`, TREE_X, RING_Y - 210, quality.color, 40, 1400);
    if (newSkills.length > 0) {
      const skill = newSkills[0];
      this.floatText(`年轮技觉醒 · ${skill.title}`, TREE_X, RING_Y - 158, '#E8C982', 28, 1500);
    }

    const halo = this.add
      .image(RING_X, RING_Y, 'fxGlow')
      .setDepth(11)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(color)
      .setAlpha(0.9)
      .setScale(0.35);
    this.tweens.add({
      targets: halo,
      alpha: 0,
      scale: 3.1,
      duration: 1100,
      ease: 'Cubic.easeOut',
      onComplete: () => halo.destroy(),
    });

    for (const [x, y] of [
      [TREE_X - 210, TREE_Y - 470],
      [TREE_X, TREE_Y - 580],
      [TREE_X + 190, TREE_Y - 430],
      [TREE_X - 140, TREE_Y - 250],
    ] as Array<[number, number]>) {
      this.leafEmitter.emitParticleAt(x, y, 14);
    }
    this.sparkEmitter.emitParticleAt(RING_X, RING_Y, 30);
    if (!this.reducedMotion) {
      this.cameras.main.flash(160, 255, 236, 190);
      this.cameras.main.shake(180, 0.002);
    }

    // 树冠展到最高处时再落一阵新叶与星屑，强调“树真的长开了”。
    this.time.delayedCall(430, () => {
      for (const [x, y] of [
        [TREE_X - 180, TREE_Y - 530],
        [TREE_X + 20, TREE_Y - 620],
        [TREE_X + 215, TREE_Y - 470],
        [TREE_X - 260, TREE_Y - 320],
      ] as Array<[number, number]>) {
        this.leafEmitter.emitParticleAt(x, y, 12);
        this.sparkEmitter.emitParticleAt(x, y, 6);
      }
    });
  };

  private treeTextureKey(level: number): string {
    const stage = Math.min(ROOT_LEVELS.length, Math.max(1, Math.round(level)));
    return `tree-stage-${stage}`;
  }

  private finishTreeTransition(): void {
    const transition = this.treeTransition;
    if (!transition) return;
    this.treeTransition = null;
    this.tweens.killTweensOf(transition.reveal);
    this.tweens.killTweensOf(transition.incoming);
    this.tweens.killTweensOf(transition.outgoing);
    transition.incoming.setCrop().setAlpha(1);
    transition.outgoing.destroy();
    this.treeImage = transition.incoming;
  }

  /**
   * 立即切换或播放“由根部向上生长”的换树动画。
   * 新树在旧树之上从下往上揭开，旧树随后淡出；连续升阶时先收尾上一段动画。
   */
  private setTreeStage(level: number, animate: boolean): void {
    const stage = Math.min(ROOT_LEVELS.length, Math.max(1, Math.round(level)));
    if (!animate) {
      // 设置切换（音效/自动叩木）也会发 state-sync；同一阶的动画不要被它提前收尾。
      if (this.treeTransition && this.treeStage === stage) return;
      this.finishTreeTransition();
      const key = this.treeTextureKey(stage);
      if (this.treeImage.texture.key !== key) this.treeImage.setTexture(key);
      this.treeStage = stage;
      return;
    }

    this.finishTreeTransition();
    if (stage === this.treeStage) return;
    const outgoing = this.treeImage;
    const incoming = this.add.image(0, 0, this.treeTextureKey(stage)).setOrigin(0.5, 1);
    const index = this.treeRoot.list.indexOf(outgoing);
    this.treeRoot.addAt(incoming, index >= 0 ? index + 1 : 0);
    const width = incoming.width;
    const height = incoming.height;
    incoming.setCrop(0, height, width, 0).setAlpha(0.96);
    const reveal = { t: 0 };
    this.treeTransition = { incoming, outgoing, reveal };
    this.treeStage = stage;

    this.tweens.add({
      targets: reveal,
      t: 1,
      duration: 960,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        const visible = Math.max(0, Math.min(height, height * reveal.t));
        incoming.setCrop(0, height - visible, width, visible);
      },
      onComplete: () => {
        if (this.treeTransition?.incoming === incoming) this.finishTreeTransition();
      },
    });
    this.tweens.add({
      targets: incoming,
      alpha: 1,
      duration: 300,
      ease: 'Sine.easeOut',
    });
    this.tweens.add({
      targets: outgoing,
      alpha: 0,
      duration: 640,
      delay: 220,
      ease: 'Sine.easeIn',
    });
  }

  private handleChopResult = (result: ChopResult): void => {
    if (result.source !== 'debug') {
      this.playChopAnimation(result.crit);
    }

    this.drawRing(result.ringAfter);

    if (result.crit) {
      this.floatText('暴击', RING_X, RING_Y - 108, '#F3CE7F', 32);
    }
    if (result.comboTriggered) {
      this.floatText('连击 · 年轮 +1', RING_X, RING_Y - 76, '#E9D8A6', 24, 1000);
    }
    if (result.source !== 'debug' && result.dropChance > 0) {
      if (result.dropRollHit) {
        if (result.source === 'manual') {
          this.floatText('机缘已至 · 掉宝', RING_X, RING_Y - 44, '#F7DC99', 23, 850);
        }
      } else if (result.source === 'manual') {
        const fullRing = result.ringAfter >= RING_NEED;
        this.floatText(
          `机缘未至 · 掉率 ${Math.round(result.dropChance * 100)}%`,
          RING_X,
          RING_Y - 44,
          fullRing ? '#FFE09A' : '#B9D3AD',
          fullRing ? 23 : 20,
          950,
        );
      }
    }

    if (result.drop) {
      this.playDropEffect(result.drop);
    }
    if (result.ringSkillEssence > 0) {
      this.floatText(`凝髓 · 灵髓 +${result.ringSkillEssence}`, RING_X, RING_Y - 76, '#E8C982', 25, 1000);
    }
    if (result.schoolEssenceGain > 0) {
      this.floatText(`积微 · 灵髓 +${result.schoolEssenceGain}`, CHAR_X, CHAR_Y - 258, '#B9DDAF', 24, 1000);
    }
    if (result.chargeRefunded) {
      this.floatText('回流 · 桃露返还', CHAR_X, CHAR_Y - 288, '#EAD59B', 22, 1000);
    }
    if (result.runeRingGained) {
      this.floatText('回响 · 年轮 +1', RING_X, RING_Y - 138, '#E6CC8F', 24, 1000);
    }
  };

  private handleDropChoice = (payload: DropChoicePayload): void => {
    this.playDropEffect(payload.item);
  };

  private playChopAnimation(crit: boolean): void {
    if (this.firstChop) {
      this.firstChop = false;
      this.tweens.killTweensOf(this.guideGlow);
      this.tweens.add({
        targets: this.guideGlow,
        alpha: 0,
        duration: 280,
        ease: 'Quad.easeOut',
        onComplete: () => this.guideGlow.setVisible(false),
      });
    }

    // 小妖整身向前探身、轻跳、回正；连点时可打断。
    if (!this.reducedMotion) this.playSlashArc(crit);
    this.tweens.killTweensOf(this.charRoot);
    this.charRoot.setPosition(CHAR_X, CHAR_Y).setAngle(0);
    this.tweens.add({
      targets: this.charRoot,
      x: CHAR_X - (crit ? 20 : 12),
      y: CHAR_Y - (crit ? 14 : 8),
      angle: crit ? -10 : -7,
      duration: crit ? 70 : 85,
      ease: 'Quad.easeIn',
      yoyo: true,
      onComplete: () => {
        this.charRoot.setPosition(CHAR_X, CHAR_Y).setAngle(0);
      },
    });

    // 建木轻摆
    this.tweens.killTweensOf(this.treeRoot);
    this.treeRoot.angle = 0;
    this.tweens.add({
      targets: this.treeRoot,
      angle: crit ? 0.85 : 0.6,
      duration: 65,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    // 年轮处的光晕
    this.tweens.killTweensOf(this.impactGlow);
    this.impactGlow.setAlpha(0.95).setScale(0.45).setTint(0xf2d28a);
    this.tweens.add({
      targets: this.impactGlow,
      alpha: 0,
      scale: 1.5,
      duration: 260,
      ease: 'Quad.easeOut',
    });

    // 树叶、木屑、尘土
    this.leafEmitter.emitParticleAt(RING_X, RING_Y, crit ? 10 : 6);
    this.chipEmitter.emitParticleAt(RING_X, RING_Y, crit ? 8 : 5);
    this.dustEmitter.emitParticleAt(RING_X, RING_Y, crit ? 3 : 2);
    if (crit) {
      this.sparkEmitter.emitParticleAt(RING_X, RING_Y, 8);
    }

    if (!this.reducedMotion) this.cameras.main.shake(crit ? 110 : 75, crit ? 0.0038 : 0.0022);
  }

  /** 一记由右上扫向左下的手绘斧光弧；不加实心色块，只做半透明叠加后淡出。 */
  private playSlashArc(crit: boolean): void {
    const arc = this.add.graphics().setDepth(18).setBlendMode(Phaser.BlendModes.ADD);
    const outer = crit ? 188 : 164;
    const inner = crit ? 152 : 132;
    const start = Phaser.Math.DegToRad(-148);
    const end = Phaser.Math.DegToRad(-26);
    arc.fillStyle(crit ? 0xffe7ad : 0xe2e8c9, crit ? 0.74 : 0.55);
    arc.beginPath();
    arc.arc(0, 0, outer, start, end, false);
    arc.arc(0, 0, inner, end, start, true);
    arc.closePath();
    arc.fillPath();
    arc.lineStyle(crit ? 5 : 3, 0xfff6d8, crit ? 0.95 : 0.8);
    arc.beginPath();
    arc.arc(0, 0, outer - 2, start + 0.14, end - 0.12, false);
    arc.strokePath();
    arc.setPosition(606, 605).setRotation(Phaser.Math.DegToRad(-28)).setScale(0.66).setAlpha(0.95);
    this.tweens.add({
      targets: arc,
      rotation: arc.rotation + Phaser.Math.DegToRad(36),
      scaleX: crit ? 0.94 : 0.83,
      scaleY: crit ? 0.94 : 0.83,
      alpha: 0,
      duration: crit ? 300 : 260,
      ease: 'Cubic.easeOut',
      onComplete: () => arc.destroy(),
    });
  }

  private playDropEffect(item: Item): void {
    const quality = QUALITIES[item.qualityIndex];
    const tier = item.qualityIndex;
    const color = Phaser.Display.Color.HexStringToColor(quality.color).color;

    const beam = this.add
      .image(RING_X, RING_Y + 8, 'fxBeam')
      .setOrigin(0.5, 1)
      .setDepth(11)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(color)
      .setAlpha(0.9)
      .setScale(0.72, 0.08);
    this.tweens.add({
      targets: beam,
      scaleY: 0.98,
      scaleX: 0.94,
      alpha: 0,
      duration: 560 + tier * 30,
      ease: 'Cubic.easeOut',
      onComplete: () => beam.destroy(),
    });

    const glow = this.add
      .image(RING_X, RING_Y, 'fxGlow')
      .setDepth(12)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(color)
      .setAlpha(0.95)
      .setScale(0.3 + tier * 0.05);
    this.tweens.add({
      targets: glow,
      alpha: 0,
      scale: 1.9 + tier * 0.12,
      duration: 420 + tier * 25,
      ease: 'Quad.easeOut',
      onComplete: () => glow.destroy(),
    });

    this.sparkEmitter.emitParticleAt(RING_X, RING_Y, 9 + tier * 4);
    this.leafEmitter.emitParticleAt(RING_X, RING_Y, 5 + tier * 2);

    if (tier >= 5) {
      const outerRing = this.add
        .image(RING_X, RING_Y, 'fxGlow')
        .setDepth(12)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(0xf4d79a)
        .setAlpha(0.6)
        .setScale(0.2);
      this.tweens.add({
        targets: outerRing,
        alpha: 0,
        scale: 2.7,
        duration: 700,
        ease: 'Cubic.easeOut',
        onComplete: () => outerRing.destroy(),
      });
    }

    this.spawnItemToken(item, color);
  }

  private spawnItemToken(item: Item, color: number): void {
    const token = this.add.container(RING_X, RING_Y - 10).setDepth(42).setScale(0.75).setAlpha(0.98);
    const glow = this.add
      .image(0, 0, 'fxGlow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(color)
      .setScale(0.62)
      .setAlpha(0.85);
    const glyph = this.add
      .text(0, -4, SLOTS[item.slotId].glyph, {
        fontFamily: FONT_FAMILY,
        fontSize: '44px',
        color: QUALITIES[item.qualityIndex].color,
        stroke: '#17110c',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    const label = this.add
      .text(0, 44, item.name, {
        fontFamily: FONT_FAMILY,
        fontSize: '18px',
        color: '#f3e7d4',
        stroke: '#17110c',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    token.add([glow, glyph, label]);
    this.tweens.add({
      targets: token,
      y: token.y - 92,
      scale: 1.04,
      alpha: 0,
      duration: 900,
      delay: 100,
      ease: 'Cubic.easeOut',
      onComplete: () => token.destroy(),
    });
  }

  private floatText(text: string, x: number, y: number, color: string, size: number, duration = 760): void {
    const key = `${text}|${Math.round(x)}|${Math.round(y)}`;
    const existing = this.activeFloats.get(key);
    if (existing) {
      this.tweens.killTweensOf(existing);
      existing.destroy();
    }
    const label = this.add
      .text(x, y, text, {
        fontFamily: FONT_FAMILY,
        fontSize: `${size}px`,
        color,
        stroke: '#1a130d',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(44);
    this.tweens.add({
      targets: label,
      y: y - 64,
      alpha: 0,
      scale: 1.16,
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (this.activeFloats.get(key) === label) this.activeFloats.delete(key);
        label.destroy();
      },
    });
    this.activeFloats.set(key, label);
  }

  private drawRing(progress: number): void {
    const g = this.ringGfx;
    g.clear();

    g.lineStyle(1.4, 0xe5bd74, 0.34);
    g.strokeCircle(0, 0, 54);
    g.lineStyle(1.1, 0xe5bd74, 0.2);
    g.strokeCircle(0, 0, 28);

    for (let i = 0; i < RING_NEED; i += 1) {
      const start = Phaser.Math.DegToRad(-90 + (i * 360) / RING_NEED + 6);
      const end = Phaser.Math.DegToRad(-90 + ((i + 1) * 360) / RING_NEED - 6);
      g.lineStyle(7, 0x3b2c1c, 0.78);
      g.beginPath();
      g.arc(0, 0, 42, start, end, false);
      g.strokePath();

      if (i < progress) {
        g.lineStyle(6, 0xf3d18b, 0.98);
        g.beginPath();
        g.arc(0, 0, 42, start, end, false);
        g.strokePath();

        g.lineStyle(2, 0xfff4d6, 0.55);
        g.beginPath();
        g.arc(0, 0, 42, start, end, false);
        g.strokePath();
      }
    }
  }
}
