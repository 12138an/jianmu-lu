import Phaser from 'phaser';
import './style.css';
import { audio } from './audio';
import { bus, EVENTS } from './bus';
import { GameController } from './controller';
import { ChopScene } from './game/ChopScene';
import { Hud } from './ui/Hud';
import { currentUpdateInfo, initUpdateChecker } from './update';

const DESIGN_WIDTH = 900;
const DESIGN_HEIGHT = 1600;

const shellEl = document.getElementById('shell');
const uiEl = document.getElementById('ui');
if (!shellEl || !uiEl) {
  throw new Error('页面缺少 #shell 或 #ui');
}
const shell: HTMLElement = shellEl;
const uiRoot: HTMLElement = uiEl;

function fitUi(): void {
  const scale = shell.clientWidth / DESIGN_WIDTH;
  uiRoot.style.transform = `scale(${scale})`;
}

new ResizeObserver(fitUi).observe(shell);
window.addEventListener('resize', fitUi);
fitUi();

// 创建顺序：HUD 先订阅总线 → controller 发初始状态 → Phaser 场景就绪后再同步一次。
new Hud();
const controller = new GameController();
initUpdateChecker();

window.addEventListener(
  'keydown',
  (event: KeyboardEvent) => {
    if (event.code !== 'Space') return;
    // 任何打开的面板 / 演出层都先吃住键盘，避免空格在面板后面误扣桃露。
    const modalIds = [
      'drop-choice', 'reveal', 'trial-panel', 'character-panel', 'gear-detail',
      'charge-panel', 'daily-panel', 'stash-panel', 'guide-panel', 'journey-panel', 'codex-lightbox', 'evolution-panel', 'breakthrough-overlay', 'debug-panel',
    ];
    if (modalIds.some((id) => {
      const element = document.getElementById(id);
      return Boolean(element && !element.hidden);
    })) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.closest('button, a, input, textarea, select, summary, [contenteditable="true"], [role="button"]') !== null)
    ) {
      return;
    }
    event.preventDefault();
    if (!event.repeat) {
      bus.emit(EVENTS.chop, 'manual');
    }
  },
  { capture: true },
);

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-canvas',
  width: DESIGN_WIDTH,
  height: DESIGN_HEIGHT,
  backgroundColor: '#e7dcc6',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: DESIGN_WIDTH,
    height: DESIGN_HEIGHT,
    parent: 'game-canvas',
  },
  render: {
    antialias: true,
    roundPixels: false,
  },
  audio: {
    noAudio: true,
  },
  banner: false,
  disableContextMenu: true,
  scene: [ChopScene],
};

const game = new Phaser.Game(config);

// 启动页只负责尽快给出反馈：ChopScene 激活后淡出，避免长时间只有空画布。
const bootSplash = document.getElementById('boot-splash');
if (bootSplash) {
  let splashClosing = false;
  const closeBootSplash = (): void => {
    if (splashClosing) return;
    splashClosing = true;
    bootSplash.classList.add('is-done');
    window.setTimeout(() => { bootSplash.hidden = true; }, 300);
  };
  const splashWatch = window.setInterval(() => {
    if (!game.scene.isActive('ChopScene')) return;
    window.clearInterval(splashWatch);
    closeBootSplash();
  }, 60);
}

interface DebugApi {
  game: Phaser.Game;
  controller: GameController;
  bus: typeof bus;
  audio: typeof audio;
  update: ReturnType<typeof currentUpdateInfo>;
}

(window as unknown as { __JIANMU?: DebugApi }).__JIANMU = {
  game,
  controller,
  bus,
  audio,
  update: currentUpdateInfo(),
};
