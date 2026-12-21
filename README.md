# 《建木录》M0+ · 砍树手感测试场

个人自娱的单机修仙放置游戏，项目与全部工作文件都在 **`D:\work\建木录`**。

当前是可玩的 M0+ / v0.3.0：**竖屏寻道式主界面、首次上手的修行手札与底部上下文提示、21 条永久行记目标与「建木行者」称号/头像框、桃露（有限砍树次数）、随机掉宝概率、每日修行日课、境界与渡劫、境界法相与三条分支进化链（青木 / 赤霄 / 玄月，四阶外观与战斗被动）、砍树、掉落后的替换 / 分解选择、年轮、十二器、道行、角色属性、自动砍树、九阶树形、根脉晋阶、年轮技、器纹与四派流派、藏器匣与三套换装预设、器匣、淬炼、洗炼、定向重铸、护纹、共鸣、十层镇祟塔（含终章镇祟王）与层间三选一吉签、通关后无尽祟途与每五层轮换的祟厄词缀、异闻录三卷图鉴（法相/祟影/遗物，分卷集齐奖励）、战前择策五战策（破军·裂空斩 / 回春·青囊诀 / 镇岳·镇岳印 / 磐石·不动罡 / 截脉·断势诀，战中触发）与敌方意图读招、一键连砍、合成音效、粒子、新录、本地存档**全部可用。已上线 **Android 应用 + GitHub Pages 托管 + 应用内检查更新**（见下方「Android 应用与更新」）。

> **本轮重做（2026-12-20）：** 按试玩反馈，从桌面仪表盘改成 **900×1600 的 9:16 竖屏**，尽量贴近《寻道大千》的主界面感觉：左上圆形头像 + 角色名 + 道行 + 灵髓资源；顶部传闻条；深青墨色林间主舞台（月轮、雾气、建木、小妖）；根脉名与境界盖在树根处；修为条（年轮）+ 右侧「养根」金钮；四维横排；4×3 十二器格 + 右侧最近所得竖列；底部四枚功能图标夹着正中央的圆形金色「砍树」大按钮。六项战斗属性仍收进「详细属性」面板，点四维横条或底部「属性」打开。
>
> 玩法手感也往那里靠：**每掉一件装备先弹出「替换 / 分解」对比面板**，不会偷偷自动换装；自动砍树与手动砍树都会在待选择时停下，选完才继续。神 / 圣 / 道品质选择后仍会触发「新录」。角色历经三次改稿：最初的橘红法袍 AI 灵猿、程序绘制的赛璐璐小猿妖、偏西方绘本的水墨水彩版都已撤下；当前是调用 **Stable Horde 的 Z-Image-Turbo** 生成的国风动漫小猿妖——高马尾朱红发带、赭棕蓬毛、大圆猴耳、斜飞浓眉、半眯金眸、小虎牙坏笑，墨绿交领短袍配米白领缘、朱红腰带与青玉佩，肩扛石斧；粗黑手绘墨线 + 低饱和淡彩，神态灵动，向《寻道大千》的角色美术气质靠拢，但物种、脸、服饰与道具均为原创。母图经本地去底、裁边、缩到 598×800；运行使用 68.5KB 透明 WebP（`src/assets/char_hero_ink.webp`，首屏以 `?inline` 内联进主脚本，PNG 母图归档在 `art_src/char_hero_ink.png`）；没有拿任何原作角色或截图作输入/垫图。
>
> **2026-12-21 更新 · 随机掉率与桃露（砍树次数）：** 年轮不再是“每 4 点必掉一件”。现在是**每一刀独立掷掉宝概率**：年轮越满，机缘越足；掉宝后年轮归零（三阶「回环」保留 1 点，器纹「回响」还有概率再留 1 点）。砍树不再是免费的无限点击，每次砍树消耗 1 次 **桃露**；桃露可通过自然回气、每日晨露、镇祟塔首通、养根晋阶与「打坐凝露」用灵髓兑换获得。顶部新桃露胶囊 / 大斧下方的“余 N 次”与「桃露」面板展示余量与获取途径；桃露耗尽后大斧与自动砍树都会停下等待回气。数值与验收细节见下方「随机掉率与桃露」小节。
>
> **2026-12-21 接着做 · 每日修行与砍树出手感：** 顶部原先的“传闻”条改成可点的 **修行** 条：显示今日完成进度与已领奖励，点开「今日日课」面板。四项日课——挥斧（砍 5 次）、择器（替换或分解 2 件）、精进（淬炼 / 洗炼 / 定向重铸 1 次）、试炼（祟试获胜 1 次）——各给桃露与灵髓，按本地日历日重置并可手动领取。另在手动砍树时加了手绘斧光弧、暴击/连击/未中掉率的飘字（如「机缘未至 · 掉率 36%」）与命中掉率时的「机缘已至 · 掉宝」提示，让有限的每一刀更有期待感。详见下方「每日修行与砍树出手感」。
>
> **2026-12-21 后续 · 境界与渡劫首版：** 树根境界名下方新增一条紧凑的「境界 引气 · 修为条 0/30 · 渡劫」栏。修为来自每次有效砍树（+1）、每次掉宝结算（+2 + 品质档位）、每次祟试胜利（+6 + 层数×2）；当前境界攒满后「渡劫」钮点亮，点击必定成功：雷劫演出、境界提升、累计基础四维与道行加成，并一次性奖励桃露和灵髓。九境：**引气 → 筑基 → 结丹 → 元婴 → 化神 → 炼虚 → 合体 → 大乘 → 真仙**。
>
> **2026-12-21 再续 · 器纹流派、祟途三签与便捷操作：** 四种器纹的 3 / 6 / 9 件共鸣从纯数值变成能改变手感的流派：灵心·破势（暴击额外年轮）、回响·连流（连击额外年轮）、凝髓·积微（掉宝额外灵髓）、通明·回流（自动砍树概率返还桃露）。掉落对比面板新增 `#drop-choice-school` 预告换装会点亮或失去哪条流派。祟试首通获胜后可「择签 · 下一层」：破锋 / 镇岳 / 流云三签选一，效果只在本次祟途生效、可叠加、关闭或重试清空。桃露面板新增「连砍五斧」一键连砍（遇掉宝选择自动停），并合并同一位置的重复飘字。
>
> **2026-12-21 再续 · 藏器匣与换装预设：** 替换遗物时旧器不再消失，自动收进最多 24 件的「藏器匣」；器装区右上角 `#stash-btn` 可打开 `#stash-panel`：三套换装预设（保存整套十二器与器位器阶、一键交换当前器装），24 格藏器列表可换装或分解。仓满时再次替换，旧器自动分解为灵髓并在对比面板提前告知；掉宝对比新增 `#drop-choice-stash` 说明旧器去向。存档仍为 v6。
>
> **2026-12-21 终章 · 第 10 层镇祟王：** 镇祟塔扩至十层，塔顶新增终局 Boss 镇祟王：半血进入「狂祟」，攻击 ×1.3、吸血 +10%；每三次出手蓄一次 ×1.5 的「祟爆」重击，战斗中敌方头像区会变红并同步狂祟后的攻击数值。首通发 5200 灵髓 +3 桃露。十层全部清净后，主界面称号从「寻道」变为金色「镇祟真人」，头像换镇祟金框，祟试快捷格显示「圆满」。
>
> **2026-12-21 基础版打磨 · 修行手札与上下文提示：** 全新浏览器首次打开自动弹出 `#guide-panel`「修行手札」，四步讲清叩木 / 择器归匣 / 养根渡劫 / 祟试验道，并有随存档状态变化的「现在可以做什么」；点「开始修行」、×、Esc 或暗色背景收起，`localStorage` 的 `jianmu-guide-seen-v1` 记住已读，不再打扰。底部 `#coach-tip` 会按当前目标提醒：先砍树 → 替换第一件遗物 → 领取日课 / 渡劫 → 查看桃露回气 / 藏器匣。底部新增常驻「手札」按钮可随时重开。详见下方「基础版打磨：新手手札与上下文提示」。

> **2026-12-21 接着做 · 异闻录：** 行记面板升级为「行记 / 异闻录」双页签，新增三卷收集图鉴：**法相图录** 3 途 ×4 阶 12 张整身模型（可点开大图）、**祟影异闻**镇祟塔十影 + 四祟厄 + 四座无尽碑共18条原创异闻、**遗物图录**十二器位 × 四器纹 48 格与最高品质记录。分卷集齐可各领一次灵髓与桃露（合计灵髓 +340）；存档仍是 v6，旧档自动补录当前道途/境界与已持有遗物。详见下方「异闻录（图鉴收集）」小节。
>
> **2026-12-21 接着做 · 战斗战策：** 祟试不再只点一下就看自动过程。每场开打前先进入「战前择策」：**破军·裂空斩**（每第 3 次出手追加无视闪避的 85% 攻击伤害）、**回春·青囊诀**（首次气血≤50% 时回复 24% 最大气血）、**镇岳·镇岳印**（首次致命伤时保命并回复 18% 最大气血），三选一入阵；战中顶部战策条记录触发次数，战技有独立日志、飘字与血条结算。每赢一层、选完吉签后下一层可重新择策；失败重试与踏入无尽也会重新选择。战策选择写入存档 v6 的 `trialSkill`。详见下方「战策与战技」小节。
>
> **2026-12-21 后续修复 · 启动加载：** 祟试入口前的内容不改，专修「每次打开要等很久」。首屏不再预载 12 张法相整身模型（改为择道/升阶时按需只加载当前一张）；519KB 的基础主角 PNG 换成 68.5KB 透明 WebP 并内联进主脚本，启动时不另发图片请求；新增 `#boot-splash` 启动页，脚本尚未到达就显示金印录字与载入提示，场景激活后自动淡出。优化前线上冷缓存测到 `ChopScene` 首次可用约 37.1s；优化后实测见「启动加载优化」小节。
>
> **2026-12-21 追加 · 称号自选与地域「大荒」：** 顶栏称号改成可点按钮，点开「称号」面板即可**自选当前显示的称号**（寻道 / 镇祟真人 / 建木行者 / 录异人 / 昆仑录客 / 猎荒者 / 鬼市熟客 + 一个「自动」位，未获得者不可选，选择写入存档）。底部新增「地域」入口，首张地图 **大荒 · 四极裂隙** 落地：5 关（壹 风骨 / 贰 裂蹄 / 叁 角鸣 / 肆 鳞甲 / 猎王 四极之主），**40 回合限时猎获**，按剩余回合与气血分 **丙 / 乙 / 甲** 三档，**每关每档只发一次**；奖励是灵髓 + 桃露 + 高品质遗物保底，猎王甲档给**器位自选**的圣品遗物与称号「猎荒者」。战斗模拟新增三项能力——敌方护盾、敌方按回合回复、裂隙（半血后每满一回合双方各掉 4% 最大气血），**只作用于地域关卡，塔与无尽逐位不变**。猎王战内显示**整身立绘**（成熟国风水墨手绘，`src/assets/bosses/char_wuming.webp`）。存档仍为 v6（新字段自动补齐）。九州 / 玉山 / 蒿里本轮只有区域定义，关卡未接入。详见下方「地域 · 大荒」与「称号自选」小节。
>
> **长期设计蓝本：《寻道大千》。** 后续的界面布局、信息层级、属性结构与玩法完善，默认以它的主页 / 属性面板 / 装备成长结构为参照，不用再次提醒；只借鉴结构与节奏，不复制其素材、图标、字体、文案或具体美术。项目内记录见 [AGENTS.md](AGENTS.md) 第 2 节“长期产品蓝本”条。

- 技术：Phaser 3 + TypeScript + Vite；设计尺寸 **900×1600，9:16**（桌面浏览器中居中显示）。
- 运行时无联网、无账号、无内购、无广告；每日晨露与每日修行是本地日历日课，不强制连续签到、不设断签惩罚。
- 主角是 Stable Horde 的 Z-Image-Turbo 生成、再经本地去底裁剪的原创国风动漫小猿妖（`src/assets/char_hero_ink.webp`，68.5KB 透明 WebP 598×800，启动时内联进主脚本；PNG 母图在 `art_src/char_hero_ink.png`）；建木、远山、深青墨色背景、月轮、雾气、粒子、图标与 UI 都为本项目程序/CSS 绘制；音效为 Web Audio 合成。没有使用任何现有游戏的角色、立绘、图标、字体或音频作为游戏素材。旧立绘已移到 `art_src/archive/` 或不参与构建。研究用的《寻道大千》截图只做界面/风格分析，交付前已删除。

## 运行

最省事：**双击本目录的 `play.cmd`**。它会寻找本机 Node（或运行环境自带的 Node），在 `127.0.0.1:5173` 启动 Vite 并打开本机浏览器；服务器监听 `0.0.0.0:5173`，命令行窗口还会打印一行 `On the same Wi-Fi, open this on your phone: http://<本机局域网 IP>:5173/`。关闭时在命令行窗口按 `Ctrl+C`。

> **不要直接双击 `index.html` 或 `dist/index.html`。** 那是给 Vite 开发服务器用的入口；浏览器出于安全原因会拦截 `file://` 页面里的模块脚本，直接打开只会看到空白（源码版已经加了提示页）。游戏必须通过 `play.cmd` 或上面的 `http://127.0.0.1:5173/` 打开。

> 如果浏览器已经开着，`play.cmd` 会等服务器就绪后**新开一个 Edge / Chrome 窗口**打开游戏。若桌面没有自动切过去，请点任务栏里的浏览器，或在浏览器地址栏手动输入 `http://127.0.0.1:5173/`。同一时间只需要运行一个 `play.cmd`；已经在运行时再次双击，它会直接帮你打开游戏窗口。

### 手机同一 Wi-Fi 打开

- 电脑和手机连到**同一个 Wi-Fi / 局域网**；电脑上运行 `play.cmd`，看窗口里打印的 `http://<局域网 IP>:5173/`（当前这台机器检测到的 WLAN IP 为 `10.25.184.80`，所以手机地址是 `http://10.25.184.80:5173/`）。**手机不能填 `127.0.0.1`**，那是手机自己。
- 之前打不开的首要原因：开发服务器只监听 `127.0.0.1`。现在 `play.cmd` 和 `package.json` 的 `dev` 已改为 `--host 0.0.0.0`，并保留 `localhost` 本机访问。
- 如果手机能连上 Wi-Fi 但仍打不开（Windows 防火墙默认拦截入站），双击项目里的 **`allow-phone.cmd`**，Windows 会弹出一次管理员权限（UAC）；确认后会添加名为 `Jianmu Lu LAN 5173` 的入站规则：仅 TCP 5173、仅本子网 `LocalSubnet` 可访问，不开放其他端口。脚本为 `scripts/allow-phone.ps1`；要移除可在管理员 PowerShell 执行 `Remove-NetFirewallRule -DisplayName "Jianmu Lu LAN 5173"`。
- 手机打开后是同一个本机游戏；存档存在各自浏览器里，不会自动同步电脑的进度。公共 Wi-Fi 下请先确认信任同一网络再放行。

### Android 应用与更新（v0.3.0）

- **已上线**：仓库 `https://github.com/12138an/jianmu-lu`（public）；网页 `https://12138an.github.io/jianmu-lu/`；首次安装 APK：`https://github.com/12138an/jianmu-lu/releases/download/v0.3.0/jianmu-lu-android-v0.3.0.apk`（Release v0.3.0 的 asset，大小 98,536 字节，SHA-256 `be1c7dfb228db6be36c2216c52d7f7b8ed1761f18c5c032d90e1616e222d9989`）。**只需要首次安装一次**：以后打开游戏 → 底部「手札」→「检查更新」或自动检查到新版后点顶部金色更新胶囊即可，不必重下 APK。
- `android/` 是原生 Android WebView 壳：启动后加载 GitHub Pages 上的正式网页（`https://12138an.github.io/jianmu-lu/`），竖屏、深青状态栏、原创「录」字金印图标（`mipmap-*/ic_launcher.png`），minSdk 24 / targetSdk 34 / compileSdk 35；只允许 HTTPS，站外链接交系统浏览器；断网时显示本地 `assets/offline.html` 并提供「重新连接」。
- 应用壳不是每次更新都要重装：网页与静态资源部署在 GitHub Pages，**日常完善只需更新 Pages**。每次冷启动 WebView 带 `?launch=<时间戳>` 拉新 index.html；已打开时底部「手札 → 检查更新」或应用回到前台也会向 `version.json` 查询构建指纹；发现新版本时底部出现金色「发现新版本 x.y.z · 点此更新」胶囊，点击用 `?v=<build>` 重载新页面与带 hash 的新资源。打开手札点「检查更新」且已是最新时提示「已是最新版本 · v0.3.0」。只有壳本身（权限 / 壳功能 / 图标）变化才需要重新发一次 APK。
- `vite.config.ts` 的 `jianmu-version-manifest` 插件：dev 中间件和 build 都会产出 `version.json`（`{version, build, builtAt, notes}`）；`package.json` 版本为 0.3.0，`VITE_BUILD_ID` 未指定时 dev 用启动时间戳；GitHub Actions 用提交 SHA；`__APP_VERSION__ / __BUILD_ID__ / __BUILD_TIME__` 通过 define 注入。`src/update.ts` 的 `initUpdateChecker()` 在页面加载 1.8s 后、`visibilitychange` 与每 5 分钟自动检查；`window.__JIANMU.update` 可读当前版本信息。截图 `m0-20-update.png`。
- GitHub 自动化：`.github/workflows/deploy-pages.yml`（push main → pnpm install/build → 上传 Pages 产物 → deploy-pages）、`.github/workflows/build-android.yml`（push android 文件或手动 → setup Java 17/SDK/Gradle 8.9 → `gradle assembleDebug` → artifact `jianmu-lu-android-debug` → `app-debug.apk`，保留 90 天）。公开仓库 `12138an/jianmu-lu`；Pages 目标地址 `https://12138an.github.io/jianmu-lu/`。
- 发布工具：`github-login.cmd`（`scripts/github-login.ps1`）只做一次 GitHub Classic PAT 登录（scope `repo` + `workflow`），token 仅保存在 git-ignored 的 `.tools/github-token.txt`，不写入游戏和仓库；`scripts/publish-github.ps1` 只用 GitHub REST API（无需 git CLI）：验证账号 → 检查/创建 public 仓库 → 构建 → Git Data API 上传源文件 → 更新 main → 启用 Pages（GitHub Actions source）。以后每次改完网页，只要运行发布脚本或推 main；网页与 APK 的构建由 Actions 自动完成，已在手机上的应用下次检查更新即可。
- 自动验收更新流程：打开手札点 `#update-btn` → 当前 `version.json` 同 build → `#hud-toast` 含「已是最新版本」、无更新胶囊；用 Playwright 路由把 `version.json` 换成 `{version:'9.9.9', build:'smoke-update-build'}` → 再点检查 → 页面导航到 `?v=smoke-update-build` → 重新启动后自动检查出现 `#update-pill`「发现新版本 9.9.9 · 点此更新」→ 截图 `m0-20-update.png` → 去掉路由重载回最新构建胶囊隐藏。summary `updateTest {currentVersion:'0.3.0', latestToast:true, remoteManifestVersion:'9.9.9', reloadedToLatest:true}`。

### 手机竖屏布局（宽度 ≤ 700 CSS px）

