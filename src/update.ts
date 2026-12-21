/**
 * 应用内检查更新：
 * 同一版本的网页与 APK 都从 version.json 读取最新构建指纹；发现新版本时显示「更新」提示，
 * 点击后带版本参数重新加载（HTML 与带 hash 的静态资源都会取新版本）。
 * 离线时不影响游戏，下一次回到前台或 5 分钟后再检查。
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

let checking = false;
let lastAutoCheck = 0;

function manifestUrl(): string {
  return new URL('version.json', window.location.href).toString();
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

async function checkForUpdate(manual: boolean): Promise<void> {
  if (checking) return;
  checking = true;
  const button = document.getElementById('update-btn') as HTMLButtonElement | null;
  const label = document.getElementById('update-btn-label');
  if (button) button.disabled = true;
  if (label) label.textContent = '检查中…';
  try {
    const remote = await fetchManifest();
    if (remote.build !== __BUILD_ID__) {
      setUpdatePill(remote);
      if (manual) {
        toast(`发现新版本 ${remote.version} · 正在更新…`);
        window.setTimeout(() => reloadToManifest(remote), 350);
      }
    } else {
      setUpdatePill(null);
      if (manual) toast(`已是最新版本 · v${__APP_VERSION__}`);
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : '未知错误';
    if (manual) toast(`检查更新失败（${detail}）· 请检查网络后重试`, 'warn');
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
    if (now - lastAutoCheck < 30000) return;
    lastAutoCheck = now;
    void checkForUpdate(false);
  };
  window.setTimeout(autoCheck, 1800);
  window.setInterval(autoCheck, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', autoCheck);
}

export function currentUpdateInfo(): { version: string; build: string; builtAt: string } {
  return { version: __APP_VERSION__, build: __BUILD_ID__, builtAt: __BUILD_TIME__ };
}
