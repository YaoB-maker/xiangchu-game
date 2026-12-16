# 改版说明 v3（2026-10-10）

> 本次改版把游戏从「每型 5 场 × 3 选项、满分 58~82、门槛 55、每型 5 段结局」
> 改成「每型 5~8 场 × 5 选项、满分统一 100、门槛 90、每型 17~24 段结局矩阵」。

## 一、数据格式变了（旧校验脚本会失效）

| 项 | 旧 | 新 |
|---|---|---|
| `scenes` 长度 | 固定 5 | **5~8**（难的类型给更多场次） |
| 每场 `options` | 3 个 | **5 个** |
| 每场倍率 | 全局 `RULES.sceneMultiplier` | **每型自带 `sceneMultiplier` 数组** |
| `endings` | `{broken:'…', distant:'…', …}` 5 个字符串 | **`{broken:{0:'…',2:'…'}, …}`，键是「最后一次相处」档位 0~4** |
| `RULES.TRUE_ENDING` | 固定 `{true:55}` | 已删除，改由 `MBTI.trueThresholdFor(id)` = 满分 × 0.90 = **90** |
| `scene.quest` | 保留但引擎不读 | **已从数据里删除** |
| `MBTI.endMoodFor` | 结局页用 | 仍保留，但结局页已改用它之外的第二条轴 |
| `MBTI.tierFor(score, doomed)` | 2 参 | **3 参**：`tierFor(score, doomed, typeId)` |

**新增的 API**（`js/data-core.js`）：

```
MBTI.maxScoreFor(typeId)              // 该型全优满分（一律 100）
MBTI.trueThresholdFor(typeId)         // 真结局门槛（一律 90）
MBTI.LAST_IMPRESSION                  // 第二条轴的 5 个标签（他把门关上了…他被说中了）
MBTI.impressionIdxFor(typeId, sceneIndex, chosenOptionIndex)
MBTI.impressionFromDelta(delta)       // 自由对话模式用
MBTI.endingTextFor(typeId, tierKey, impIdx)
```

## 二、哪些旧工具已经失效

`tools/` 下这些脚本是按旧结构写的，**跑起来会报错，不要以为游戏坏了**：

| 脚本 | 失效原因 |
|---|---|
| `validate.js` | 读 `endings` 字符串与 `TRUE_ENDING`；假定每场 3 选项 |
| `smoke.js` | 1032 条断言写死了 3 选项 / 5 场 / 5 段结局 |
| `check_order.js` / `sim_random.js` | 同上，按旧结构模拟 |
| `check_doom_mood.js` | `endMoodFor` 仍在，但结局页已不再调用它 |

**替代品：`tools/verify-v3.mjs`（自包含，任何目录下都能跑）**

```bash
node tools/verify-v3.mjs
```

它会检查：场次 5~8 / 每场 5 选项 / 单标签 / 恰好 1 个雷区 / 满分 100 / 门槛 90 /
权重 ≥2 的标签都有对应选项 / **穷举全部 1,187,500 条路径**，确认运行时真会出现的
（档位 × 最后一次相处）格子都有正文、且没有白写的格子。

> 立绘相关工具（`import_portraits.py`、`grid_sheet.py`、`sq_circle_check.py` 等）与本次改版无关，仍然可用。

## 三、文案在哪里改

**`js/data-*.js` 现在是构建产物。** 本次改版的文案源文件留在了开发方那边
（`content/<TYPE>.json` + `build-plan2.json` + `build-data.mjs`）。
直接手改 `js/data-*.js` 可以生效，但下次重新构建会被覆盖。

要新增/修改一个场景的文案：改对应 `data-*.js` 里该场 `options[i].text / .reaction`；
要新增一段结局：改 `endings[tierKey][impIdx]`。

## 四、发布

WorkBuddy 的发布是「把本目录打包上传 + 调云 API」，本项目目录就是发布源
（`deployTargetId: dc3f1115bfaca122`，`appId: wbapp_ozpyHJj206ECfdBZ3dVy2x`）。
在 WorkBuddy 里对这个项目重新发布即可。

本次改版的旧文件备份在 `_backup/v3-20261009-170029/`。