- 桌面版仍按 900×1600 设计稿等比缩放（smoke 900×1600 全部断言不变）。窄屏不再把整张 900 设计稿缩成 390px 小字图，而是 **以真实 CSS 像素重排**：`@media (max-width:700px)` 下 `#shell` 100vw × 100dvh 铺满（`#ui` 的 `transform:none!important` 覆盖 JS fitUi 的缩放），没有上下黑边；所有字体 / 点击区回到手机可读尺寸（底部提示 11px、日课正文 12px、按钮 13–19px）。
- 主界面重排：顶部头像 46px / 名字 17px / 道行 25px / 四枚资源胶囊 22px 高；修行条 30px 高；舞台的根脉名 25px、境界条 29px 高、年轮条 44px 高、养根按钮 66×44；`attr-cards` 与 `root-skill` 在手机主屏隐藏（详情仍在「属性」面板与根脉 title），让位给树与小妖。三个舞台浮层使用 `calc(100dvh - 506px / 452px / 418px)` 锚定在十二器上方，短屏（360×800 与 360×740 实测）与十二器 / 底部提示 / 底部导航均 **无重叠**。
- 十二器板固定 `bottom:124px`、高 232px、4×3 器格保留全部 12 格（字形 27px、名字 12px），隐藏右侧「最近所得」侧栏；藏器匣按钮在板右上角。底部导航 90px 高：自动 / 音效 / 大斧 / 祟试 / 属性，图标 30px、标签 13px、大斧 84×84；底部提示条 11px 并在手机隐藏「调试 F1」入口（手札保留）。
- 浮层全部改为单列可滚动且绝不横向溢出：手札四步单列、藏器预设单列 / 藏器两列、属性面板两栏字段改单列、日课说明放到标题下一行不再被截断（「挥斧」不再显示「挥…」）、祟试隐藏小字题词保住完整敌名、三签三张改单列、掉宝对比面板贴底卡片、渡劫 / 破境卡 `min-width:0`、器格详情 / 桃露面板全宽可滚。CSS 末尾新增 `手机竖屏布局（App WebView / 手机浏览器，宽度 ≤ 700 CSS px）` 大段，所有覆盖带 `#ui` 前缀。
- 自动验收：smoke 新增 390×844 `isMobile + hasTouch` context：手札自动弹出后可点 → `#ui` transform 计算为 `none`、`#shell` 铺满 390×844、`document.scrollWidth<=390`、提示字号≥10.5、12 个器格仍在；根脉→境界→年轮→十二器→底部提示→底部导航的 `getBoundingClientRect` 依次不重叠；触摸点 `#chop-btn` 后 chops +1；点 `#daily-btn` 后日课卡片 right≤390 / scrollWidth≤clientWidth、`.daily-desc` 不溢出 → 截图 `m0-21-mobile.png`（主屏）、`m0-22-mobile-daily.png`（日课）→ 点 × 关闭；手机 context 无 pageerror。另人工截图审过手机手札、属性、桃露、藏器匣、掉宝对比、器格详情、祟试、三签、渡劫，均在 390×844 视口内（360×800 / 360×740 主屏也验过无重叠）。summary 新增 `mobileTest {viewport:'390x844', uiTransform:'none', shell:[390,844], scrollWidth:390, coachFont:11, blocksOrdered:true, gearCells:12}`。

### 行记目标（永久阶段目标，v0.3.0 后续更新）

- **入口**：底部提示条 `#journey-btn`「行记」（紧挨「手札」），有可领取目标时按钮右上出现金色数字徽标（手机也显示）。浮层 `#journey-panel` 内按主题列出 21 条永久目标、进度条、`当前 / 目标`、奖励与「未完成 / 领取 / 已领」按钮；**不随日课重置，不新增货币，也没有限时或红点强迫**。
- **六组 21 条**（顺序固定，`journeyClaimedMask` 按下标 i 置位）：
  - 初入建木：第一斧（砍 1 次）、初识遗物（1 次掉落结清）、初淬（任一器位 +1）、未雨绸缪（保存 1 套预设）。
  - 十二器：半身器装（6 件）、十二器齐（12 件）、器阶十重（任一器位 +10）、圣品入器（任一已装备遗物品质 ≥ 圣品）。
  - 器纹流派：一脉初成（任一器纹 3 件）、双脉并修（两种器纹各 3 件）、九纹同鸣（任一器纹 9 件）。
  - 境界根脉：初渡雷劫（筑基）、元婴境（realmLevel≥3）、证得真仙（realmLevel≥8）、根深叶茂（根脉 6）、合道（根脉 9）。
  - 镇祟塔：三层清净、九层皆净、镇祟塔圆满（towerCleared≥10）。
  - 藏器匣：旧器归匣（匣中有 1 件）、藏器十格（匣中有 10 件）。
- **奖励**：每条手动领取，合计桃露 +40（受 30 上限影响，满额时只显示实际到账）与灵髓 +1020；领取后写入永久 `journeyClaimedMask` 并立即存档。领取前校验进度与领取位；掉落选择 / 祟试 / 新录 / 渡劫进行时不能领。全部 21 条领取完毕自动获得称号 **「建木行者」** 与行者头像框（`.hud-avatar.is-journeyman`，青金叶环光圈）；称号优先于镇祟塔圆满的「镇祟真人」，镇祟金框仍保留为底框，行者框叠亮。
- **实现**：`rules.ts` 的 `JOURNEY_GROUPS / JOURNEY_GOALS / journeyGoalProgress / isJourneyGoalClaimed / isJourneyGoalComplete / journeyClaimableCount / journeyClaimedCount / isJourneyAllClaimed`；`GameState.journeyClaimedMask`（`createInitialState` 0，`parseSave` clamp 到 `(1<<21)-1`，旧档补 0，重置清空）；`EVENTS.uiClaimJourneyGoal`；`controller.onClaimJourneyGoal`（grantChopCharges + essence、saveNow、emit stateSync 'charges'、toast `行记「…」完成 · 桃露 +n · 灵髓 +m`）；HUD 字段/点击委托/滚动重绘/徽标/`isJourneyAllClaimed` 称号与头像框切换，Escape / 点击遮罩 / × 关闭，并与其他浮层互斥。`style.css` 末尾新增行记桌面样式（双列、860 宽卡）与手机单列（≤700px、全宽可滚）。
- **自动验收**：手机 context 在 390×844 上打开行记（21 条 / 6 组）、卡片无横向溢出、砍一刀后徽标 =1、点领第一斧后 `mask&1=1`、灵髓 +8、toast 含「行记「第一斧」完成 · 桃露 +1 · 灵髓 +8」、汇总已领 1、× 关闭、刷新后 mask 仍为 1。独立桌面 context：新档 0 完成 0 领取且 21 个按钮全 disabled；注入全条件（十二器全圣品、全器纹/双流派、+10、9 根、真仙、通关、10 藏器、预设）后 21 可领、徽标 21；逐条点击 21 次后 mask=2097151、灵髓 +1020、汇总已领 21、称号「建木行者」、`.hud-avatar.is-journeyman` 存在、徽标隐藏；关闭并重载后 mask / 称号 / 头像框仍保留。截图 `m0-23-journey.png`（桌面新档行记）、`m0-24-mobile-journey.png`（手机领第一斧）、`m0-25-journey-all-claimed.png`（全部已领）、`m0-26-journey-title.png`（建木行者主屏）。summary 新增 `journeyTest {goals:21, groups:6, firstClaimMask:1, mobilePersistence:true, allClaimed:true, totalRewardEssence:1020, finalTitle:'建木行者', journeymanFrame:true, reloadPersisted:true}`。

### 无尽祟途与祟厄词缀（通关十层后开启）

- **解锁与入口**：`towerCleared` 达到 10（击败镇祟王）后，底部祟试快捷格副标题从下一层变为 **「无尽」**；点它直接进入无尽祟途。终章胜利结算多一个金色 **「踏入无尽」** 按钮（`#trial-endless`，原「下一层」按钮仍隐藏，保留「收下」）。第一趟从 **第 11 层** 出发。
- **无限向上**：`endlessFloorDef(n)` 以镇祟王基数为底：生命 ×1.15^(n−10)、攻击/防御 ×1.10^(n−10)、敏捷 ×1.08^(n−10)；六项战斗属性从温和数值按层数线性爬升并封顶；九种普通祟影（窃叶魇…无相主）名字与字形循环，前缀「无尽·」。第 11 层狂祟约 55,200 血 / 2,910 攻 / 1,485 防 / 626 敏。
- **祟厄词缀（每 5 层轮换）**：11–15 **狂祟**（敌方攻击 +15%）；16–20 **坚壁**（敌方生命 +25% · 防御 +15%）；21–25 **疾风**（敌方敏捷 +25% · 暴击 +5% · 闪避 +5%）；26–30 **蚀血**（敌方吸血 +8% · 反击 +6%）；之后循环。战斗顶栏 `#trial-affix-bar` 显示词缀字形 / 名称 / 描述与 `#trial-best` 最高纪录；结算战报首行也提示当前词缀。
- **吉签与连续作战**：每层胜利仍三选一吉签（破锋 / 镇岳 / 流云），**本趟吉签继承并叠加**（HUD 显示 ×n）；点「择签 · 下一层」选择后直接开下一层。止步 / 关窗 / 刷新 / 重试会清空本趟吉签并回到五层碑。
- **五层碑重入**：`endlessBest` 记录已越过的最高层（永久保存，失败不清零）。下一次出发层 `endlessCheckpointFloor(best)`：11–14→11、15→16、16–19→16、20→21，依此每五层一座碑。例：最高 16 层被击败后，再入从第 16 层出发（仍面对坚壁词缀），而不是从头爬。
- **奖励与成长**：只有**刷新最高层的新界首胜**才发灵髓，`endlessFloorReward(n)=round(5200×1.18^(n−10))`（第 11 层 6,136、12 层 7,240…16 层 14,038）；重游已越过的旧层无首胜灵髓，但胜利仍计日课「试炼」并给修为。无尽胜利用 `trialCultivationGain(n)`（更高层更多）、计入每日试炼胜场；不增加桃露、不新增货币、不动 `towerCleared`。无作弊/无限奖励；失败无损失，只是本次结束。
- **实现**：`rules.ts` 新增 `ENDLESS_START_FLOOR / ENDLESS_AFFIXES / endlessAffixForFloor / endlessFloorReward / endlessCheckpointFloor / endlessFloorDef`，`GameState.endlessBest`（初始 0；parseSave clamp 旧档默认0；重置清0）；`TrialStartedPayload` 新增 `mode:'tower'|'endless'`、`affix`、`recordAvailable`、`endlessBest`。`controller.onStartTrial` 在 `towerCleared>=10` 时切无尽并从 `endlessCheckpointFloor(endlessBest)` 出发；`startEndlessTrialNow` 纯模拟、新纪录才加灵髓、更新 `endlessBest` 与 `endlessFloor`，胜者置 `lastTrialCanContinue=true`；`onChooseTrialBoon` 复用 `startTrialNow` 分支，无尽时继续下一层；关闭/重试/重开清吉签与模式。HUD `onTrialStarted` 切换标题/奖励标签/词缀栏/最高纪录；`finishTrialPlayback` 无尽胜利显示「新界已越 / 祟退」、新界灵髓、最高层与「择签 · 下一层 + 止步」，失败显示「力有不逮 / 劫数已尽」、最高层保留、`再入祟途`；`nextTrial` 对无尽任意胜局开三签；`trial-endless` 仅普通终章首通显示；`applyState` 将通关后的快捷格副标题设为「无尽」，按钮 title 提示 `已清净，可挑战无尽祟途（最高 N 层）`。`style.css` 末尾新增赭红-深绿词缀条、金色踏入无尽按钮；手机端四维大字允许换行，避免高练度数值把左右两栏撑出卡片。
- **手机与对手**：390×844 实测词缀条、`#trial-next`、`#trial-retry` 等可正常显示；超高练度数值换行后 card scrollWidth=clientWidth=376、无横向溢出。第 11–16 层测试用超高属性只做流程验收（截图中的巨大四维是测试注入），正式敌人成长与奖励按公式计算。
- **自动验收**：smoke 独立 900×1600 context 注入通关状态与 12 件高属器 → 点 `#trial-btn` 直接 `mode:endless` 第 11 层，词缀 `frenzy`、标题「无尽祟途 · 每五层换一祟厄」、`recordAvailable=true`；点跳过演出后显示「新界已越 / 新界首胜 · 灵髓 +6,136 · 最高 11 层」与「择签 · 下一层」；连续 6 层（11→16）每层点 `trial-next` 后选 `edge` 吉签，逐层收集 `trial-started` payload：楼层递增、`firstClear=true`、`endlessBest=floor`、boons 长度 0→5 且全 edge；第 11–15 层 `affixId=frenzy`，16 层 `bulwark/坚壁`；总奖励 57,936 与 state.essence 一致；`towerCleared` 仍 10。点「止步」关闭并 reload → `endlessBest=16` 保留，`#trial-btn` title 含「无尽祟途」「最高 16 层」。重入从第 16 层出发，`recordAvailable=false/reward=0`，头部「已越 / 0」且仍坚壁；胜利显示「祟退 / 此界已越…」且无「灵髓 +」，最高仍16；关闭后清空装备再入（仍16层）→ 败北时最高16保留、显示「再入祟途」、下一层隐藏；点再入从16层开始且 `boons=[]`。截图 `m0-27-endless.png`（第11层狂祟战斗）、`m0-28-endless-victory.png`（第11层新界首胜）、`m0-29-endless-bulwark.png`（第16层坚壁+5签）、`m0-30-endless-record.png`（最高16主屏）、`m0-31-endless-defeat.png`（弱器装败北保留纪录）；summary 新增 `endlessTest {unlockTowerCleared:10, startFloor:11, floorsCleared:16, best:16, affixSequence:['frenzy'×5,'bulwark'], boonsCarry:true, rewardsTotal:57936, oldFloorRewardZero:true, checkpointReplayFloor:16, defeatKeptBest:true, retryClearsBoons:true, reloadPersisted:true}`。终章测试额外断言 `#trial-endless` 可见；快捷格副标题断言更新为「无尽」。

### 启动加载优化（2026-12-21 后续修复）

- **问题定位**：`ChopScene.preload()` 过去会阻塞加载 1 张 519KB PNG 主角 + 12 张法相整身 WebP（约 1.3MB）。首屏必须等这 13 张全部过 Phaser Loader 才 `create()`；在慢网/GitHub Pages 上并发图片请求会拖到几十秒，且加载期间只有空画布。优化前 390×844 冷缓存线上实测：DOMContentLoaded ≈4.5s、`game.isBooted` ≈5.1s、`ChopScene` 首次可操作 ≈37.1s，启动期间共 17 个资源、传输约 2.23MB——其中 12 张法相图是最大且完全用不到的启动负担。
- **基础主角改为内联 WebP**：`src/assets/char_hero_ink.png` 母图归档到 `art_src/char_hero_ink.png`；运行用 `src/assets/char_hero_ink.webp`（598×800 透明 WebP quality90，68.5KB，较 519KB PNG 缩 86.8%）。`ChopScene.ts` 用 `import heroUrl from '../assets/char_hero_ink.webp?inline'`：Vite 将其作为 `data:image/webp` 内联进主脚本，首屏不再单独发 `char_hero_ink.*` 请求，也不会生成 `dist/assets/char_hero_ink-*.png`；`this.load.image('inkHero', heroUrl)` 保持不变。主脚本由约 1.415MB 增至约 1.507MB（原始，gzip 465KB），换掉 519KB 独立图片请求，并消灭首屏图片阻塞。
- **12 张法相改为按需懒加载**：`ChopScene.preload()` 现在只加载 `inkHero`，不再遍历 `EVOLUTION_HERO_URLS`。新增 `pendingHeroImages`、`wantedEvolutionPath`、`wantedEvolutionStage`；`updateHeroAppearance` 记录目前想要的道途/阶段，`applyEvolutionHeroModel` 发现 `textures.exists('evo-…')` 为假时先继续用基础小猿妖，同时调用 `requestEvolutionHeroTexture(path, stage)`：用原生 `new Image()` 只请求这一张 WebP，`onload` 后 `this.textures.addImage(key, image)`；若此时玩家又切了别的道途/阶段则不复用旧回调（不会出现旧图覆盖新形态）；已加载纹理留在缓存，切回即复用。启动时 `evoTextures=0`、法相请求=0；首次择青木 1 阶只补载 `evolution_verdant_1` 一张，后续升阶只载对应阶，不再预下载其余 11 张。异闻录/大图的 `<img loading="lazy">` 仍按打开图鉴时加载。
- **启动页**：`index.html` 在 `<head>` 内联一段关键样式、`<body>` 顶部新增 `#boot-splash`：深青墨林底、金印「录」、「建木录」、「正在唤醒建木，稍候片刻…」、流动金绿进度条与提示「首次打开需要载入游戏，之后会更快」。它在 JS 到达前就可绘制，避免长时间空画布。`main.ts` 在 `new Phaser.Game(config)` 后每 60ms 检查 `game.scene.isActive('ChopScene')`，就绪后给启动页加 `.is-done`（0.28s 淡出），300ms 后 `hidden=true`；`z-index:9998` 低于 `#file-open-help` 的 9999，不影响 file:// 提示。支持 `prefers-reduced-motion` 停止进度条动画。
- **自动验收（smoke 已通过）**：新增独立 `bootContext`，首次请求主脚本故意延迟 1.2s 以截取启动页 m0-47-boot-splash.png（全屏 900×1600、标题「建木录」、文案含「正在唤醒建木」、非透明可见）；之后 `waitForGame` 就绪，断言启动页已隐藏、`hero.texture.key==='inkHero'`、模型 key 为 inkHero、所有 12 个 `evo-*` 纹理均不存在、`performance.resource` 中 evolution 请求=0、`char_hero_ink` 独立资源请求=0。随后设 `realmLevel=2 / evolutionPath='verdant'` 并 `debugSetCultivation`，等待模型 key 变为 `evo-verdant-1`：只产生 1 个 evolution 图片请求且文件名含 `evolution_verdant_1`，只存在 1 个法相纹理，无 pageerror；summary `loadTest {splashShown:true, splashHiddenAfterReady:true, evoTexturesAtBoot:0, evoRequestsAtBoot:0, heroAssetRequestsAtBoot:0, lazyLoadedModel:'evo-verdant-1', lazyEvolutionRequests:1, lazyTextures:1}`；截图列表新增 m0-47-boot-splash.png。旧全量 smoke 流程（法相各阶/异闻录/战策/手机等）全部继续通过。
- **优化后实测（同一环境、390×844、冷缓存新 context）**：DOMContentLoaded ≈2.64s，`game.isBooted` ≈4.55s，`ChopScene` 首次可操作 ≈4.55s（优化前 ≈37.1s，约 **8.1×** 更快）。启动资源只有主脚本、CSS、version.json、favicon 四个（transfer ≈0.50MB；gzip 主脚本 465KB），**0 个 evolution 请求、0 个 char_hero_ink 独立请求、0 个法相纹理**。同 context 再刷新（浏览器 HTTP 缓存）：DOMContentLoaded ≈0.43s、ChopScene 可操作 ≈0.85s、transfer 0。线上再设 `realm2 / verdant` 后 `evolutionModelKey='evo-verdant-1'`，只新增 `evolution_verdant_1-*.webp` 一个请求，其他 11 张仍不加载。

### 战策与战技（战前择策，2026-12-21 后续更新）

- **入口与流程**：点祟试不再直接开打——`#trial-panel` 先弹出 `#trial-prep-overlay`「战前择策」，显示当前层数、敌方名号与关卡提示，无尽模式还会显示本层祟厄；若本层敌人会亮出意图，还会多一行「敌方意图」情报（见下方「读招」）。下面五张 `.trial-skill` 卡对应五套战策，默认选中上次保存的战策（新档为破军）。点卡切换选中，再点「入阵开战」；controller 的 `onBeginTrial` 只接受五策合法 id（`isTrialSkillId`），把它写入 `state.trialSkill` 后才真正模拟战斗。战前界面有「暂退」（`#trial-prep-cancel`）可取消返回；此时可点卡切换选中，但不会提前扣奖励/掉桃露。每打赢一层并在三签里选完吉签、准备下一层之前，会再次进入战前择策（可针对下一层或 boss 换策）；失败重试、踏入无尽同样重新进入。旧自动验收/调试可调用 `controller.setAutoStartTrial(true)` 跳过此面板并沿用上次战策，`waitForGame` 为旧回归用例默认开启；**正式玩法默认 false**，会走战前择策。
- **五套战策**（每场只生效所选一套，不叠加；全部开放、无解锁条件、每场可重选）：
  | 战策 · 战技 | 触发条件 | 战技效果 |
  | --- | --- | --- |
  | **破军 · 裂空斩** | 每第 3 次自己的出手（被击晕的回合不计） | 追加一式破空斩：无视目标闪避，造成 85% 攻击伤害，可暴击，可触发吸血；不会额外触发连击 |
  | **回春 · 青囊诀** | 首次气血降至 50% 或以下（仍存活） | 立即回复 24% 最大气血（每场一次） |
  | **镇岳 · 镇岳印** | 首次受到致命伤害（气血将降到 0） | 以镇岳印撑住，回复 18% 最大气血并继续战斗（每场一次；之后仍可正常败北） |
  | **磐石 · 不动罡** | 入阵时 | 立即凝出相当于 30% 最大气血的罡气，优先抵消伤害，耗尽为止（每场一次） |
  | **截脉 · 断势诀** | 敌方亮出意图（蓄势 / 守势 / 破甲 / 祟爆）时 | 当场截断该意图：那一击不再生效，并反震 120% 攻击伤害（无视闪避，不触发连击与反击；每场最多 2 次） |

