# 《建木录》成长与节奏设计

> **工作总报告、工具与当前后续优先级见 [架构计划.md](../架构计划.md)。** 本文保留成长节奏、完整实现日志与长期设计池。
> 状态：v0.25 / 应用版 v0.3.0（M0 可玩版 + 寻道式竖屏主界面与掉落选择 + 随机掉率与桃露次数 + 每日修行日课与砍树出手感 + 境界与渡劫首版 + 器纹流派/祟途三签/一键连砍/藏器匣与三套换装预设 + 十层镇祟塔终章镇祟王 + 基础版打磨（修行手札 / 上下文提示） + Android WebView 应用 / GitHub Pages / 检查更新 + 行记目标 21 条 + 无尽祟途 + 境界法相三途（整身模型12张） + 异闻录三卷图鉴（法相12 / 祟影18 / 遗物48，分卷奖励） + 战前择策三战策（破军/回春/镇岳，战中战技） + 启动性能修复（内联WebP主角/12法相懒加载/即时启动页） + 根脉与年轮技 + 十二器器纹/淬炼/洗炼/重铸/护纹/共鸣 + 角色属性 + 详细属性面板 + 九层祟试自动战斗）
> 目标：让玩家在“叩木 → 得物 → 变强 → 解锁新东西 → 再叩木”的循环里，持续感到自己在成长；节奏循序渐进，不靠付费、打卡或数值墙拖时间。
> 适用范围：单人桌面游戏。无联网、无账号、无内购、无广告、无 PVP。
> 长期产品蓝本：《寻道大千》。后续界面布局、信息层级、属性结构与成长玩法的完善默认以它为参照，不用再次提醒；只借鉴结构与节奏，数值、命名、素材与视觉仍原创。

---

## 1. 设计原则

1. **单机优先**：没有服务器、防作弊、排行榜压力；存档在本地，可导入导出。
2. **商业系统全部删除**：自动叩木、加速、解锁功能直接给或通过进度解锁，不设付费墙；活动不靠充钱、不靠每日打卡。
3. **活动仍在，但改为内容型活动**：新规则、新 Boss、新组合、新册页；错过可补、次数可攒、奖励常驻、活动归档。
4. **养成要“看得见”**：数值上涨之外，必须有画面、声音、文字、身份、基地的变化。
5. **先做手感，再做系统**：任何新系统都不能牺牲点击与反馈的即时性。
6. **可创造**：内容数据化，活动、敌人、词缀、装备词条尽量走配置；后期可做轻量内容编辑器。

---

## 2. 循环与层次

### 2.1 三个时间尺度

- **秒到分钟**：砍树/叩年轮 → 年轮进度满 → 掉旧世遗物 → 替换 / 分解选择 → 道行上涨。
- **10 到 30 分钟**：推关卡 / 打祟 / 做一次活动 → 得灵髓、残页 → 养根 / 问名 → 变强 → 打更深。
- **天到周**：补图录、解锁新地域、活动轮换、名号晋阶、续天路。

### 2.2 五条成长线

| 线 | 时间尺度 | 资源 | 作用 | 可见变化 |
|---|---|---|---|---|
| **年轮** | 秒–分钟 | 叩木自动获得 | 装备、道行 | 道行数字滚动、装备格亮起、掉落光柱 |
| **根脉** | 分钟–小时 | 灵髓 | 升级建木：掉落品质、年轮技能、容量 | 树长出新枝、新叶、灵光；藏异阁扩大 |
| **名号** | 1–2 小时 | 图录完成度 / 章节进度 | 晋阶、选一个“名”、解锁新系统 | 角色长出新特征，名号印章点亮 |
| **图录** | 小时–天 | 残页、异闻 | 永久加成、敌人弱点、解锁地域与活动 | 白泽图翻页、出现新条目、书页变厚 |
| **天路** | 长期 | 全部成长线 | 续天路、终局、可选新的“纪” | 建木贯通天地、地图墨迹连成路 |

### 2.3 资源

只保留三种主资源，避免“日常货币地狱”：

- **灵髓**：养根、强化、洞天扩建。来源：分解多余遗物、战斗、活动首通。
- **残页**：问名（灵契抽取）、补录图录。来源：战斗、活动、首次通关、收集。
- **香火**：同修、祀典、洞天。来源：祭祀类活动、日常异闻、鬼市。

“灵髓”来自分解多余遗物；M0+ 已把它作为建木根脉升级的消耗（见 4.4）。它同时也是后续装备强化、洞天等系统的预留货币。

---

## 3. 建议解锁节奏（目标，不是死数值）

| 时间 | 已解锁 / 发生的事 | 玩家感受 |
|---|---|---|
| 0–5 分钟 | 叩建木、年轮、第一件遗物、道行、自动叩木 | “每次点都有反馈，我马上变强了” |
| 5–15 分钟 | 第一个灵契、第一页《白泽图》、第一次战斗 | “游戏开始不止是砍树” |
| 15–30 分钟 | 第一次养根、第一次名号选择、第一个异闻活动 | “世界在回应我” |
| 30–60 分钟 | 藏异阁、镇祟塔、第一个本相 Boss、第一件仙品以上 | “有家了，也有挑战了” |
| 第 1 天 | 第一章（都广之野外沿）完成、名影论道、第一个节气异闻 | “我有明确的短中期目标” |
| 第 1 周 | 进入青丘、大荒裂隙、更多本相、图录校勘（可选） | “长线循环成立” |
| 长期 | 完整白泽图、续天路、归墟、新的“纪” | “我还想再开一轮” |

节奏要求：

- 前 30 分钟至少 3 次“明显的变强时刻”（新系统、橙/红品质掉落、名号晋升、建木生长）。
- 每次升级尽量在 1–3 分钟内发生一次；超过 5 分钟没有任何可见变化时，必须有一个保底奖励或可推进的小目标。
- 新系统每 15–30 分钟只放一个；不要一次把十二器、灵契、物灵、洞天、论道台全塞给新手。

---

## 4. M0 已实现：叩木与遗物

> 代码在 `src/rules.ts`、`src/controller.ts`、`src/game/ChopScene.ts`。以下数值是 M0 的**测试值**，后续可调。

### 4.1 叩木

- 手动：点击树或按空格。每次 +1 年轮；有 18% 概率“暴击”，本次 +2 年轮并强化视听反馈。
- 自动：UI 开关，约每 0.6 秒一次，不触发暴击（主动操作略快、略爽，但不强制）。
- 年轮需要 4 点；满则掉落 1 件遗物，剩余点数保留。
- 每次手动点击都会立即生效，不做吞输入的节流；自动与手动不共用节流。
- M0 没有失败、没有体力、没有次数限制。

### 4.2 遗物

- 12 个部位：兵刃、冠冕、法袍、云履、束带、护腕、玉佩、指环、符箓、木偶、古灯、残卷。
- 9 档品质：凡、灵、玄、地、天、仙、神、圣、道。
- 品质不再固定权重：由建木根脉阶位决定“可出的最高品质”与各品质权重，见 4.4。
- 单件道行：`10 × 1.8^品质序号 × (0.84–1.16)`，向下取整；品质 0 约 8–12，品质 8 约 930–1280。
- 初始基础道行 12；总道行 = 基础 + 已装备遗物之和。
- 新掉落先弹出「替换 / 分解」对比面板，由玩家选择；分解为灵髓（约 12% 道行，至少 1%，可受凝髓器纹放大）。旧版自动换装只保留给调试 forceDrop 与测试辅助。
- 神、圣、道品质触发全屏“新录”演出；仙品以下只做光柱与音阶。
- 同一件遗物的名称由“前缀 + · + 部位名”组成（如“青岚·兵刃”）；前缀为原创词库，后续可继续扩充。

### 4.3 M0 的反馈系统

- 角色：整张原创立绘向前探身、轻跳、回正；暴击时幅度更大。整体姿态驱动，不再拆成头、身、手、帽的纸偶部件。
- 建木：摇摆、命中点闪光、年轮四段弧、落叶、木屑、微尘。
- 摄影机：轻微震动；暴击时更强。
- 声音：实时合成木槌、低频共振、暴击清音；掉落按品质音阶；顶层带低音钟。
- UI：道行滚动、灵髓计数、十二器格位闪亮、掉落日志、品质色文字与边框、全屏「新录」。
- 根脉晋阶：灵髓扣除、阶位与可出品质上限变化、新树自下而上长出、旧树淡出、根脉处光环与二次落叶、树冠星屑、轻震、根脉清音、飘字提示；三/六/九阶额外飘出年轮技觉醒。
- 调试面板：FPS、反馈延迟；可强制掉落仙、神、圣、道品质以测试视觉。

### 4.4 根脉晋阶（已实现的最小闭环）

根脉共 9 阶，从枯根到合道。消耗灵髓养根，**每阶解锁下一档品质并把概率向高品质倾斜**；未解锁品质的权重严格为 0。

| 阶 | 根名 | 凡 | 灵 | 玄 | 地 | 天 | 仙 | 神 | 圣 | 道 | 升下一阶灵髓 |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 枯根 | 100 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8 |
| 2 | 萌蘖 | 85 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 25 |
| 3 | 抽枝 | 72 | 20 | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 80 |
| 4 | 展叶 | 60 | 22 | 13 | 5 | 0 | 0 | 0 | 0 | 0 | 250 |
| 5 | 华盖 | 50 | 22 | 15 | 9 | 4 | 0 | 0 | 0 | 0 | 700 |
| 6 | 擎天 | 40 | 22 | 16 | 12 | 7 | 3 | 0 | 0 | 0 | 1800 |
| 7 | 通神 | 30 | 21 | 17 | 14 | 10 | 5 | 3 | 0 | 0 | 4500 |
| 8 | 归真 | 20 | 18 | 17 | 16 | 13 | 8 | 5 | 3 | 0 | 10000 |
| 9 | 合道 | 9 | 13 | 17 | 18 | 17 | 13 | 8 | 4 | 1 | — |

- 权重单位为百分比，每行合计 100。表在 `src/rules.ts` 的 `ROOT_LEVELS`，消耗表为 `ROOT_UPGRADE_COSTS`。
- 初始 1 阶只能出凡品；满阶 9 阶的道品概率仍只有 1%，不做“人人保底道品”。
- 根脉块显示当前阶、可出品阶范围、下一阶解锁内容与所需灵髓；悬停根脉块可看完整概率。
- 按每秒 1 次有效掉落、最优替换/分解估算，到达 2→9 阶的中位掉落次数约为 21 / 55 / 139 / 319 / 658 / 1230 / 2132 / 3301（仅用于校准，非硬性进度）。
- 存档 `jianmu-save-v6` 保存 `rootLevel`、`tempers`、遗物器纹/属性/护纹锁定、`towerCleared`；`jianmu-save-v5`、`jianmu-save-v4`、`jianmu-save-v3`、`jianmu-save-v2`、`jianmu-m0-save-v1` 自动迁移（保留装备、灵髓、根脉等，详见 4.6–4.8）。

### 4.5 九阶树形与年轮技（已实现）

树形不是换色：`src/game/art.ts` 的 `drawNaturalTree(ctx, w, h, stage)` 按阶数改变枝层深度、叶量、后层树冠数量、花、灵实、柔光与主枝高度，生成 `tree-stage-1` 到 `tree-stage-9` 九个纹理（920×900）。`ChopScene` 在 `state-sync` / `root-upgraded` 时切换；升阶动画用裁切区域从下往上揭开新树（约 0.96 秒），旧树同时淡出。

| 阶 | 根名 | 枝层（上方主枝/侧枝） | 叶量倍率 | 树冠特征 |
|---:|---|---|---:|---|
| 1 | 枯根 | 1 / 1 | 0.42 | 低饱和赭色旧叶稀疏，主干只有 1 处嫩芽 |
| 2 | 萌蘖 | 1 / 1 | 0.56 | 新叶转绿、嫩芽 2 处 |
| 3 | 抽枝 | 2 / 1 | 0.68 | 上方主枝长第二层枝，树冠初开 |
| 4 | 展叶 | 2 / 2 | 0.80 | 侧枝也展开，前后两层绿叶渐满 |
| 5 | 华盖 | 3 / 2 | 0.90 | 树冠完整，开始开 12 朵灵花 |
| 6 | 擎天 | 3 / 2 | 0.95 | 树体更高、18 朵灵花、4 处新芽 |
| 7 | 通神 | 3 / 2 | 1.00 | 叶色更透亮，10 颗灵实、22 朵灵花、淡金柔光 |
| 8 | 归真 | 3 / 2 | 1.04 | 16 颗灵实、26 朵灵花、柔光增强 |
| 9 | 合道 | 3 / 2 | 1.08 | 24 颗灵实、34 朵灵花、暖金柔光与树冠外的两层金环 |

年轮技（`src/rules.ts` 的 `RING_SKILLS`、`unlockedRingSkills`、`nextRingSkill`、`ringSkillEffects`）；全部按根脉阶位自动解锁，可叠加，不改存档结构：

| 解锁阶 | 技能 | 规则效果 | 代码落点 |
|---:|---|---|---|
| 3 抽枝 | 回环 | 每次掉宝后保留 1 点年轮（随机掉率下从 1 点重新积累机缘） | `controller.chop` 的 `effects.retainPoint` |
| 6 擎天 | 凝髓 | 每次掉宝额外 +2 灵髓；换装或分解都触发；日志显示「灵髓 +N」（含额外 2），并飘「凝髓 · 灵髓 +2」 | `effects.essenceOnDrop`；`ChopResult.ringSkillEssence` |
| 9 合道 | 天成 | 手动暴击概率 +6%（18%→24%）；暴击一次 +3 年轮（原来 +2） | `effects.critChanceBonus` / `critRingBonus` |

- HUD 根脉块第三行显示 `年轮技 已悟数/3 · 最新技能：效果`；未解锁时显示下一个技能的解锁阶位；悬停根脉块/技能行显示三条完整说明与已悟状态。
- 自动叩木仍不触发暴击；天成只影响手动叩击。

### 4.6 十二器：器纹、器匣与淬炼（已实现）

每件新遗物由 `createDrop()` 再随机分配 1 条器纹 `rune`（`src/rules.ts` 的 `RuneId` / `RUNES`）；强度由品质档位 `runeTier = qualityIndex + 1`（1–9）决定。只有**已装备**遗物的器纹通过 `equipmentEffects(equipped)` 生效；同类先相加、再封顶。分解或替换掉的遗物不贡献器纹。

| 器纹 | id / 字形 | 每档 | 1–9 档数值 | 含共鸣封顶 | 代码落点 |
|---|---|---|---:|---:|---|
| 灵心 | crit / 心 | 手动暴击率 +1% | +1% … +9% | +36% | `controller.chop` 的 `critChance`；HUD `#crit-stat` 同步显示 |
| 凝髓 | essence / 凝 | 分解所得灵髓 +3% | +3% … +27% | +125% | `resolveDrop(item, essenceBonus)`（只放大分解基础值，年轮技 +2 不参与倍率） |
| 回响 | ring / 回 | 掉宝后多留 1 点年轮的概率 +4% | 4% … 36% | 90% | `controller.chop` 命中掉宝后、换装结算后掷骰；`ChopResult.runeRingGained`；场景飘「回响 · 年轮 +1」。正式随机掉率下年轮最多可留到 4 点 |
| 通明 | auto / 明 | 自动叩木速度 +1.2% | +1.2% … +10.8% | +45% | `autoChopIntervalMs()` → `max(300, round(600 × (1 − 速度加成)))`；`controller.syncAutoTimer` 在换装/掉落/设置时重排 |

- 暴击最终概率 = `min(1, 18% + 根脉九阶 6% + 器纹·灵心加成（含共鸣） + 装备暴击属性)`；各来源按各自上限计入后，总概率再按 100% 截断（详见 4.7）。
- 回响只在本次确实命中掉宝后判定；年轮原本归零或由回环保留 1 点，回响可再多留 1 点（正式随机玩法最多到 4 点），与三阶「回环」、暴击 +年轮、连击可以叠加。
- 通明含三重重鸣满上限时自动间隔从 600ms 降到 330ms（45%）；自动叩木仍不会触发暴击。
- 旧存档（无 `rune` 字段）的遗物由 `normalizeRune` 以 id | 名字 | 器位 | 品质做 FNV-1a 稳定哈希补一条器纹，重读不会变化。

**器纹共鸣（已实现）**

- 在 `equipmentEffects(equipped)` 里先照常累加每条器纹的基础值，再用 `runeCounts(equipped)` 统计每种器纹的已装备件数，加上 `runeResonanceBonus(id, count)`，最后统一封顶。只有已装备的遗物计数；换装/洗炼/定向重铸后即时重算。
- 阈值 `RUNE_RESONANCE_THRESHOLDS = [3,6,9]`（一重/二重/三重）；`runeResonanceTier(count)` 返回 0–3，`nextRuneResonanceAt(count)` 返回下一个阈值或 null。加成表 `RUNE_RESONANCE_BONUSES`：

| 器纹 | 一重（≥3） | 二重（≥6） | 三重（≥9） | 名称（`RUNE_RESONANCE_LABELS`） |
|---|---:|---:|---:|---|
| 灵心 crit | +1% | +2% | +3% | 暴击率 |
| 凝髓 essence | +6% | +12% | +18% | 分解灵髓 |
| 回响 ring | +6% | +12% | +18% | 回响概率 |
| 通明 auto | +3% | +6% | +9% | 自动速度 |

- 上限随共鸣提高（`equipmentEffects` 内）：`critChanceBonus ≤ 36%`、`essenceBonus ≤ 125%`、`ringBonusChance ≤ 90%`、`autoSpeedBonus ≤ 45%`；`autoChopIntervalMs` 仍最短 300ms（45% 时约 330ms）。祟试玩家单位沿用 `totalCritChance()`，所以暴击共鸣同样影响祟试。
- UI：详细属性面板在 `.character-columns` 下方新增 `.resonance-block`（标题「器纹共鸣」+ 2×2 `#resonance-grid`）；HUD `renderResonance(equipped)` 为每条纹生成 `.resonance-item[data-rune]`（字形圆徽、名字、`n/12`、`.resonance-effect`），达到阈值时加 `.is-active` 并显示「一重 · 暴击率 +1%」等，未达时显示「再 N 件 · …」。器匣 `.gear-detail-reforge` 底部新增 `#detail-resonance-hint`，显示当前这件的器纹在全身的共鸣进度/下一件阈值。
- 这套共鸣让刚做的定向重铸与护纹有了目标：把 12 个器位凑成同纹套系，或跨套系混搭；无需新增货币或存档字段。

