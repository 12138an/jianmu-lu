/**
 * 应用内检查更新：
 * 同一版本的网页与 APK 都从 version.json 读取最新构建指纹；发现新版本时显示「更新」提示，
 * 点击后带版本参数重新加载（HTML 与带 hash 的静态资源都会取新版本）。
 * 离线时不影响游戏，下一次回到前台或 5 分钟后再检查。
 *
 * 手机端 / Android 壳优先：窄屏或 App 内发现新版本会弹出「发现新版本」提示层（可稍后，同一构建只提醒一次），
 * 桌面仍用顶部金色胶囊。全部逻辑都在网页层，线上更新后 App 内直接生效，不需要重打 APK。
 */
import { bus, EVENTS } from './bus';

declare const __APP_VERSION__: string;
declare const __BUILD_ID__: string;
declare const __BUILD_TIME__: string;

interface UpdateManifest {
  version: string;
  build: string;
  builtAt: string;
  notes: string;
}

interface ShellBridge {
  version?: unknown;
  retry?: unknown;
}

/** 会挡住主界面的面板 / 演出层；自动更新提示要等它们关掉再弹，避免打断战斗或换装。 */
export const MODAL_IDS: readonly string[] = [
  'drop-choice', 'reveal', 'trial-panel', 'character-panel', 'gear-detail',
  'charge-panel', 'daily-panel', 'stash-panel', 'guide-panel', 'journey-panel', 'codex-lightbox',
  'evolution-panel', 'breakthrough-overlay', 'debug-panel', 'update-dialog',
];

const DISMISS_KEY = 'jianmu-update-dismissed-build';
const AUTO_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const MIN_CHECK_GAP_MS = 30 * 1000;
const DEFER_RETRY_MS = 4000;
const DEFER_MAX_TRIES = 12;
const ERROR_RETRY_MS = 45 * 1000;
const ERROR_RETRY_MAX = 3;

let checking = false;
let lastAutoCheck = 0;
let pendingRemote: UpdateManifest | null = null;
let deferTries = 0;
let deferTimer = 0;
let errorRetries = 0;

function manifestUrl(): string {
  const url = new URL('version.json', window.location.href);
  // 击穿 WebView / CDN 缓存：GitHub Pages 与 WebView 都可能缓存 version.json，带时间戳保证拿到最新清单。
  url.searchParams.set('t', Date.now().toString(36));
  return url.toString();
}