- **读招（敌方意图）**：从第 5 层起敌人会亮出意图，战前情报行直接写明「每第 N 击前亮出某某，那一击如何结算」，战中也会有预告飘字、战报与提示。三种意图：
  | 意图 | 预告后的效果 | 出现在 |
  | --- | --- | --- |
  | **蓄势** | 那一击伤害 ×1.5（无尽蚀血词缀为 ×1.35） | 塔 5 / 8 层；无尽狂祟、蚀血 |
  | **守势** | 直到它再次出手前，受到的伤害 -50% | 塔 6 层；无尽坚壁 |
  | **破甲** | 那一击无视你 50% 防御 | 塔 7 / 9 层；无尽疾风 |
  | **祟爆**（终章） | 那一击伤害 ×1.5（与原有「每三次出手重击」同一时序，只是多了预告） | 塔 10 层镇祟王 |
  前四层敌人不亮意图：战前不显示意图行，截脉卡会注明「此层无意图可截」，避免白选。意图可被**截脉**截断；面对蓄势/破甲/祟爆也可以用**磐石**的罡气硬接。
- **战中反馈**：战斗面板顶部新增 `.trial-skill-bar`，显示「战策 · 当前战策名 · 战技说明 · 尚未触发 / 已触发 N 次」，触发后金边点亮；`TrialEvent.kind='skill'` 写入战斗日志（如「战技·青囊诀！青囊自启，灵猿小妖回复 36 点气血」「战技·裂空斩！…」「战技·断势诀！…」）。HUD 为战技加专属飘字：破军是金色「裂空斩 -N / 暴击 裂空斩 -N」，回春/镇岳是绿色 `青囊诀 +N` / `镇岳印 +N`，磐石凝罡与截脉截断显示战技名飘字；罡气抵消伤害时另有「罡气 -N」飘字。`TrialEvent.kind='intent'` 会在敌方出手前亮出「意图「蓄势」」飘字、写入战报并更新底部提示。随之更新气血条、血量和结果面板，并沿用命中/暴击音效。跳过演出也会按结果里的 skill 事件数重新显示触发次数。
- **规则与存档**：`TrialSkillId = 'sunder' | 'renewal' | 'aegis' | 'bulwark' | 'interrupt'`；`TRIAL_SKILLS`（glyph/name/skillName/title/tagline/desc/trigger）、`trialSkillById`、`isTrialSkillId`；`simulateTrial(player, enemy, rand, boss?, skillId = 'sunder', intent?)` 第 5、6 参都可选，默认破军、不传意图时按 Boss 祟爆读招，旧直接调用不破坏。`TrialEventKind` 增 `'skill'` 与 `'intent'`；`TrialEvent` 增 `shield`（本次被罡气抵消的伤害），`TrialResult` 增 `playerShield`。意图规则：`TrialIntentId = 'charge' | 'guard' | 'pierce'`、`TrialIntentDef`、`TRIAL_INTENTS`、`trialIntentById`、`bossIntentDef`、`trialTelegraphForFloor`；`TrialFloorDef.intent?`（塔 5–9 层）与 `EndlessAffixDef.intent`（无尽四词缀各带一种）。`GameState.trialSkill` 默认 `'sunder'`；`parseSave` 接受五值，旧档缺省/非法回落 sunder（存档仍 v6）。新增 `TrialPreparedPayload` 与 `EVENTS.trialPrepared`（含 mode / floorIndex / floorNumber / totalFloors / affix / recordAvailable / evolutionPath / evolutionStage / floor / intent / skillId / state，不模拟战斗、不发奖励）；`EVENTS.uiBeginTrial`、controller `onBeginTrial` 验证后再走原 `startTrialNow`（tower/endless）模拟并结算。`TrialStartedPayload` 新增 `skillId` 与 `intent`；`onStartTrial` / `onChooseTrialBoon` 在正式模式下先 `trialActive=true` + `trialPrepReady=true` 并 `emitTrialPrep()`，`onTrialClosed` 清掉准备态。原吉签、法相道途被动与开局签、无尽祟厄、boss 狂祟/祟爆、桃露首通、cultivation 等逻辑不改。
- **自动验收（smoke 已通过）**：新增独立 `battleContext` / `sunderContext` / `aegisContext` / `battleMobileContext` / `interruptContext` / `bulwarkContext`，全部先 `setAutoStartTrial(false)` 走正式战前择策。新档点 `#trial-btn` → `#trial-prep-overlay` 显示、5 张卡（破军/回春/镇岳/磐石/截脉）、默认破军选中、第 1 层不显示意图行且截脉卡注明「此层无意图可截」、敌方情报含「窃叶魇」、截图为战前页 m0-43，此时 `trial-started` 尚未触发。选回春卡 → 入阵 → `trial-started.skillId='renewal'`、`state.trialSkill='renewal'`、战策条显示回春/24%/触发次数、真实战斗出现 `skill` 事件「战技·青囊诀！…回复 N 点气血」并截到回血飘字与日志 m0-44；跳过演出后条显示已触发次数，关闭刷新后战前页仍选中回春（记忆）且「暂退」可取消。破军用强器装保证首胜：强敌第 3 次出手出现无视闪避的「裂空斩」事件、胜利后点「择签 · 下一层」→ 选吉签 → 再次出现战前择策（第 2 层、保留破军）。镇岳把 towerCleared 设 5 用普通器装进第 6 层：选镇岳→入阵→`skillId='aegis'`、首次致命伤出现「镇岳印」回血事件且 hpPlayer>0、结算条显示已触发次数（截图 m0-45）；手机 390×844 战前页三卡与暂退/入阵按钮均在视口内、`scrollWidth<=390`、sheet 不横向溢出（m0-46），触屏选回春→入阵→战策条显示回春、skip 后关面板、无 pageerror。第 5 层（铜炉祟·蓄势）战前显示意图行「蓄势 · 每第 3 击前亮出「蓄势」，那一击伤害 ×1.5」（m0-48），选截脉入阵后战斗里出现意图预告事件与「战技·断势诀」截断+反震事件（m0-49）；磐石入阵即出现「战技·不动罡」凝罡事件且承伤事件带 `shield`（m0-50）。summary `battleTest {prepOptions:5, renewalTriggered:true, sunderTriggered:true, aegisTriggered:true, bulwarkTriggered:true, interruptTriggered:true, intentPreview:true, nextFloorPrepared:true, skillPersisted:true, mobileFit:true}`；旧全量流程用 `autoStartTrial=true` 继续回归。截图新增 m0-43-trial-prep.png、m0-44-trial-skill-battle.png、m0-45-trial-aegis.png、m0-46-mobile-trial-prep.png、m0-48-trial-intent-prep.png、m0-49-trial-interrupt.png、m0-50-trial-bulwark.png。

- **战前页布局**：五张卡在桌面排成 3+2 两行，战前页打开时战斗卡临时长高（`.trial-card:has(> .trial-prep-overlay:not([hidden]))`），保证「暂退 / 入阵开战」始终同屏可见；手机（≤700px）单列五张卡，战前页改为铺满视口、卡片区内部滚动、按钮吸底，390×844 下五卡与两个按钮同屏且不横向溢出。

### 境界法相与分支进化（青木道 / 赤霄道 / 玄月道）

- **解锁与自动提示**：首次从筑基突破至 **结丹** 时，突破演出提示「可择定法相道途」；演出 1.88 秒结束后自动弹出 `#evolution-panel`。法相入口是底部提示条 `#evolution-btn`「法相」（在「行记 / 手札」左边），结丹后未择道显示 `!` 徽标；之后也可随时手动打开。结丹前可从「法相」查看三条道途但按钮禁用「结丹境可选」。
- **三条道途**：
  | 道途 | 定位 | 每阶战斗被动（仅祟试 / 无尽，在吉签前结算） | 每趟祟试额外吉签（数量=法相阶段） | 四阶名称 | 核心形象 |
  | --- | --- | --- | --- | --- | --- |
  | 青木道 · 长生守望 | 守中带反 | 生命 +8% · 防御 +10% · 反击 +2% | 镇岳签 ×阶 | 青芽初萌→木灵披甲→建木法域→长生道果 | 新芽枝角青叶短衣→枝角叶翼木灵甲胄→神木枝冠碧叶大翼→金叶神环建木神君 |
  | 赤霄道 · 焚天战意 | 一往无前 | 攻击 +8% · 暴击 +2% | 破锋签 ×阶 | 丹火凝芒→赤霄战衣→焚天法域→大日道果 | 赤红焰角丹火短衣→焰角金冠赤焰羽翼→赤金焰冠流火大翼→大日神环金焰神君 |
  | 玄月道 · 游星踏影 | 来去无踪 | 敏捷 +10% · 连击 +4% · 闪避 +2% · 吸血 +1% | 流云签 ×阶 | 月华入怀→星纱踏影→玄月法域→归月道果 | 新月发冠靛蓝星袍→银月玄冠星羽长剑→月环玄冠星羽法杖→满月星河归月神君 |
  以上“每阶”会按阶段相加；额外吉签直接放进本趟 `trialBoons`，可再叠加层间签。例：青木初相开局自带镇岳签×1 + 被动生命/防御/反击提升；玄月法相（2阶）开局流云签×2 且敏捷/连击/闪避/吸血提升。
- **四阶随境界自动成长**（`evolutionStageForRealm`）：结丹=初相1；元婴/化神=法相2；炼虚/合体=道域3；大乘/真仙=极境4。每次突破在对应阶段提升时突破演出追加「法相 · 新阶段名」；主界面 `.hero-line` 自动改为 `灵猿小妖 · 当前法相名`，左上头像变成道途印字并点亮道途色光环；祟试玩家一侧标题显示 `青木道 · 青芽初萌` 等，战力计算自动生效。
- **整身模型替换（参考精灵进化；12 张独立模型，不再原立绘叠层）**：应「变化要大、直接换掉整个模型」的反馈，法相从「原小猿妖+Graphics 叠层」改为三条进化链 × 四阶 = **12 张各自独立的整身透明立绘**。生成记录在 `art_src/hero-evolution-v1/`：`generate_evolution_horde.mjs` 通过 AI Horde 的 **Z-Image-Turbo**（与主角同一模型、seed `4150136267`、768×1024、steps 8、cfg 1、k_euler）按每阶独立提示词生成 `verdant-1..4 / crimson-1..4 / lunar-1..4`；`process_evolution_art.py` 做暖米色宣纸底泛洪去底、alpha bbox 裁切、10px 安全边、最长边 900px 等比缩放；PNG 母版存 `processed-png/`，再编码透明 WebP quality90 到运行目录（12 张合计 1.3MB，方便手机加载）。母图原样留档在 `art_src/hero-evolution-v1/*.png`，`contact-raw.jpg` / `contact-cutout.jpg` 为三列×四行审图；未使用赛璐璐、未取用原作素材，全部角色立绘仍保留粗墨线/淡彩国风动漫笔触。运行时资源 `src/assets/heroes/evolution_{verdant,crimson,lunar}_{1..4}.webp`（透明 WebP quality90，约 0.06–0.16MB/张，12 张合计约 1.3MB；PNG 母版在 `art_src/hero-evolution-v1/processed-png/`）。
- **形象怎样逐阶换模型**：青木道 1 阶是头上刚发芽枝角的青绿小灵猿 → 2 阶成长为带枝角、翠绿叶翼、青绿金边甲胄的青年木灵 → 3 阶为神木枝冠、碧绿大翼、持建木长兵的高大圣卫 → 4 阶为金绿神袍、金叶神环与巨大金叶双翼的「建木神君」。赤霄道 1 阶赤角丹火短衣小猿 → 2 阶焰角金冠、赤焰双翼火焰战士 → 3 阶赤金焰冠、流火巨翼、火焰长兵 → 4 阶日环金焰神甲、「赤霄火神」。玄月道 1 阶新月发冠、靛蓝星袍少年 → 2 阶银月玄冠、星羽双翼、白蓝剑士 → 3 阶月环玄冠、星羽法杖、蓝白星光长袍 → 4 阶满月星河、银蓝神袍的「玄月星神」。**每个阶段都是不同体型、服装、头饰、武器与翼/环结构的完整新立绘（少年→青年→法相→神君）**，不是同一模型改色/加光圈。
- **择道与转修**：首次择道 **免费**，点击任意道途卡底部 `择此道途`；之后可随时在法相面板 **转修** 另一条道途，固定消耗灵髓 **48**（`EVOLUTION_SWITCH_COST`），当前道途卡显示「当前道途」且按钮禁用，另两卡显示「转修 · 灵髓 48」（灵髓不足则禁用）。转修只改 `evolutionPath`，不重置境界、法相阶段、器装、行记或其他进度；首次择道 `onChooseEvolution` 还会在祟试 / 新录 / 掉落选择进行中拒绝。每次进入祟试 / 无尽会按当前道途与阶段重新发放`开局吉签`（`evolutionStartingBoons`），不会重复叠加到下一趟之外。
- **存档与旧档**：`GameState.evolutionPath: EvolutionPathId | null`（初始/重置 null；`parseSave` 只接受 `verdant/crimson/lunar`，旧档缺省 null；v2 迁移测试断言 null）。法相阶段不另存，由 `realmLevel` 推导；`endlessBest` 等既有字段不变。
- **UI 与互斥**：`#evolution-panel` 内显示当前道途与阶段；三张道途卡（道途印、名号、tagline、当前/下一阶段名、形象描述、四阶链、每阶被动、当前已获、开局吉签、逐阶形象链和选择按钮）；手机 ≤700px 改单列全宽可滚动，`.evolution-card` 100% 宽、`evolution-paths` 1 栏，底部三按钮「法相 / 行记 / 手札」仍适配 390×844。加入 Escape/F1、点遮罩、× 关闭与 Space 拦截；与手札/行记/桃露/日课/藏器/器格/属性/渡劫浮层互斥。突破到结丹的自动弹出只在 `previousRealm<2 && realmLevel>=2 && !evolutionPath` 时触发，不影响既有 0→1、7→8 渡劫流程。avatar class `evo-verdant/crimson/lunar` 与 `is-evolved` 供样式与测试读取。
- **自动验收（smoke 已通过）**：独立 900×1600 evolutionContext 注入 12 件试器（战攻1200/血9000/防400/敏300，其余战斗属性0，全品质8、器阶10、根3、初始灵髓500、初始 realm1）；筑基未择道 key=`unbound:1`、badge hidden；点突破 1→2 → 结丹演出文字含「可择定法相道途」→ 自动弹出面板（3路径、3启用、badge='!'、current 含首次择道免费）→ key `unbound:2` → 截图 m0-32-evolution-panel.png。点 verdant → path=verdant、essence 不变（首次免费）、toast 含「择定道途·青木道 · 青芽初萌」、badge 隐藏、avatar `evo-verdant is-evolved` 文本「木」、hero-line 含青芽初萌、key `verdant:1`、`evolutionModelKey`/`hero.texture.key`=`evo-verdant-1` → 截图 m0-33-hero-verdant-stage1.png。祟试三连（每轮读取 trial-started 后即 close）：verdant 玩家 title 青木道·青芽初萌、boons ['guard']；转 crimson 扣48、title 赤霄道·丹火凝芒、boons ['edge']；转 lunar 扣48、title 玄月道·月华入怀、boons ['wind']；三份统计比较：verdant.hp>crimson.hp 且 def> 且 counter>；crimson.attack>verdant.attack 且 crit>；lunar.agility>crimson.agility 且 combo/lifesteal>verdant（真实被动 + 开局签 + 四维均生效）。之后 debugSetCultivation 到 realm3/5/8 验 key lunar:2/3/4 与纹理 `evo-lunar-2/3/4`、hero-line 含星纱踏影/归月道果；截图 m0-36-hero-lunar.png；转赤霄（扣48）到 key crimson:4、avatar 赤印、纹理 `evo-crimson-4` → 截图 m0-35-hero-crimson.png；转青木（扣48）到 verdant:4、纹理 evo-verdant-4、avatar 木印 → 截图 m0-34-hero-verdant.png；reload 后 path=verdant/realm8、key verdant:4、hero-line 长生道果、头像/徽标状态、essence 均保留。另 mobile context 在 realm0→2 后点法相：卡 left/right 在 390 内、scrollWidth≤clientWidth、3 条可选 → 截图 m0-37-mobile-evolution.png；tap crimson → path 保存、badge 隐藏、avatar evo-crimson、scene key crimson:1 / texture `evo-crimson-1`，×关闭，无 pageerror。summary `evolutionTest {choiceRealm:2, paths:3, firstChoiceFree:true, switchCost:48, trialBoons:{verdant:['guard'],crimson:['edge'],lunar:['wind']}, trialStats:…, stageKeys:['verdant:1','lunar:2','lunar:3','lunar:4','crimson:4','verdant:4'], modelKeys:['evo-verdant-1','evo-lunar-2','evo-lunar-3','evo-lunar-4','evo-crimson-4','evo-verdant-4','evo-verdant-4'], reloadPersisted:true}`；截图新增 m0-32..37。v2 迁移测试另断言 `evolutionPath===null && endlessBest===0`。

### 异闻录（图鉴收集，v0.3.0 后续更新）

- **入口与双页签**：底部不新增按钮。点「行记」打开同一个 `#journey-panel`，标题下方的 `.journey-view-tabs` 可在「行记 / 异闻录」间切换；切到异闻录时，同一张卡片的印章、引题与标题改成「录 / 建木异闻 · 万物有录 / 异闻录」，内容区换成 `#codex-view`。异闻录内再分三卷：**法相图录 / 祟影异闻 / 遗物图录**（`.codex-tabs`），每个页签自带 `已录 n / 总数`，集齐可领时带「可领」提示。
- **法相图录**：三途 × 四阶 = **12 张整身模型卡**，直接复用 `src/assets/heroes/evolution_*_*.webp`。未点亮的卡片保留模型剪影、显示「n 阶 · 未现」；已点亮显示模型、阶段名与形象描述。`evolutionSeenMask` 为 12 位记录（3 途 × 4 阶）：择道、突破、读档补录与 `debugSetCultivation` 都会由 `markEvolutionStagesSeen` 把**所选道途的 1..N 阶整段点亮**，转修时之前点亮的道途保留。点已点亮大卡打开 `#codex-lightbox`：显示整身大图、当前被动（`evolutionBonusSummary`）、每趟祟试开局吉签数量；×、点暗色背板或 Escape 可关，打开大图时按 Escape 只关大图、不关闭异闻录。锁定卡不可点。
- **祟影异闻**：三组共 **18 条**——镇祟塔十道旧影（首通 `towerCleared >= 层数` 点亮，含终章镇祟王）、四种祟厄（`endlessBest >= 11/16/21/26`）、四座无尽碑（首次越过第 11/16/21/26 层）。每条有原创短异闻与出处/特性；未击败/未越过时只显示「未遇/未录」和下一层提示，解锁后显示名字、层数、词缀说明与异闻。读档按已有 `towerCleared` 与 `endlessBest` 自动重算，无额外计数。
- **遗物图录**：十二器位 × 四器纹 = **48 格**。掉落由 `createDrop` 生成时，controller 的 `discoverRelicCodex` 把该器位×器纹组合写进 `relicCodex[slotId * 4 + runeIndex]` 并保留最高品质（-1 未识；0..8 对应凡..道）。所以即使后来分解/换装/锁定，图录仍记得；读档时 controller 还会从当前十二器、藏器匣与换装预设补录旧档。卡片显示器位·器纹名、最高见过品质（颜色随品质变化），未识只显示灰格。
- **分卷奖励与存档**：每卷集齐后该页签的 `.codex-claim` 可领取一次：法相图录 **灵髓 +60 / 桃露 +3**；祟影异闻 **灵髓 +120 / 桃露 +4**；遗物图录 **灵髓 +160 / 桃露 +5**（桃露受现有上限影响，按实际入账）。三卷合计灵髓 +340。`codexClaimedMask` 3 位记录已领；重复点击、未集齐、未经过验证的分卷 id 都会被 controller 拒绝。**点亮本身不额外发资源，不新增货币**；领取奖励与行记奖励独立。存档仍是 **v6**：新增 `evolutionSeenMask`（0..4095）、`relicCodex`（长度 48、-1..8 的整数数组）、`codexClaimedMask`（0..7）；旧档缺省由 `parseSave` 补默认，controller 构造时再从当前道途/境界与已持有遗物补录，不丢已有进度；v2 迁移测试仍通过。
- **自动验收（smoke 已通过）**：独立 `codexContext`（900×1600）新档点「行记」默认标题为「行记」→ 点 `#journey-tab-codex`：标题「异闻录」、内容区切换、三页签分别为 `0 / 12`、`0 / 18`、`0 / 48`、法相 12 张全未现且领取禁用。随后 `forceDrop(1)` 真掉一件遗物 → state.relicCodex 只点亮 1 格、异闻录页签变 `1 / 48`、遗物页对应格可点亮。设 `evolutionPath=verdant`、`realmLevel=2` 并 `debugSetCultivation` → 只亮青木 1 阶；到 realm8 → 亮青木 1–4 阶；转 lunar 到 realm8 → 共亮 8 阶（保留青木四阶）。构造完整状态（evolutionSeenMask=4095、towerCleared=10、endlessBest=26、relicCodex 48 格）→ 12/12、18/18、48/48，法相领取按钮启用且文案含桃露 +3 / 灵髓 +60；截图 m0-38..40。点 lunar 4 阶开大图：src 含 `evolution_lunar_4`、标题含归月道果、描述含满月星河与「每趟祟试开局」，截图 m0-41；Escape 先关大图、异闻录仍在。逐卷领取：掩码 0→1、→3、→7，灵髓恰好 +60/+120/+160 合计 +340，按钮变「已领分卷奖励」且 disabled；reload 后三卷计数、4095 位图、towerCleared=10、endlessBest=26、48 格遗物与掩码 7 全保留，再开异闻录仍已领；切回行记页签标题与内容恢复。手机独立 context（390×844，isMobile+hasTouch）富状态：3 个分卷页签和 12 张已点亮法相卡均在 390px 内，`document.documentElement.scrollWidth<=390`、`#codex-view.scrollWidth-clientWidth<=1`，截图 m0-42-mobile-codex.png；touch 切祟影 18 条/遗物 48 格、点已亮法相开大图、×关闭、无 pageerror。summary：`codexTest {tabs:3, evolution:12, shadow:18, relic:48, relicDiscoveredByDrop:true, evolutionSeenByStage:true, lightboxOpened:true, claimedMask:7, rewardEssence:340, reloadPersisted:true, mobileFit:true, mobileTabs:3}`；截图新增 m0-38..42。大图与图鉴视觉要点：桌面 3 列 ×4 张法相按道途分组、遗物 4 列×12 行；手机法相 2 列/组、遗物 2 列、祟影单列，均不横向溢出。