**器纹洗炼、定向重铸与护纹（已实现）**

- `RUNE_REFINE_COSTS = [12, 20, 32, 50, 80, 130, 210, 340, 560]`（凡→道），`runeRefineCost(qualityIndex)` 取随机洗炼花费；`rollDifferentRune(current, rand)` 从其余三条 `RUNE_IDS` 中均匀选一条，保证结果与当前不同。
- 定向重铸：`RUNE_REFORGE_MULTIPLIER = 3`，`runeReforgeCost(qualityIndex) = runeRefineCost × 3`（36→1,680）。器匣的 `.gear-detail-reforge` 区块显示 `#detail-reforge-cost` 与 `#detail-reforge-options`；HUD 每次重绘生成除当前器纹之外的三条 `.reforge-chip`（`data-rune` 为 RuneId，含字形与名字）。点击发 `ui:reforge-rune`，带 `{slotId, rune}`。
- 器匣的器纹块右侧有 `#detail-rune-cost`、`#detail-rune-btn`「洗炼」与 `#detail-lock-btn`「护纹 / 已护纹」；`renderGearDetail()` 按锁与灵髓余额置灰/点亮按钮，并设置 `aria-pressed`。
- `controller.onRefineRune`：拒绝未选/空器位/已护纹/灵髓不足（以及「新录」或祟试占场时）；扣 `runeRefineCost(item.qualityIndex)`，执行 `item.rune = rollDifferentRune(item.rune, this.random)`，`saveNow()`，`audio.playRune()`，发 `equip-rune-refined`（slotId / previousRune / rune / cost / state）。
- `controller.onReforgeRune({slotId, rune})`：校验槽位、RuneId 合法、目标不同于当前、未护纹、灵髓够付三倍花费；扣 `runeReforgeCost`、写入选中的 `item.rune`、存档、`audio.playRune()`、发 `equip-rune-reforged`（slotId / previousRune / rune / cost / state）。
- `controller.onToggleRuneLock(slotId)`：免费把 `item.locked` 取反，存档，点击音，发 `equip-lock-toggled`（slotId / locked / state）。**护纹**使 `equipOutcome(current, candidate)` 在 `current.locked` 时返回 `'duplicate'`，`resolveDrop` 因此不会换走它，只按候选道行给分解灵髓；同时随机洗炼与定向重铸都拒绝（HUD 也置灰）。解锁恢复原状。淬炼器位不受护纹影响。
- HUD `onRuneRefined` / `onRuneReforged`：`applyState(payload.state,false)` 刷新器纹名/说明、关联属性与按钮；器格轻闪，器纹块加 `.rune-flash` 金色闪烁 0.5s。`onLockToggled` 刷新器格（左上 `.gear-lock` 显示「护」）与器匣（`.is-locked`）。器格标题在已护纹时以「已护纹 · 」开头。
- 洗炼/重铸只换 `Item.rune`，不改动器位/器阶/道行基础或四维。护纹新增 `Item.locked`（v6 存档）。

**器匣与淬炼**

| 项目 | 规则 |
|---|---|
| 器匣入口 | 点击任意已装备的 4×3 器格；空器位不打开 |
| 器匣内容 | 大字形象征、完整名称、品质/器位/基础道行、有效道行、四维与随机到的战斗属性、器纹名 + 图形 + 说明 + 洗炼按钮/花费、器阶 + 加成、下次花费、淬炼按钮 |
| 关闭 | 右上 ×、点暗色背景、`Esc`；若期间出现「新录」会先关闭器匣；换装/淬炼时器匣若开着会自动刷新 |
| 器阶 | `tempers[slotId]`，每器位 0–10；**随器位永久保留，换装不丢** |
| 道行加成 | `effectiveItemPower = round(item.power × (1 + 0.05 × 器阶))`；`totalPower = 12 + Σ 有效道行` |
| 淬炼消耗 | 0→1 … 9→10：`4, 6, 10, 15, 23, 36, 56, 86, 133, 207` 灵髓；每器位满阶共 576，与养根共用灵髓 |
| 反馈 | `ui:temper-slot` → 扣灵髓、升器阶、存 v6、`audio.playTemper(level)`、发 `equip-tempered`；HUD 460ms 数字滚动、器格轻闪、右上 `+N` 角标刷新、按钮/花费/属性刷新 |

**存档版本（当前 v6）**

- `GameState.version: 6`、`SAVE_KEY = 'jianmu-save-v6'`；在 v5 的 `rootLevel`、`tempers[12]`、`Item.rune`、`Item.stats`、`towerCleared` 基础上，每条遗物新增 `Item.locked: boolean`（护纹，默认 false）。
- `parseSave` 接受 `version` 1–6；`loadState` 先读 v6，再依次读 `jianmu-save-v5`、`jianmu-save-v4`、`jianmu-save-v3`、`jianmu-save-v2`、`jianmu-m0-save-v1`，迁移后写出 v6。
- v5 → v6：全部已有属性、器纹、器阶、道行、装备、根脉、灵髓、年轮、计数与祟试层数原样保留；旧遗物 `locked` 默认 false（新掉落的替换 / 分解仍由玩家决定）；缺桃露字段时补满 30 次、晨露默认未领。
- 更早的 v4/v3/v2/v1 → v6：缺失的属性/器纹用稳定哈希补齐，`towerCleared` 默认 0，`locked` 默认 false，`tempers` 默认全 0，已满阶/未解锁字段按 clamp 处理。无需清档。
- **撤回迁移**：木灵版本 v7 已撤回。`loadState` 若发现 `jianmu-save-v7`，会先按 `parseSave` 取出装备、灵髓、器阶、器纹/属性/护纹、根脉与祟试层数等全部进度，写成 v6（即使同时有更旧的 v6 也以 v7 为准），丢弃 `companionLevel`，删除 v7 键。若 v7 的 `companionLevel > 1`，按 `ROLLBACK_FEED_COSTS`（120/220/380/600/900/1350/1900/2600/3500）退回前 `level-1` 项灵髓，让玩家不为已撤回玩法付费。`parseSave` 接受 raw.version 7 只用于这一迁移；此后只写 v6。相关规则、UI、场景代码与截图已移除。

### 4.7 角色属性（参考《寻道大千》的属性结构，已实现）