async function fetchManifest(): Promise<UpdateManifest> {
  const response = await fetch(manifestUrl(), {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const raw: unknown = await response.json();
  if (!raw || typeof raw !== 'object' || typeof (raw as { build?: unknown }).build !== 'string') {
    throw new Error('版本清单格式不正确');
  }
  const data = raw as Partial<UpdateManifest>;
  return {
    version: typeof data.version === 'string' ? data.version : '未知版本',
    build: data.build ?? '',
    builtAt: typeof data.builtAt === 'string' ? data.builtAt : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
  };
}

function toast(text: string, tone: 'reward' | 'warn' = 'reward'): void {
  bus.emit(EVENTS.toast, { text, tone });
}

/** Android 壳在 UA 里带 JianmuLuApp/<版本>，并注入 window.JianmuApp 桥；两者任一命中即视为 App 内。 */
export function shellVersion(): string | null {
  const match = /JianmuLuApp\/([\w.-]+)/.exec(navigator.userAgent);
  return match ? match[1] : null;
}

function shellBridge(): ShellBridge | null {
  const bridge = (window as unknown as { JianmuApp?: ShellBridge }).JianmuApp;
  return bridge && typeof bridge === 'object' ? bridge : null;
}

export function isAppShell(): boolean {
  return shellVersion() !== null || shellBridge() !== null;
}

function isNarrowScreen(): boolean {
  return window.matchMedia('(max-width: 700px)').matches;
}

/** 手机 / App 内用提示层，桌面保留顶部胶囊。 */
function prefersDialog(): boolean {
  return isAppShell() || isNarrowScreen();
}

function isBusy(): boolean {
  if (document.visibilityState !== 'visible') return true;
  return MODAL_IDS.some((id) => {
    const element = document.getElementById(id);
    return Boolean(element && !element.hidden);
  });
}

function dismissedBuild(): string {
  try {
    return window.localStorage.getItem(DISMISS_KEY) ?? '';
  } catch {
    return '';
  }
}

function rememberDismissed(build: string): void {
  try {
    window.localStorage.setItem(DISMISS_KEY, build);
  } catch {
    // 隐私模式下写不进去也不要紧：只是这次会话会再提醒一次。
  }
}

function reloadToManifest(remote: UpdateManifest): void {
  const url = new URL(window.location.href);
  url.searchParams.set('v', remote.build);
  window.location.replace(url.toString());
}

function setUpdatePill(remote: UpdateManifest | null): void {
  const pill = document.getElementById('update-pill') as HTMLButtonElement | null;
  if (!pill) return;
  if (!remote) {
    pill.hidden = true;
    pill.disabled = false;
    return;
  }
  pill.hidden = false;
  pill.disabled = false;
  pill.textContent = `发现新版本 ${remote.version} · 点此更新`;
  pill.title = remote.notes || `当前 ${__APP_VERSION__} (${__BUILD_ID__.slice(0, 8)}) → ${remote.version} (${remote.build.slice(0, 8)})`;
  pill.onclick = () => {
    pill.disabled = true;
    pill.textContent = '正在更新…';
    reloadToManifest(remote);
  };
}

function hideUpdateDialog(): void {
  const dialog = document.getElementById('update-dialog');
  if (dialog) dialog.hidden = true;
}

function setUpdateDialog(remote: UpdateManifest): void {
  const dialog = document.getElementById('update-dialog');
  if (!dialog) return;
  const version = document.getElementById('update-dialog-version');
  const notes = document.getElementById('update-dialog-notes');
  const hint = document.getElementById('update-dialog-hint');
  const go = document.getElementById('update-dialog-go') as HTMLButtonElement | null;
  const later = document.getElementById('update-dialog-later');
  if (version) version.textContent = `v${remote.version} · 新构建 ${remote.build.slice(0, 8)}`;
  if (notes) notes.textContent = remote.notes || '线上已有新版本，更新后即可体验最新内容。';
  if (hint) hint.textContent = `当前 v${__APP_VERSION__}（${__BUILD_ID__.slice(0, 8)}）。更新会重新载入游戏，进度已保存在本机。`;
  if (go) {
    go.disabled = false;
    go.textContent = '立即更新';
    go.onclick = () => {
      go.disabled = true;
      go.textContent = '正在更新…';
      reloadToManifest(remote);
    };
  }
  if (later) {
    later.onclick = () => {
      rememberDismissed(remote.build);
      hideUpdateDialog();
      toast('已稍后提醒 · 顶部「发现新版本」仍可随时更新');
    };
  }
  dialog.hidden = false;
}

/** 有新版本时按环境决定提示方式；面板开着就先记下，等空闲再弹。 */
function presentUpdate(remote: UpdateManifest): void {
  setUpdatePill(remote);
  if (!prefersDialog() || dismissedBuild() === remote.build) {
    hideUpdateDialog();
    return;
  }
  pendingRemote = remote;
  deferTries = 0;
  tryShowDialog();
}

function tryShowDialog(): void {
  if (!pendingRemote) return;
  if (!isBusy()) {
    const remote = pendingRemote;
    pendingRemote = null;
    window.clearTimeout(deferTimer);
    setUpdateDialog(remote);
    return;
  }
  if (deferTries >= DEFER_MAX_TRIES) {
    // 一直有面板开着：不再硬等，交给顶部胶囊与下一次自动检查。
    pendingRemote = null;
    return;
  }
  deferTries += 1;
  window.clearTimeout(deferTimer);
  deferTimer = window.setTimeout(tryShowDialog, DEFER_RETRY_MS);
}

function scheduleErrorRetry(): void {
  if (errorRetries >= ERROR_RETRY_MAX) return;
  errorRetries += 1;
  window.setTimeout(() => {
    if (document.visibilityState === 'visible') void checkForUpdate(false);
  }, ERROR_RETRY_MS);
}

/** 更新完成后把 ?v= 去掉：避免这个地址被 WebView / 浏览器长期当成旧页面缓存。 */
function clearVersionParamAfterUpdate(): void {
  const url = new URL(window.location.href);
  if (url.searchParams.get('v') !== __BUILD_ID__) return;
  url.searchParams.delete('v');
  window.history.replaceState(null, '', url.toString());
  window.setTimeout(() => toast(`已更新到最新版本 · v${__APP_VERSION__}`), 600);
}

async function checkForUpdate(manual: boolean): Promise<void> {
  if (checking) return;
  checking = true;
  const button = document.getElementById('update-btn') as HTMLButtonElement | null;
  const label = document.getElementById('update-btn-label');
  if (button) button.disabled = true;
  if (label) label.textContent = '检查中…';
  try {
    const remote = await fetchManifest();
    errorRetries = 0;
    if (remote.build !== __BUILD_ID__) {
      presentUpdate(remote);
      if (manual) {
        toast(`发现新版本 ${remote.version} · 正在更新…`);
        window.setTimeout(() => reloadToManifest(remote), 350);
      }
    } else {
      pendingRemote = null;
      setUpdatePill(null);
      hideUpdateDialog();
      if (manual) toast(`已是最新版本 · v${__APP_VERSION__}`);
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : '未知错误';
    if (manual) toast(`检查更新失败（${detail}）· 请检查网络后重试`, 'warn');
    else scheduleErrorRetry();
  } finally {
    checking = false;
    if (button) button.disabled = false;
    if (label) label.textContent = '检查更新';
  }
}

export function initUpdateChecker(): void {
  const button = document.getElementById('update-btn');
  if (button) button.addEventListener('click', () => void checkForUpdate(true));
  const autoCheck = (): void => {
    if (document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - lastAutoCheck < MIN_CHECK_GAP_MS) return;
    lastAutoCheck = now;
    void checkForUpdate(false);
  };
  // 回到前台是 App 内最关键的时机：WebView 不一定触发 visibilitychange，所以再挂 pageshow / focus / resume。
  window.setTimeout(autoCheck, 1800);
  window.setInterval(autoCheck, AUTO_CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', autoCheck);
  window.addEventListener('pageshow', autoCheck);
  window.addEventListener('focus', autoCheck);
  document.addEventListener('resume', autoCheck);
  clearVersionParamAfterUpdate();
}

export function currentUpdateInfo(): {
  version: string;
  build: string;
  builtAt: string;
  shell: string | null;
  appShell: boolean;
} {
  return {
    version: __APP_VERSION__,
    build: __BUILD_ID__,
    builtAt: __BUILD_TIME__,
    shell: shellVersion(),
    appShell: isAppShell(),
  };
}