也可以手动在 `D:\work\建木录` 下执行：

```bash
pnpm install
pnpm dev        # 本机 http://127.0.0.1:5173 / 手机 http://<局域网 IP>:5173
pnpm check      # TypeScript 检查
pnpm build      # 类型检查 + 生产构建
pnpm preview    # 预览构建产物，http://127.0.0.1:4173
pnpm smoke      # 浏览器自动验收（需先启动 preview:4173，或设置 GAME_URL；输出截图到 docs/screenshots/）
```

> 本机已用 `D:\work\建木录\node_modules` 中的 Phaser / Vite / TypeScript 验证。`pnpm-workspace.yaml` 固定了 `nodeLinker: hoisted` 与 `allowBuilds: esbuild`。

## 操作

| 操作 | 说明 |
|---|---|
| 点树 / 底部中央「斧 / 砍树」/ 按 `空格` | 砍树一次，**消耗 1 次桃露**；没有桃露时不会砍。手动有 18% 暴击（额外年轮；九阶「天成」后爆率与年轮更多；再加器纹「灵心」与装备暴击） |
| 自动砍树 | 底部「自动」；约每 0.6 秒一次，自动不触发暴击；出现替换 / 分解选择或桃露耗尽时自动停下，选完 / 回气后继续 |
| 音效 | 默认开；底部「音效」开关 |
| `F1` / 调试 | 左下角「调试 F1」小链接或 F1：FPS、反馈延迟、强迫掉落测试、重置 |
| 年轮 / 掉率 | 年轮是机缘，不是固定进度：每刀积累（暴击、连击更多），每点提高掉宝概率；4 点封顶，不是必掉。详见下方数值 |
| 桃露 / 砍树次数 | 每次砍树消耗 1 次；初始 15，最多存 30。自然回气每 3 分钟 +1（离线也算）；每日晨露 +10；祟试每层首通 +3；养根每次晋阶 +3；灵髓 24 → 3 次（面板里点「纳灵」）。点顶部「桃 15/30 ＋」打开「桃露」面板领取与兑换 |
| 每日修行 | 顶部「修行」条打开「今日日课」：挥斧（砍 5 次）、择器（替换或分解 2 件）、精进（淬炼/洗炼/重铸 1 次）、试炼（祟试胜 1 次）。完成后逐项点「领取」拿桃露和灵髓；按本地日历日重置，不强制连续签到 |
| 境界 / 渡劫 | 树根下方的细条显示当前境界与修为。修为满后点金色「渡劫」：必有雷劫演出并进入下一境界，永久提升基础四维与道行，另得灵髓 +桃露；详见下方境界表 |
| 器纹流派 | 四种器纹达到 3 / 6 / 9 件时，除原来的共鸣数值外再解锁行为效果；掉宝对比面板会提前显示换装后的器纹件数与流派变化 |
| 祟途择签 | 祟试首通获胜并还有下一层时，点「择签 · 下一层」在三张吉签里选一张（可叠加、仅本次祟途）；关闭祟试 / 重试 / 刷新即清空 |
| 连砍五斧 | 桃露面板里的一键连砍：最多消耗 5 次桃露（每 0.16 秒一刀），遇掉宝选择 / 新录 / 祟试 / 桃露不足或自动砍树开启时停下；也可在「自动砍树」下连续自动进行 |
| 藏器匣 / 换装预设 | 十二器右上角「藏器匣 N/24」打开：旧器自动入匣（仓满替换时自动分解），匣内可换装或分解；三套预设保存整套十二器与器阶，一键穿戴 / 交换当前套装 |
| 修行手札 / 提示 | 首次打开自动弹出四步手札；底部「手札」可随时重开，`#coach-tip` 按状态提示下一步；底部提示也会提醒可领日课、可渡劫、桃露不足与旧器入匣 |
| 十二器 | 兵刃、冠冕、法袍、云履、束带、护腕、玉佩、指环、符箓、木偶、古灯、残卷 |
| 品质 | 凡、灵、玄、地、天、仙、神、圣、道 |
| 掉落选择 | 每件新遗物先弹出对比面板，显示品质、名称、四维与当前器位、道行变化、器纹和可得灵髓；点「替换」入藏或点「分解」换灵髓。当前遗物已护纹时「替换」不可用。 |
| 基础属性 | 顶部显示 攻击 / 生命 / 防御 / 敏捷；角色底子（16 / 150 / 5 / 8）+ 已装备十二器汇总，器阶每级 +5% |
| 战斗属性 | 连击 / 暴击 / 击晕 / 闪避 / 吸血 / 反击；每件遗物随机带两项；六项全部参与祟试 |
| 连击 | 叩木时手动/自动都可能额外 +1 年轮；祟试中按连击率再打一下 |
| 祟试 | 底部「祟试」；自动战斗十层，首通发灵髓并附赠桃露 +3，按「跳过演出」可快进结果；第 10 层镇祟王有半血狂祟与每三次出手的祟爆重击，击败后获镇祟真人称号与头像框 |
| 地域 | 底部「地域」打开地域面板：四张地图页签（大荒已开启）、待领猎获、区域概览与关卡卡。大荒 5 关为 40 回合限时猎获，按丙 / 乙 / 甲三档发奖，每关每档只发一次；猎王甲档的圣品遗物可点「自选器位」挑器位后收下 |
| 称号 | 点顶栏的称号（如「寻道」）打开称号面板：1 个「自动」+ 7 个称号，未获得的不可选；选中的称号会一直显示，刷新后保持 |
| 器纹 | 每件遗物随机 1 条：灵心 / 凝髓 / 回响 / 通明；品质越高越强，只有已装备的生效 |
| 器纹洗炼 | 器匣的器纹块右侧点「洗炼」：花费灵髓随机换一条不同器纹，不改变器阶与道行 |
| 定向重铸 | 器匣的「定向重铸」三选一点击：花费三倍随机洗炼的灵髓，指定换成那条器纹 |
| 护纹 | 器纹块的「护纹」开关：锁定后掉落选择的「替换」按钮禁用（新遗物只能分解），洗炼与重铸入口也禁用；再点解锁 |
| 器纹共鸣 | 同一种器纹在已装备十二器中达到 3 / 6 / 9 件时触发一 / 二 / 三重额外加成；在「详细属性」面板和器匣查看 |
| 器匣 | 点击已装备的格子，查看遗物、四维、战斗属性、器纹与器阶并淬炼；`Esc` / × / 点暗色背景关闭 |
| 淬炼 | 消耗灵髓升器位器阶（每阶 +5% 道行与属性，换装不丢），与养根共用灵髓 |
| 建木根脉 | 主舞台树根处的根脉名与「养根」按钮：花费灵髓升级；当前阶决定树形、可出的最高品质与各品质概率，每次晋阶附赠桃露 +3 |
| 年轮技 | 四维条下方那一行：当前已悟的年轮技；悬停根脉名区域可看全部三技的解锁阶位与效果 |
| 概率详情 | 悬停根脉名区域，显示当前完整概率与下一阶解锁 |

## 画面

![初始画面（900×1600 竖屏寻道式主界面、国风动漫小猿妖、深青林间舞台、桃露次数与掉率签）](docs/screenshots/m0-01-initial.png)

![砍树后：年轮推进、器格点亮、最近所得](docs/screenshots/m0-02-after-chops.png)

![道品新录演出](docs/screenshots/m0-03-reveal.png)

![养根晋阶：萌蘖，可出凡～灵](docs/screenshots/m0-04-root-growth.png)

![六阶擎天：华盖渐成，已悟「回环」「凝髓」](docs/screenshots/m0-05-root-six.png)

![九阶合道：金实满冠，天成年轮技点亮](docs/screenshots/m0-06-root-nine.png)

![器匣：遗物详情、器纹与淬炼](docs/screenshots/m0-08-gear-detail.png)

![详细属性：基础四维与六项战斗属性](docs/screenshots/m0-09-character-panel.png)

![祟试：自动战斗与首胜结算](docs/screenshots/m0-10-trial.png)

![掉落选择：新遗物对比面板，可选择分解或替换](docs/screenshots/m0-11-drop-choice.png)

![桃露面板：砍树次数、自然回气、每日晨露、灵髓兑换与首通 / 养根获取途径](docs/screenshots/m0-12-charge-panel.png)

![今日日课：挥斧、择器、精进、试炼四项完成态，手动领取桃露与灵髓](docs/screenshots/m0-13-daily-panel.png)

![渡劫演出：雷光落下，「破」印亮起，进入筑基 / 道基初成](docs/screenshots/m0-14-breakthrough.png)

![祟途三签：择一吉签后再进下一层，吉签在本次祟途可叠加](docs/screenshots/m0-15-trial-boons.png)

![藏器匣与换装预设：三套预设、旧器列表与换装 / 分解操作](docs/screenshots/m0-16-stash.png)

![镇祟王终局战：第 10 层半血进入狂祟阶段，敌方头像变红、攻击同步提升，战报记录祟爆重击](docs/screenshots/m0-17-boss.png)

![通关十层后：主界面称号变为金色「镇祟真人」、头像带镇祟金框、祟试快捷格从圆满变为「无尽」](docs/screenshots/m0-18-victory.png)

![首次打开自动弹出的修行手札：四步路线与针对空白新档的「现在可以做什么」](docs/screenshots/m0-19-guide.png)

![应用内检查更新：远端构建更新时出现金色更新胶囊，点击即带版本参数重载最新版](docs/screenshots/m0-20-update.png)

![手机竖屏主界面（390×844）：铺满全屏、可读字号与 4×3 器格，底部大斧与导航不再缩成小人国](docs/screenshots/m0-21-mobile.png)

![手机日课面板（390×844）：单列可滚动，说明换行完整显示](docs/screenshots/m0-22-mobile-daily.png)

![行记目标：21 条永久阶段目标、六组主题、进度条与手动领取奖励](docs/screenshots/m0-23-journey.png)

![手机行记面板（390×844）：单列可滚动，领取「第一斧」后提示桃露 +1 · 灵髓 +8](docs/screenshots/m0-24-mobile-journey.png)

![全部 21 条行记领取完毕：汇总 21 / 21，所有目标已领](docs/screenshots/m0-25-journey-all-claimed.png)

![行记圆满主屏：称号变为「建木行者」，头像点亮青金叶环行者头像框](docs/screenshots/m0-26-journey-title.png)

![无尽祟途第 11 层：顶部显示狂祟词缀（敌方攻击 +15%）、最高纪录与新界首胜奖励](docs/screenshots/m0-27-endless.png)

![无尽第 11 层新界首胜：新界已越、灵髓 +6,136、最高 11 层，可择签往下一层或止步](docs/screenshots/m0-28-endless-victory.png)

![无尽第 16 层：每五层轮换的坚壁词缀生效，本趟叠加的五张破锋签在战斗顶部显示](docs/screenshots/m0-29-endless-bulwark.png)

![无尽止步后的主屏：祟试快捷格显示无尽，悬停提示已清净并可挑战无尽祟途](docs/screenshots/m0-30-endless-record.png)

![无尽弱器装败北：祟途止于第 16 层，最高 16 层纪录保留，可点「再入祟途」从五层碑重来](docs/screenshots/m0-31-endless-defeat.png)

![结丹境自动弹出的境界法相面板：青木道、赤霄道、玄月道三张道途卡，写清每阶被动、开局吉签与四阶形象](docs/screenshots/m0-32-evolution-panel.png)

![青木道·青芽初萌（结丹境初相）：新芽枝角、青叶短衣、青玉小斧的整身新模型，头像换成木印](docs/screenshots/m0-33-hero-verdant-stage1.png)

![青木道·长生道果（真仙极境）：金绿神袍、金叶神环与巨大金叶双翼的建木神君整身新模型](docs/screenshots/m0-34-hero-verdant.png)

![赤霄道·大日道果（真仙极境）：大日神环、金焰神甲、赤焰双翼与流火长兵的赤霄火神整身新模型，头像换成焰印](docs/screenshots/m0-35-hero-crimson.png)

![玄月道·归月道果（真仙极境）：满月星河、银蓝神袍、星羽双翼与法杖的玄月星神整身新模型，头像换成月印](docs/screenshots/m0-36-hero-lunar.png)

![手机法相面板（390×844）：单列可滚，三张道途卡与转修按钮完整可点](docs/screenshots/m0-37-mobile-evolution.png)

![异闻录·法相图录：三途四阶十二张整身模型卡，已点亮可点开大图，未现显示剪影，集齐后领取分卷奖励](docs/screenshots/m0-38-codex-evolution.png)

![异闻录·祟影异闻：十道塔中旧影、四种祟厄、四座无尽碑共十八条，记录原创短异闻与出处](docs/screenshots/m0-39-codex-shadow.png)

![异闻录·遗物图录：十二器位 × 四器纹共四十八格，记录最高见过品质](docs/screenshots/m0-40-codex-relic.png)

![法相图录整身大图：玄月道·归月道果（真仙极境），显示当前被动与每趟祟试开局吉签](docs/screenshots/m0-41-codex-lightbox.png)

![手机端异闻录（390×844）：行记/异闻录双页签、三卷分卷与两列法相卡片，不横向溢出](docs/screenshots/m0-42-mobile-codex.png)

![战前择策：三张战策卡（破军·裂空斩 / 回春·青囊诀 / 镇岳·镇岳印），显示敌方情报、默认选中破军、暂退与入阵开战](docs/screenshots/m0-43-trial-prep.png)

![战中战策条与回春·青囊诀实战：青囊诀触发回复 36 点气血，绿色飘字、战技日志与已触发次数同步](docs/screenshots/m0-44-trial-skill-battle.png)

![镇岳战策在第 6 层触发镇岳印：首次致命伤被挡下并回复气血，结算条保留镇岳印触发次数](docs/screenshots/m0-45-trial-aegis.png)

![手机战前择策（390×844）：三张战策卡单列、暂退/入阵开战按钮都在视口内，不横向溢出](docs/screenshots/m0-46-mobile-trial-prep.png)

![启动页：脚本尚未加载完成时立即显示金印「录」、建木录、正在唤醒建木与载入进度条，场景就绪后自动淡出](docs/screenshots/m0-47-boot-splash.png)

> 以上截图由自动验收脚本截取；画面里的高额道行与灵髓是测试注入值，用来看 UI、树形、器纹与数值，不是正常开局。旧版横屏总览图 `m0-07-root-stages.jpg` 已随改版删除。

## 根脉、树形与年轮技（M0+ 本轮新增）

根脉 1–9 阶：**枯根 → 萌蘖 → 抽枝 → 展叶 → 华盖 → 擎天 → 通神 → 归真 → 合道**。

- 初始 1 阶「枯根」只能出凡品；升到 2 阶「萌蘖」后为凡 85% / 灵 15%，之后每阶解锁下一档品质并继续把权重往高品质倾斜。
- 满阶 9 阶「合道」：凡 9 / 灵 13 / 玄 17 / 地 18 / 天 17 / 仙 13 / 神 8 / 圣 4 / 道 1。
- 升阶消耗（灵髓）：8 / 25 / 80 / 250 / 700 / 1800 / 4500 / 10000。
- 根脉块实时显示当前阶、可出范围、下一阶解锁内容与花费；完整数值与概率表见 [PROGRESSION.md](docs/PROGRESSION.md) 4.4。
- 存档键为 `jianmu-save-v6`；`jianmu-save-v5`、`jianmu-save-v4`、`jianmu-save-v3`、`jianmu-save-v2` 与更早的 `jianmu-m0-save-v1` 都会自动迁移并保留装备、根脉阶位、灵髓、器阶/器纹/属性、护纹锁定与祟试层数（详见下方「存档 v6」）。曾短暂存在的木灵版本 `jianmu-save-v7` 也会在首次加载时把非木灵进度迁回 v6，再删除该键。

### 九阶树形

根脉升阶时，建木真的会「长」起来：新树自下而上从旧树中长出，旧树随即淡出；同时伴随树冠落叶、星屑、摄影机轻震与暖光闪。九阶各不相同：

> 树体按反馈略收小到原来的约 93%，树干底宽从 322 收到 270（顶部 142→126），板根与主枝相应略细；年轮环仍与树干上的刻印准确对齐。

| 阶 | 根名 | 建木的变化 |
|---:|---|---|
| 1 | 枯根 | 枝层最浅、只有零星赭色旧叶；主干上一处嫩芽 |
| 2 | 萌蘖 | 新绿抽芽、叶色转青、嫩芽增多 |
| 3 | 抽枝 | 长出第二层枝，树冠开始打开 |
| 4 | 展叶 | 侧枝展开、前后两层绿叶渐满 |
| 5 | 华盖 | 树冠趋于完整，初开灵花 |
| 6 | 擎天 | 树体更高、枝冠更满，灵花更多 |
| 7 | 通神 | 叶色调亮，树冠结出灵实，树后有淡淡柔光 |
| 8 | 归真 | 灵实、灵花与暖光继续增加 |
| 9 | 合道 | 满冠灵实与金花，树冠外浮现金环 |

### 年轮技

| 阶 | 技能 | 效果 |
|---:|---|---|
| 3 抽枝 | 回环 | 每次掉宝后仍保留 1 点年轮；下一刀起点更高，之后更容易掉宝 |
| 6 擎天 | 凝髓 | 每次掉宝额外获得 2 点灵髓（换装、分解都有效）；场景会飘「凝髓 · 灵髓 +2」，日志也会同步显示 |
| 9 合道 | 天成 | 手动叩击的暴击概率从 18% 提升到 24%，暴击一次从 +2 年轮提升为 +3 年轮 |

三个年轮技互相叠加；根脉块第三行显示「年轮技 1/3 · 回环」「2/3 · 凝髓」「3/3 · 天成」。树形、年轮技和存档都按 `rootLevel` 自动恢复，不需要清档。

## 寻道式竖屏主界面（900×1600）