命名与分类参考《寻道大千》公开资料里的“基础四维 + 战斗属性”（[9game 全属性计算规则](https://www.9game.cn/xddq/10748492.html)、[17173 属性答疑](https://news.17173.com/content/07172024/015106589.shtml)）；本项目的生成公式、数值、掉落规则与旧存档迁移均为自定。

`Item.stats` 固定包含：

| 分组 | 属性 | 数据字段 |
|---|---|---|
| 基础四维 | 攻击 / 生命 / 防御 / 敏捷 | `attack / hp / defense / agility` |
| 战斗属性 | 连击 / 暴击 / 击晕 / 闪避 / 吸血 / 反击 | `combo / crit / stun / dodge / lifesteal / counter` |

**生成规则（`makeItemStats(rand, slotId, qualityIndex, power)`，设置于 `Item.stats`）**

- 基础四维：按器位权重把基础 `power` 展开为四项，再乘同一个 0.90–1.10 的浮动并四舍五入（至少 1）。权重表 `SLOT_ATTRIBUTE_WEIGHTS` 让兵刃偏攻击、冠冕/法袍/古灯偏生命与防御、云履与残卷偏敏捷等；整套装备 1,200 左右道行时，面板大约落在 攻击 700–1,000 / 生命 4,000–7,000 / 防御 300–500 / 敏捷 300–500 的量级。
- 每件新遗物随机取 **两项不同的** 战斗属性（`BATTLE_STATS`），数值 = `perTier × 品质档位(1–9) × (0.85–1.15)`，保留四位小数：

| 战斗属性 | `perTier` | 1 档（凡） | 9 档（道） | 单件最高（9 档×1.15） |
|---|---:|---:|---:|---:|
| 连击 `combo` | 0.45% | 0.45% | 4.05% | 4.66% |
| 暴击 `crit` | 0.35% | 0.35% | 3.15% | 3.62% |
| 击晕 `stun` | 0.25% | 0.25% | 2.25% | 2.59% |
| 闪避 `dodge` | 0.30% | 0.30% | 2.70% | 3.11% |
| 吸血 `lifesteal` | 0.30% | 0.30% | 2.70% | 3.11% |
| 反击 `counter` | 0.30% | 0.30% | 2.70% | 3.11% |

**汇总与器阶**

- `effectiveItemStats(item, temper)`：该器位每级器阶让四项基础属性与六项战斗属性都 ×1.05；四维取整，战斗属性保留四位小数。器阶属于器位，换装不丢。
- `characterAttributes(equipped, tempers)`：从 `BASE_ATTRIBUTES`（攻击 16 / 生命 150 / 防御 5 / 敏捷 8）起步，遍历已装备十二器把 `effectiveItemStats` 逐项相加；只算已装备的遗物。随后战斗属性逐项封顶：`combo ≤ 75%`，`crit ≤ 50%`，`stun / dodge / lifesteal / counter ≤ 50%`。空装的初始四维是 16 / 150 / 5 / 8，而不是 0。
- 道行仍然是 `totalPower = 12 + Σ effectiveItemPower(item, temper)`，不反过来由属性改写；掉落选择面板展示新遗物的基础道行、有效属性与当前器位的对比。属性是独立的角色面板与战斗准备数据。
- UI 的顶部四维摘要与详细属性面板、器匣里的单件属性（含器阶后的当前值）与悬浮提示都读同一套规则函数。

**已接入叩木的效果**

- **暴击**：`critChance = min(1, 18% + 九阶天成 6% + equipmentEffects.critChanceBonus + attributes.crit)`。只有手动叩击掷暴击骰；暴击本次 +2 年轮，九阶天成后 +3（`effects.critRingBonus`）。器纹·灵心与装备战斗属性「暴击」是两条独立来源，最终合并进顶部 `#crit-stat` 的显示。
- **连击**：`attributes.combo`（已封顶 75%）。每次手动/自动叩击在暴击骰之后掷一次连击骰，成功则本次额外 +1 年轮并飘「连击 · 年轮 +1」，`ChopResult.comboTriggered = true`。连击算在年轮封顶与随机掉率掷骰之前，因此能让本次年轮更满、掉宝概率更高，但不会保证掉落；每次输入最多触发一次，`chops` 仍只统计输入次数。自动叩木可以被连击加年轮，但仍不暴击。
- **其余属性**：`hp / attack / defense / agility / stun / dodge / lifesteal / counter` 不参与叩木结算，但在 **4.8 的祟试**中全部生效；叩木与祟试共用同一份 `characterAttributes()` 与 `totalCritChance()`。

**界面**

- 顶部 `.power-block`：角色行 → 道行 → 一整条 `.attr-cards` 四格属性卡（`.attr-cell` 的小字标签 + `#stat-attack / #stat-hp / #stat-defense / #stat-agility` 数值，格间细线）→ `.resource-row`（`#essence / #chops / #drops-stat`）。**六项战斗属性不再挤在顶部**；顶部属性卡可点击打开详细面板。
- 详细属性面板：`#character-panel.character-panel[hidden]`，复用器匣的暗木金线材质但宽 720px；头部「灵」字方印 + `灵猿小妖 · 无名` + 标题「详细属性」+ `#sheet-power` 道行；左右两栏——「基础属性」`#sheet-attack / #sheet-hp / #sheet-defense / #sheet-agility`，与顶部四维同值；「战斗属性」`#stat-combo / #crit-stat / #stat-stun / #stat-dodge / #stat-lifesteal / #stat-counter`，每行小字徽 + 名称 + 右对齐数值，暴击行亮金强调。打开入口是顶部 `#attr-cards` 与右侧快捷格 `#attr-btn`「属性·详情」（取代原「图录·待启」）；关闭用 `#character-close`、点暗色背景或 `Esc`；打开时先收起器匣，出现「新录」或重置会自动收起。暴击显示为整数百分比，其余战斗属性显示一位小数。
- 器匣：器纹块下方新增 `.gear-detail-attrs`，包含四维 `.gear-detail-primary`（`#detail-attack / #detail-hp / #detail-defense / #detail-agility`）与动态生成的两枚 `.detail-battle-chip`（如「连击 +2.4%」）；器阶变化时这些数值同步刷新。器格悬停提示也列出四维与两项战斗属性。

### 4.8 祟试：九层自动战斗（已提前落地的最小闭环）

学习《寻道大千》的“自动战斗 → 属性生效 → 爬塔首通”结构，把此前只展示的生命、攻击、防御、敏捷、击晕、闪避、吸血、反击接上实际玩法。范围只到**战斗规则、数值与 DOM 战斗面板**；没有灵兽/技能/队伍、没有章节地图、没有多阶段 Boss，也不算 M2 完成。

**入口与状态流**

- 右侧 2×2 快捷格第四格改为 `#trial-btn`「祟试 · 第N层」；原 `#debug-btn` 移到左下角 `.debug-link` 小链接（或 F1），不再占主界面操作位。`#trial-btn` 的副标题在九层皆净后显示「圆满」。
- 控制器事件：`ui:start-trial`（HUD → 控制器）→ `trial-started`（控制器 → HUD，`TrialStartedPayload`）→ `ui:trial-closed`（HUD 退出时 → 控制器）。
- `GameController.trialActive` 为真时 `chop()` 与 `forceDrop()` 直接返回；自动叩木的 `setInterval` 保留但不生效，手敲空格被忽略；关闭祟试后下一次计时即恢复。
- 开战时控制器用当前装备/器阶/根脉生成玩家单位并一次算完 `result = simulateTrial(player, enemy, random)`。如果本层是未清层且胜利：`towerCleared += 1`、`essence += floor.reward`，立即 `saveNow()` 并随 payload 返回 `reward / firstClear / hasNextFloor / state`。因此跨过演出或直接关掉面板也不会丢奖励。
- 选择层：`floorIndex = min(towerCleared, 8)`。尚未通关时总是挑战下一未清层；九层皆净后再战则重游第 9 层、`firstClear=false`、无首胜奖励。

**九层数据（`TRIAL_FLOORS`，首胜合计 6,560 灵髓）**

| 层 | 祟物 | HP | 攻 | 防 | 敏 | 敌方战斗属性 | 首胜 |
|---:|---|---:|---:|---:|---:|---|---:|
| 1 | 窃叶魇 | 180 | 14 | 2 | 4 | 暴击 4% | 30 |
| 2 | 衔环鸦 | 440 | 32 | 12 | 18 | 连击 15% · 闪避 10% | 60 |
| 3 | 苔衣魈 | 980 | 68 | 38 | 16 | 反击 20% | 110 |
| 4 | 照影狐 | 1,900 | 135 | 72 | 84 | 闪避 20% · 暴击 12% · 连击 15% | 200 |
| 5 | 铜炉祟 | 3,900 | 250 | 190 | 40 | 反击 25% · 击晕 15% | 360 |
| 6 | 无面客 | 7,600 | 440 | 320 | 170 | 连击 30% · 暴击 15% | 600 |
| 7 | 夜行枭 | 13,500 | 760 | 560 | 420 | 闪避 25% · 连击 25% | 1,000 |
| 8 | 蚀月蟾 | 23,000 | 1,280 | 920 | 230 | 吸血 20% · 反击 25% · 击晕 20% | 1,600 |
| 9 | 无相主 | 35,000 | 2,000 | 1,250 | 560 | 连击 35% · 暴击 18% · 击晕 17% · 吸血 12% · 反击 17% · 闪避 10% | 2,600 |

**战斗规则（`simulateTrial(player, enemy, rand)`，纯函数）**

- 玩家单位 `playerTrialUnit(equipped,tempers,rootLevel)` 的属性取 `characterAttributes(equipped,tempers)`；其 `crit` 用 `totalCritChance()` 覆盖为总暴击概率（18% + 九阶天成 + 灵心器纹/共鸣 + 装备暴击）。敌方直接用表中的 `ItemStats`。
- 先手：`agility` 高者；相同玩家先。每方有 `stunned` 标记；被击晕者轮到行动时消耗标记并停手一次。
- 一次主攻：先看防守方 **闪避**，命中率为 `1 - min(0.8, dodge)`；闪避则 `kind:'dodge'`、伤害 0、不触发后续。命中后普通伤害 = `max(1, round(攻击 × 1000 / (1000 + 防御)))`。
- **暴击**：`rand() < crit` 时伤害 ×1.6（`TRIAL_CRIT_MULTIPLIER`，双方通用；反击不判暴击）。**连击**：主攻命中且目标仍活着时，攻击方按 `combo`（≤0.8）掷一次，命中再造成一次 `kind:'combo'` 的伤害（可暴击）。**反击**：主攻命中且目标仍活着时，目标按 `counter`（≤0.8）掷一次，命中立刻 `kind:'counter'` 反打（不可暴击、不再引发反击或连击）。
- **击晕**：每次造成伤害后，若目标仍活着且尚未被晕，按攻击方 `stun`（≤0.8）判定，成功则目标的下一行动停手（`targetStunned=true`，文字追加「击晕！」）。**吸血**：每次造成实际伤害后，攻击方按 `lifesteal`（≤0.8）回复 `round(实际伤害 × 吸血)`，不超过自身最大气血（文字追加「吸血 +N」）。
- 事件 `TrialEvent = { round, source, target, kind, text, damage, crit, heal, targetStunned, hpPlayer, hpEnemy }`；`kind` 为 `attack | combo | counter | dodge | stunned`。`round = floor(turns/2)+1`。`TRIAL_MAX_TURNS = 60`（约 30 轮）；双方都活着时 `timedOut=true` 且 `victory=false`（劫数已尽）。

**HUD 演出**

- 复用器匣的暗木金线风格，外层 `#trial-panel.trial-panel` / `.trial-card`，宽 760px。头部 `镇祟塔 · 祟试` + `#trial-floor-label` + `#trial-reward`；竞技区左右 `#trial-player-side / #trial-enemy-side`（`--unit-color` 决定圆徽与气血色），中间 `#trial-round`；`#trial-log` 保留最新 3 条战报；底部 `#trial-tip` 和 `#trial-skip / #trial-done / #trial-retry / #trial-next`。
- 控制器发来 `trial-started` 后，HUD 先 `applyState(payload.state,false)` 同步首胜奖励与快捷格层数，再用 `setTimeout` 逐条播 `result.events`。默认每条 420ms；超过 32 条时 300ms 一条。每步随机读更新 `#trial-player-hp / #trial-enemy-hp`、气血条宽度与 `#trial-round`，并在受击方/行动方加短命 class（`.is-acting / .is-hit / .is-dodging / .is-stunned`）与 `.trial-float` 飘字（暴击、连击、反击、闪避、击晕、吸血各有样式）；音效调用 `audio.playTrialHit(crit,special)` 与 `audio.playClick()`。
- 结束 `finishTrialPlayback()`：隐藏 `#trial-skip`，显示 `#trial-result`（胜/败印 `#trial-result-seal`、标题 `#trial-result-title`、首胜 `#trial-result-reward`）；胜则 `#trial-next` 只在首通且还有下一层时出现，`#trial-done` 都有；败则出现 `#trial-retry` 与 `#trial-done`。`audio.playTrialResult(victory)` 播放胜负小调。
- `#trial-skip` 直接跳到最终结算（重建最近 3 条战报）；`Esc` 在演出中先跳过、再按才关闭；`×`、暗色背景、`#trial-done` 退出都会清计时器并发生 `ui:trial-closed`。`#trial-next` / `#trial-retry` 先 `closeTrialPanel()` 再发 `ui:start-trial`，控制器同步开下一场。打开器匣/属性面板不冲突；重置进度会收起祟试。

### 4.9 寻道化竖屏主界面与掉落选择（2026-12-20 当前版本）

**为什么重做**：用户反馈上一版仍不像《寻道大千》，明确要求玩法、交互界面、主界面、动画呈现都往原作的感觉靠；人物可分析原作特点后用同风格原创绘制，其他美术配置要统一，不要违和 AI 素材。本轮先做结构性的第一步。

**参考与边界**：界面/节奏研究自公开资料与试玩截图分析，包括机核的[界面 UX 分析](https://www.gcores.com/articles/173969)、星野应用汇的[新版图文与机制说明](https://m.syxxr.net/yard/game/48.html)、极游市场的[游戏介绍与门派/塔/装备说明](https://m.nysgxs.cn/az/774.html)、百度百科的[场景地图](https://baike.baidu.com/item/%E5%AF%BB%E9%81%93%E5%A4%A7%E5%8D%83/63355777)。只借鉴结构、节奏与气质：未复制任何角色、图标、字体、UI 贴图、文案或音频；临时参考截图放在 `art_src/ref-xddq/` 并会在交付前删除。

**竖屏主界面（900×1600）**

- 设计尺寸改为 900×1600（9:16），`#shell` 宽高分别用 `min(100vw, 56.25vh)` / `min(100vh, 177.7778vw)`，`#ui` 900×1600，`main.ts` 的 Phaser 配置也用 900×1600；桌面浏览器居中显示。旧横屏 `.side-panel` `.brand` 等 markup 已删除（旧 CSS 规则仍在文件里但不再命中），新结构见 `index.html` 顶部。
- **`.main-top`**：网格 `avatar / who / power / resources`——圆形「猿」字绿金头像 `.hud-avatar`、`.hero-line` `灵猿小妖 · 无名` + `.hud-realm` `都广之野 · 建木残根`、右上胶囊 `.power-row`（`#power` 道行）、下方四枚资源胶囊/按钮（2026-12-21 起最前新增可点 `#charges-btn` 桃露，随后 `#essence`、`#chops`、`#drops-stat`）。`.notice-bar` 是「传闻」金标签 + 一行提示。
- **`.stage-overlay`**（pointer-events none）：树根处 `.realm-block#root-block` 大字 `#root-name`（如九阶·合道）和 `#root-cap/#root-sub`；`.progress-line` 左为四段 `.ring-row#ring-row`（`#ring-pips > i`、`#ring-count/#ring-total`、2026-12-21 起新增 `#ring-chance` 掉率签），右为 `.root-action`（`#root-cost` + 金色渐变大按钮 `#root-upgrade-btn`「养根」）；下方 `#attr-cards` 四格横条（`#stat-attack/hp/defense/agility`，可点开详细属性）；最下一行 `#root-skill`。
- **`.equip-board`**（top 970px, 高 386px）：左侧 `#gear-grid` 4×3 器格（每格 44px 器位字形、已得时 20px 两字前缀、品质色、右上器阶 +N、左上护纹「护」；空格显示「未得」）；右侧 `.recent-card`（`#drop-count` + `#drop-log` 最近四条）。背景为半透明深青林色 + 金线描边。
- **`.bottom-meta`**：操作提示 + 右下 `#debug-btn`；**`.bottom-nav`**：`#auto-btn`、`#sound-btn`、中央 `#chop-btn`、`#trial-btn`、`#attr-btn` 五键。外侧四键是带方形墨印图标（自/音/祟/属）的 `.nav-btn`，含 `.nav-label` 与状态 `.quick-sub`（`#auto-state/#sound-state/#trial-tile-state`）；中央按钮是 190px 金色圆形大钮，书法「斧」`.chop-axe-glyph` + 「砍树」+「空格」+ `.chop-rings` 呼吸环。点 `#chop-btn` 与点树/按空格都走 `EVENTS.chop('manual')`。
- **CSS**：主界面全部新规则集中在 `style.css` 末尾「寻道式竖屏主界面（900×1600）」块；含 `.main-top/.hud-avatar/.notice-bar/.stage-overlay/.realm-block/.progress-line/.ring-row/.root-action/.root-upgrade-btn/.attr-cards/.equip-board/.equip-layout/.gear-cell/.recent-card/.bottom-meta/.bottom-nav/.nav-btn/.chop-btn/.chop-rings` 等；全局配色改成深青/墨绿/暖金（`--ink #061715`、`--paper-base #0c221f`、`--gold #e2b45a`）。旧面板/模态仍用暗木金线，与新主界面相合。

**视觉与动画**

- 原橘红 AI 立绘、程序赛璐璐版 `drawInkMonkey` 与 FLUX 水墨水彩版均退役。用户先要求调用美术工具、不要赛璐璐；随后又要求“和《寻道大千》里那种一样的风格，要有一定的动漫化”，并定下永久规则“以后所有有关美术素材的生成，都不要用赛璐璐式风格”。现主角为 **Stable Horde 的 Z-Image-Turbo**（匿名免费队列，seed 4150136267，768×1024，steps 8，cfg 1）生成的原创国风动漫小猿妖：赭棕高马尾束髻 + 朱红发带、粗眉斜飞、半眯琥珀金眼、狡黠坏笑 + 小虎牙、眉心朱砂，墨绿交领短袍 + 米白领缘、深褐护腕/腰带、铜扣、青玉佩、朱红腰带长飘带、深褐灯笼裤与布靴，肩扛厚重石斧、一手叉腰。粗黑手绘墨线 + 低饱和淡彩，带动漫表情与飘带造型，贴近寻道大千角色美术气质但形象原创。提示词/母图/处理记录见 `art_src/PROMPTS-ink-hero-v2.md`、`art_src/hero-ink-v3/`。母图经本地 Canvas 四边泛洪去底（暖米纸底 `rgb(246,238,218)`，第二轮容差 46 去掉浅色描边）、按包围盒裁边、缩放成 **598×800** 透明 `src/assets/char_hero_ink.png`（519,027 bytes）。`ChopScene.preload()` 以 `this.load.image('inkHero', heroUrl)` 加载，`hero.setFlipX(true)` 面向树；`CHAR_X=708, CHAR_Y=776, HERO_HEIGHT=350`，砍树时 `charRoot` 向左探身回正（`x: CHAR_X - (crit?20:12)`, `angle: crit?-10:-7`）。
- `art.ts` 的 `drawBackground` 重写为 900×1600 的深青墨林：月轮与月晕、三层青黛远山、云气、林间草地、垂枝树影、飞鸟、金色/青色灵屑、纸面颗粒、暗角；`TREE_X=405,TREE_Y=820,TREE_SCALE=0.86`，`RING_X/RING_Y` 由年轮刻印坐标自动换算。
- 主界面按钮/进度/图标/牌面与背景、树、粒子全是程序绘制或 CSS；唯一位图是 Z-Image-Turbo 生成后透明处理的国风动漫主角。动画：中央巨斧 `.chop-rings` 呼吸、按钮 hover/active 缩放、`.gear-cell.flash`、新录/战报/器纹既有的弹入与浮动动画；砍树动作是整身探身 + 树体轻摆 + 粒子 + 震屏。

**掉落选择（玩法手感）**

- `chop()` 守卫加上 `pendingDrop`；`forceDrop`/`onStartTrial` 也拒绝在待选择时执行。自动计时器 `syncAutoTimer()` 在 `pendingDrop` 存在时清空，选择后重建。
- 不出/不自动处理：正式路径 `autoResolveChoice=false` 时，`chop` 命中掉宝才生成 drop（随机逻辑见下一节 4.10），先入账年轮技凝髓的灵髓、用掉落前的 `equipmentEffects` 判回响；设置 `pendingDrop={item,source,crit,comboTriggered,ringBefore,ringSkillEssence,runeRingGained,powerBefore}`；发出的 `ChopResult.drop=null`（只做砍击/年轮动画），再发 `EVENTS.dropChoice` `DropChoicePayload`（item/current/canEquip/powerBefore/powerOnEquip/powerOnDismantle/essenceOnDismantle/state）。待选择时 `drops` 与装备都不变。
- `ui:drop-choice`（'equip'|'dismantle'）→ `controller.onDropChoice` → `resolvePendingDrop`：equip 在 `current?.locked` 时拒绝，否则入器位，outcome 为 `new`/`better`；dismantle 不改器位，按当前 `essenceBonus` 算基础灵髓 12% 并入账，outcome `duplicate`；两者都 `drops+=1`、`pendingDrop=null`、`syncAutoTimer()`、`saveNow()`，再发 `drop-resolved`（完整 ChopResult，含 ringSkillEssence/回响/前后道行）。神/圣/道随后仍 `maybeOpenReveal`。
- HUD：`#drop-choice`（z-index 46，底部弹出，盖住器格与底部导航上方）— HUD `onDropChoice` 填充 `.drop-choice-quality/name/delta/glyph/sub/stats/rune/current`、四维 `.choice-primary-grid` 对比箭头（新/↑N/↓N/—）、`.choice-battle-chips`、可得灵髓、当前器位与锁定；`onDropResolved` 关闭、applyState、写最近所得、换装时闪器格。Esc/F1 不关闭面板，必须选一个；重置会清 `pendingDrop` 并由 HUD 关闭。场景 `handleDropChoice` 触发 `playDropEffect(item)`（光柱/光团/星屑）。
- `forceDrop` 保持旧行为（立即 `resolveDrop`，可弹新录），确保调试和旧验收；测试辅助 `setAutoResolveDropChoice(true)` 让 chop 走自动“道行更高替换否则分解”合并结果路径、不弹面板。2026-12-21 又加两个测试辅助：`setLegacyDropTiming(true)` 退回旧四次固定掉宝且不消耗随机数，`setUnlimitedChopCharges(true)` 不扣桃露。smoke 的 `waitForGame` 默认打开三者；专门的随机掉率/桃露用例关闭后两者，旧流程与迁移上下文不受影响。


﻿### 4.10 随机掉率与桃露（2026-12-21 当前版本）

**用户要求**：把装备掉率调得更有随机性，不要固定每四次掉一个；砍树次数不能无限，要像《寻道大千》那样通过多种途径获取砍树机会。

**随机掉率（正式玩法，`legacyDropTiming=false`）**

- 在 `rules.ts` 新增 `DROP_CHANCE_BASE = 0.06`、`DROP_CHANCE_PER_RING = 0.075` 与 `dropChanceForRing(ring) = Math.min(1, 0.06 + Math.min(RING_NEED, Math.max(0, ring)) × 0.075)`。`RING_NEED` 仍是 4，但语义从“四刀必掉的阈值”改成“年轮机缘的封顶档位”。
- `controller.chop()` 的正式分支：先按原逻辑给 `ring` 加值（普通 +1、手动暴击 +2 或九阶天成 +3、连击 +1），`ring = Math.min(RING_NEED, ring)`；再独立跑 `if (this.random() < dropChanceForRing(ring)) { drop = createDrop(...); ring = effects.retainPoint ? 1 : 0; }`。所以年轮 1/2/3/4 点时的掉率分别是 13.5% / 21% / 28.5% / 36%；**年轮 4 点未命中时保持在 4 点，下一刀仍按 36% 掷，并非必掉**。掉落后归零，三阶「回环」保留 1 点；回响器纹随后按装备概率尝试再 +1（新正式模式可留到 4 点；旧 legacy 测试分支仍是旧上限 3）。
- 与旧系统的衔接：`ringSkillEffects.essenceOnDrop` 凝髓仍只在命中掉宝时 +2 灵髓；`critChanceBonus` 与 `critRingBonus` 仍由 `totalCritChance()` / 年轮加成生效；`equipmentEffects.ringBonusChance` 仍只对「回响」器纹生效。`forceDrop()` 不参与随机判定，仍立即生成指定品质（调试/旧验收）。`setLegacyDropTiming(true)` 仅供旧长流程回归，正式默认 false。
- 年轮技描述同步改为：回环「每次掉宝后仍保留 1 点年轮」；凝髓「每次掉宝额外获得 2 点灵髓」；天成不变。`runeSummary('ring')` 改为「掉宝后，N% 概率多留 1 点年轮」。`HUD.applyState` 显示 `#ring-chance`（下一刀至少 +1 点年轮后的保底掉率，0 年轮显示 14%、满 4 显示 36%）并给 `#ring-row` 设置 title，写明公式、封顶与“并非必掉”。

**桃露（砍树次数）**

- 常量：`CHOP_CHARGE_INITIAL=15`、`CHOP_CHARGE_CAP=30`、`CHOP_CHARGE_INTERVAL_MS=180000`、`DAILY_DEW_CHARGES=10`、`TRIAL_FIRST_CLEAR_CHOP_CHARGES=3`、`ROOT_UPGRADE_CHOP_CHARGES=3`、`CHARGE_EXCHANGE_COST=24`、`CHARGE_EXCHANGE_AMOUNT=3`；`GameState` 新增 `chopCharges / chopChargeAt / dailyDewDate`。存档仍是 `jianmu-save-v6`、`version:6`；旧 v1–v6 与木灵 v7 迁移时缺省 `chopCharges=30`、`chopChargeAt=Date.now()`、`dailyDewDate=''`。
- 自然回气：`refreshChopCharges(state, now)` 只在未满时按经过的完整 3 分钟增加，离线也算，到 30 停；`nextChopChargeMs` 供 HUD 倒计时。控制器构造时先刷新一次并保存；之后 `setInterval` 每秒跑 `onChargeTick`，有增加才 `syncAutoTimer()` + 存档 + `emitState('charges')`，同时每秒发轻量 `chargeTick({nextInMs})` 给 HUD 更新倒计时与进度条。把 `chopChargeAt` 在满额之下每次消耗时若原来是满 30 则重设为当前时间，确保从满额掉下来后重新计时。
- 消耗与拦截：正式 `chop()` 在读取随机数前先结算回气；`chopCharges<=0` 则发 `chop-blocked`，不增加 `chops`、不掷掉宝、不响应；否则扣 1 次。`syncAutoTimer()` 额外要求 `chopCharges>0`（或测试辅助 unlimited），所以最后一刀后自动停止且 `autoChop` 状态保留，回气到账的 tick 会重新启动；待选择 `pendingDrop` 期间同样由计时器守卫与 `chop()` 守卫拦截。
- 获取途径：`onClaimDailyDew` 用 `localDateKey()` 的本地 YYYY-MM-DD 限制每天领取一次 +10（到上限按剩余空间折算，满额不领也不记录日期）；`onBuyChopCharges` 检查余量≥3 且灵髓≥24，扣 24 灵髓并 +3；`onUpgradeRoot` 晋阶附赠 +3；`onStartTrial` 首通每层附赠 +3。后两者在实际到账时才增加，payload 加 `chopChargesGain`（到上限可能为 0）；HUD 用 `#hud-toast` 显示提示，祟试结算行显示「砍树次数 +3」。所有途径都是游戏内数值/日常，不接广告、付费或联网。
- 测试辅助：`debugSetChopCharges(count, chargeAt?)` 设值并广播 `stateSync('charges')`；`debugGrantChopCharges(amount)` 补桃露并刷新。`setUnlimitedChopCharges(true)` 仅测试用；正常传 false。`SyncReason` 增加 `'charges'`；`RootUpgradedPayload`、`TrialStartedPayload` 新增 `chopChargesGain`；`ChopResult` 在 4.11 又加 `dropChance / dropRollHit` 两字段。`bus.ts` 新增 `chopBlocked`、`chargeTick`、`uiClaimDailyDew`、`uiBuyChopCharges`。
- UI：顶部 `#charges-btn.res-pill--charges`（桃印 + `#chop-charges` + `/30` + ＋）→ 打开 `#charge-panel`（z-index 44）；面板 `.charge-card` 包含 `#charge-close`、`#charge-panel-count`、`#charge-panel-timer`、`#charge-regen-fill`、`#daily-dew-btn`、`#buy-charge-btn`、`#charge-tower-count` 与获取途径四行。`#chop-btn` 下方 `.chop-hint` 显示 `余 N 次`/`桃露不足`，空态 `#charges-btn.is-empty`、`#chop-btn.is-empty`；`onChopBlocked` 给桃露胶囊 bump 动画并 toast。`#hud-toast` 2.4s 后自动隐藏。`applyState` 同步 `#chop-charges`、`.chop-hint`、空态、`#ring-chance`，面板开着就重新 `renderChargePanel()`；`chargeTick` 只刷新 `updateChargeTempo()`。Esc/×/点暗色背景关面板；面板开着时 main.ts 的 Space 不再触发砍树。CSS 在文件末尾新增「桃露（砍树次数）、随机机缘掉率与提示」段。
- 自动验收：旧流程通过 `setLegacyDropTiming(true)` + `setUnlimitedChopCharges(true)` 保持原断言；新增专用段（详见脚本）验证全 4 点仍可因随机值 0.99 连续不中、随机值 0.35 才命中；桃露 8→4→3、耗尽到 0 与再次点击不砍/`hud-toast`、自然回气 tick、每日晨露 +10/日期锁、灵髓 24→3 次、养根 +3、祟试首通 +3。截图新增 `docs/screenshots/m0-12-charge-panel.png`。


﻿### 4.11 每日修行与砍树出手感（2026-12-21，用户同意后新增）

**日课（每日修行）**

- 用户在确认建议后同意“先做每日修行 / 悬赏，然后补砍树出手感”。`DAILY_TASKS` 四项：
  - 挥斧 `dailyChops >= 5` → 桃露 +2、灵髓 +8
  - 择器 `dailyLootActions >= 2` → 桃露 +1、灵髓 +15
  - 精进 `dailyUpgrades >= 1` → 桃露 +1、灵髓 +20
  - 试炼 `dailyTrialWins >= 1` → 桃露 +3、灵髓 +20
- `GameState` 新增 `dailyDate / dailyChops / dailyLootActions / dailyUpgrades / dailyTrialWins / dailyClaimedMask`，仍存 v6；旧档缺省当天日期、0、mask 0。`ensureDailyReset(state,now)` 按本地日历日重置五字段（date/counters/mask），在构造、chop、掉落结算、强化、开祟试及每秒 `onChargeTick` 调用。**不设断签惩罚，不强制连续签到**。
- 真实递增：`chop` 过桃露检查后 `dailyChops++`；自动结算掉落或 `onDropChoice` 后 `dailyLootActions++`（`forceDrop` 与 debug 不计）；`onTemperSlot/onRefineRune/onReforgeRune` 成功后 `dailyUpgrades++`；`onStartTrial` 任意楼层胜利 `dailyTrialWins++`。错误参数/未完成/已领/弹窗进行中一律拒绝领取。
- `ui:claim-daily-task`（taskId 0–3）→ `onClaimDailyTask`：检查完成后置 `dailyClaimedMask |= 1<<taskId`，桃露通过 `grantChopCharges` 截到上限 30，灵髓 +reward，`syncAutoTimer/saveNow/emitState('charges')`，toast「日课「title」完成 · 桃露 +N · 灵髓 +N」。四项全领每天合计 7 桃露、63 灵髓。`debugSetDaily(partial)` 供验收直接写进度/测试跨日 tick。
- UI：原静态 `.notice-bar` 改成可点 `#daily-btn.notice-bar.daily-bar`（「修行」金签 + `#daily-summary` + `#daily-badge` 已领/4 + ›）。`updateDailyBar(state)` 在 applyState 刷新摘要（今日修行 · 已完成 n/4 · 点此领取桃露与灵髓）、claimed/total 徽标、`is-all-claimed` 与 title。`#daily-panel` 复用 `.charge-panel`/`.charge-card` 的深青金线模态（z-index 44），内有 `#daily-close`、`#daily-progress` 与动态 `#daily-tasks`。`renderDailyPanel` 逐项生成 `.daily-task`（`.is-complete/.is-claimed`）、`.daily-glyph`、`.daily-title`、`.daily-desc`、`.daily-count`、`.daily-reward`×2、`button.charge-act.daily-claim[data-task]`；`#daily-tasks` 用事件委托发 `ui:claim-daily-task`。打开时关闭器匣/属性/桃露面板；Esc/×/暗色背景可关；`onKeyDown` 与 `main.ts` 的 Space 守卫加入 `#daily-panel`；`onDropChoice`/reset 也关它。新 CSS 在文件末尾「每日修行（日课）」段。截图 `m0-13-daily-panel.png`。

**砍树出手感**

- `ChopResult` 新增 `dropChance`（本刀正式随机命中率，legacy 测试辅助或 debug 为 0）与 `dropRollHit`（是否命中；pending 掉落首帧 `drop:null` 但此值 true）；`PendingDrop` 存 `dropChance` 并在 `drop-resolved` 结果继续带上，掉落选择流程不变。
- `ChopScene.handleChopResult`：手动正式随机命中时飘「机缘已至 · 掉宝」；未命中飘「机缘未至 · 掉率 N%」（20px 淡青绿；满 4 点用 23px 亮金，950ms）；自动砍树不飘“未中”文字避免刷屏。命中掉宝仍走原有品质色光柱/光团/星屑与替换分解面板/新录。
- `playChopAnimation` 先调用 `playSlashArc(crit)`：在 `(606,605)` 用 Phaser.Graphics ADD 画半透明手绘月牙形斧光（crit 外 188 / 内 152，否则 164 / 132；内芯亮线；300/260ms 旋转 36°、放大至 0.94/0.83、淡出销毁）。它与整身探身、树体轻摆、年轮光晕、落叶木屑、暴击火花、震屏、声音叠加，不影响结算。
- 验收：smoke 旧断言通过；新增日课专用段（详见脚本）：跨日 tick 清零、顶部/面板初始态、真实砍 5 刀、两轮真实随机掉宝、真实淬炼一次、真实祟试胜利；四项完成后领奖精确校验桃露 +2/+1/+1/+3、灵髓 +8/+15/+20/+20、mask 15、按钮「已领」禁用、顶部 4/4 与圆满态；关闭再开不重复发奖。砍树手感通过临时截帧（暂停 tween）人工检查斧光与飘字，临时预览已清理。


﻿### 4.12 境界与渡劫首版（2026-12-21，用户同意后新增）

**结论**：在每日修行与砍树出手感落地后，用户同意“接下来直接开始做境界与渡劫首版”。首版做成独立的角色修炼线：`realmLevel`（0–8，九境）与 `cultivation`（修为），不替代建木根脉。

**数据与规则（`src/rules.ts`）**

- `REALMS: RealmDef[]`：`{id,name,title,requiredCultivation,attack,hp,defense,agility,power,rewardEssence,rewardCharges}`。九境及门槛：引气(0,需30)→筑基(1,需90)→结丹(2,需220)→元婴(3,需480)→化神(4,需900)→炼虚(5,需1600)→合体(6,需2800)→大乘(7,需4800)→真仙(8,圆满)。首次进入各境（index≥1）的逐级增量/累计：筑基 +4/+40/+2/+2/+24（灵髓20、桃露3）；结丹累计 +10/+100/+5/+5/+64（35/3）；元婴 +19/+190/+9/+9/+124（60/3）；化神 +31/+320/+15/+14/+214（100/3）；炼虚 +47/+500/+23/+20/+339（150/3）；合体 +67/+740/+33/+28/+504（220/3）；大乘 +93/+1060/+46/+38/+724（320/3）；真仙 +133/+1560/+64/+53/+1044（500/5）。`引气`起始无加成。
- 修为来源：`CULTIVATION_PER_CHOP=1` 每次有效砍树；`dropCultivationGain(qualityIndex)=2 + 品质档位`（凡品2…道品10）每次实际结算掉落；`trialCultivationGain(floorNumber)=6 + 层数×2`（第1层8…第9层24）每次祟试胜利。`addCultivation(state,amount)` 只增加到当前门槛并截断；`forceDrop` 与 debug 帮助不计。
- `GameState` 新增 `realmLevel / cultivation`，仍 `version:6`、`jianmu-save-v6`；旧档缺省0/0，parseSave 将 cultivation 截到当前门槛。helper：`clampRealmLevel`、`realmDefAt`、`cultivationRequired`、`realmStatBonus(level)`（累加 `REALMS[1..level]`）。
- **所有属性结算接入境界**：`characterAttributes(equipped,tempers,realmLevel=0)` 把累计攻击/生命/防御/敏捷加到基础四维；`totalPower(equipped,tempers,realmLevel=0)` 加上累计 power；`playerTrialUnit(equipped,tempers,rootLevel,realmLevel=0)` 把 realmLevel 传给属性。controller 与 HUD 的全部调用点（砍树属性、道行前后、dropChoice power、resolveDrop、HUD applyState 四维/道行、祟试 playerTrialUnit）都传 `state.realmLevel`。`totalCritChance` 收 attributes 即可，无需额外参数。

**渡劫流程（`controller.onBreakthrough`）**

- `ui:breakthrough` 触发；guard revealOpen / trialActive / pendingDrop；要求 `realmLevel < REALMS.length - 1` 且 `cultivation >= requiredCultivation`。成功后 `realmLevel += 1`、`cultivation = 0`、`essence += next.rewardEssence`、`grantChopCharges(next.rewardCharges)`（实际到账计入 payload.rewardCharges；满30则0）、`syncAutoTimer()`、`saveNow()`；`audio.playBreakthrough()` 后发 `EVENTS.breakthrough` `BreakthroughPayload = {previousRealm,realmLevel,realmName,realmTitle,rewardEssence,rewardCharges,state}`。**首版必定成功，不消耗桃露/灵髓**。`debugSetCultivation(cultivation,realmLevel?)` 测试用；修为满但未点渡劫前 continued gains cap 在门槛，不会丢失已有进度。`debugSetChopCharges`/`debugSetDaily` 仍独立工作。
- `bus.ts` 新增 `breakthrough`、`uiBreakthrough`；`SyncReason` 无需新增（用 event payload 更新 HUD）。`ChopResult` 的 dropChance/dropRollHit 保持 4.11。

**界面与演出**

- 主界面 `.stage-overlay` 在 `#root-block` 与 `.progress-line` 之间加 28px `#realm-strip`（top:742px; left/right:62px；背景淡金半透明渐变）：`境界` label → `#realm-name` → `.cultivation-bar[role=progressbar]`（`#cultivation-fill` 宽度百分比 + `.cultivation-shine` 流光）→ `#cultivation-count`（`n / required`；最终 `道法圆满`）→ `button#breakthrough-btn`（disabled 未满；ready `is-ready` 金光与脉冲；最终 disabled 文案「已证真仙」）。`.realm-strip.is-ready .realm-name/.cultivation-bar i` 提亮 + 发光；`.is-max` 最终状态。窄屏/截图由 smoke 的 900×1600 验收。
- `Hud.renderRealm(state)` 在 applyState 中调用；设置 `aria-valuemin/max/now`，以及 `#realm-strip.title` 多行文本：当前境界 · 题词、修为需求、下一境名与题词、本次奖励、累计境界加成、修为来源、渡劫不扣资源。`breakthroughBtnEl` 点击（非 disabled）发 `ui:breakthrough`，并 blur 防空格反复触发。`Hud.onBreakthrough(payload)`：`applyState(payload.state,true)` 然后填 `#breakthrough-realm/#breakthrough-title/#breakthrough-reward`（奖励含灵髓/桃露），显示 `#breakthrough-overlay`，重启 CSS 动画，1880ms 后 hidden；reset 清 timer 并隐藏；`onKeyDown` 与 main.ts Space 在 overlay 显示时拦截。
- 新 CSS 文件末尾「境界、修为与渡劫」段：`.realm-strip` 各元素；`.breakthrough-overlay`（z-index 85，绝对铺满，pointer-events:auto，radial 暗幕 + blur，1.85s `breakthroughVeil`）；`.breakthrough-flash` 闪白；两枚 `.breakthrough-bolt--a/--b`（clip-path 闪电剪影，1.2s `breakthroughBolt` 步进闪动，延迟0.12/0.4s）；`.breakthrough-content` 金边深青卡（`破` 金印、`雷劫已渡 · 破境重生`、68px 境界名、26px 题词、奖励行，1.75s `breakthroughContent` 进入居中放大→淡出）；`breakthroughReady` 呼吸。
- `ChopScene.handleBreakthrough(payload)`：`camera.flash(360,255,240,196)` + `shake(360,0.006)`；角色处 `fxGlow` 放大淡出 + `fxBeam` 金色光柱上升 + 星屑/落叶；`floatText('境界突破 · '+realmName, TREE_X, RING_Y-228, 42px, 1900ms)`，420ms 后题词；`audio.playBreakthrough()`（两声低雷+七音上行）。`bus` 在 `bindBus/handleShutdown` 配对 on/off。
- 自动验收：smoke `powerOf` 和 `expectedAttributes` 均加 `REALM_POWER_BONUS / REALM_ATTRIBUTE_BONUS` 累计表；新增 realm 段（日课之后、迁移 contexts 前）：初始境界/按钮 disabled；真实砍一刀 cultivation=1；随机序列 `[0.99,0.99,0.01,0.01]` 真掉凡品 → +1 砍 +2 掉 =4；祟试首层胜 → +8 =12 并关闭；`debugSetCultivation(30,0)` → 按钮 enabled、is-ready、title；点渡劫 360ms 后 → realmLevel1、修为0、灵髓+20、桃露+3、道行+24、顶部属性/道行含境界加成、名称筑基/0-90/按钮重新 disabled；overlay 可见并显示「筑基 / 道基初成 / 灵髓 +20 · 桃露 +3」，截图 `m0-14-breakthrough.png`，约1.9s 后自动隐藏；修为不足再发 ui:breakthrough 无效果；`debugSetCultivation(4800,7)` → 大乘满、渡劫入真仙、`道法圆满`、按钮 disabled「已证真仙」、overlay 真仙。


﻿### 4.13 器纹流派、祟途三签与便捷操作（2026-12-21，用户同意“把这些做了”）

**器纹流派深化**

- 在既有 `RUNE_RESONANCE_THRESHOLDS=[3,6,9]` 的数值共鸣之上，每派达到 3/6/9 件解锁行为流派。`RUNE_SCHOOL_VALUES`（重数0–3）：灵心·破势 `[0,1,1,2]` 暴击额外年轮；回响·连流 `[0,1,1,2]` 连击额外年轮；凝髓·积微 `[0,1,2,3]` 每次掉宝额外灵髓；通明·回流 `[0,0.1,0.2,0.3]` 自动砍树返还本次桃露概率。`RUNE_SCHOOL_NAMES`/`runeSchoolValue`/`runeSchoolEffectSummary` 统一说明；原有数值共鸣完全保留。
- `EquipmentEffects` 新字段 `critExtraRing/comboExtraRing/essenceOnDropBonus/autoChargeRefundChance`，由 `equipmentEffects` 依当前 runeCounts 算；原有 `critChanceBonus` 等不变。`chop` 先取 `gearBefore`：暴击公式 `2 + effects.critRingBonus + gearBefore.critExtraRing`；连击 `ring += 1 + gearBefore.comboExtraRing`。`ChopResult/PendingDrop` 新增 `schoolEssenceGain`、`chargeRefunded`；积微灵髓在掉落结算时入账并记 schoolEssenceGain，`resolvePendingDrop`/`appendLog` 不漏；回流只在 `source==="auto" && !unlimitedChopCharges && gearBefore.autoChargeRefundChance>0 && chopCharges<CAP` 时消耗一次 random，命中桃露+1且 `chargeRefunded=true`（unlimited 测试模式不掷）。Scence 新飘字「积微 · 灵髓 +N」「回流 · 桃露返还」。
- 掉落对比：`#drop-choice-rune` 保留，新增 `#drop-choice-school`；`Hud.onDropChoice` 计算替换前后四派件数及共鸣重数，亮金显示点亮新流派（`点亮「灵心·破势」：暴击时额外得 1 点年轮`）或失去旧流派，无变化时显示已有或差几件。详细属性面板 `renderResonance` 追加 `.resonance-school` 行。CSS 末尾「器纹流派深化 / 祟途三签」段含 `.drop-choice-school(.is-up)` 与 `.resonance-school(.is-active)`。
- 自动验收：强制三件并真实触发（见 AGENTS 185 后新 bullet）；summary `schoolTest {critRing:3, comboRing:3, essenceBonus:1, autoRefund:true}`；广播 `drop-choice` 预览 2+1 灵心 → `#drop-choice-school` 含点亮。`m0-11-drop-choice.png` 现含流派预告行。

**祟途三签（祟试层间三选一）**

- `TRIAL_BOONS`：破锋签 edge（攻+12%、暴击+6%）、镇岳签 guard（生命+18%、防御+15%、反击+6%）、流云签 wind（敏捷+15%、连击+8%、吸血+5%）。`trialBoons: TrialBoonId[]` 仅内存、跨层保留、可同名叠加；`applyTrialBoons(playerTrialUnit,boonIds)` 先汇总再乘四维/加战斗率/封顶。关闭祟试、重试、退下、reset、刷新都会清空；不是存档字段。
- 流程：`onStartTrial`（guard、清空 boons → `startTrialNow`）；`startTrialNow` 应用 `this.trialBoons`，payload 新增 `boons`；首通胜利且还有下一层时 `lastTrialCanContinue=true`。HUD `finishTrialPlayback` 保留 `#trial-next` 可见且文案「择签 · 下一层」；`nextTrial()` 现在只打开 `#trial-boon-overlay`（不再 close+start）。`#trial-boon-options` 由 `TRIAL_BOONS` 生成三个 `button.trial-boon-option[data-boon]`；点击后禁用三钮并发 `ui:choose-trial-boon`。`onChooseTrialBoon(id)` 校验 `lastTrialCanContinue && trialActive` 与合法 id，push、清 flag、`trialActive=false`、`startTrialNow()`，不经关闭；HUD 收到新 `trialStarted` 后 `onTrialStarted` 隐藏遮罩并重绘 `#trial-boons`（`.trial-boon-chip` 显示 glyph/名/×次数，title 说明效果）。`onTrialClosed/onReset` 清空 boons/flag；`closeTrialPanel` 隐藏遮罩。
- 样式：`#trial-boons` 位于 `.trial-head` 后；遮罩在 trial-card 内绝对定位 z-index12、深棕金边 `.trial-boon-sheet` + 三张 gold glyph 选项（悬停浮起、disabled 变暗），`trialBoonIn` 入场；截图 `m0-15-trial-boons.png`。自动验收：原祟试流程第一层结果→开遮罩→选 edge→第二层，玩家攻击 985→1103、`#trial-boons` 含「破锋签」；第二层→选 guard→第三层，吉签条含「镇岳签」，完整战斗通过（日志因变强可能更短，断言 1–3 行）。

**便捷操作（QoL）**

- 连砍五斧：`#charge-panel` 新增 `.charge-section--batch` / `#multi-chop-btn`；HUD 按 `min(5,chopCharges)` 显示，0 或自动砍树中禁用。点击发 `ui:multi-chop` 并关闭桃露面板；控制器 `multiChopRemaining/multiChopTimer`、`onMultiChop(count)`、`continueMultiChop()`、`cancelMultiChop()`：每 160ms 一刀最多 count（封顶10），遇 reveal/trial/pending/autoChop/桃露不足立即停并作废剩余；`onStartTrial/onReset` cancel。每刀正常结算桃露、回气、修为、流派、日课；若进 pending 或新录要玩家处理，不自动选择。自动验收 `multiChopTest {chops:5, charges:5}`、点击后约1.05s 完成且面板关闭。截图 `m0-12-charge-panel.png` 已包含「便捷连砍」区。
- 合并重复飘字：`ChopScene.activeFloats: Map<text|x|y, Text>`；`floatText` 同 key 先 killTweensOf/destroy 旧字再新建，onComplete 仅当前 map 指向自己时 delete。自动/连点重复“暴击”“连击”等不再叠字；不同文案/位置照样并存。
- 未做“自动跳过明显更差遗物”：有意保留“每次掉落先看替换 / 分解”的核心取舍；若要加，应该是可选项且默认关。


﻿### 4.14 藏器匣与换装预设（2026-12-21，用户同意后新增）

- 数据：`STASH_CAPACITY=24`、`GEAR_PRESET_COUNT=3`、`GEAR_PRESET_NAMES=[甲,乙,丙]`、`GearPresetSnapshot { equipped:(Item|null)[]; tempers:number[] }`；`GameState` 新增 `stash: Item[]`、`gearPresets:(GearPresetSnapshot|null)[]`，仍 v6。`parseSave` 校验旧档缺失的 stash / presets 并裁剪（最多24件，预设固定3项）；刷新保留。
- 旧器去向：`resolveDrop` / `onDropChoice(equip)` 换上遗物后若原槽有旧器：`stashOldItem` 在未满时入匣；仓满时按旧器 `power×0.12×(1+装备前凝髓加成)` 折算灵髓并计入 `essenceGain`（不会凭空丢器）。`DropChoicePayload` 新增 `stashCount / willStashOld / overflowEssence`；`#drop-choice-stash` 显示归匣 / 仓满化灵髓 / 空槽 / 护纹锁定。`appendLog` 非 duplicate 时用总 `result.essenceGain` 显示总灵髓收益。
- 控制器：`ui:stash-equip` → `onStashEquip(index)`：未护纹当前器位存在则与藏器互换，否则收入空器位并移除匣内项；护纹锁定拒绝。`ui:stash-dismantle` → `onStashDismantle` 按凝髓加成分解入账并移除。`ui:save-gear-preset` → `onSaveGearPreset(index)` 深拷贝当前整套 equipped（cloneItem=JSON 复制）与 tempers 存入预设，不改变当前；`ui:apply-gear-preset` → `onApplyGearPreset(index)` 与预设整套互换 equipped/tempers，当前器装进入该预设格以便再换回（可换出护纹件，因为显式操作）。所有 guard reveal/trial/pending；saveNow + emitState('settings')，apply/equip 还 syncAutoTimer；不修改 chop/修炼等结算。
- UI：十二器标题右侧 `#stash-btn`「藏器匣 N/24」；`#stash-panel` 模态（z-index50，846px 深林金边 `.stash-card`，超大内容可滚）：头部藏印/标题/说明、`#preset-list` 三张 `.preset-card[data-preset]`（空→存入当前；已存→穿戴+覆盖；显示件数 / totalPower(preset.equipped,tempers,state.realmLevel) / 器阶合计）、`#stash-list` 六列 `.stash-item[data-stash-index]`（品质色、有效道行、选中金边）、`#stash-empty`、`#stash-detail-text` 与 `#stash-equip-btn`（换装（交换）/收入器位/护纹锁定）、`#stash-dismantle-btn`（显示预计灵髓）。`renderStashPanel` 在 applyState 中随状态刷新（打开时），open/close 管理选择与其它模态互斥、Esc 关闭、Space 守卫含 `#stash-panel`；reset/onDropChoice 关闭。CSS 末尾 `.equip-head-right/.stash-* / .preset-* / .drop-choice-stash`。
- 自动验收（连砍后、迁移前）：清空后构造强器 `resolveDrop` → 旧器入匣、新器在身；打开面板读 1/24、3 个预设卡、1 条藏器；选中→换装（交换）→面板仍开；存预设甲 → `gearPresets[0]`首件=旧id；截图 `m0-16-stash.png`；修改当前首件 power+777 再穿戴 → active 恢复快照、预设存修改版；分解藏器 → stash 0、灵髓增、空提示；Esc 关闭。summary `stashTest {replaceOutcome:'better',stashAfterReplace:1,stashAfterSwap:1,presetSaved:true,presetSwapped:true,dismantledStash:0}`。注意旧存档 parse 与快速验收中的 fake payload 应带新字段（HUD 已 `??` 兜底）；现有旧流程 assert 全部保持通过。


﻿### 4.15 终章镇祟王与镇祟真人（2026-12-21）

- `TRIAL_FLOORS` 扩至 10 层：第10层 `镇祟王`（hp48000, atk2300, def1350, agi580, combo.35, crit.16, stun.15, lifesteal.12, counter.18, dodge.08, reward5200），`TrialFloorDef.boss?` 携带 `TrialBossDef`（enrageAt .5, 攻击×1.3 吸血+0.1, heavyEvery3 ×1.5）。`simulateTrial` 新增可选 boss 参：每三次敌方出手主动攻击「祟爆！」×1.5；每个完整回合结束后检查敌方半血，首次触发一次 `phase` 事件并永久强化本场敌方攻击/吸血。`TrialEventKind` 加 `'phase'`，phase 的 damage 字段暂存强化后的攻击值。普通层与旧调用不变。
- UI：`renderTrialEvent` 处理 phase（敌方区持久 `is-enraged`、飘「狂祟」、同步 `#trial-enemy-atk`、写战报，血量不变）；`renderTrialUnit` 清除 `is-enraged`；终章胜利标题「镇祟塔圆满」、tip「十层皆净…」、无下一层按钮。静态与动态层数文案 9→10（index / 充值面板 / HUD / smoke 层标）。`towerCleared` 最大值自动为 10，仍 v6，无新字段。
- 荣誉：`applyState` 在 `towerCleared >= TRIAL_FLOORS.length` 时将 `#honor-title` 设为「镇祟真人」+ `.is-honor`，`.hud-avatar` 加 `.is-zhensu`；trial-tile-state「圆满」。CSS `.main-top .hud-realm span.is-honor`、`.main-top .hud-avatar.is-zhensu`、`.trial-side.is-enraged …`、`.trial-float--phase`。
- 自动验收 `bossTest`：主页面设 towerCleared=9、realm8、桃露10，临时换成合成测试器（attack5200/hp36000/def1500/agi900/combo.3/crit.3，固定随机0.5；仅主页面，迁移独立 context），开第10层。payload victory=true、rounds24、phaseEvents1、heavyEvents7、firstClear=true、reward5200、hasNextFloor=false、towerCleared10；灵髓+5200、桃露+3；honor-title 镇祟真人 / is-honor、avatar is-zhensu、tile 圆满。等敌方区 `.is-enraged` 后截 m0-17-boss.png（敌方攻击同步 2990）；trial-skip 后标题「镇祟塔圆满」/「灵髓 +5,200」/tip「十层皆净」/ next 隐藏；关闭后截 m0-18-victory.png（主界面金色称号、金框头像、圆满）。summary：`bossTest {victory:true,rounds:24,phaseEvents:1,heavyEvents:7,towerCleared:10,reward:5200}`。


﻿### 4.16 基础版打磨：修行手札与上下文提示（2026-12-21）

- 动机：基础系统已收口，下一步不是继续加系统，而是降低新玩家上手成本与信息负担。首版打磨：首次打开自动弹出手札，底部控制提示随状态给出下一步；不改变任何数值与存档结构。
- 手札：`#guide-panel`（z-index62，暗幕+模糊）内 `.guide-card` 808px：金印「札」、`修行手札`、`叩木得器 → 择器归匣 → 养根渡劫 → 祟试验道` 2×2 四步说明卡、`#guide-advice` 动态「现在可以做什么」、`#guide-cta`「开始修行」。`localStorage['jianmu-guide-seen-v1']` 记录已读（非存档字段）；`maybeOpenGuideOnFirstRun()` 构造时若未读则打开。`closeGuidePanel()` 写已读；Esc / × / CTA / 点击暗幕都可关；打开时 Space 不砍树；其他面板 / 掉宝 / reset 会关闭手札。`#guide-btn`「手札」在底部 `.bottom-meta-actions` 常驻可重开。
- 动态建议顺序：无状态默认→空白新档先点大斧→无装备但已砍→催替换→有未领日课→修为满渡劫→桃露=0 点桃→有藏器且空器位→未通关祟试试第一层→通用变强建议。
- 上下文提示 `#coach-tip`（原 `.control-hint`，底部左侧）：无装备未砍「点大斧砍树…掉落后先择器」；无装备已砍「遗物已掉落…替换」；未领日课「今日日课有奖可领…」；修为满「修为已满…渡劫」；桃露0「桃露用尽…」；stash>0「藏器匣有 N 件旧器…」；默认「点树 / 空格 / 大斧砍树」。日课/渡劫/桃露用尽设置 `.is-attention` 亮金；`updateCoachTip(state)` 在 applyState 调用，`renderGuideAdvice` 在手札开着时同步。
- 验收：`waitForGame` 首次返回 `guideAutoOpened=true` 并自动点 CTA（避免阻断旧流程，迁移 context 同理）；专项重开 `#guide-btn` → 4 个 `.guide-step`、空白建议、「Space 不砍树」、CTA 关闭并写 localStorage `'1'`；截图 `m0-19-guide.png`。日课未领、修为满、stash=1 时分别断言 coach-tip 对应文案。summary 新增 `guideTest {autoOpened:true,steps:4,coachTip:…}`；screenshots 新增 `m0-19-guide.png`。


﻿### 4.17 Android 应用、GitHub Pages 托管与检查更新（v0.3.0，2026-12-21）

- 痛点：手机无法访问电脑的 127.0.0.1:5173，且局域网还被 Windows 防火墙/public 网络挡住；用户要求做成应用并能检查更新、以后无需反复下安装包。方案：**原生 Android WebView 壳（`android/`）加载 GitHub Pages 的网页**；以后日常更新只更新 Pages，游戏在手札底部「检查更新」或自动检查到版本变化后点金色更新胶囊刷新，不用重装 APK。壳或权限变化才需要重发 APK。
- 更新：`vite.config.ts` 的 `jianmu-version-manifest` 在 dev 中间件 + build 生成 `dist/version.json`（version/build/builtAt/notes；build=`VITE_BUILD_ID || GITHUB_SHA || dev-<timestamp>`），define `__APP_VERSION__ / __BUILD_ID__ / __BUILD_TIME__`；`package.json` 0.3.0。`src/update.ts` 自动检查（加载1.8s后、visibilitychange 30s节流、每5分钟）与手动 `#update-btn`（在手札 footer `.guide-foot-actions`）：最新→toast「已是最新版本 · v0.3.0」，有新版→toast「发现新版本 … 正在更新…」350ms 后带 `?v=<build>` 重载，失败→warn toast；自动发现新版显示 `#update-pill`「发现新版本 9.9.9 · 点此更新」，点击重载，同 build 隐藏；`window.__JIANMU.update` 暴露当前 version/build/builtAt。smoke 以 route stub 测完整更新流并截 `m0-20-update.png`。
- Android 壳：`com.jianmulu.app.MainActivity` WebView 加载 `https://12138an.github.io/jianmu-lu/?launch=<ms>`；设置 JS/DOM storage/database/media/禁缩放/UA；只允许 HTTPS 与 GAME_HOST，站外交系统浏览器；onReceivedError/onReceivedHttpError(main frame) 显示本地 `assets/offline.html`，其「重新连接」经 JavascriptInterface `JianmuApp.retry()` → loadGame；onPageFinished 成功 https 清 showingOffline；onResume/onPause 转发 WebView；竖屏；Theme.Material.NoActionBar 深青状态栏；图标为本地 Pillow 原创深青金环「录」字；minSdk24 targetSdk34 compileSdk35；versionName 0.3.0 / versionCode 1。无 Capacitor。
- GitHub 仓库与自动化：`https://github.com/12138an/jianmu-lu`（public）；`deploy-pages.yml` push main → pnpm10 install --frozen-lockfile → `pnpm build`（env VITE_BUILD_ID=github.sha、notes=head_commit.message）→ configure-pages@v5 / upload-pages-artifact@v3 → deploy-pages@v4；`build-android.yml` push android/** 或 dispatch → setup-java@v5 temurin17 → gradle/actions/setup-gradle@v4 gradle 8.9 → `gradle assembleDebug --no-daemon`（ANDROID_HOME=/usr/local/lib/android/sdk）→ upload-artifact@v4 `jianmu-lu-android-debug`。**去掉 `android-actions/setup-android@v3`**（runner 的 cmdline-tools 16 报缺 tools 包失败）。首次 run 失败，修正后 Android run 50727175018 success（artifact APK 98,536 bytes）；Pages e4e4c4f 已上线；Release v0.3.0 asset `jianmu-lu-android-v0.3.0.apk` 已上传（本地 release/ 同文件 + sha256；SHA-256 be1c7dfb228db6be36c2216c52d7f7b8ed1761f18c5c032d90e1616e222d9989）。实站 Playwright 验证 http 200 / version 0.3.0 / 自动弹出手札 / 检查更新 toast / 无 pageerror。
- 发布工具：`github-login.cmd`/`scripts/github-login.ps1`（用户一次性粘贴 classic PAT，本地隐藏输入保存 `.tools/github-token.txt`，不入库；本次用户已登录 12138an）；`scripts/publish-github.ps1`（须用 `powershell.exe -ExecutionPolicy Bypass -File ...` 绕过本机 Restricted；ASCII-only；REST API 无 git：验证账号→建 public repo→**empty repo 先用 PUT contents/.gitkeep 播种 main（否则 /git/blobs 409）**→构建→逐文件基64 blobs/tree/commit/force update main→启用 Pages build_type workflow）。上传 67 文件约18.6MB；已包含 README/docs/android/publish 工具。以后流程：改代码 → tsc/build/smoke → 运行 publish 脚本 → Pages 自动部署 → 手机更新。
- 局限与提示：第一次仍需把 APK 传到手机安装（可在手机打开 GitHub Release asset URL 或由电脑传文件）；Android 安装未知来源需用户允许。APK 是 debug 签名（Actions runner 自动签），未在实体手机上运行过，目前只有 GitHub Actions 构建成功 + zip 完整性检查；如手机安装/运行有错误需据实排查。网页端仍是原 5173 实时版，不随 Pages 离线。手机连 GitHub Pages 使用互联网，不再需要与电脑同 Wi-Fi。


### 4.18 手机竖屏响应式重排（v0.3.0，实机反馈后）

- 背景：APK 实机可用，但旧版把 900×1600 整体缩到手机宽导致字小、上下黑边；新增 `@media (max-width:700px)` 专用布局，桌面端保持原样。
- `#shell`/`#ui` 100vw×100dvh、`transform:none!important` 覆盖 fitUi；main-top/notice/stage overlay/equip-board/bottom-meta/bottom-nav 全部以 CSS 像素重排（详见 README「手机竖屏布局」与 AGENTS 实现条）。根脉/境界/年轮的 top 用 `calc(100dvh - 506/452/418px)` 锚定在 equip-board 上方，360×800 / 360×740 也不重叠；隐藏手机主屏 attr-cards/root-skill/recent-card/debug-btn；保留 12 器格、手札、全部导航与触摸大斧。
- 所有模态卡全宽、可滚动、单列化（手札四步、预设、属性栏、三签、日课说明换行、祟试敌名、渡劫卡等），人工逐张 390×844 截图审核 + 360×800/740 主屏截图；没有横向溢出。
- 自动验收新增手机 context（390×844 isMobile+hasTouch）：transform none、铺满、scrollWidth≤390、coachFont≥10.5、12器格、blocks ordered、tap 大斧 chops+1、日课卡不溢出且 desc 完整、×关闭、无 pageerror；截图 `m0-21-mobile.png`、`m0-22-mobile-daily.png`；summary mobileTest。全量 dev smoke 已通过。


### 4.19 行记目标（永久阶段目标，2026-12-21）

- 用户确认下一步做「行记」后实施：新增 `JOURNEY_GROUPS` 6组 / `JOURNEY_GOALS` 21条永久阶段目标（初入建木4、十二器4、器纹流派3、境界根脉5、镇祟塔3、藏器匣2）；目标进度全部由现有 GameState 推导（装备数、器纹数、最高品质、淬炼、境界、根脉、塔、藏器、预设等），**不新增货币**。领取奖励为桃露+灵髓（总计桃露+40受上限截断、灵髓+1020）；手动领取写入永久 `journeyClaimedMask`（21位，parseSave clamp、旧档0、reset 0、不随日课重置）。全部领取后称号「建木行者」+青金叶环行者头像框（优先镇祟称号，保留底框）。
- UI：底部提示「行记」按钮+可领数字徽标；桌面双列860卡/手机单列全宽可滚21条，各条进度条、当前/目标、奖励、未完成/领取/已领按钮；Escape/遮罩/×关闭，与手札/日课/桃露/藏器/器格/属性等互斥；领奖 toast 列明奖励。
- 自动验收：手机 390×844 打开行记卡不溢出、21条6组；砍一刀徽标=1；点击第一斧 mask=1/灵髓+8/toast/汇总已领1；×关闭并 reload 后 mask=1。桌面独立 context 新档 0/21 全 disabled；注入全条件后 21可领/徽标21；逐条领取后 mask=2097151、灵髓+1020、claimed21、称号建木行者、`.hud-avatar.is-journeyman`、徽标隐藏；reload 后保留。截图 `m0-23-journey.png`、`m0-24-mobile-journey.png`、`m0-25-journey-all-claimed.png`、`m0-26-journey-title.png`；summary journeyTest 全部通过。全量 dev smoke 已通过。


### 4.20 无尽祟途与祟厄词缀（2026-12-21）

- 用户选择下一步「无尽镇祟」后实施。`ENDLESS_START_FLOOR=11`；第11层起无限，以镇祟王基数为底 hp×1.15^step / atk×1.10^step / def×1.10^step / agi×1.08^step；六项战斗属性线性爬升封顶；九种祟影名字与字形循环「无尽·X」。
- 每5层轮换祟厄：11–15狂祟（敌攻+15%）、16–20坚壁（血+25%防+15%）、21–25疾风（敏+25%暴击/闪避+5%）、26–30蚀血（吸血+8%反击+6%），循环。HUD `#trial-affix-bar` 显示词缀与最高纪录；战报首行也提示。
- 新纪录层（recordAvailable）才发新界首胜灵髓 `round(5200×1.18^(n−10))`；重复旧层无首胜，仍可续签、计日课试炼与修为。`endlessBest` 永久最高层；失败不清零，按五层碑 `max(11, floor(best/5)*5+1)` 重入；本趟吉签继续叠加，止步/重开/失败重试清空。`towerCleared` 不因无尽改变。
- 终章胜利新增「踏入无尽」按钮；通关后祟试快捷格副标题从下一层变为「无尽」；再点直接进入无尽（第一趟11层）。`TrialStartedPayload` 新增 mode/affix/recordAvailable/endlessBest；`GameState.endlessBest` 保存/迁移/重置完善；旧档默认0。桌面赭红词缀条+金色按钮；手机高练度四维换行不溢出。
- smoke：终章多按钮；独立 context 连续 11→16 层（6胜，逐层拿 edge 签，boons 0→5，11–15狂、16壁），奖励合计57936与 essence 一致；best16、tower10；止步/reload保留，重入16层旧层0首胜/已越；弱器装败保留best16并显示再入祟途，重试16层 boons[]；无 pageerror。截图 m0-27..m0-31。


### 4.21 境界法相与分支进化（2026-12-21）

- 用户要求：渡劫不仅属性变化，还要形象更帅，并设计分支进化；不同进化链不同效果。
- 三途：青木道（守，每阶生命+8%/防御+10%/反击+2%；开局镇岳签×阶）、赤霄道（攻，每阶攻击+8%/暴击+2%；破锋签×阶）、玄月道（速，每阶敏捷+10%/连击+4%/闪避+2%/吸血+1%；流云签×阶）。择道结丹解锁（自动弹），首次免费，转修灵髓48，不重置其他进度；`evolutionPath`存档，阶段由realmLevel推导（结丹1/元婴化神2/炼虚合体3/大乘真仙4）。战斗被动在吉签前结算，只作用于祟试/无尽；开局签进入本趟boons可叠层间签。
- 外观：ChopScene原立绘+前后Graphics/fxGlow：筑基金环道基；初相灵环/头冠额印/道途色 aura；法相（2阶）每侧3翼+肩甲；道域（3阶）4翼+披风+多环+悬浮印；极境（4阶）5翼+三重神环+最大光晕；青木叶翼枝角、赤霄焰羽焰角金冠、玄月月牙星羽；头像印字木/焰/月与道途色框，hero-line显示当前法相名，突破/转修带场景光柱粒子飘字。无新位图/无赛璐璐/不借原作。
- UI：底栏法相按钮+未择道!；法相面板三卡（每阶被动/当前已获/吉签数/四阶链/形象链/择道转修按钮）、手机单列滚动；与所有模态互斥；自动弹只在1→2。
- smoke：1→2突破自动面板→首次verdant免费→三途trial-started验证title/boons/被动统计（排除caps影响）→转修各扣48→境界3/5/8外观key lunar:2/3/4+每侧翼3/4/5→转修赤/青极境→reload保留；手机法相面板全宽无溢出tap crimson、scene key crimson:1；截图 m0-32..37；全量通过。


### 4.22 整身进化模型替换（2026-12-21）

- 用户反馈：法相叠加层变化不够大，「直接把整个模型换掉，参考精灵进化」。于是弃用原立绘叠头冠/翼，改为三条道途 × 四阶的 12 张整身透明立绘。
- 母图生成：AI Horde Z-Image-Turbo（seed4150136267，768×1024，steps8，cfg1，k_euler，暖纸底，粗黑墨线国风，不要把赛璐璐当风格），每路每阶独立提示词；生成脚本 `art_src/hero-evolution-v1/generate_evolution_horde.mjs`，三路文件名 verdant-1..4/crimson-1..4/lunar-1..4.png；raw contact 见 contact-raw.jpg。
- 本地处理：`process_evolution_art.py` 泛洪去暖色背景、alpha bbox 裁切、10px 安全边、最长边900，落盘 PNG 母版 `art_src/hero-evolution-v1/processed-png/`，并编码透明 WebP quality90 到 `src/assets/heroes/evolution_{path}_{1..4}.webp`（12 张，总约1.3MB）。contact-cutout.jpg 为深青底审图。
- 造型进化：青木小猿→绿翼青年→神木圣卫→建木神君；赤霄赤角少年→赤翼战士→流火大将→大日火神；玄月新月初修→白蓝剑士→星羽法杖使→归月星神。每阶是不同体型/服装/头饰/兵器/翼环结构的全新模型，不是同模型换色。
- 接入：ChopScene imports 12 个 WebP URL、preload `evo-<path>-<stage>`；updateHeroAppearance → applyEvolutionHeroModel `hero.setTexture`，按 stage 的 height/width limits 等比缩放并轻微左移；筑基/未择道仍用 inkHero+金环道基；删除旧的 drawEvolvedHero/叠层 helper 与 evolutionFeatherCount，保留 heroAura 呼吸道途光和 evolutionChanged/Breakthrough 光柱粒子；新增 public evolutionModelKey 供 smoke 验证真实纹理；模型 key 存 `evo-<path>-<stage>`。
- 测试：smoke evolutionTest 改为验证 `evolutionModelKey`/`hero.texture.key` 为 evo-verdant-1 / evo-lunar-2/3/4 / evo-crimson-4 / evo-verdant-4 并 reload 保留；summary modelKeys 数组；mobile 断言 crimson:1 → texture evo-crimson-1。旧 0→1 等流程不变。截图 m0-32..37 重生成（各阶均为新模型）。


### 4.23 异闻录·图鉴收集（2026-12-21）

- 动机：行记解决阶段目标、无尽解决长期挑战、整身法相解决形象变化之后，需要一个把「已见遗物、已击败祟影、已解锁法相与世界观」收集并回看的地方；同时补完「录」的主题。
- 入口：不新增底部按钮。底部「行记」→同一 `#journey-panel` 内双页签「行记 / 异闻录」，切到异闻录后标题/印章/引题变为「异闻录 / 录 / 建木异闻 · 万物有录」，`#codex-view` 内三卷 `.codex-tabs`：法相图录、祟影异闻、遗物图录；每个页签显示已录 n/总数与可领提示。
- 法相图录：3 途 × 4 阶 = 12 张整身 WebP 模型卡，复用现有 12 张贴图；锁定时亮度 0 剪影 +「未现」，点亮后可点开 `#codex-lightbox` 大图（当前被动 `evolutionBonusSummary` + 每趟开局吉签数量），Escape/×/背板关闭，lightbox 打开时 Escape 优先只关大图。`evolutionSeenMask` 12 位，`markEvolutionStagesSeen` 在择道、突破、读档补录、debugSetCultivation 时把所选道途 1..N 阶整段点亮，转修保留旧道途。
- 祟影异闻：18 条 = 镇祟塔十道旧影（`towerCleared>=层`）+ 四种祟厄 + 四座无尽碑（`endlessBest>=11/16/21/26`）。每条有原创短异闻（`CODEX_TOWER_ENTRIES` 10 条 lore、`CODEX_AFFIX_ENTRIES` 4 条、`CODEX_ENDLESS_ENTRIES` 4 条）；未遇只显示未录与下一层提示。由已有通关/最高层派生，无新计数器。
- 遗物图录：十二器位 × 四器纹 = 48 格。`GameState.relicCodex: number[48]` 记录最高品质（-1 未识，0..8 凡..道）。`discoverRelicCodex(item)` 在 chop/forceDrop 生成掉落时写入 slot*4+runeIndex 的最高 qualityIndex；controller 构造 `backfillCodexFromOwned` 从当前十二器、藏器匣与换装预设补录旧档。分解/换装/锁定不会清除已点亮记录。
- 奖励：`CODEX_SECTIONS` 三卷；集齐后该页签 claim 可领一次：法相图录 灵髓+60/桃露+3，祟影异闻 灵髓+120/桃露+4，遗物图录 灵髓+160/桃露+5（桃露按 grantChopCharges 上限实际入账）；合计灵髓+340。`onClaimCodexSection` 验证分卷 id、未领且 `codexSectionComplete`；新事件 `EVENTS.uiClaimCodexSection`；`codexClaimedMask` 3 位，重领/未集齐一律拒绝。点亮本身不发额外资源、不新增货币。
- 存档仍 v6：`evolutionSeenMask`、`relicCodex`、`codexClaimedMask` 三个新字段由 `parseSave` 缺省与 clamp（旧档兼容），controller 读档补录；v2 迁移仍通过。
- UI/样式：`Hud.ts` 改双页签 chrome（#journey-seal/kicker/title、#journey-goals-view、#codex-view、#codex-lightbox）；渲染函数 renderCodexView / renderEvolutionCodex / renderShadowCodex / renderRelicCodex；桌面法相按道途分组 4 列、遗物 4 列×12 行、祟影 2 列；≤700px 法相 2 列/组、遗物 2 列、祟影单列、页签换行、claim 全宽；样式 `.journey-view-tabs`、`.codex-*` 与 lightbox。
- 验收：smoke 新增独立 codexContext 与 codexMobileContext（390×844）。验证新档三卷 0/12、0/18、0/48与全锁；forceDrop(1) → relicCodex 1 格、1/48、遗物页 1 格点亮；debugSetCultivation verdant realm2/8 → 1/4 阶，转 lunar realm8 → 8 阶；完整状态 12/18/48、claim 启用；lightbox src evolution_lunar_4、标题归月道果、描述满月星河与每趟祟试开局、Escape 只关大图；逐卷领取 mask 0→1→3→7、essence +340、按钮已领 disabled；reload 保留；切回行记恢复。mobile：3 tabs + 12 evo cards 在390内、scrollWidth<=390/viewOverflow<=1，tap切祟影18/遗物48，开大图与×关闭，无 pageerror。summary codexTest；截图 m0-38..42。


### 4.24 战斗玩法：战策与战技（2026-12-21）

- 痛点：祟试此前是「点开→看全自动演出→收奖励」，虽有自动战斗的暴击/连击/反击/闪避/击晕/吸血与层间吉签，但玩家在每场战斗前/中没有决策；战斗看起来只是一条固定播片。
- 方案：新增「战前择策 + 战中战技」。每场开打前先看敌方情报并三选一战策，战中自动按所选战策触发战技；三策分攻/生/守，各有明确触发条件与一次性/节奏型收益。
- 三策：破军·裂空斩（sunder，每第 3 次实际出手追加 85% 攻击伤害，无视闪避、可暴击可吸血、不触发连击，被击晕回合不计）；回春·青囊诀（renewal，首次气血≤50% 且仍存活时立即回 24% 最大气血，每场一次）；镇岳·镇岳印（aegis，首次致命伤时回复 18% 最大气血并继续活着，每场一次，之后仍可正常败北）。默认新档破军，选择持久化在 state.trialSkill（存档 v6 新字段，旧档默认破军）。
- 流程：`onStartTrial` 先 setup mode/floor/boons，再按 `autoStartTrial` 分叉：正式 false→trialActive=true/trialPrepReady=true→emitTrialPrep (TrialPreparedPayload 只做预览) → HUD #trial-prep-overlay；点战策卡本地切换选中态（不落盘），点入阵开战 emit uiBeginTrial(id) → controller onBeginTrial 校验并写 state.trialSkill → 原 startTrialNow() 模拟/结算。每层胜利→三签选择后 onChooseTrialBoon 重置 lastTrialCanContinue，再次进入战前择策；失败重试/无尽下一层同样。暂退/关闭则 onTrialClosed 清状态。旧回归设 autoStartTrial=true 跳过择策（waitForGame 默认；正式默认 false）。
- 模拟：simulateTrial 增第5可选参 skillId 默认 sunder；TrialEventKind 增 skill；战技作为独立事件进 events（带文本/伤害/回血/双血）。破军在 takeTurn 玩家动作计数%3===0 后 dealHit('player','skill',...,0.85,true)（ignoreDodge=true）；回春/镇岳在 dealHit 承受伤害后响应（回春须>0且≤50%；镇岳在气血≤0时回复18%并保留后续流程）；每场仅一次的状态 renewalUsed/aegisUsed。战策不会改变对方/Boss/祟厄/吉签/法相既有逻辑。
- HUD/表现：战斗面板顶部新增战策条（战策名、说明、尚未触发/已触发N次）；kind=skill 时金色/绿色战技飘字（裂空斩 -N、青囊诀/镇岳印 +N）、战技日志行 trial-log-line--skill、专属音效（沿用 playTrialHit）、血条与血量同步；finishTrialPlayback 与跳过时按 events 重算触发数。战前页 #trial-prep-overlay 显示层数/敌方/关卡提示/无尽祟厄；三张 .trial-skill 卡显示 glyph、战策·战技名、tagline、说明、触发条件、已选/选此策；暂退 #trial-prep-cancel 与入阵开战 #trial-prep-start；桌面三列，手机 ≤700px 单列全在 390×844 内。
- 自动验收 battleContext/sunderContext/aegisContext/battleMobileContext：战前 3 卡默认破军、未触发 trial-started；选回春入阵→真实青囊诀回复36点气血（150→102→结算60）与 skill 日志/飘字/计数、skip 后仍显示已触发1次；刷新后 prep 仍选回春、暂退可关。强器装破军首层每第3击裂空斩胜利→择签→第2层再 prep 且保留破军。towerCleared=5 普通器装进第6层选镇岳→镇岳印首次致命伤回27点血并存活→结算显示触发1次。手机战前 sheet/3卡/暂退/入阵均不横向溢出且触屏选回春入阵、skip、关闭。summary battleTest 全 true；旧全量 smoke 以 autoStartTrial=true 继续通过；新增截图 m0-43..46。
- 平衡/定位：三策强度各有场景：破军给长线输出/对高闪避敌人稳定补伤；回春给中血线的容错；镇岳给高爆发层的保命（不能防御重复致命）。它们不替代装备、法相、吉签与操作/词缀，只是把「战前判断」与「战中反馈」补上；后续可再加更多战策或让战策有解锁条件，但先保持三策全开放、每场可重选。


### 4.26 战斗玩法深化：敌方意图（读招）与五战策（2026-12-21）

- 动机：先做了只读平衡巡检（`scripts/balance-audit.mjs`，四档练度 × 三策 × 塔 1–10 / 无尽 11–30，共 32.4 万场）。结论有两条：① 塔层三策胜率几乎相同（差异多在 1–2 个百分点内），说明「战前择策」在多数层只是走个流程；② 无尽深段破军明显独大（第 21 层 19% 对 3%）。因此本轮先把「读招」补上，再给玩家两种能针对意图的战策，让选择真正取决于敌人而不是数值。
- 读招：从第 5 层起敌人每第 3 击前亮出意图，预告落在第 3 击上，战前情报与战中都有提示。三种意图：蓄势（那一击 ×1.5）、守势（再次出手前受伤 -50%）、破甲（那一击无视 50% 防御）。塔 5 蓄势 / 6 守势 / 7 破甲 / 8 蓄势 / 9 破甲；无尽按词缀挂：狂祟蓄势 ×1.5、坚壁守势、疾风破甲、蚀血蓄势 ×1.35。第 10 层镇祟王不新增意图，而是把原有「每三次出手祟爆重击」纳入读招（时序与数值完全不变，只是多了预告与可打断）。前四层无意图：战前不显示意图行，截脉卡注明「此层无意图可截」。
- 战策由三套扩到五套（全部开放、每场可重选、存档仍 v6）：原破军/回春/镇岳数值与触发一字未改；新增 **磐石·不动罡**（入阵凝出 30% 最大气血的罡气，优先抵消伤害，耗尽为止）与 **截脉·断势诀**（敌方亮出意图时当场截断，并反震 120% 攻击伤害，无视闪避、不触发连击/反击，每场最多 2 次）。截脉第一版只有「截断」时在多数格子里仍弱于破军（塔 5 档 32.8% 对 59.4%），加入反震后同格升到 75.6%，无尽 16 层 94.1%（破军 97.4%），成为「针对意图」的有效选择。
- 巡检复测（54 万场，五策）：塔 1–4 层各策胜率仍基本一致（新档第 3 层截脉 74.4% 低于其他策，因该层无意图可截，战前已明示）；塔 5 层结丹档 磐石 64.4% / 截脉 75.6% 优于原三策（56.7–59.4%）；塔 7 层化神档五策 88–98%；真仙档塔 10 层与无尽 11 层五策均 100%；无尽 16 层破军 97.4% / 截脉 94.1% / 其余 79–81%；无尽 21 层破军 19.1% / 截脉 6.2% / 其余约 3%（该层已是练度墙，属预期）。未改动任何既有数值表，敌人四维、奖励、无尽成长公式、三策数值与吉签/法相/祟厄全部保持原样。
- 表现：战前页新增「敌方意图」情报行；桌面五卡 3+2 两行，战前页打开时战斗卡临时长高以保证「暂退 / 入阵开战」同屏；手机战前页铺满视口、选项区内部滚动、页脚吸底。战中：意图预告飘字 + 战报 + 底部提示；磐石凝罡与截脉截断飘字；罡气抵消伤害时飘「罡气 -N」。无新位图、无赛璐璐，沿用深青墨林 + 金线 UI。
- 验收：`scripts/smoke.mjs` 战策段扩为五卡并新增 `interruptContext` / `bulwarkContext`（截图 m0-48 / m0-49 / m0-50，手机 m0-46 重截），summary `battleTest {prepOptions:5, renewalTriggered, sunderTriggered, aegisTriggered, bulwarkTriggered, interruptTriggered, intentPreview, nextFloorPrepared, skillPersisted, mobileFit}` 全 true；镇祟王祟爆时序与「祟爆！」战报断言不变；旧全量 smoke 全通过。

### 4.25 启动加载性能修复（2026-12-21）

- 用户反馈：每次打开游戏画面要加载很久才出来。定位：ChopScene.preload 阻塞载入 hero PNG 519KB + 12张法相 WebP 1.15MB（13张图），Phaser 要等全部 preload 完成才 create；无启动反馈只有空画布。优化前线上 390×844 冷缓存实测 DOM≈4.5s、game.isBooted≈5.1s、scene.isActive≈37.1s，17资源/2.23MB传输；12张法相请求耗10–30s且首屏完全用不到。
- 基础主角：PNG 519KB→透明 WebP q90 68.5KB（598×800）；ChopScene 导入 `char_hero_ink.webp?inline`，Vite 以 data:image/webp 内联进主脚本→startup 不再发 char_hero 独立图片请求，dist 不产出 char_hero 文件；PNG母图归档 art_src/char_hero_ink.png。主脚本 1.415MB→1.507MB raw（gzip 395→465KB），换掉519KB图片请求与阻塞；总初始gzip略增~70KB但请求数大幅减少、无图片阻塞，实测见下。
- 法相懒加载：preload 只 load inkHero；新增 pendingHeroImages/wantedEvolutionPath/wantedEvolutionStage。updateHeroAppearance 记录目标；applyEvolutionHeroModel 缺失纹理→applyBase先显示基础模型 + requestEvolutionHeroTexture（new Image→onload addImage）；回调仅在当前目标仍为该 path/stage 时 apply，快速切换不旧图覆盖，已载纹理复用。启动零 evo 纹理/请求；首次青木1阶只载 evolution_verdant_1 一张。异闻录大图 loading=lazy 照旧。
- 启动页：index head 内联关键 CSS，body 顶部 #boot-splash（深青底、金印录字、建木录、正在唤醒建木、流动进度条、首次提示）；z-index9998 在 file-open-help9999 下；main.ts 60ms 检测 scene active→.is-done淡出0.28s→300ms hidden；reduced-motion 停动画。
- 验收：新增独立 bootContext（延迟主脚本1.2s）截图 m0-47-boot-splash.png；游戏就绪后 splash hidden、inkHero、模型key inkHero、evo纹理0/请求0/char_hero资源请求0；设 verdant realm2 debugSetCultivation→只加载 evo-verdant-1、仅1次 evolution 请求、1个法相纹理；无 pageerror。旧全量 smoke 全通过。summary loadTest。构建产物：HTML≈44KB raw/11KB gzip、CSS≈153KB/29KB、JS≈1.507MB/465KB，12张 WebP 留在 assets 供懒加载；dist 不含 char_hero 独立文件；无 image preload。
- 结果：初始传输从约2.23MB/17资源降到约1.6–1.7MB/4资源（含版本与 favicon；浏览器gzip后主脚本约465KB），首屏只依赖 HTML/CSS/JS 三类请求。上线后同环境390×844冷缓存实测：DOM≈2.64s，ChopScene首次可操作≈4.55s（优化前≈37.1s，约8.1×），4资源transfer≈0.50MB，0法相纹理/0 evolution请求/0 char_hero独立请求；同context热刷新DOM≈0.43s、场景可用≈0.85s、transfer0。后续可选优化：service worker / 长缓存（当前依赖浏览器HTTP缓存与hash文件名）。

### 4.27 应用内自动更新与手机端优先适配（2026-12-21）

- 应用内更新：清单带时间戳防缓存；启动 / 回到前台 / 每 5 分钟自动检查；手机与 Android 壳内弹底部「发现新版本」提示层（可稍后、同一构建只提醒一次、面板打开时不打扰），桌面仍是顶部胶囊；更新成功后清掉 `?v=` 参数。全部在网页层，壳不变，**线上更新后 App 内直接生效，不需要重打 APK**。
- 手机端优先：390×844 / 360×640 / 412×915 × 15 条流程巡检后，把 28 处小于 10.5px 的可见文本统一抬到 11px，并放大 6 类点击区（行记领取、换装预设、护纹直接加高；桃露胶囊、渡劫、藏器匣、法相/行记/手札用不可见热区外扩）。复测：无横向溢出、无页面错误、无小于 10.5px 的文本。
- 爬塔（祟试）玩法、敌人数值、奖励与存档结构本轮完全未动。

### 4.28 称号自选与地域「大荒」（2026-12-21）

- **称号自选**：顶栏称号改为可点按钮，面板里 1 个「自动」+ 7 个称号（寻道 / 镇祟真人 / 建木行者 / 录异人 / 昆仑录客 / 猎荒者 / 鬼市熟客），未获得者不可选；「自动」= 已解锁里品阶最高者；选择写入 `titleId`（存档仍 v6）。
- **地域线**：新增与镇祟塔 / 无尽平行的地域玩法。首张 **大荒 · 四极裂隙** 5 关，解锁条件为镇祟塔首通第 8 层。
- **限时猎获**：40 回合上限（塔与无尽仍 60），按剩余回合与气血分 **丙（取胜）/ 乙（剩余 ≥5 回合）/ 甲（剩余 ≥10 回合且气血 ≥50%）**；**每关每档只发一次**。
- **奖励用途**：灵髓 + 桃露 + 高品质遗物保底（天 / 仙 / 仙+灵心器纹 / 神 / 圣），猎王甲档为**器位自选**并给称号「猎荒者」；遗物先进藏器匣，匣满折灵髓。
- **战斗模拟新增能力**（只在地域关卡生效）：敌方护盾、敌方按回合回复、裂隙（半血后每满一回合双方各掉 4% 最大气血）。`simulateTrial` 第 7 个参数 `stage` 可选、不传即逐位不变；`scripts/region-audit.mjs` 用 300 组塔 / 无尽逐事件比对证明零影响。
- **香火货币预留**：货币注册表里 `incense` 标记 `available: false`、余额恒 0；奖励与消耗统一用 `currency` 字段声明，鬼市将来迁移只改注册表。
- **Boss 立绘**：无名巨兽整身立绘（成熟国风水墨手绘，`src/assets/bosses/char_wuming.webp`）已接入猎王战；西王母本相 / 世相已产出，待玉山接入。
- **数值校准**：`scripts/region-audit.mjs` 实测后，壹 / 贰 / 叁关落在炼虚档（胜率 94–100% / 68–92% / 50–79%），肆关落在合体档（46–79%），猎王落在真仙档（68–92%，合体档 0%）；解锁门槛由设计稿的塔 7 层上调为塔 8 层。
- **未接入**：九州 / 玉山 / 蒿里只有区域定义与解锁条件（`stages: []`），对应三个地域称号暂不可得；地域战斗不发修为、不计日课；跨图词缀只有判定函数。
- 详细设计见 [REGIONS.md](REGIONS.md)，实现记录见 [架构计划.md](../架构计划.md) §11 追加记录 E。

---

## 5. 中后期系统设计

> 以下是项目早期的长期设计池（保留为方向参考，不代表都已排期）；近期优先级、已完成状态与风险以 [架构计划.md](../架构计划.md) 第 7 节为准。

### 5.1 根脉（最小版已提前落地，继续扩展）

- 消耗灵髓升级建木根脉。
- 效果：提高掉落品质的权重下限/上限；提升年轮技能；增加藏异阁房间与容量；改变建木外观。
- 目前已完成：1–9 阶消耗、逐阶解锁品质上限与概率表、HUD 根脉块与年轮技行、九阶树形与生长过场、三阶年轮技（回环 / 凝髓 / 天成）、晋阶演出、v1–v5→v6 存档迁移。
- 尚未完成：藏异阁容量、随阶改变藏物容量/图录范围等更后段成长反馈。
- 每升一级都要有视觉变化（新枝、新叶、树瘤上的金纹、飘落的花瓣/光点）。
- 不应把根脉做成纯数值：每 2–3 级至少解锁一个技能或一个新交互。

### 5.2 名号与角色成长（M1–M2）

- 从“无名”开始，通过补图录、过章节获得晋阶。
- 晋阶时从 2–3 个“名”里选一个，例如：守木、听祟、问名、续路、归藏。每个“名”给不同的被动与玩法倾向。
- 晋阶是叙事事件，不是简单点按钮：需要全屏朱印、名字落款、角色外形变化。
- 最终让玩家自己写下名字（自定义称谓），并记录进图录。

### 5.3 白泽图（M2–M3）

- 每个异类、Boss、物灵、灵契都有可解锁的条目页。
- 首次遇到 + 满足条件（观察其“忌”）可“录名”；录名给永久加成、战斗情报、残页奖励。
- 条目内可分“古卷 / 异闻 / 今祀”三个标签，同一存在的本相与世相可分别记录。
- 图录是 UI 也是玩法：玩家看到的书页就是收集进度。

### 5.4 战斗与推关（M2）

- 自动战斗，可加速；角色、灵契、敌人、Boss 都有完整动画。
- 每关 30–60 秒；失败不消耗资源，只给三条具体变强路径。
- 战斗不只是数值碰撞：至少要有站位、技能触发、属性克制、Boss 阶段与“本相/世相”变化。
- 首版不要求复杂操作；可作为可选层加入“关键时机点一下可打断/护盾/借力”，保持“真游戏”的交互感。
- 推关地图按地域章节走：都广之野 → 九州方国 → 玉山、昆仑 → 大荒 → 蒿里、幽都 → 归墟。

### 5.5 灵契与问名（M3）

- 用残页“开卷问名”，抽出的是名影/灵契。
- 所有残页靠玩法获得，可显示保底；不涉及付费。
- 灵契拥有参与战斗的本命神通；可升星、合成、上阵。
- 图鉴与问名共享世界观：你抽到的是“图录中已有的名”，不是凭空生物。
- 灵兽/灵宠/灵契相关系统按用户要求暂不开发；曾试做的木灵「青团」已全部撤回，不在当前版本中。

### 5.6 物灵、同修、乘骑（M4）

- 物灵：志怪小妖、旧物之灵；可附灵到装备或洞天，提供被动与特殊机制。
- 同修：神祇、仙真；通过“同修”而非“抽到奴隶”建立关系，可能是助力，也可能是监督。
- 乘骑：异兽伙伴，影响移动/场景探索/离线收益；M4 后再做，不抢前期资源。

### 5.7 洞天与藏异阁（M3–M4）

- 家园：养根、藏物、陈列图录、离线产出、访客（志怪/名影）。
- 离线收益：宽松、可累积，不做“不及时收就亏”的惩罚。建议上限 12–24 小时，收益可在主动玩时额外加速。
- 洞天外观按图录完成度变化；收集会改变家的样子。

### 5.8 天路与终局（M5+）

- 重建建木 → 续天路 → 面对“旧约 / 新秩 / 归名”三种走向的抉择（具体名称待定）。
- 三种结局不应有明显“正确”标签；各自有得有失。
- 终局后进入“再开一纪”（可选新周目）：保留图录知识与少量道果，重置进度，开放异闻异本与更高难度；不做强制刷。

---

## 6. 活动设计（全部免费，不制造 FOMO）

| 活动 | 内容 | 解锁 | 压力控制 |
|---|---|---|---|
| **祟试** | 每日/每轮换规则的短战斗；如暴击翻倍、只可用灵契、敌人反伤 | 早期 | 次数可攒，错过可补 |
| **镇祟塔** | 爬塔；每层一次性奖励，本地最高记录；周期性重置可选 | 中前期 | 可随时打，不按日强制 |
| **大荒裂隙** | 每周 Boss，多阶段，本相/世相切换；按积分领奖 | 中期 | 奖励按档位，不按排名 |
| **名影论道** | 与历代录异者的名影 AI 斗法；每周规则；本地天梯 | 中期 | 与 AI 打，不用联网 |
| **蒿里鬼市** | 用香火/纸钱交换残页、旧物、外观；轮换货单 | 中后期 | 纯游戏内货币 |
| **节气异闻** | 清明、中元、冬至等节气/节日主题故事关卡、新异类、新册页 | 中后期 | 活动归档，可复玩补漏 |
| **图录校勘**（P2） | 同一异类不同异闻版本可以切换，影响外观与技能 | 长线 | 创作型、非强度绑定 |

活动设计规则：

- 新活动优先带来“新规则、新 Boss、新组合”，不是单纯更高数值。
- 所有活动奖励都回到年轮、根脉、名号、图录四条成长线，不发无用货币。
- 活动代币/次数可积累；错过后可补领或进入档案；不做每日连续登录奖励。
- 活动不设付费点、不做排行榜攀比；本地榜仅作自我比较。

---

## 7. 流派的多样性

为了“养成有选择”，不同系统之间要能组合出玩法差异；但第一版不做深度平衡。

- **御兽**：灵契/物灵为主，多单位、召唤、协同。
- **符法**：符箓、印记、持续伤害、控制。
- **剑修**：单体爆发、暴击、连击。
- **鬼道**：幽都、鬼市、以业/祀换力量。
- **巫祝**：药、毒、诅咒、祝福，偏持续与辅助。
- 每个流派不必做成一整套独立系统；可以通过遗物词条、灵契技能、名号被动和活动规则来形成。

注意：M0 不需要做词条与流派；先把数值外显与掉宝爽感做出来。

---

## 8. 数值与验证

- 所有关键表（掉落权重、品质、道行、成长曲线、活动奖励、离线速率）放数据文件；M0 暂在 `src/rules.ts`，M1 起迁到 `src/data/*.json` 或表格导出。地域内容表已先走一步：单独放在 `src/regions.ts`（纯数据 + 只读判定），规则层只保留进度、货币、称号与战斗修正。
- 后续可用无渲染模拟器：给定操作频率（手动 3 次/秒、自动 1.6 次/秒、离线 8 小时），模拟 1 小时、1 天、7 天的道行、掉落、解锁进度；输出曲线图。
- **已有两只读巡检**（都不改游戏状态、不参与构建）：`scripts/balance-audit.mjs` 跑塔 1–10 与无尽 11–30 的四档练度 × 五战策；`scripts/region-audit.mjs` 跑地域关卡并内置塔 / 无尽 300 组逐事件回归比对。**改战斗数值或 `simulateTrial` 后至少跑后者。**
- 验证目标：
  - 1 小时内至少看到 1 次“神”级以上掉落（或通过活动保底获得）？
  - 前 30 分钟至少解锁 2 个新系统；
  - 后期不出现必须挂机数天才能推进的硬墙；
  - 随机掉落有保底/补偿，不让玩家连续 20 分钟毫无提升（M0 为 4 点年轮必掉，天然有保底）。
- 不照抄任何现有游戏的数值表；用同一类“节奏”做自己的曲线。

---

## 9. 里程碑

| 阶段 | 内容 | 完成标准 |
|---|---|---|
| **M0+（当前）** | 寻道化竖屏砍树测试场：900×1600 深青墨林主界面、Z-Image-Turbo 生成的国风动漫小猿妖、顶部头像/道行/资源、传闻条、树根境界+年轮+养根、四维条、4×3 器格+最近所得、底部中央大斧+四图标；单击/自动/斧钮砍树、暴击、连击、年轮、9 品 12 器、**掉落替换/分解选择面板**、每日修行日课、砍树出手感（斧光/机缘飘字）、境界渡劫（九境/修为/演出）、器纹四派流派、祟途三签、一键连砍、藏器匣与三套换装预设、道行、灵髓、音效、粒子、新录、本地存档；并提前完成根脉九阶、九阶树形、年轮技、器纹/器匣/淬炼/洗炼/重铸/护纹/共鸣、角色属性与详细属性面板、九层祟试自动战斗 | 可玩；点击反馈 <100ms；浏览器自动验收通过；竖屏截图与寻道式主界面人工复核 |
| **M1** | 根脉扩展：藏异阁容量与图录范围；器纹洗炼/定向重铸/护纹/共鸣（已落地）与更多器纹词条组合 | 1 小时内有稳定循环；器纹洗炼、重铸与共鸣形成灵髓消耗闭环 |
| **M2** | 自动战斗、推关、第一个地域章节、离线收益、失败引导（祟试已先行落地最小 DOM 自动战斗） | 有真实战斗动画与 Boss，不只是文字战报 |
| **M3** | 白泽图、问名与灵契、祟试、镇祟塔、第一个本相 Boss | 3 个活动可玩；图录有可感知收益 |
| **M4** | 物灵、同修、乘骑、洞天、名影论道、鬼市 | 长线系统成型；活动按表轮换 |
| **M5** | 内容扩充、正式美术替换、性能与打包、Windows 桌面版 | 可脱离浏览器独立运行 |

---

## 10. M0 验收清单

- [x] 点击古树或按空格，角色、树、粒子、音效、震动同时发生，像“真的在砍”。
- [x] 连续点击不吞输入、不卡；自动叩木可开/关。
- [x] 年轮随机掉率：`dropChanceForRing` 让 1–4 点年轮对应 13.5% / 21% / 28.5% / 36% 的掉宝概率，满 4 点也并非必掉；掉落后归零，回环保留 1 点，回响可再留 1 点；暴击与连击增加年轮，年轮条旁显示下一刀保底掉率与说明。旧 `setLegacyDropTiming(true)` 测试分支保留四次固定逻辑。
- [x] 桃露（砍树次数）：新档 15、上限 30；每次砍树扣 1，耗尽后砍击不生效/大斧与胶囊标 `is-empty`/toast 提示，自动砍树停；每 3 分钟自然回气 1 次（离线结算，拨回 181 秒后 1.4 秒 tick 内 +1），每日晨露 +10 且按本地日期锁当天，打坐凝露 24 灵髓→3 次，养根晋阶 +3，祟试每层首通 +3。面板 `#charge-panel` 的余量/倒计时/按钮与状态一致，截图 `m0-12-charge-panel.png`；旧档缺字段补 30 次，刷新保留桃露与晨露日期。
- [x] 每日修行（日课）：顶部 `#daily-btn` 修行条显示完成/已领进度，点开 `#daily-panel` 四项日课（挥斧 5 次、择器 2 次、精进 1 次、试炼 1 次）。真实行为递增：砍树 5 次、真实随机掉宝并结算 2 次、真实淬炼 1 次、祟试胜利 1 次各自推进对应计数；未完成按钮禁用、领取需手动点；四项奖励精确为桃露 +2/+1/+1/+3、灵髓 +8/+15/+20/+20，领后 mask=15、按钮变「已领」禁用、顶部徽标 4/4、摘要「今日修行圆满」，关闭再开不重复发奖。把 `dailyDate` 设为 `2000-01-01` 等 1.3 秒 tick，本地日期回到今天、计数与 mask 清零；截图 `m0-13-daily-panel.png`。
- [x] 砍树出手感（本阶段）：正式随机手动砍树加了手绘斧光弧（暂停 tween 截帧确认月牙弧与亮芯可见）；未命中时飘「机缘未至 · 掉率 N%」，命中时飘「机缘已至 · 掉宝」；`dropChance/dropRollHit` 接入并区分 pendingDrop 首帧与 debug；原有探身、树摇、光晕、粒子、暴击/连击/回响/凝髓飘字与音效保留。自动回放不飘未中文字避免刷屏。
- [x] 境界与渡劫首版：九境 `REALMS`（引气→筑基→结丹→元婴→化神→炼虚→合体→大乘→真仙）与门槛 30/90/220/480/900/1600/2800/4800/null；修为来自有效砍树 +1、实际掉落结算 +(2+品质档位)、祟试胜利 +(6+层数×2) 并封顶当前门槛；真实操作验证 0→1→4→12。修为满后点 `#breakthrough-btn`（必定成功、不耗资源）→ 进入筑基、修为归零、灵髓+20、桃露+3、道行+24、顶部攻击/生命含境界加成；`#realm-strip.is-ready`、名称/进度/按钮 disabled 状态同步，`#breakthrough-overlay` 演出显示「筑基 / 道基初成 / 灵髓 +20 · 桃露 +3」，截图 `m0-14-breakthrough.png`，约1.9s 自动隐藏；不足修为再请求无效。`debugSetCultivation(4800,7)` 后渡劫入真仙，显示已证真仙/道法圆满。smoke `powerOf` 与 `expectedAttributes` 加入境界累计加成表。
- [x] 器纹流派深化：4 种器纹在 3/6/9 件时除原有数值共鸣外解锁行为——灵心·破势暴击额外年轮（0/1/1/2）、回响·连流连击额外年轮（0/1/1/2）、凝髓·积微掉宝额外灵髓（0/1/2/3）、通明·回流自动砍树返桃露概率（0/10/20/30%）。真实触发验收：灵心暴击→年轮3；回响连击→年轮3；凝髓凡品掉宝→schoolEssenceGain=1；通明自动一斧→chargeRefunded=true 且桃露10→10（summary schoolTest）。掉宝对比 `#drop-choice-school` 预告点亮/失去流派，详细属性 `.resonance-school` 显示当前/下一档；`m0-11-drop-choice.png` 已含流派行。
- [x] 祟途三签：祟试首通还有下一层时 `#trial-next` 打开 `#trial-boon-overlay` 三选一（破锋/镇岳/流云，见 TRIAL_BOONS）；选签直接带效果进下一层，跨层可叠；只在内存，关闭/重试/退下/刷新清空。`#trial-boons` 显示已选签；玩家攻击 985→1103（破锋），镇岳进第三层，截图 `m0-15-trial-boons.png`；原九层流程与层数保留检查仍通过。
- [x] QoL：桃露面板 `#multi-chop-btn`「连砍 N 次」一键连砍最多5刀（160ms/刀），遇 pending/reveal/trial/无桃露/自动中停并作废剩余，1.05s 后 chops+5/桃露10→5/面板关；`ChopScene.floatText` 按 text|x|y 合并重复飘字。未做自动跳过差遗物（保留手选取舍）。
- [x] 藏器匣与换装预设：替换旧器自动入匣（24格；仓满自动分解为灵髓并提前预告）；`#stash-btn` 打开 `#stash-panel`，6列旧器、详情、换装交换 / 分解、护纹锁定；三套预设保存当前整套十二器与器阶并整套互换、可换回；刷新保留。验收：resolveDrop → stash+1；匣内换装仍1；预设甲存入/修改/穿戴交换成功；分解藏器清空并灵髓增加；Esc 关闭；截图 `m0-16-stash.png`。
- [x] 镇祟王终章：第10层镇祟王半血狂祟（攻×1.3、吸血+10%）、每三次出手祟爆重击×1.5；HUD 狂祟阶段敌方红棕高亮、飘字、战报、敌方攻击同步；首通灵髓5200+桃露3；通关后 `#honor-title=镇祟真人`、金色称号、金框头像、trial-tile 圆满、终章结果「镇祟塔圆满」且无下一层按钮。自动验收 bossTest victory/rounds24/phase1/heavy7/towerCleared10；截图 `m0-17-boss.png`、`m0-18-victory.png`。
- [x] 基础版打磨：首次 `#guide-panel` 修行手札（四步+动态建议），`localStorage jianmu-guide-seen-v1` 已读；底部 `#guide-btn` 重开、Space 不砍树；`#coach-tip` 随空白新档/未穿遗物/未领日课/可渡劫/桃露不足/藏器有旧器切换。验收主首 `guideAutoOpened=true`、4步、建议含先点大斧、CTA 写已读；日课/境界/藏器分别断言提示文案；截图 `m0-19-guide.png`。
- [x] 基础版打磨·键盘与动效：Space 守卫覆盖全部面板/演出且不劫持聚焦交互控件；关闭浮层统一 `releaseFocus()` 释放焦点（否则 Esc 关闭后空格会重开入口按钮）；`:focus-visible` 金边、触控 `touch-action: manipulation`；`prefers-reduced-motion` 下 CSS 去除手札/藏器/渡劫/三签入场动画与流光呼吸闪白，ChopScene 跳过斧光与闪屏震屏；验收 character-panel 打开 Space 不砍、Esc 后顺序正常，reduced-motion 中 `.guide-panel` animationName==='none'。尚待：真实新档完整试玩调数值、小屏字号适配。
- [x] Android 应用与检查更新 v0.3.0：WebView 原生壳加载 https://12138an.github.io/jianmu-lu/，离线回退；version.json 构建指纹 + 手札「检查更新」+ 自动检查/金色更新胶囊 `?v=<build>` 重载；GitHub Actions 自动部署 Pages 与构建 APK artifact；Release v0.3.0 APK 已上传；实站验证 200/版本/更新 toast/无报错。
- [x] 手机竖屏响应式：≤700px 不再整体缩放，100dvh 铺满 + CSS 原生字号重排；主屏/手札/日课/属性/桃露/藏器/掉宝/器格/祟试/三签/渡劫在 390×844 通过截图检查；360×800/740 无重叠。smoke 新增 mobileTest（transform none、scrollWidth 390、coachFont11、12器格ordered tap chop +1、日课不截断），截图 m0-21-mobile.png/m0-22-mobile-daily.png。
- [x] 行记目标（21条/6组）永久成就：底部行记按钮+可领徽标；手动领取桃露/灵髓、永久掩码；全部领取称号「建木行者」+青金叶环头像框；桌面双列/手机单列可滚；smoke 验证首杀、全部领取、刷新持久化；截图 m0-23..m0-26。
- [x] 无尽祟途：10层圆满后11层起无限，每5层轮换狂祟/坚壁/疾风/蚀血；新纪录首胜灵髓、重复旧层无奖励；吉签继承叠加；endlessBest + 五层碑重入；终章「踏入无尽」按钮/快捷格「无尽」。smoke 连打11→16层验词缀、奖励合计57936、最佳16持久、旧层0、败北重入吉签清空；截图 m0-27..m0-31。
- [x] 境界法相三途（青木/赤霄/玄月）：结丹自动择道（首次免费，转修灵髓48），四阶随境界成长；每途独立战斗被动+开局吉签；角色外观逐阶更帅（灵环/三翼肩甲/四翼披风/五翼三重神环；青木叶翼枝角、赤霄焰羽焰角金冠、玄月月牙星羽），头像印字与法相称号联动；evolutionPath持久化；smoke/手机验证，截图 m0-32..m0-37。
- [x] 整身进化模型替换（用户反馈后）：12张独立整身透明立绘（3道途×4阶，AI Horde Z-Image-Turbo生成、本地去底裁切），从少年→青年→法相→神君的完整新造型；ChopScene改真实 hero.setTexture + 自适应缩放，删除原叠层；新增 evolutionModelKey；smoke 验证纹理 key 与reload；文档/截图更新，上线。
- [x] 异闻录·图鉴收集（v0.3.0 后续）：行记面板双页签，三卷（法相图录12整身模型卡+click大图、祟影异闻18条原创异闻、遗物图录48格最高品质）；evolutionSeenMask/relicCodex/codexClaimedMask 存档 v6 兼容；分卷集齐奖励 灵髓+340/桃露共12上限；smoke/codexContext+codexMobileContext全通过；截图 m0-38..42，已上线。
- [x] 战斗玩法·战策与战技（v0.3.0 后续）：每场战前择一（破军·裂空斩/回春·青囊诀/镇岳·镇岳印），战中 skill 事件、战策条计数、飘字/日志/音效/血条联动；trialSkill 存档 v6；塔层续层/重试/无尽重入均可重择；正式路径不再直接开打，旧回归 autoStartTrial 兼容；battleTest 全通过，截图 m0-43..46，已上线。
- [x] 启动加载性能修复（v0.3.0 后续）：基础主角68.5KB WebP内联进主脚本（无独立图片请求）、12张法相整身WebP全部移出preload改为择道/升阶按需加载1张、新增即时#boot-splash启动页自动淡出；bootContext验证首屏0法相纹理/0evolution请求/0 hero独立请求，择verdant只补载1张；旧smoke全通过，截图m0-47，已上线。
- [x] 12 个部位与 9 档品质都能出现（调试面板可强制高品质方便验证）。
- [x] 换装、分解灵髓、道行滚动正确；刷新后进度保留（本地存档）。
- [x] 顶部栏清楚显示道行、桃露余量、灵髓、已叩、已得；树根处显示年轮/掉率、根脉阶位与下一阶解锁；主界面下方显示十二器与最近所得。
- [x] 初始根脉只能出凡品；升到萌蘖后 15% 出灵品；刷新后根脉阶位保留。
- [x] 根脉 1–9 阶各有不同树形，升阶时新树由下往上长出；刷新后恢复对应树形。
- [x] 三阶「回环」掉落后保留 ≥1 年轮；六阶「凝髓」额外灵髓 ≥2；九阶「天成」下首掷必定暴击并 +3 年轮，第二次掷骰固定不连击时不额外加年轮。
- [x] 每件新遗物带一条合法器纹；四类器纹按品质档位给值并有封顶；暴击合计由基础 18% + 天成 + 器纹·灵心 + 装备暴击得出。
- [x] 每件新遗物带 攻击 / 生命 / 防御 / 敏捷 四维与两项不同的随机战斗属性；顶部四维摘要与详细属性面板中六项战斗属性的文字均与存档状态汇总一致。
- [x] 顶部只保留四维属性卡摘要与灵髓/已叩/已得小行；六项战斗属性收进「详细属性」面板；右侧快捷格「属性·详情」替代原「图录·待启」占位。
- [x] 点底部 `#attr-btn` 或树根下四维横条 `#attr-cards` 均打开 `#character-panel`；`Esc`、右上 ×、暗色背景可关闭；面板显示道行、左右两栏属性并与状态一致；截图 `m0-09-character-panel.png`。
- [x] 固定首掷不暴击、次掷必连击时，一次输入令年轮 0→2（基础 +1、连击 +1）且不满环；连击结算位于满环判定之前。
- [x] 点击已装备的器格打开器匣，显示全名、器纹、器阶、有效道行与淬炼按钮；`Esc` / × / 暗色背景可关闭。
- [x] 首次淬炼消耗 4 灵髓，器位升至 +1 后道行与四维按 +5% 四舍五入增加；器格角标变 +1、器匣刷新；刷新后器阶、道行与属性保留。
- [x] 器匣显示遗物四维与两项战斗属性；淬炼后器匣攻击与顶部攻击合计同步刷新。
- [x] 器纹洗炼：器匣器纹块显示品质对应花费（凡12→道560）和洗炼按钮；固定随机 0 洗炼道品验收件，扣 560 灵髓、换成候选第一条且不同于原纹，道行/器阶不变，器纹名/说明/暴击显示即时刷新，刷新后新器纹与余额保留。
- [x] 定向重铸：候选为除当前器纹外的三条（`data-rune`）；指定选「凝髓」时扣三倍花费 1,680 灵髓并直接换成它，道行/器阶不变，当前器纹不再出现在候选中而换下来的旧纹出现；暴击等关联属性同步刷新。
- [x] 护纹：点 `#detail-lock-btn` 免费锁定 → `item.locked=true`，器格左上出现 `.gear-lock`「护」、按钮显示「已护纹」、`aria-pressed=true`、随机洗炼按钮与三条定向重铸选项全部禁用；解锁恢复、再锁持久化。淬炼仍可用、不耗灵髓。
- [x] 护纹挡换装：刷新后在同一锁定槽用固定随机强制掉一件更强的道品（高于锁定件基础道行），弹出「新录」，但 `equipped[slot].id` 不变、`locked=true`、灵髓因分解而增加；`equipOutcome` 单测/Node 可验证其余分支。
- [x] 器纹共鸣：`runeCounts`/`runeResonanceTier`/`runeResonanceBonus`/`nextRuneResonanceAt` 与 `equipmentEffects` 接入；同纹 3/6/9 件额外加成并计入新上限（暴击 36%、凝髓 125%、回响 90%、通明 45%）；详细属性面板 `#resonance-grid` 四格件数、激活态与状态一致，器匣 `#detail-resonance-hint` 显示当前器纹的共鸣进度；纯 Node 验证三重共鸣数值与封顶。
- [x] 空装四维为 攻击16 / 生命150 / 防御5 / 敏捷8；每件遗物的属性叠在底子上；六项战斗属性统一按 4.7 公式汇总并封顶。
- [x] 祟试九层 `TRIAL_FLOORS` 与纯函数 `simulateTrial`：敏捷先手、减伤、暴击×1.6、连击、反击、闪避、击晕、吸血、60 行动回合上限（劫数已尽为败）。
- [x] 祟试入口 `#trial-btn`（快捷格）打开 `#trial-panel`：等级/敌人/道行等等显示正确；第一层固定随机 0.5 一击胜利，首胜 +30 灵髓且 `towerCleared:1`，结算显示「胜 / 祟退 / 灵髓+30 / 下一层」并截图 `m0-10-trial.png`。
- [x] 「下一层」可连续开第二层（衔环鸦，+60）；「跳过演出」立即结算；第三层不跳过时逐回合演出三次攻击、日志可见「苔衣魈」、+110；关闭后快捷格更新「第4层」；刷新后 `towerCleared:3` 保留。
- [x] 祟试期间 `trialActive` 阻断 `chop()` / `forceDrop()` 与手敲空格；关闭后自动叩木计时恢复；奖励与层数在开战时已存档。
- [x] v2 / v3 / v4 / v5 旧存档分别迁移为 v6：v5 保留已有属性/器阶/器纹/道行/祟试层数，旧遗物补 `locked:false`；v4 另补 `towerCleared:0`；更早旧档再按稳定规则补齐；均写出 `jianmu-save-v6`。
- [x] 木灵撤回：所有木灵规则/UI/场景/资源已移除；注入带 `companionLevel:3` 的 v7（灵髓 6,789）与一份更旧 v6，加载后以 v7 的进度写出 v6、退回喂到 3 级花费 120+220=340 灵髓（灵髓变 7,129）、删除 v7 键、状态与存档都不再含 `companionLevel`；原有护纹/器阶/器纹/属性/祟试层数保留。
- [x] 寻道化竖屏主界面：`main.ts`/`#ui`/Phaser 改为 900×1600；`ChopScene` 深青墨林新背景（月轮/远山/云气/垂枝/灵屑）+ Z-Image-Turbo 生成、提高容差去底的透明 PNG 主角 `src/assets/char_hero_ink.png`（598×800，preload 为 `inkHero`，flipX 面向树，HERO_HEIGHT=350）；顶部头像/道行/资源、传闻条、root-title+年轮+养根、四维横条、4×3 器格 + 最近所得、底部四 `.nav-btn` + 中央 `#chop-btn` 金色大斧；smoke 改用 900×1600 视口并通过。
- [x] 掉落选择：关闭自动选择后，年轮置 3 点 `#chop-btn`，`#drop-choice` 弹出；待选时 `chops+1`、`drops`/装备不变、回环后年轮=1，再调用 `chop()` 被挡；面板有名称/器位字形/四个 `.choice-stat`/道行变化/器纹/两按钮。分解后不换装、`drops+1`、只加面板显示灵髓、最近所得记名；替换后候选入器位、`drops+1`、道行按 `#drop-choice-delta` 变化、器格 filled。截图 `m0-11-drop-choice.png`。`forceDrop` 与 `setAutoResolveDropChoice(true)` 辅助路径保持旧行为，完整生产 smoke 通过。
- [x] 调试面板显示 FPS 与反馈延迟；没有控制台报错。
- [x] 所有美术与音效为原创：主角由 Stable Horde 的 Z-Image-Turbo 生成再经本地去底裁剪（`char_hero_ink.png`，母图/提示词留档），树/背景/粒子/图标程序绘制，音效为 Web Audio 合成；旧 AI 立绘、FLUX 版与程序赛璐璐版归档不参与构建；未使用任何原版游戏素材。永久规则：以后所有美术素材生成都不使用赛璐璐式风格。

---

## 11. 待定项

- 器纹词条组合、藏异阁、离线收益率与更多灵髓出口。
- 祟试之后的战斗扩展：抗性、命中、技能/灵兽、多阶段 Boss；当前 4.8 公式是已实现的最小版本。灵兽/灵宠/灵契按用户要求暂不开发。
- “名号”具体名称与效果。
- 后续完整战斗是否加入可选手操；祟试目前为纯自动。
- 问名是否需要保底与重复转化规则。
- 图录校勘是否进入正式版本。
- 终局走向的名称与文本。