- **顶部栏**：左上圆形「猿」字头像 + `灵猿小妖 · 无名` + 宝地小字；右上是一枚描金长圆「道行 12 道」；其下四枚资源胶囊/按钮显示桃露（砍树次数）、灵髓、已叩、已得；点最前的「桃 15/30 ＋」打开桃露面板。下方是一条「传闻」滚动条。头像是原创绘制的「猿」字印形，不是任何原版头像。
- **深青墨林主舞台**：月轮、淡金月晕、三层青黛远山、雾气、树影、飞鸟、金色与青色灵屑；建木居中偏左，国风动漫小猿妖站在树右举斧。竖屏、深青底色、月轮与顶光都参考《寻道大千》主界面的水墨小妖气质，但树、人物、背景和构图均为原创绘制。
- **境界与年轮**：树根处大字 `一阶 · 枯根`（九阶 `九阶 · 合道`）；下方是四段年轮槽 + `0/4` 计数 + 金色小签 `掉率 14%`（下一刀的保底掉率）；右端是「灵髓 8」和金色 **养根** 按钮（对应寻道的渡劫钮位置）；四维横排（攻击 / 生命 / 防御 / 敏捷）是按钮，点它打开详细属性；最下一行显示年轮技。
- **十二器与最近所得**：左侧 4 列 × 3 行器格（空格显示器位字形与「未得」，已得显示品质色大字形 + 两字前缀 + 右上 `+N` / 左上护纹「护」章）；右侧是一张竖列的「最近所得」卡，记录最近四次掉落的品质、名号与灵髓/道行变化（代替寻道的右侧系统格 + 聊天栏）。
- **底部导航**：中央是 190px 的圆形金色 **斧 / 砍树** 大按钮（粗墨「斧」字、会呼吸的光环、按下缩进；字下显示 `余 N 次` 或 `桃露不足`）；左两格是「自动」「音效」，右两格是「祟试」「属性」，都带方形墨印图标与状态小字。按钮上方是一行操作提示与很淡的「调试 F1」。
- **掉落对比面板**：砍出装备后从底部弹出（盖住十二器与底部导航上方），显示品质签、名称、道行增减、器位、四维对比箭头、战斗属性小签、器纹、当前器位与两个大按钮「分解 灵髓 +N」「替换 入藏替旧」。已护纹的器位替换按钮禁用并显示「已护纹锁定」。

## 随机掉率与桃露（2026-12-21）

### 随机掉率：年轮是机缘，不是四刀保底

- 旧版 `每 4 点年轮必掉一件` 已从正式玩法移除；正式掉落改为**每一刀先积累年轮、再独立掷一次掉宝概率**。暴击与连击会额外积累年轮；年轮到 4 点封顶，但 4 点并不保证掉落，只是把这一刀的概率提到最高。
- 公式：`掉宝概率 = min(100%, 6% + 当前年轮 × 7.5%)`；常规一刀后 1 / 2 / 3 / 4 点对应 **13.5% / 21% / 28.5% / 36%**。掉落之后年轮归零；三阶「回环」保留 1 点，之后器纹「回响」还能按当前装备概率再留 1 点（最多 4 点）。没掉时年轮保持并继续累积，所以可能第一刀就掉，也可能满 4 点后连空多刀。
- 年轮条旁 `#ring-chance` 显示**下一刀至少积累 1 点后的保底掉率**（四舍五入到整数百分比）；悬停整条 `#ring-row` 可看完整公式、封顶与「并非必掉」的说明。平均间隔仍接近旧版，但间隔不再固定，前后差异会明显拉开。
- 年轮技语义同步更新：`回环`=每次掉宝后保留 1 点年轮；`凝髓`=每次掉宝额外 +2 灵髓；`天成`=手动暴击率 +6%、暴击多 +1 年轮。器纹「回响」改为“掉宝后，按概率多留 1 点年轮”；其余倍率与上限不变。

### 桃露：砍树次数有限，但能通过游戏内各种途径获得

| 项目 | 规则 |
|---|---|
| 初始与上限 | 新档 15 次，旧存档首次读到本版时补满 30 次；最多存 30 次 |
| 每次消耗 | 点树 / 空格 / 大斧 / 自动砍树每次消耗 1 次；桃露为 0 时手动砍树被拦下并提示，自动砍树计时停止，回气后若仍开着自动会继续 |
| 自然回气 | 每 **3 分钟**自动 +1，离线时间也算；满 30 次后暂停计时。面板里显示 `下一滴桃露 mm:ss 后` 与进度条 |
| 今日晨露 | 每天可领一次 **+10**（按本地日历日判断）；顶部桃露胶囊 →「桃露」面板里点「领取」。接近上限时只补到 30，按钮会把实际可领数量折算显示 |
| 镇祟塔首通 | 每层第一次胜利除灵髓外，额外 **+3** 次（结果结算里显示「砍树次数 +3」；到上限时为 0） |
| 建木养根 | 每晋一阶额外 **+3** 次（器局提示「养根晋阶 · 砍树次数 +3」；到上限时为 0） |
| 打坐凝露 | 用灵髓换：**24 灵髓 → 3 次**；只在灵髓足够且剩余容量 ≥3 时可点，不涉及任何现实货币 |

桃露面板的 `#charge-panel-count / #charge-panel-timer / #charge-regen-fill / #daily-dew-btn / #buy-charge-btn / #charge-tower-count` 展示余量、回气、晨露、灵髓兑换与已通层数；`Esc`、右上 ×、点暗色背景关闭。顶部胶囊的 `#chop-charges`、大斧下的 `.chop-hint` 与按钮空态 `is-empty` 实时反映余量。截图见 `m0-12-charge-panel.png`。

存档仍使用 `jianmu-save-v6`（`version: 6`）：`GameState` 新增 `chopCharges / chopChargeAt / dailyDewDate` 三个附加字段；旧 v1–v6 与木灵 v7 撤回迁移缺这些字段时补 30 次、记账时间取当时时间、晨露默认未领，既有装备/根脉/器纹/祟试进度不变。

自动化说明：`scripts/smoke.mjs` 的旧长流程默认打开三个**测试专用辅助**——`setAutoResolveDropChoice(true)`、`setLegacyDropTiming(true)`（沿用旧四次固定掉落，不改写正常状态）、`setUnlimitedChopCharges(true)`（不扣桃露）；新专用用例会临时全部关闭（`autoResolve` 保持打开以便自动处理候选）后验证：4 连空随机值 0.99 时年轮 4 点仍不掉；随后随机值 0.35 命中 36% 才掉且年轮归零/回环保留；8→3 的桃露扣减；桃露清零后点击不砍并提示；3 分钟回气 tick；晨露 +10、24 灵髓 → +3 次；养根 +3；祟试首通 +3。

## 每日修行与砍树出手感（2026-12-21）

### 今日日课

顶部 `.daily-bar#daily-btn`（原“传闻”位置）显示 `修行` 金签、今日完成进度与 `已领 x/4` 计数；点开 `#daily-panel` 的「今日日课」面板：

| 日课 | 今日目标 | 奖励 | 计数触发 |
|---|---|---|---:|
| 挥斧 | 砍树 5 次 | 桃露 +2 · 灵髓 +8 | 每次有效砍树（手动/自动；桃露不足被拦下不算） |
| 择器 | 替换或分解 2 件遗物 | 桃露 +1 · 灵髓 +15 | 每次实际结算的掉落：替换、分解或自动验收路径都算；调试强制掉落不算 |
| 精进 | 淬炼、洗炼或定向重铸 1 次 | 桃露 +1 · 灵髓 +20 | 任一成功操作的次数，不区分三者 |
| 试炼 | 在祟试中获胜 1 次 | 桃露 +3 · 灵髓 +20 | 任意祟试楼层胜利（不要求首通） |

- 每项完成后必须点自己的「领取」；领取后按钮禁用并变为「已领」，行变暗；未完成显示「未完成」不可点。四项合计每天 7 次桃露、63 灵髓。桃露到 30 上限时只发放剩余空间并如实提示；不会因此挡掉灵髓奖励。
- 只有真实游戏动作会推进度：`chop` 成功后 `dailyChops+1`；实际结算掉的掉落（自动路径或 `onDropChoice`）使 `dailyLootActions+1`；成功淬炼/洗炼/重铸使 `dailyUpgrades+1`；祟试胜利使 `dailyTrialWins+1`。`forceDrop`、调试 `debug*` 本身不计入日课。
- 日课按本地日历日（`localDateKey()`）重置：`dailyDate / dailyChops / dailyLootActions / dailyUpgrades / dailyTrialWins / dailyClaimedMask` 存在 `GameState`，仍写入 `jianmu-save-v6`。`ensureDailyReset(state, now)` 在控制器构造、每次 `chop`、结算、强化、开祟试及每秒 tick 检查；跨日自动清零计数与领取掩码（bit i = 第 i 项已领）。旧存档没有这些字段时默认今天、全 0。
- 领取由 `ui:claim-daily-task`（taskId）→ `onClaimDailyTask` 校验：任务存在、完成、未领、当前没有待选掉落/祟试/新录遮挡；然后置位、发桃露（截到 30）与灵髓、存档并发 `stateSync('charges')` 与 `toast`。顶部修行条、`daily-summary / daily-badge` 与面板 `daily-progress`、`.daily-task`、`.daily-claim[data-task]` 均由 HUD `updateDailyBar / renderDailyPanel` 从状态重绘。`Esc`、×、点暗色背景关闭面板；面板打开时 Space 不触发砍树。

### 砍树出手感

- `ChopResult` 新增 `dropChance`（本刀命中概率，0–1；`legacyDropTiming` 测试辅助或 `debug` 强制掉落为 0，不参与飘字）与 `dropRollHit`（本刀是否掷中；待选掉落的初始结果 `drop` 为 null 但该值为 true）。
- 手动砍树且正式随机时，`ChopScene.playChopAnimation` 会叠一记 **手绘感斧光弧**（`playSlashArc`，Graphics 半透明月牙弧 + 一条亮芯线，从右上扫到左下，260–300ms 淡出）；斧光仅表现、不影响命中结果。
- 未命中时在年轮环上方飘「机缘未至 · 掉率 N%」（20–23px，满 4 点用亮金）；命中时飘「机缘已至 · 掉宝」并接原有品质色光柱、光团、星屑与掉落选择/新录。暴击与连击仍有各自飘字，自动砍树为免刷屏只播特效不飘“未中”文字。斧光与飘字由 `ChopScene` 的 `handleChopResult / playSlashArc` 表现；正式截图见 `m0-01-initial.png` 等。

## 境界与渡劫（首版，2026-12-21）

界面位置是在树根境界大字与年轮 / 养根行之间的一条 28px 紧凑横栏：`境界` → 当前境界名 → 修为进度条 → `修为 / 所需` → 金色「渡劫」按钮。修为未满时按钮灰显；满后整条亮起、按钮泛金光；最终境界显示「已证真仙 / 道法圆满」。悬停横栏可看当前加成、下一境奖励与修为来源。

- **修为来源**：每次有效砍树（已过桃露检查）+1；每次实际结算的掉落（替换、分解或自动验收路径）+(2 + 品质档位)（凡品 2、道品 10）；每次祟试胜利 +(6 + 层数 × 2)（第 1 层 8、第 9 层 24）。修为封顶在当前境界门槛；满后需点「渡劫」，不会自动突破。
- **渡劫**：修为满时点击按钮；首版**必定成功、不消耗桃露或灵髓**。进入下一境界后修为归零，获得该境累计基础四维与道行加成，一次性灵髓与桃露馈赠；并触发「雷劫已渡 · 破境重生」演出（HUD 雷光、破印与境界大字 + 场景金光、树震、星屑）。`#breakthrough-overlay` 播放约 1.9 秒后自动收起。
- **与根脉独立**：`rootLevel`（建木根脉 1–9 阶）继续管树形 / 品质权重 / 年轮技；`realmLevel`（角色境界 0–8）管自身基础四维与道行。二者互不替代。
- **存档**：仍是 `jianmu-save-v6`（`version:6`），`GameState` 新增 `realmLevel / cultivation`；旧档默认引气、修为 0；修为按当前境界门槛截断。境界变化会通过 `characterAttributes(equipped,tempers,realmLevel)`、`totalPower(equipped,tempers,realmLevel)` 与 `playerTrialUnit(...,realmLevel)` 进入主界面四维、道行、掉落对比与祟试战斗。

| 境界 | 从本境渡劫所需修为 | 进入本境后的累计基础加成（攻 / 生 / 防 / 敏 / 道行） | 渡劫馈赠（灵髓 / 桃露） |
|---|---:|---|---:|
| 引气 | 30 | 0 / 0 / 0 / 0 / 0（起始） | — |
| 筑基 | 90 | +4 / +40 / +2 / +2 / +24 | +20 / +3 |
| 结丹 | 220 | +10 / +100 / +5 / +5 / +64 | +35 / +3 |
| 元婴 | 480 | +19 / +190 / +9 / +9 / +124 | +60 / +3 |
| 化神 | 900 | +31 / +320 / +15 / +14 / +214 | +100 / +3 |
| 炼虚 | 1600 | +47 / +500 / +23 / +20 / +339 | +150 / +3 |
| 合体 | 2800 | +67 / +740 / +33 / +28 / +504 | +220 / +3 |
| 大乘 | 4800 | +93 / +1060 / +46 / +38 / +724 | +320 / +3 |
| 真仙 | —（已圆满） | +133 / +1560 / +64 / +53 / +1044 | +500 / +5 |

## 器纹流派深化（2026-12-21）

同一器纹在已装备十二器里达到 3 / 6 / 9 件时，原有共鸣数值（暴击率 / 分解灵髓 / 回响概率 / 自动速度）照旧，再叠一条**行为流派**：

| 器纹 · 流派 | 3 件 | 6 件 | 9 件 | 行为 |
|---|---|---|---|---|
| 灵心 · 破势 | 暴击额外 +1 年轮 | +1 | +2 | 手动暴击那一刀的年轮更多，继续放大后续掉宝概率 |
| 回响 · 连流 | 连击额外 +1 年轮 | +1 | +2 | 连击成功时在“基础 +1、连击 +1”之外再多落年轮 |
| 凝髓 · 积微 | 每次掉宝额外 +1 灵髓 | +2 | +3 | 与根脉凝髓、分解返还叠加；`schoolEssenceGain` 独立记录 |
| 通明 · 回流 | 自动砍树返还桃露 10% | 20% | 30% | 源为自动砍树且非测试无限模式时，每刀有一次返 1 次的概率 |

- 数据在 `rules.ts`：`RUNE_SCHOOL_NAMES / RUNE_SCHOOL_VALUES / runeSchoolValue / runeSchoolEffectSummary`；`EquipmentEffects` 新增 `critExtraRing / comboExtraRing / essenceOnDropBonus / autoChargeRefundChance`，由 `equipmentEffects(equipped)` 依当前件数一次算出。`ChopResult` 新增 `schoolEssenceGain`（积微）、`chargeRefunded`（回流），`PendingDrop` 同步保存；飘字分别为「积微 · 灵髓 +N」「回流 · 桃露返还」，相同位置相同文案的飘字会合并（`ChopScene.activeFloats` 替换旧字，不再叠成一片）。
- **掉落对比面板**：`#drop-choice-rune` 仍显示本件器纹原始效果；其下新增 `#drop-choice-school`，按“替换后”的器纹件数计算并预告：点亮新流派（`.is-up` 亮金）或失去旧流派；没有变化时显示本件已有流派或下一档差几件。例：当前 2 件灵心，新遗物是第 3 件 →「点亮『灵心·破势』：暴击时额外得 1 点年轮」。
- **属性面板共鸣格**：`renderResonance` 在每一项 `.resonance-item` 原有效果下追加 `.resonance-school` 行，显示已激活流派或“再 N 件悟某流派”。原有 `.resonance-count` 与 `.resonance-effect` 保留。
- 自动验收：强制各 3 件并实际触发：灵心暴击（随机 `[0.01,0.99,0.99]`）→ 年轮 3；回响连击（临时拉高连击、`[0.99,0.01,0.99]`）→ 年轮 3；凝髓真实掉凡品 → 从 `chop-result` 读到 `schoolEssenceGain=1`；通明自动一斧（首掷 0 必返）→ `chargeRefunded=true`、桃露 10→10。另直接广播 `drop-choice` 预览 2 件灵心 + 第 3 件候选 → `#drop-choice-school` 含「点亮『灵心·破势』」，说明流派预览与 UI 接入。

## 祟途三签（祟试层间三选一）

- 首通获胜且还有下一层时，结果区的 `#trial-next` 变为「择签 · 下一层」；点击不再直接开下一层，而是弹出 `#trial-boon-overlay`（深棕金边内嵌遮罩，含三张 `button.trial-boon-option[data-boon]`）。选一张后即带着本次新签直接开始下一层；原「跳过演出 / 下一层 / 退下」键盘与点击逻辑保留。
- 三张吉签定义在 `TRIAL_BOONS`（`TrialBoonId = 'edge' | 'guard' | 'wind'`）：
  - **破锋签** `edge`：攻击 +12% · 暴击 +6%
  - **镇岳签** `guard`：生命 +18% · 防御 +15% · 反击 +6%
  - **流云签** `wind`：敏捷 +15% · 连击 +8% · 吸血 +5%
- 同一趟祟途可多次选择、同名叠加：`applyTrialBoons(playerTrialUnit, boonIds)` 汇总后一次性乘基础四维、加上战斗概率并封顶。吉签只存在控制器内存 `trialBoons`（不属于存档）；`onTrialClosed`（关闭 / 退下 / 重试都会发出）与 `onReset` 清空，刷新页面也自然清空。`onChooseTrialBoon` 只在上一场确实首通且还有下一层时接受，随后 `trialActive=false → startTrialNow()` 继续，不需要先关闭祟试。
- `TrialStartedPayload.boons` 带当前吉签列表；`#trial-boons` 在面板顶部以 `.trial-boon-chip` 显示已选吉签与叠加次数（如「锋 破锋签 ×2」）。`onTrialStarted` 隐藏择签遮罩并重绘吉签条；`closeTrialPanel` 也隐藏遮罩。自动验收：第一层后 `#trial-next` → 三张 `[data-boon]` 可见，截图 `m0-15-trial-boons.png`；选破锋后进第二层，玩家攻击 985→1103 且 `#trial-boons` 含「破锋签」；第二层后再择镇岳进第三层，吉签条含「镇岳签」，战斗可正常完整播放。

## 便捷操作（QoL）

- **连砍五斧**：桃露面板 `#charge-panel` 的「便捷连砍」区新增 `button#multi-chop-btn`，文案按余量显示「连砍 5 次」（不足 5 时显示当前可用次数，0 次禁用；自动砍树开启时也禁用并显示「自动中」）。点击后发 `ui:multi-chop`，HUD 关闭桃露面板，控制器 `onMultiChop/continueMultiChop` 以 160ms 间隔至多砍 5 刀（实际不会超过余量 10 的上限）；每刀正常检查桃露、回气、掷骰、修为与流派。遇到 `pendingDrop`（需玩家选替换/分解）、新录、祟试或桃露不足时立即停下并作废剩余次数；`onStartTrial`、`onReset` 也会 `cancelMultiChop()`。
- **合并重复飘字**：`ChopScene.floatText` 用 `text|x|y` 作为 Map key；同位置同文案再次出现时杀掉旧 tween/销毁旧文本再创建新文本，自动砍树/连点时不再叠字；其他不同文案或位置仍并存。
- 没有加入“自动跳过明显更差遗物”的自动决策——保留“每次掉落都先看替换 / 分解”的核心取舍，只通过连砍与飘字减少重复操作负担。自动砍树仍按原节奏运行，关闭自动后可用连砍。

## 藏器匣与换装预设（2026-12-21）

- **旧器归匣**：`STASH_CAPACITY=24`；`GameState` 新增 `stash: Item[]`、`gearPresets: (GearPresetSnapshot | null)[]`（三项，`GEAR_PRESET_COUNT=3`，名字甲 / 乙 / 丙）。条目 `GearPresetSnapshot = { equipped: (Item | null)[]; tempers: number[] }`。仍 `version:6`、`jianmu-save-v6`；`parseSave` 为旧档补 `stash:[]`、`gearPresets:[null,null,null]`，并逐项校验 / 截断存档里的藏器与预设。
- **替换结算**：`stashOldItem(item, essenceBonus)` 在替换旧器时：藏器匣未满则把旧器 `push` 入匣（`stashLength+1`）；仓已满则旧器折算灵髓入账（`Math.max(1, Math.round(Math.max(1, Math.round(power×0.12)) × (1+essenceBonus)))`），不会丢失装备去向。自动验收 `resolveDrop`、真实待选 `onDropChoice` 的 `equip` 分支都调用；`DropChoicePayload` 新增 `stashCount / willStashOld / overflowEssence`，对比面板 `#drop-choice-stash` 显示「旧器归匣 · 替换后旧器自动收入藏器匣（n / 24）」或「藏器匣已满 · 替换时旧器自动分解，灵髓 +N」；空器位 / 护纹锁定另有说明。旧器若被替换下来的溢出灵髓计入 `ChopResult.essenceGain`，`appendLog` 在非 duplicate 结果下显示总灵髓收益。
- **藏器 UI**：`index.html` 十二器标题右侧新增 `button#stash-btn`（`藏器匣 b#stash-count / span#stash-cap`），主界面 `applyState` 更新 `#stash-count`；`#stash-panel` 模态（z-index 50，`.stash-card` 最大高度自适应、可滚动）：头部「藏 / 藏器匣」、说明、`#preset-list` 三张 `.preset-card[data-preset]`、`#stash-list` 六列 `.stash-item[data-stash-index]`、`#stash-empty`、`.stash-detail`（`#stash-detail-text`、`#stash-dismantle-btn`、`#stash-equip-btn`）。选中的藏器金边高亮；详情显示品质、名称、器位、有效道行、器纹、当前器位与锁定。`renderStashPanel` 随 `applyState` 刷新（当面板打开），`openStashPanel` 关闭其他面板，Esc / × / 点击暗色背景关；`onKeyDown`、`main.ts` 的 Space 守卫都包含 `#stash-panel`，`onDropChoice` 与 reset 也会关闭它。`onStateSync('settings')` 由控制器在每次藏器 / 预设操作后广播。
- **匣内操作**：`ui:stash-equip`（index）→ `onStashEquip`：当前槽位无器 → 直接收入并移除藏器项；有器且未护纹 → 与当前器装交换（藏器项换为旧器，容量不变）；当前器有护纹 → 拒绝并按钮显示「护纹锁定」。`ui:stash-dismantle` → `onStashDismantle`：按当前凝髓加成分解一件，灵髓入账并从匣中移除。二者 guard reveal / trial / pendingDrop。
- **换装预设**：`ui:save-gear-preset` → `onSaveGearPreset(index)` 把 `equipped` 深拷贝与 `tempers` 拷贝存入该预设（不改变当前器装）；`ui:apply-gear-preset` → `onApplyGearPreset(index)` 把当前整套 `equipped/tempers` 与预设的整套**互换**（当前器装进入该预设格，预设器装穿在身上），不会丢装备，可再次点穿戴换回。预设卡片显示件数 / 道行（按当前 `realmLevel` 计算）/ 器阶合计；空预设只有「存入当前」，已存预设显示「穿戴」与「覆盖」。`openStashPanel` 的 presetList 事件委托发上述事件。
- 自动验收（在多连砍之后、迁移 contexts 之前）：清空 stash/presets，取一个已装备器位构造强器（power +500、品质 +1），`resolveDrop` → outcome better、stash[0]=旧 id、equipped=新 id；打开 `#stash-btn` → `#stash-capacity=1 / 24`、3 张 preset 卡、1 个 `.stash-item`；点击选中 → 详情含当前器位对比；点 `#stash-equip-btn` → 与当前器装交换且 stash 仍 1 件、面板保持打开。点预设甲的「存入」→ `gearPresets[0]` 存在且首件 id = 原旧器 id，截图 `m0-16-stash.png`；修改当前器装 power +777 再点「穿戴」→ active 恢复为预设快照、预设格存着被换下来的修改版。点击藏器并 `#stash-dismantle-btn` → stash 清空、灵髓增加、显示空提示；Esc 关闭。summary `stashTest {replaceOutcome:'better', stashAfterReplace:1, stashAfterSwap:1, presetSaved:true, presetSwapped:true, dismantledStash:0}`。

﻿## 终章：第 10 层镇祟王与镇祟真人（2026-12-21）

- `TRIAL_FLOORS` 扩至 10 层，第 10 层 `镇祟王`（glyph 王 / color #D88A62 / hp 48000 / attack 2300 / defense 1350 / agility 580 / combo .35 / crit .16 / stun .15 / lifesteal .12 / counter .18 / dodge .08；首通 reward 5200）。`TrialFloorDef.boss?: TrialBossDef`：`{ name, enrageAt:.5, enrageAttackMultiplier:1.3, enrageLifestealBonus:.1, heavyEvery:3, heavyMultiplier:1.5, enrageText }`。
- `simulateTrial(player, enemy, rand, boss?)` 新增可选第 4 参（旧调用与其他层不受影响）：每三次敌方出手前的主动攻击标记为「祟爆！」并乘 `heavyMultiplier`；当 `enemyHp <= enemyMaxHp×enrageAt` 且双方仍存活时触发一次 `phase` 事件，敌方本场 `attack × enrageAttackMultiplier`、`lifesteal + enrageLifestealBonus`（上限 0.8）；phase 事件的 `damage` 字段此时暂存狂祟后的攻击面板数值。`TrialEventKind` 新增 `'phase'`；`controller.startTrialNow` 调 `simulateTrial(..., floor.boss)`。
- HUD：`renderTrialUnit` 重置时同时清 `is-enraged`；`renderTrialEvent` 的 `phase` 分支给敌方区加持久 `is-enraged`（红棕头像 / 金边红晕 / 名字变橙）、飘「狂祟」大字、同步 `#trial-enemy-atk` 为狂祟后攻击、写入战报并播重击音，血量不变；普通与重击文案、血条照常。终章胜利结果标题改为「镇祟塔圆满」、tip「十层皆净，镇祟塔圆满。可收下奖励。」且没有下一层按钮。静态与动态层数文案全部从 9 层更新为 10 层。
- 称号与头像框：`applyState` 当 `state.towerCleared >= TRIAL_FLOORS.length` → `#honor-title` 文案「镇祟真人」+ `.is-honor` 金渐变；`.hud-avatar.is-zhensu` 金色外环 / 光晕 / 暖金底；`#trial-tile-state` 显示「圆满」，`#trial-btn.title` 显示已清净。无新存档字段：`towerCleared` 已存到 10。`#charge-tower-count` 面板分母 10。
- 自动验收 `bossTest`（在藏器匣之后、迁移前）：用临时合成的「镇祟试炼 · 斩祟斧」（测试存档只到中段练度，非真实终局满装；仅替换主页面测试状态，迁移用独立 context）在境界 8 下开始第 10 层，固定随机 0.5。`trial-started` payload 断言 `floorNumber=10`、敌人名镇祟王、`victory=true`（24 回合）、事件里 `phase` 恰一次且含「狂祟」、至少一次文本以「祟爆！」开头（实际 7 次）、`firstClear=true`、`reward=5200`、`hasNextFloor=false`、`towerCleared=10`、灵髓 +5200、桃露 +3；`#honor-title=镇祟真人`、`is-honor`、`.hud-avatar.is-zhensu`、`#trial-tile-state=圆满`。等 `#trial-enemy-side.is-enraged` 后截 `m0-17-boss.png`；跳过后验证结果标题「镇祟塔圆满」、奖励「灵髓 +5,200」、tip 含十层皆净、`#trial-next` 隐藏；关闭后截 `m0-18-victory.png`。summary `bossTest {victory:true, rounds:24, phaseEvents:1, heavyEvents:7, towerCleared:10, reward:5200}`；screenshots 新增 `m0-17-boss.png`、`m0-18-victory.png`。

## 基础版打磨：新手手札与上下文提示（2026-12-21）

- **首次引导**：Hud 构造末尾 `maybeOpenGuideOnFirstRun()` 读取 `localStorage['jianmu-guide-seen-v1']`；不是 `'1'` 时自动打开 `#guide-panel`。这是非存档的浏览器偏好，解压后的 v6 存档不受影响。
- **手札面板**：`#guide-panel`（z-index 62，暗幕模糊）内 `.guide-card`（808px 深林金边大卡）：左上 56px 金印「札」+「修行手札」，引导句「叩木得器 → 择器归匣 → 养根渡劫 → 祟试验道」，2×2 四张 `.guide-step`：01 叩木得器（大斧 / 点树 / 空格、桃露自然回气、顶部「桃」、顶部「修行」日课），02 择器归匣（替换 / 分解、旧器进匣、预设、3/6/9 器纹流派），03 养根渡劫（灵髓用途、根脉、淬炼器纹、渡劫），04 祟试验道（十层、首通奖励、三签、终章镇祟王、称号金框）。底部 `#guide-advice` 为动态「现在可以做什么」：空白新档先教点大斧；掉落后催替换；有未领日课 / 修为满 / 桃露不足 / 匣中有旧器 / 未通关祟试分别给出下一步；其余给通用变强建议。`#guide-cta`「开始修行」、`#guide-close` ×、点击暗幕、Esc 关闭并写入已读标记；`onKeyDown` 与 `main.ts` Space 守卫包含 `#guide-panel`，手札打开时空格不会砍树。
- **上下文提示**：底部控制提示改为 `#coach-tip`（`.control-hint`），`applyState` 里 `updateCoachTip(state)` 优先顺序：空白新档「点大斧砍树」→ 有未穿遗物「在对比面板点替换」→ 未领日课 / 可渡劫 / 桃露用尽（`.is-attention` 亮金）→ 藏器匣有旧器「可换装或分解」→ 默认「点树 / 空格 / 大斧砍树」。底部右侧 `.bottom-meta-actions` 容纳常驻「手札」`#guide-btn` 与调试 F1 按钮；`openGuidePanel` 关闭其他模态，其他面板开启与掉宝面板、reset 关闭手札。CSS 末尾「基础版打磨：修行手札与上下文提示」段。
- 自动验收：`waitForGame` 首次返回 `guideAutoOpened=true` 并点击 `#guide-cta` 收起（后续迁移 context 共享这一助手）；专项打开 `#guide-btn` → 4 个 `.guide-step`、空白新档建议含「先点中间的大斧砍树」、截图 `m0-19-guide.png`；手札打开时按 Space 不砍树、CTA 关闭且 `localStorage` 写为 `'1'`。日课测试里未领奖励时 `#coach-tip` 含「今日日课有奖可领」；修为满时含「修为已满」；旧器入匣 1 件时含「藏器匣有 1 件旧器」。summary 新增 `guideTest {autoOpened:true, steps:4, coachTip:…}`、screenshots 新增 `m0-19-guide.png`。
- 键盘 / 动效 / 触控打磨：`main.ts` 的 Space 守卫改用完整的已打开面板 / 演出列表（drop-choice、reveal、trial-panel、character-panel、gear-detail、charge-panel、daily-panel、stash-panel、guide-panel、breakthrough-overlay、debug-panel），并且当焦点位于 button / a / summary / input / select / textarea / `[role="button"]` 等交互控件时不劫持空格；Hud 各 `close*` 调 `releaseFocus()` 清除隐藏控件残留焦点，避免空格重新激活刚关闭面板的入口按钮。CSS 增加 `touch-action: manipulation`、透明 tap highlight 与 `:focus-visible` 金色 outline。`@media (prefers-reduced-motion: reduce)` 关闭修为条流光、渡劫按钮呼吸、遮罩/大卡入场、渡劫闪白与闪电；`ChopScene.reducedMotion` 跳过斧光、camera flash / shake（结算与飘字不变）。自动验收：`#attr-btn` 打开详细属性 → Space 不增 chops → Esc 关闭后焦点释放；`emulateMedia({reducedMotion:'reduce'})` 后打开手札 → `.guide-panel` 的 animationName 为 `none`。数值试玩与窄屏可读性仍待下一轮。

## 角色属性（参考《寻道大千》的属性结构，本轮新增）

每件遗物现在都带一组角色属性，并在主界面四维横条、详细属性面板和器匣中实时汇总。属性命名与分类参考《寻道大千》的公开资料（[全属性计算规则](https://www.9game.cn/xddq/10748492.html)、[属性答疑](https://news.17173.com/content/07172024/015106589.shtml)）；数值公式、掉落与命名均为本项目原创。

### 属性面板布局（主界面摘要 + 详细属性）

按《寻道大千》“主界面只做摘要、详细属性分组展开”的方式重排，避免把四维、六项战斗属性和资源计数挤成三行小字：

- **主界面四维条**：在年轮条下方的横向四格（攻击 / 生命 / 防御 / 敏捷），每格为小字标签 + 金色数字，格间细竖线。整条四维条可点击，底部导航的「属性」按钮也打开同一面板。顶部另有 `灵猿小妖 · 无名`、大号 `道行`、桃露次数与三枚资源胶囊（灵髓 / 已叩 / 已得）。
- **详细属性面板**（`#character-panel`）：深木色圆角卡片（720px），与器匣、新录共用同一种暗木 + 金线 + 宣纸白字的材质。顶部是“灵”字方印、`灵猿小妖 · 无名`、标题「详细属性」与右侧道行；正文左右两栏：
  - 左栏 **基础属性 · 四维**：攻击、生命、防御、敏捷；
  - 右栏 **战斗属性**：连击、暴击、击晕、闪避、吸血、反击（暴击行用亮金色强调）。
  - 每行是“小字形徽 + 属性名 + 右对齐数值”，行间用细线分隔；四维与战斗属性分开，不再与资源数字混排。
- **打开 / 关闭**：点击树根下的四维横条或底部「属性」按钮；点击暗色背景、右上 × 或按 `Esc` 关闭。点开器匣时会先收起属性面板；出现「新录」全屏演出、掉落选择或重置进度时也会自动收起，不挡主流程。
- 顶部四维卡显示的是四维摘要；六项战斗属性的数值仍在面板中实时刷新。`连击` / `暴击` 也接入叩木；六项与生命、攻击、防御、敏捷现在全部参与祟试。

### 基础四维

| 属性 | 含义（按《寻道大千》命名） | 当前状态 |
|---|---|---|
| 攻击 | 角色基础攻击力 | 角色底子 16 + 装备与器阶汇总；祟试中参与伤害公式 |
| 生命 | 角色最大生命 | 角色底子 150 + 装备；祟试中的气血上限 |
| 防御 | 降低受到的伤害 | 角色底子 5 + 装备；祟试减伤 `1000/(1000+防御)` |
| 敏捷 | 影响出手先后 | 角色底子 8 + 装备；祟试中高的一方先手 |

### 战斗属性

| 属性 | 每品质档基础值 | 全身上限 | 当前作用 |
|---|---:|---:|---|
| 连击 | 0.45% | 75% | 叩木时额外 +1 年轮；祟试中每回合命中后按概率再打一下 |
| 暴击 | 0.35% | 50% | 计入手动叩击的暴击概率；祟试中暴击 ×1.6 伤害 |
| 击晕 | 0.25% | 50% | 祟试：命中后概率使目标下一回合停手 |
| 闪避 | 0.30% | 50% | 祟试：概率让来袭攻击完全无效 |
| 吸血 | 0.30% | 50% | 祟试：按实际造成伤害的该比例回复自身气血 |
| 反击 | 0.30% | 50% | 祟试：被命中后概率立刻反打一下 |

- 基础四维：角色有 **攻击 16 / 生命 150 / 防御 5 / 敏捷 8** 的底子；每件遗物再按器位偏向把基础道行展开成 攻击 / 生命 / 防御 / 敏捷（武器偏攻击、甲袍偏生命防御、云履偏敏捷等），乘 0.90–1.10 的浮动；品质越高，原始道行越高，四维也越大。
- 战斗属性：每件新遗物随机带 **两项不同的** 战斗属性，数值 = `每档基础值 × 品质档位(1–9) × 0.85–1.15`；例如道品连击单件可在 3.4%–4.7% 左右。旧存档遗物按稳定哈希补齐，重读不变。
- 全身汇总：只算已装备十二器；器阶每 +1 级，该器位的四维与战斗属性也 ×1.05（四维取整、概率保留四位小数）；同名战斗属性相加后封顶。卸下或分解的遗物不再贡献属性。
- 道行现在仍 = 基础 12 + 各器位有效道行之和（有效道行含器阶加成）。属性独立于道行汇总；道行用于掉落对比与整体评价，不会因为某项属性额外改写道行。
- 暴击的器纹来源已从「会心」更名为 **器纹·灵心**（字形「心」）；原来的“会心”一词在界面与文档里统一改称“暴击”。

### 连击在叩木里的结算

1. 手动叩击先按总暴击率判定是否暴击（暴击基础 +2 年轮，九阶天成 +3）；自动叩木仍不暴击。
2. 再按 `连击` 概率判定一次：成功则本次额外 +1 年轮，并飘「连击 · 年轮 +1」。手动与自动都可以触发。
3. 年轮加完后封顶 4 点，再按 `dropChanceForRing(年轮)` 掷掉宝概率；连击/暴击会提高这一刀的机缘，但掉宝仍看随机。一次输入最多触发一次连击，不会连锁抽卡。
4. 旧的三阶「回环」、六阶「凝髓」、九阶「天成」、器纹「回响」与连击可以叠加；`已叩` 统计的是点击/自动输入次数，连击不额外计入。

> 生命、攻击、防御、敏捷、击晕、闪避、吸血、反击已经在「祟试」中全部生效；连击与暴击还额外影响叩木节奏。叩木与祟试共用同一份 `characterAttributes()` 与 `totalCritChance()`，所以换装、淬炼后的提升会同时反映到两边。

## 祟试：十层自动战斗

属性不再只是面板数字。底部导航的 **「祟试」** 进入镇祟塔的十层试炼：墨笔小猿妖对上一名祟物，按《寻道大千》的自动战斗节奏逐回合过招，看得见气血、伤害飘字、连击/暴击/闪避/反击/击晕/吸血，以及最后的首胜结算。

### 十层与首胜奖励

| 层 | 祟物 | 称号 | 首胜灵髓 | 敌方特性（约） |
|---:|---|---|---:|---|
| 1 | 窃叶魇 | 偷嚼嫩芽的小祟 | 30 | 暴击 4% |
| 2 | 衔环鸦 | 衔走旧铜环的孤鸦 | 60 | 连击 15% · 闪避 10% |
| 3 | 苔衣魈 | 披青苔的守阶小妖 | 110 | 反击 20% |
| 4 | 照影狐 | 借灯影惑人的狐狸 | 200 | 闪避 20% · 暴击 12% · 连击 15% |
| 5 | 铜炉祟 | 从旧炉灰里爬出的重祟 | 360 | 反击 25% · 击晕 15% |
| 6 | 无面客 | 借披风走动的无面客 | 600 | 连击 30% · 暴击 15% |
| 7 | 夜行枭 | 夜色里只剩翅声的枭 | 1,000 | 闪避 25% · 连击 25% |
| 8 | 蚀月蟾 | 吞月光的老蟾 | 1,600 | 吸血 20% · 反击 25% · 击晕 20% |
| 9 | 无相主 | 塔顶没有面目的旧影 | 2,600 | 连击 35% · 暴击 18% · 击晕 17% · 吸血 12% · 反击 17% · 闪避 10% |

- 只能按顺序挑战下一层；首通后 `towerCleared` +1，奖励自动入账并写入存档（十层首胜合计 **11,760 灵髓**（含镇祟王 5,200））。重打已清层或失败不发首胜。十层全部清净后快捷格显示「无尽」，再点直接踏入无尽祟途（详见下方「无尽祟途」）；终章胜利结算额外出现「踏入无尽」按钮。
- 开战前按当前十二器、器阶与根脉计算玩家战斗单位；战斗是 `src/rules.ts` 里的纯函数 `simulateTrial()`，同一次战斗的所有回合先算好，再由 HUD 逐条演出。跨过结果演出时按「跳过演出」或 `Esc` 会直接落到最终结算（奖励已经结算）。

### 战斗规则（最小可实现版）

- **敏捷**：玩家与敌人的敏捷高者先手；相同时玩家先手。
- **出手**：攻击 → 防御减伤 `1000 / (1000 + 防御)`，伤害至少 1；**暴击** ×1.6（敌方也用同一倍率）；**连击**每回合在主攻命中后再打一下（概率 = 连击值，最多各一次）；**反击**在目标命中后按目标的反击值立刻反打（主攻未命中/闪避时不触发连击与反击）；反击本身不会再触发反击或连击。
- **闪避**：防御方按闪避概率让本次攻击（含反击）完全落空，伤害 0。
- **击晕**：命中后按攻击方击晕概率给目标挂一层晕，目标下一回合停手（不叠加，不致死）。
- **吸血**：按实际造成的伤害 × 吸血比例回复攻击方气血（不超过上限）。敌方也可以有这些属性。
- **回合上限**：最多 60 个行动回合（约 30 轮）；双方都活着时判为「劫数已尽」，挑战失败，可调整装备后再来。
- 玩家的暴击概率沿用 `totalCritChance()`（18% 基础 + 天成 + 灵心器纹 + 装备暴击）；在祟试里自动出手也用这个概率，和「手动叩木才会暴击」是两套独立场景。
- 战斗期间自动叩木计时器保留但不出手、手敲空格也被挂起；关闭祟试后恢复，不会丢自动开关。战斗会在开战瞬间入账首胜奖励并存档。

### 画面与操作

- 打开后是「镇祟塔 · 祟试」圆角木牌：顶部层数与首胜奖励，中间左右两位对阵（字形圆徽、气血数字与进度条、攻/防/敏），中心是当前回合，下方为三条战报与操作区，右下有金色「下一层」。
- 每次出手源侧向中间探身、目标侧受击抖动，并浮出 `-伤害`、`暴击`、`连击`、`反击`、`闪避`、`击晕`、`+吸血` 等文字；暴击用更亮的金色。气血条平滑缩短，低血量时提亮。
- 分为十层设计过的敌人与各自的小句提示；每场开场战报写「祟试启 · …」。音效为 Web Audio 新合成的木石相击声、连击更脆的音色、暴击清音，以及胜负结算的上行/下行小调。
- `×`、点暗色背景或 `Esc` 退出；胜负落定后分别是「再试一次」（败）或「下一层 + 收下」（首通胜）；终章圆满多一个「踏入无尽」。无尽模式败北是「再入祟途 + 退下」，胜利是「择签 · 下一层 + 止步」；`Esc` 在演出中先跳到结算，再按一次才关闭。调试按钮已从左下的快捷格移到左下角「调试 F1」小链接，不占主界面操作位。

## 地域 · 大荒（2026-12-21 新增）

地域是与镇祟塔 / 无尽**平行**的玩法线：同一套战斗模拟、器纹、战策与演出，但有各自的关卡目标与奖励用途。底部导航新增「地域」入口，点开是地域面板——四张地图的页签（大荒已开启；九州方国 / 玉山 / 蒿里显示「未接入」，保留区域定义与解锁条件）、待领猎获、区域概览与关卡卡。设计稿见 [docs/REGIONS.md](docs/REGIONS.md)。

### 大荒 · 四极裂隙：限时猎获

- **解锁**：镇祟塔首通第 8 层（玉山双相录全为延后条件，暂不计）。
- **目标**：**40 回合内取胜**（塔与无尽仍是 60 回合），按剩余回合与气血分三档：

| 档 | 条件 | 奖励 |
| --- | --- | --- |
| 丙 | 取胜 | 灵髓 |
| 乙 | 取胜且剩余 ≥5 回合 | 桃露 |
| 甲 | 剩余 ≥10 回合且气血 ≥50% | 高品质遗物（品质下限保底） |

- **每关每档只发一次**：首次达成某档发该档奖励，之后重打不再发奖——可以复刷练手，但不制造刷取压力。
- **5 关**：

| 关卡 | 敌人 | 特点 | 奖励（丙 / 乙 / 甲） | 校准锚点 |
| --- | --- | --- | --- | --- |
| 壹 风骨 | 骨鸦群 | 高敏高闪避 | 灵髓 1600 / 桃露 2 / 遗物 ≥天 | 炼虚档胜率 94–100% |
| 贰 裂蹄 | 裂蹄兽 | 高防 + 反击 | 2600 / 2 / ≥仙 | 炼虚档 68–92% |
| 叁 角鸣 | 鸣角兽 | 高攻 + 蓄势读招 | 3600 / 3 / ≥仙 + 器纹「灵心」 | 炼虚档 50–79% |
| 肆 鳞甲 | 覆鳞兽 | 开场**敌方护盾 25%** | 4600 / 3 / ≥神 | 合体档 46–79% |
| 猎王 四极之主 | 无名巨兽（**整身立绘**） | 裂甲读招；半血后**裂隙** | 6000 / 4 / ≥圣（**器位自选**）+ 称号「猎荒者」 | 真仙档 68–92% |

- **猎王机制**：气血首次降到 50% 以下进入「裂隙」——此后每满一回合**双方**各受 4% 最大气血伤害。拖时间对谁都没好处，考的是回合效率。
- **器位自选**：猎王甲档的圣品遗物先进入「待领取」，可在地域面板点「自选器位」挑器位后收下；其它关卡的遗物直接进藏器匣，匣满折成灵髓。
- **区域状态**：未至 → 入荒 → 猎获三种 → 猎王见血 → 裂隙暂合（由进度自动推导）。
- **地域战斗不发修为、不计日课**；塔与无尽不传场景修正，行为逐位不变（`scripts/region-audit.mjs` 内置 300 组回归比对）。

### 战斗模拟新增的三项能力

`simulateTrial` 新增第 7 个**可选**参数 `stage`（回合上限 + 场景修正），不传即与旧行为完全一致：

- **敌方护盾**（`shield`）：护盾先于气血抵消伤害，可按回合续盾；击破时战报出现「破盾」。
- **敌方按回合回复**（`regen`）：敌方回合后按比例回复最大气血。
- **裂隙**（`rift`）：半血后首次触发提示，此后每满一回合双方各掉一定比例的最大气血。

另有跨图词缀（溢祟 / 无名 / 妄记 / 旧冥 / 新冥）的判定函数，本轮只在地域层引用。

### 香火货币（预留）

奖励与消耗统一走货币注册表：灵髓（`essence`）已启用；**香火（`incense`）已预留但未启用**（余额恒 0），将来鬼市迁到香火只需改注册表与对应条目。

## 称号自选（2026-12-21 新增）

顶栏的称号从固定文字改成可点按钮，点开「称号」面板：

| 称号 | 获得条件 |
| --- | --- |
| 寻道 | 初始 |
| 镇祟真人 | 镇祟塔十层全部清净 |
| 建木行者 | 行记 21 条全部领取 |
| 录异人 | 九州方国（**未接入，暂不可得**） |
| 昆仑录客 | 玉山双相录全（**未接入，暂不可得**） |
| 猎荒者 | 大荒猎王甲档（裂隙暂合） |
| 鬼市熟客 | 蒿里鬼市（**未接入，暂不可得**） |

- 面板里第一个是「自动」：不指定时显示已解锁里品阶最高的一个；选中某个已获得的称号后顶栏就固定显示它。
- 未获得的称号在面板里是灰的、不可选；选择写入存档（`titleId`），刷新后保持。
- 顶栏按钮视觉不变，只把点击热区向四周扩了一圈，手机上更好点。

## 十二器：器纹、器匣与淬炼

十二器不再只有“道行高低”。每件新遗物带 **一条器纹**；点击任意已装备格打开 **器匣**，可以用灵髓 **淬炼** 器位、**洗炼/定向重铸** 器纹，也可以免费 **护纹** 锁定当前遗物。

### 器纹（每件遗物随机 1 条，品质越高越强）

| 器纹 | 字形 | 效果（品质第 1–9 档） | 含共鸣封顶 |
|---|---|---|---:|
| 灵心 | 心 | 手动暴击概率每档 +1%，最高 +9% | +36% |
| 凝髓 | 凝 | 分解遗物所得灵髓每档 +3%，最高 +27% | +125% |
| 回响 | 回 | 掉宝后，每档 4% 概率多留 1 点年轮（最高 36%） | 90% |
| 通明 | 明 | 自动叩木速度每档 +1.2%，最高 +10.8% | +45%（600ms → 最短 330ms） |

- 只有已装备的遗物生效；同一器纹在最多 12 个器位上的加成先相加，再按表封顶。详细属性面板的「暴击」一行实时计入器纹·灵心、装备暴击与根脉九阶「天成」。
- 遗物被替换时，它的器纹一起离开；分解的遗物不贡献器纹。
- 「回响」在换装后按当前十二器结算，掉落后可在年轮归零/回环保留 1 点的基础上再多留 1 点（最多 4 点）；触发时场景飘「回响 · 年轮 +1」。

### 器纹共鸣

同一种器纹在**已装备的十二器**里凑到 3 / 6 / 9 件，会依次触发一 / 二 / 三重共鸣，在器纹原本的效果上再叠一层：

| 器纹 | 3 件 · 一重 | 6 件 · 二重 | 9 件 · 三重 |
|---|---|---|---|
| 灵心 | 暴击率 +1% | 暴击率 +2% | 暴击率 +3% |
| 凝髓 | 分解所得灵髓 +6% | +12% | +18% |
| 回响 | 圆满后多留年轮的概率 +6% | +12% | +18% |
| 通明 | 自动叩木速度 +3% | +6% | +9% |

- 只统计**已装备**遗物的器纹；未装备/分解掉的不算。器纹被洗炼或定向重铸后，旧共鸣立即失效，新的器纹计入对应共鸣。
- 共鸣与器纹原效果相加后再封顶：灵心（含共鸣）最多 +36% 暴击率；凝髓最多 +125% 分解灵髓；回响最多 90% 概率；通明最多 +45% 自动速度（600ms → 最短 330ms）。祟试里的暴击率也沿用同一份 `equipmentEffects()`。
- 查看入口：**详细属性**面板底部新增「器纹共鸣」2×2 四格（每格：器纹字形圆徽 + 名字 + 当前件数 `n/12` + 一重/二重/三重或「再 N 件」提示；已共鸣的格子描金）。器匣的定向重铸下方也有一行当前器纹的共鸣提示，方便边洗炼边凑件数。
- 配合护纹：可以用「护纹」留住已凑数的同纹遗物不被替换掉；用洗炼/定向重铸把别的器位改成目标器纹；凑够 3 件立刻生效。这是器纹构筑的第一层「套系」目标。

### 器纹洗炼、定向重铸与护纹

- **随机洗炼**：器纹块右侧有花费与「洗炼」按钮；费用按遗物品质档位：`12 / 20 / 32 / 50 / 80 / 130 / 210 / 340 / 560` 灵髓。点一次立即扣费，从另外三条器纹里随机换一条（结果保证不同于当前器纹）；不改变遗物器位、器阶、基础道行或四维，只换器纹。
- **定向重铸**：器纹块下方新增「定向重铸」三选一；候选是除当前器纹外的另外三条（带各自字形小圆徽与名字）。点中意的一条，花费随机洗炼的 **3 倍**——`36 / 60 / 96 / 150 / 240 / 390 / 630 / 1,020 / 1,680` 灵髓——直接换成它；同一条器纹不会再出现在候选里。定向重铸同样只换器纹。
- **护纹锁定**：器纹块右侧的「护纹」小开关免费切换。锁定时：掉落选择的「替换」按钮禁用（同部位更高道行的新遗物也只能分解）；「洗炼」与三条定向重铸选项全部置灰；器格左上角显示小小的「护」字章，悬停提示以「已护纹」开头。再点一次「已护纹」即可解锁；器阶淬炼不受护纹影响。
- 器纹名/说明、顶部与「详细属性」里的暴击等战斗属性、器格悬停提示都会立刻刷新。灵髓不足时洗炼/重铸按钮置灰；护纹只是锁定，不消耗灵髓。
- 反馈：器纹块金色闪一下、器格轻闪，并响一声短促清亮的双音（`audio.playRune()`）；护纹切换是轻木鱼点击声。不会连续自动洗炼或重铸，每次都要再点一次。
- 护纹与洗炼/重铸结果直接写入 v6 存档（`Item.locked` + `Item.rune`）。

### 器匣与淬炼

- 点击任意已装备的格子打开器匣；点击暗色背景、右上 × 或按 `Esc` 关闭，空器位不打开。
- 器匣显示：大字形、完整名称、品质 / 器位 / 基础道行、含器阶加成的道行 → 攻击 / 生命 / 防御 / 敏捷 → 该件遗物随机到的战斗属性（如「连击 +2.4%」「暴击 +1.8%」）→ 器纹与说明 → 当前器阶与加成、下一次花费、淬炼按钮。新掉落换装时，如果器匣还开着会自动刷新。
- **淬炼作用于器位，不作用于单件遗物**：器阶 0–10，每阶让该器位的基础道行与四维/战斗属性 +5%；换装不丢器阶，新遗物直接享受同一器位的加成。器格右上角用 `+N` 显示器阶。
- 淬炼消耗灵髓：4 / 6 / 10 / 15 / 23 / 36 / 56 / 86 / 133 / 207（每器位满阶共 576），与养根共用灵髓；不足或满阶时按钮置灰。
- 器匣里点「淬炼」后，道行做 460ms 数字滚动，器格轻闪，器阶角标刷新，同时响一声随器阶升调的小磬音。

### 存档 v6

- `GameState.version: 6`，存档键 `jianmu-save-v6`；在 v5 的 `rootLevel / tempers[12] / Item.rune / Item.stats / towerCleared` 基础上，每件遗物新增 `Item.locked`（护纹，默认 false）。
- 旧的 `jianmu-save-v5` 自动迁移：已有属性、器纹、器阶、道行、祟试层数与灵髓全部保留；旧遗物补 `locked: false`，写出 v6。
- 更早的 `jianmu-save-v4` / `v3` / `v2` / `m0` 也会自动迁移：装备、根脉、灵髓、年轮与计数保留；缺失的器阶/器纹/属性按既有规则补齐，并补 `towerCleared: 0` 与 `locked: false`，写出 v6。不用清档。
- **撤回迁移**：曾短暂存在 `jianmu-save-v7`（带 `companionLevel` 的木灵版本）。现在首次加载若发现 v7，会优先把 v7 的装备、灵髓、器阶、护纹、祟试层数等全部进度写成 v6（覆盖可能更旧的 v6），丢弃 `companionLevel`，并移除 v7 键；若曾喂养木灵，按喂养表退回已花灵髓（例如喂到 3 级退 120+220=340），不留已移除玩法的扣费。此后只读写 v6。木灵相关代码、界面、规则与资源均已撤除。
- **2026-12-21 新增字段（未升版本，仍是 v6）**：称号自选与地域引入 `titleId`（`'auto'` 或某个称号 id）、`regions`（四张图各自的 `{ cleared, tiers[], state }`）、`pendingGearStageId`（待领的器位自选猎获）。三者都由读档时的 normalize 补齐，缺省即初始值；旧档不用清档、不用迁移，直接可读。

## 反馈迭代（第二轮：灵猿小妖）

1. **角色再次重做，改为猿类**：按“更顺畅的猿类形象、身体各部位浑然一体、参考寻道大千小妖气质”的反馈，撤下鹿角小妖，换成原创灵猿小妖。暖金棕绒毛、桃色猿面、圆而大的招风耳、蓬松额发和弯弯笑眼；穿橘红色交领法袍，米白飘带，赤足，手持一柄桃木长柄的橙红灵葫杖。整体是一张完整的圆润立绘：头、耳、蓬松脖颈绒毛、宽袖、袍摆和长柄葫芦连成一个椭圆剪影，没有鹿角、耳饰、分离的手臂或拼接关节；灵葫杖和握柄的手来自同一张立绘。姿态沿用待机呼吸与整身探身/轻跳/回正，连点可打断。
2. **建木重做**：不再是鹿角状等粗大枝。新树用真正的树干—主枝—细枝层级、逐级变细的锥形枝条、板根、前后两层树冠、苔藓与灵脉；整体先描外轮廓再填色，让分叉长在主干上。
3. **掉落品质随成长解锁**：加入 9 阶根脉与灵髓升级，未解锁品质权重为 0；升级同时看到阶位、上限、概率、花费的变化。
4. 保留了原已认可的手感：点击即时响应、年轮、暴击、树摇、光晕、落叶木屑、震屏、合成音效、高品质「新录」。

## 已实现（M0+）

- 点击 / 空格 / 自动叩木；手动基础 18% 暴击；连击有概率额外 +1 年轮；连点不吞输入。
- 年轮是机缘：每刀随机判定掉宝概率，4 点封顶但并非必掉；12 器 × 9 品；每件掉落先弹出对比面板，由玩家选择替换入器位或分解为灵髓；每件遗物带一条器纹与一组角色属性；每次砍树消耗 1 次桃露，桃露有自然回气、每日晨露、祟试首通、养根晋阶与灵髓兑换五种来源。
- 道行 = 基础 12 + 各器位有效道行（基础道行 × 器阶加成）之和；数字滚动；顶部四维摘要 + 「详细属性」面板同时汇总 攻击 / 生命 / 防御 / 敏捷 与 连击 / 暴击 / 击晕 / 闪避 / 吸血 / 反击。
- 根脉 1–9 阶、灵髓升级、逐阶解锁品质与权重变化；九阶各有不同树形，升阶时新树由根部向上生长、旧树淡出。
- 年轮技三阶：三阶「回环」、六阶「凝髓」、九阶「天成」；根脉块与悬停提示实时显示已悟技能与下一技能。
- 竖屏主界面（900×1600）：顶部圆形头像 + 角色名 + 道行 + 灵髓/已叩/已得；传闻条；深青墨林舞台（月轮、雾气、建木、水彩墨线小猿妖）；树根处根脉名 + 四段年轮条 + 金色养根按钮；四维横条；4×3 装备格 + 右侧最近所得列；底部四枚功能图标夹着中央金色「斧 / 砍树」大按钮。旧版横屏右侧仪表盘与旧 AI 立绘已退役。
- 详细属性面板：左右两栏分为基础属性与战斗属性，共用器匣的暗木金线材质；点顶部属性卡或「属性」快捷格打开，`Esc` / × / 暗色背景关闭。新截图 `m0-09-character-panel.png`。
- 器纹四类：灵心 / 凝髓 / 回响 / 通明，强度随品质提高并全身封顶；器位淬炼 0–10 阶、每阶 +5% 道行与属性，器匣弹层与 `+N` 角标。
- 器纹共鸣：同名器纹 3 / 6 / 9 件触发一/二/三重额外加成（灵心暴击 +1/2/3%、凝髓分解灵髓 +6/12/18%、回响概率 +6/12/18%、通明自动速度 +3/6/9%）；只算已装备；详细属性面板 2×2 共鸣格 + 器匣当前器纹共鸣提示。
- 器纹洗炼：器匣内花费按品质递增的灵髓，随机换成另一条器纹（保证不同），按钮/花费/器纹说明/关联属性即时刷新，器纹块闪光 + 双音。
- 定向重铸：器纹块下方三选一，花费随机洗炼的 3 倍，直接换成指定器纹；当前器纹不在候选中。
- 护纹锁定：器匣免费切换护纹；锁定时掉落选择不能替换此遗物（只能分解），洗炼/重铸入口禁用，器格左上显示「护」章，再点解锁；可正常淬炼器位。
- 角色属性：角色底子 攻击16 / 生命150 / 防御5 / 敏捷8，四维再由器位按权重从道行展开；每件遗物随机带两项不同的战斗属性；总属性按 `characterAttributes` 汇总并封顶；连击与暴击还影响叩木，六项+四维全部进入祟试。
- 祟试（自动战斗最小闭环）：十层祟物、逐层首通奖励（合计 11,760 灵髓）、敏捷先手、攻防减伤、暴击 ×1.6、连击、反击、闪避、击晕、吸血、60 回合上限；DOM 战斗面板带 HP 条、逐回合战报、飘字/抖动、胜利/失败印章、跳过/下一层/再试/关闭与专属合成音效。新截图 `m0-10-trial.png`。
- 合成音效：木槌 + 低频 + 噪声；暴击清音；按品质音阶；顶层低音钟；根脉晋阶清音；轻环境风声/底噪。
- 视觉：深青墨林与月轮远山背景、Z-Image-Turbo 生成的原创国风动漫小猿妖、会长的建木（花、灵实、柔光、金环）、年轮光环、掉落光柱、星屑、落叶木屑、震屏、桃露面板与空态大斧。
- 神 / 圣 / 道掉落触发全屏「新录」演出；点击或 3.2 秒后收入。
- 本地自动存档（v6，含桃露、回气记账时间、每日晨露日期、每日修行进度 / 领取掩码、境界与修为、藏器匣与三套换装预设）+ v5 / v4 / v3 / v2 / v1 自动迁移；刷新后道行、十二器、属性、器纹、器阶、护纹锁定、年轮、根脉阶位、桃露、日课、境界、祟试层数、藏器与预设保留。
- 调试面板：FPS、反馈延迟；可强制掉落仙 / 神 / 圣 / 道；可重置。
- 浏览器自动验收脚本 `scripts/smoke.mjs`：无报错；九阶树纹理齐备且初始为 `tree-stage-1`；点击、空格、自动叩木、30 次快速连按不丢输入；初始只出凡品且升级按钮不可用；每件遗物有合法器纹与四维/两项战斗属性，顶部 攻击/生命/防御/敏捷 与详细属性面板中的六项战斗属性均等于当前存档的汇总值，暴击含器纹·灵心、装备暴击与灵心共鸣；`#attr-btn` 打开详细属性面板（截图 `m0-09-character-panel.png`）、顶部属性卡同样可打开、`Esc` 与右上 × 可关闭；面板底部 `#resonance-grid` 四格与当前四种器纹件数一一对应，达 3 件时 `.is-active`、否则不激活；注入灵髓升到「萌蘖」后校验可出凡～灵、概率 85/15、树形切换与按钮飘字，并实掉一件灵品；强制道品「新录」；刷新后根脉等级与进度保留；三阶「回环」掉落后年轮 ≥1；六阶「凝髓」额外灵髓 ≥2；九阶固定掷骰下必定暴击 +3 年轮，另固定掷骰触发连击额外 +1 年轮；刷新后九阶根脉、`tree-stage-9` 与「天成」均在；点击最高道行器格打开器匣，显示全名、器纹、四维与战斗属性；**固定随机 0 点「洗炼」**：器纹换成候选第一条、不等于原纹、按品质扣 560 灵髓（道品验收件）、不改变道行/器阶，器匣器纹名/说明与暴击显示即时刷新；**定向重铸**：点选候选第一条（灵心等）、扣 1,680 灵髓直接得到它、候选里不再出现新器纹并出现旧器纹、道行/器阶不变；**护纹**：点「护纹」→ 锁定、耗灵髓与道行不变、随机洗炼与三条重铸选项全禁用、器格出现「护」字；解锁恢复、再锁后按 `Esc` 关闭；刷新后器纹/器阶/护纹均保留；再用固定随机在锁定槽强制掉一件更强道品（已弹出「新录」），器格仍保留原锁定遗物、只散为灵髓且 `locked` 不变；之后继续完成淬炼、连击与祟试测试。
- 祟试验收：固定随机 0.5 打开 `#trial-btn`，第一层首胜发 30 灵髓并 `towerCleared: 1`，等完整演出到胜利结算并截图 `m0-10-trial.png`；点「下一层」进入第二层、点「跳过演出」立刻落到结算（再发 60，`towerCleared: 2`）；第三层不跳过，完整播放多回合攻防，日志含「苔衣魈」、再发 110；刷新后 `towerCleared: 3`、快捷格恢复「第4层」。
- 竖屏与选择面板验收：主浏览器视口为 **900×1600**，`#shell` 为 9:16 竖屏；画面是否成为寻道式由 `m0-01-initial.png` 等截图人工复核。关闭自动选择后，把年轮置 3 并点 `#chop-btn`：出现 `#drop-choice` 对比面板，候选不提前入藏/分解、`chops` +1、`drops` 与装备不变、回环下年轮留 1；待选择时再调 `chop()` 应被拦截。分解：不换装、`drops` +1、灵髓只增加面板显示值、最近所得记录候选名。再次砍出同样选择流程并点替换：候选进入器位、`drops` +1、道行按面板增量变化、器格点亮、最近所得更新；截图 `m0-11-drop-choice.png`。
- 随机掉率与桃露验收：旧长流程的 `waitForGame` 打开 `setLegacyDropTiming(true)` 与 `setUnlimitedChopCharges(true)` 测试辅助；专用段关闭两者后：8 次桃露、0 年轮、`#ring-chance` 显示「掉率 14%」；随机值 0.99 连砍四刀，年轮到 4 点、掉宝数不变、桃露 8→4、`#ring-chance` 显示「掉率 36%」、四格点亮、大斧下方「余 4 次」；插入 `[0.99, 0.99, 0.35, 0.01]` 的随机序列后，第四档满年轮的一刀命中 36% 掉率并掉装、桃露再减为 3、年轮清除或回环保留 1。再把桃露置 2 连砍到 0：`#chop-charges` 为 0、胶囊和大斧带 `is-empty`、提示桃露不足；继续点击不会增加 `chops`，出现 `#hud-toast`。把 `chopChargeAt` 拨回 181 秒前并等 1.4 秒 tick，桃露自然恢复 ≥1、界面同步解除空态。打开 `#charges-btn` 面板（截图 `m0-12-charge-panel.png`）：倒计时格式 `下一滴桃露 mm:ss 后`；领取晨露 +10 且灵髓不变、按钮变「今日已领」并记录日期；纳灵扣 24 灵髓 +3 次；Esc 关闭。另验证养根晋阶 +3 次及提示、祟试首通 +3 次及结算文字。
- 每日修行验收（放在桃露 / 祟试用例之后、迁移用例之前）：先把 `dailyDate` 设为 `2000-01-01` 并清零，等 1.3 秒 tick → 日期切回本地今天、四项计数与领取掩码清零；顶部 `#daily-badge` 为 `0/4`、`#daily-summary` 显示已完成 `0/4`；打开 `#daily-panel` 核对 4 个任务、未完成按钮禁用，Esc 关闭。真实点击砍树 5 次 → `dailyChops=5`（不自动发奖）、顶部已完成 `1/4`；用两轮随机序列 `[0.99, 0.99, 0.01, 0.01]` 真实掉宝并自动结算两次 → `dailyLootActions=2`、`drops+2`；通过 `bus.emit('ui:temper-slot', slot)` 真实淬炼一次（选第一个有装备且未满阶器位，灵髓充足）→ `dailyUpgrades=1`；把 `towerCleared=0` / 桃露10 / random 0.5 开祟试一层并跳过 → `dailyTrialWins=1`、桃露 13。顶部显示已完成 `4/4`、已领 `0/4`；打开 `#daily-panel` 截图 `m0-13-daily-panel.png`，四项均为完成态且可领。依次点 `.daily-claim[data-task="0..3"]`，核对桃露/灵髓精确奖励（+2/+8、+1/+15、+1/+20、+3/+20）、领取掩码位、按钮「已领」禁用；领完后 `#daily-progress` 为 `4 / 4`、顶部徽标 `4/4`、`is-all-claimed`、摘要「今日修行圆满」；关闭面板再次打开不重复发奖。`#daily-btn` 的 `daily-summary` 同时覆盖已完成计数显示。
- 境界与渡劫验收（日课之后、迁移 contexts 之前）：`debugSetCultivation(0,0)` + `debugSetChopCharges(10)` 后，初始 `#realm-name=引气`、`#cultivation-count=0 / 30`、渡劫按钮禁用；真实砍一刀 → 修为 1；再以 `[0.99,0.99,0.01,0.01]` 随机序列真实掉凡品一次 → 修为 1+1+2=4；祟试首层胜利 → 4+(6+1×2)=12。`debugSetCultivation(30,0)` + 桃露 10 后，渡劫钮可点、境界条 `is-ready`、title 含「当前境界：引气」，渡劫前顶部攻击等于本境加成汇总；点 `#breakthrough-btn` → `realmLevel=1`、修为 0、灵髓 +20、桃露 +3、道行 +24、顶部攻击/生命含境界加成、`#realm-name=筑基`、`#cultivation-count=0 / 90`、渡劫钮重新禁用；`#breakthrough-overlay` 可见且显示「筑基 / 道基初成 / 灵髓 +20 · 桃露 +3」，截图 `m0-14-breakthrough.png`；约 1.9 秒后演出自动隐藏。修为不足时通过 bus 再请求渡劫不改状态。最后 `debugSetCultivation(4800,7)` → 大乘修为满，渡劫入「真仙」，按钮禁用并显示「已证真仙」，`#cultivation-count=道法圆满`，演出显示真仙。
- 器纹流派 / 祟途三签 / 连砍验收（在境界之后、迁移 contexts 之前）：强制各 3 件器纹并实际触发：灵心暴击序列 `[0.01,0.99,0.99]` → 年轮 3；回响拉高连击后 `[0.99,0.01,0.99]` → 年轮 3；凝髓真实掉凡品 → `chop-result.schoolEssenceGain=1`；通明自动一斧首掷 0 → `chargeRefunded=true`、桃露 10→10。广播 `drop-choice` 预览“2 件灵心 + 第 3 件” → `#drop-choice-school` 含「点亮『灵心·破势』」；`m0-11-drop-choice.png` 现也会显示流派预告行。原有祟试用例更新：第一层结果点 `#trial-next` → `#trial-boon-overlay` 三张吉签、截图 `m0-15-trial-boons.png`，选 `edge` 进第二层，玩家攻击 985→1103 且 `#trial-boons` 含「破锋签」；再选 `guard` 进第三层，吉签条含「镇岳签」，完整战斗仍通过（因吉签变强，日志行数放宽为 1–3 行）。连砍：`debugSetChopCharges(10)`、随机 0.99、打开 `#charge-panel`，`#multi-chop-btn` 文案「连砍 5 次」并点击 → 约 1 秒内 `chops+5`、桃露 10→5、自动关闭桃露面板；新截图与 summary：`trialBoonTest {firstAttack:985, boostedAttack:1103}`、`schoolTest {critRing:3, comboRing:3, essenceBonus:1, autoRefund:true}`、`multiChopTest {chops:5, charges:5}`。
- 藏器匣 / 换装预设验收（在连砍之后、迁移 contexts 之前）：清空 stash/presets，取一个已装备器位复制并 `power+500 / 品质+1` 造强器（`resolveDrop(candidate,0)`）→ `outcome="better"`、旧器自动进 stash[0]、当前槽为强器；点击 `#stash-btn` 打开面板 → `#stash-capacity="1 / 24"`、3 个 `.preset-card`、1 个 `.stash-item`；选中藏器 → 详情含当前器位对比；点 `#stash-equip-btn` → 旧器回到身上、强器进入匣内（仍 1 件），面板保持打开。点预设甲的「存入当前」→ `gearPresets[0]` 首件=旧器 id；截图 `m0-16-stash.png`；把当前首件 power +777 后点预设甲的「穿戴」→ 当前恢复为预设保存的旧 power，预设格保存被换下的修改版。选中藏器点「分解」→ stash 清空、灵髓增加、显示 `#stash-empty`；Esc 关闭。summary `stashTest {replaceOutcome:"better", stashAfterReplace:1, stashAfterSwap:1, presetSaved:true, presetSwapped:true, dismantledStash:0}`，screenshots 新增 `m0-16-stash.png`。
- 镇祟王终章验收（藏器匣之后、迁移 contexts 之前）：设置 towerCleared=9、境界8、桃露10，临时给测试主页面换一把「镇祟试炼 · 斩祟斧」（中段测试存档凑不出真实终局满装，只替换主页面测试状态），random 固定 0.5。点 `#trial-btn` → 第10层标题「第 10 层 / 共 10 层」、敌人「镇祟王」，从 `trial-started` payload 读到 victory=true / rounds=24 / firstClear=true / reward=5200 / hasNextFloor=false / towerCleared=10；事件中 `phase` 恰一次含「狂祟」，以「祟爆！」开头的重击 7 次。状态：灵髓 +5200、桃露 +3（10→13）、`towerCleared=10`、`#honor-title=镇祟真人` 且 `is-honor`、`.hud-avatar.is-zhensu`、`#trial-tile-state=圆满`。等 `#trial-enemy-side.is-enraged` 后截 `m0-17-boss.png`（狂祟头像变红、飘「狂祟」、敌方攻击同步成 2,990）；`#trial-skip` → 结果标题「镇祟塔圆满」、奖励文本含「灵髓 +5,200」、tip 含「十层皆净」、`#trial-next` 隐藏；关闭后截 `m0-18-victory.png`（主界面称号/头像框/圆满）。summary 新增 `bossTest {victory:true,rounds:24,phaseEvents:1,heavyEvents:7,towerCleared:10,reward:5200}`，screenshots 新增 `m0-17-boss.png`、`m0-18-victory.png`。
- 基础版打磨验收：`waitForGame` 在首次全新页面确认 `#guide-panel` 可见并点击 `#guide-cta`，返回 `guideAutoOpened=true`；主测试开头断言 `#coach-tip` 含「点大斧砍树」，点 `#guide-btn` → 手札可见 / 4 个 `.guide-step` / `#guide-advice` 含「先点中间的大斧砍树」→ 截图 `m0-19-guide.png`；手札打开按 Space 不增 chops；点「开始修行」关闭，`localStorage["jianmu-guide-seen-v1"]==="1"`。后续日课测试在 4/4 未领时断言 `#coach-tip` 含「今日日课有奖可领」；境界测试修为满时断言含「修为已满」；藏器测试 stash=1 时断言含「藏器匣有 1 件旧器」。summary `guideTest {autoOpened:true,steps:4,coachTip:…}`，screenshots 新增 `m0-19-guide.png`。
- 称号自选与地域验收（2026-12-21）：点顶栏称号打开称号面板（1 个「自动」+ 7 个称号，未获得为禁用），选中后顶栏即时变化、刷新后保持；点底部「地域」打开地域面板（四图页签 / 待领猎获 / 区域概览与解锁条件 / 5 张关卡卡），开一关地域战斗（40 回合、猎获度、三档奖励），确认每档只发一次、区域状态推进、猎王立绘与裂隙机关、器位自选待领与领取。summary `regionTest` 全部为真；截图 `m0-52`–`m0-58`（称号面板 / 地域面板 / 地域战前 / 地域战斗 / 地域结算 / 猎王 / 器位自选）。另用只读巡检 `scripts/region-audit.mjs` 校验数值并做塔 / 无尽回归（300 组逐事件一致）。
- 存档迁移：分别注入 v2、v3、v4、v5 旧档并加载，均迁移为 v6；v5 保留已有属性/器阶/器纹/道行/属性/祟试层数，旧遗物补 `locked: false`；v4 另补 `towerCleared: 0`；v3/v2 按规则补齐缺失字段。另注入一份带 `companionLevel:3` 的 v7 与一份更旧的 v6，确认以 v7 的最新进度迁回 v6、删除 v7 键、状态和写出存档都不含 `companionLevel`；`essence` 由 6,789 退回 340 变为 7,129。

## 应用内更新与手机端优先适配

- **应用内自动检查更新（不重打 APK）**：`src/update.ts` 从 `version.json?t=<时间戳>` 读取最新构建指纹（带时间戳 + `no-store`，击穿 WebView / CDN 缓存）。检查时机：启动 1.8 秒、回到前台（`visibilitychange` / `pageshow` / `focus` / `resume`）、每 5 分钟，30 秒内不重复；失败静默并 45 秒后最多重试 3 次。
  - **手机 / Android 壳内**：发现新构建时弹出底部「发现新版本」提示层（新版本号、新构建号、更新说明、当前版本、「立即更新 / 稍后再说」，按钮 ≥44px）；点「稍后」会记住该构建，同一构建不再打扰，顶部金色胶囊仍可随时更新。
  - **桌面**：保持原样，只显示顶部金色胶囊。
  - **不打断**：战斗、换装、手札等任意面板打开时先不弹（每 4 秒重试，最多 12 次），关掉面板后再提示。
  - **更新后清理**：带 `?v=<build>` 重载成功且该 build 就是当前构建时，用 `history.replaceState` 去掉 `v` 参数并提示「已更新到最新版本」，避免该地址被长期当成旧页面缓存。
  - **App 壳识别**：UA 里的 `JianmuLuApp/<版本>` 或 `window.JianmuApp` 桥；`window.__JIANMU.update` 多了 `shell` / `appShell`。
  - 壳本身没变，所以**线上更新后 App 内直接生效，不需要重打 APK**；只有原生壳改动才需要重新安装。
- **手机端优先适配（≤700px）**：以真实 CSS 像素重排（不再整体缩小 900 设计稿）。本轮巡检（390×844 / 360×640 / 412×915 × 15 条流程）后统一了**字号下限 11px**（原先最小 8.5px）与**点击区**：行记领取 / 换装预设 / 护纹按钮加高到 30–34px，桃露胶囊、渡劫、藏器匣、法相/行记/手札用不可见热区向外扩 4–6px；更新提示层在手机上是底部弹层。全部只改 `src/style.css` 的手机端规则，桌面与玩法逻辑不变。

## 不包含

完整战斗与推关（章节、Boss、多阶段）、名号 / 问名、灵兽/灵宠/灵契系统、白泽图、联网活动、离线挂机收益（桃露自然回气除外）、器纹词条组合、桌面打包（Electron/Tauri）。祟试是目前唯一的自动战斗最小闭环；数值仍以 `src/rules.ts` 为准，后续继续按文档推进。

## 文档

- `scripts/balance-audit.mjs`：只读的**战斗数值平衡巡检**（不改任何游戏状态与源码）。在本目录执行 `node --experimental-strip-types scripts/balance-audit.mjs`，脚本直接 `import ../src/rules.ts`，按四档典型练度（新档 / 结丹 / 化神 / 真仙）× 五套战策 × 塔 1–10 层与无尽 11–30 层批量模拟，输出胜率、回合、战技触发、剩余气血与超时率表（默认写入 `.tmp/balance-audit.md`，可用 `--out`、`--loadouts`、`--sims` 调整）。
- `scripts/region-audit.mjs`：只读的**地域数值巡检 + 回归保护**。同样直接 `import ../src/rules.ts` 与 `../src/regions.ts`，按四档练度（化神 / 炼虚 / 合体 / 真仙）× 五套战策跑大荒 5 关，输出胜率、超时率、平均剩余回合、乙 / 甲档率与剩余气血（默认写入 `.tmp/region-audit.md`）；同时内置塔 1–10 与无尽 11/12/13/16/21 层的逐事件回归比对（「不传 stage」对「传空修正」，300 组），不一致直接抛错。
- [地域与关卡设计](docs/REGIONS.md)：四图一枢的内容设计稿；**大荒 5 关已落地**，§7 为校准后的实际数值，§8 为已确认的五个未定项与实现后的待办。
- [架构计划](架构计划.md)：**工作总报告**——从开工到当前的全部进度、使用的工具、架构与数据流、验收、当前后续优先级与风险；先读这一份，再按需进入下面的专项文档。
- [世界观圣经](docs/WORLD_BIBLE.md)：三层文献、名 / 祀 / 相、世界结构、系统命名映射、主角新外形。
- [成长与节奏](docs/PROGRESSION.md)：五条成长线、根脉 9 阶概率表与花费、九阶树形与年轮技、器纹与淬炼、角色属性与连击/暴击、祟试战斗、活动设计、里程碑。
- [美术圣经](docs/ART_BIBLE.md)：v0.20 深青墨林 + 手绘国风动漫方向、Z-Image-Turbo 生成的原创小猿妖设定、900×1600 竖屏主界面、掉落对比 / 桃露 / 每日修行面板、修为条与雷劫渡劫演出、器纹流派预告、祟途三签、藏器匣与换装预设、镇祟王终章与镇祟真人称号/头像框、修行手札与上下文提示、斧光与机缘飘字、九阶建木、属性面板与器匣、祟试战斗面板、器纹共鸣、动效与原创边界。
- [工作约定](AGENTS.md)：工程规则、事件、目录、验收基线。

## 来源与边界

- 世界观参考：《山海经》《楚辞》《淮南子》《列子》《尚书·吕刑》《国语·楚语下》《搜神记》《博物志》《酉阳杂俎》《太平广记》《聊斋志异》《子不语》《阅微草堂笔记》等，做原创融合。
- 不复制任何现有游戏的角色、图标、UI、文案、音频或具体美术资源；核心循环属于通用放置类型。
- 主角立绘：当前使用 **Stable Horde 的 Z-Image-Turbo** 生成的国风动漫小猿妖，seed `4150136267`，再经暖米色纸底泛洪去除、容差处理、裁边与缩放为透明 PNG；完整提示词、工具、母图与处理说明见 `art_src/PROMPTS-ink-hero-v2.md` 和 `art_src/hero-ink-v3/`（开发草稿，不参与运行，不随构建发布）。上一版 FLUX.1 [schnell] 水墨水彩图与更早的橘红法袍 AI 立绘、鹿角小妖旧稿均只作历史备份，游戏已不再引用。研究用的《寻道大千》截图只作风格分析、未作垫图或游戏素材，交付前删除。
- 本目录只包含自用原型，不含商业系统与发行配置。
