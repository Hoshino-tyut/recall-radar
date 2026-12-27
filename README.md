# 复习雷达 · Recall Radar

**一个 HTML 文件，就是你的间隔重复复习本。** 下载 `index.html`，双击打开就能用：不用安装、不用注册、不用联网，卡片只存在你自己的浏览器里。

**One HTML file is your spaced-repetition notebook.** Download `index.html` and double-click it. No install, no sign-up, no network. Your cards stay in your own browser.

[在线试用 · Try it online](https://hoshino-tyut.github.io/recall-radar/) · [简体中文](#简体中文) · [English](#english) · [MIT License](LICENSE)

![复习雷达首页](docs/screenshot-home.png)

---

## 简体中文

### 为什么做它

很多复习软件要账号、要联网、要安装，而真正想复习的时候，最怕多一步操作。复习雷达把流程压缩成三件事：

1. 把知识写成一张问答卡片。
2. 在快要忘记时主动回忆。
3. 按回忆的好坏，自动安排下一次出现的时间。

### 马上试一次

**在线**：打开 https://hoshino-tyut.github.io/recall-radar/ 。

**本地**：

1. 下载或克隆本仓库。
2. 双击根目录的 `index.html`。
3. 点「开始今日复习」。

首次打开会带 8 张计算机基础示例卡片，可以直接复习，也可以删掉换成自己的。不需要构建，用 `file://` 打开也能运行。

### 核心特性

- **间隔重复**：采用 SM-2，按「忘了 / 模糊 / 记得」三档评分更新间隔和难度系数。
- **今日队列**：汇总到期和逾期卡片，并显示未来 7 天的复习量。
- **卡片管理**：新增、编辑、删除、搜索、按标签整理，显示下次复习时间、掌握度和复习优先级。
- **学习统计**：累计复习次数、正确率、连续学习天数、最近 35 天活动热力图和记忆分布。
- **数据自主**：JSON 导入导出，不上传任何内容。
- **键盘操作**：`N` 新建，`/` 搜索，`R` 开始复习，空格翻面，`1` `2` `3` 评分。
- **桌面和手机**：响应式布局，自动跟随系统深浅色。

| 卡片库 | 专注复习 |
| --- | --- |
| ![卡片库](docs/screenshot-library.png) | ![专注复习](docs/screenshot-review.png) |

![手机端首页](docs/screenshot-mobile.png)

<!-- 建议补充：一段 GIF，展示“看题 → 空格翻面 → 按 3 记得 → 下一张”，以及评分按钮上显示的下次间隔。 -->

### 复习算法

三档评价分别对应 SM-2 的 quality 1、3、5：

| 评价 | SM-2 quality | 间隔规则 | 难度系数 |
| --- | --- | --- | --- |
| 忘了 | 1 | 连续成功次数归零，1 天后复习 | 明显降低 |
| 模糊 | 3 | 首次 1 天、第二次 6 天，之后为当前间隔 × 系数 | 降低 |
| 记得 | 5 | 首次 1 天、第二次 6 天，之后为当前间隔 × 系数 | 提高 |

难度系数最低 1.3，间隔上限 365 天。

### 数据与隐私

- 数据保存在浏览器 `localStorage`，键名为 `recall-radar:v1`。
- 不同浏览器、不同设备之间不会自动同步。在线版的数据同样只存在你打开它的那个浏览器里。
- 清理站点数据会删除复习记录，建议定期导出 JSON 备份。
- 导入会替换当前卡片和统计，导入前请先备份。
- 页面不加载远程字体、脚本、图片或分析工具。

### 已知限制

- 没有账号和云同步。
- 三档评分是 SM-2 的简化映射，不是完整的 quality 0–5 实现，也不是 FSRS。
- 暂不支持图片卡片、音频、共享卡组和跨设备合并。
- 首页「未来 7 天复习负担」目前会把之后几天的柱子累计计算（详见体检记录），修复前请以「今日到期」数量为准。

### 目录结构

```text
recall-radar/
├─ index.html            # 完整应用：HTML + CSS + JavaScript
├─ tests/verify-app.js   # Playwright 浏览器测试
├─ docs/                 # 截图
└─ .github/workflows/    # GitHub Pages 部署
```

### 本地测试

需要 Node.js 18 及以上，以及本机已安装的 Edge 或 Chrome。

```bash
npm install
npm test
```

### 许可

[MIT](LICENSE)

---

## English

### Why it exists

Many review apps want an account, a connection and an install, and when you actually want to review, one extra step is one too many. Recall Radar reduces the routine to three things:

1. Write a piece of knowledge as a question-and-answer card.
2. Recall it actively just before you would forget it.
3. Let the app schedule the next appearance based on how well you remembered.

### Try it now

**Online**: open https://hoshino-tyut.github.io/recall-radar/ .

**Locally**:

1. Download or clone this repository.
2. Double-click `index.html` in the root folder.
3. Click 「开始今日复习」 (Start today's review).

The first visit includes 8 sample cards on computer science basics. Review them or delete them and add your own. No build step; it runs from `file://`.

The interface is currently in Chinese.

### Features

- **Spaced repetition**: SM-2 with three ratings, 「忘了」 (forgot), 「模糊」 (fuzzy) and 「记得」 (remembered), updating interval and ease.
- **Today's queue**: due and overdue cards, plus the review load for the next 7 days.
- **Card management**: add, edit, delete, search and tag cards; shows next review, mastery and priority.
- **Stats**: total reviews, accuracy, streak, a 35-day activity heatmap and memory distribution.
- **Your data**: JSON import and export, nothing uploaded.
- **Keyboard**: `N` new card, `/` search, `R` start review, Space to flip, `1` `2` `3` to rate.
- **Desktop and mobile**: responsive layout that follows the system light or dark theme.

| Library | Focused review |
| --- | --- |
| ![Library](docs/screenshot-library.png) | ![Review](docs/screenshot-review.png) |

![Mobile home](docs/screenshot-mobile.png)

<!-- Suggested: a GIF of reading a question, pressing Space to reveal, pressing 3, and moving to the next card, with the next interval shown on the rating buttons. -->

### Scheduling

The three ratings map to SM-2 quality 1, 3 and 5:

| Rating | SM-2 quality | Interval | Ease |
| --- | --- | --- | --- |
| Forgot | 1 | Reset repetitions, review in 1 day | Lowered clearly |
| Fuzzy | 3 | 1 day first, 6 days second, then interval × ease | Lowered |
| Remembered | 5 | 1 day first, 6 days second, then interval × ease | Raised |

Ease never goes below 1.3, and intervals are capped at 365 days.

### Data and privacy

- Data is stored in browser `localStorage` under `recall-radar:v1`.
- Nothing syncs between browsers or devices. The online version also keeps data only in the browser where you open it.
- Clearing site data deletes your history, so export a JSON backup regularly.
- Import replaces current cards and stats; back up first.
- The page loads no remote fonts, scripts, images or analytics.

### Known limitations

- No accounts or cloud sync.
- Three ratings are a simplified SM-2 mapping, not the full quality 0–5 implementation, and not FSRS.
- No image cards, audio, shared decks or cross-device merge.
- The "next 7 days" forecast on the home page currently accumulates later days into each bar (see the review notes). Until fixed, rely on the due-today count.

### Project layout

```text
recall-radar/
├─ index.html            # The whole app: HTML + CSS + JavaScript
├─ tests/verify-app.js   # Playwright browser tests
├─ docs/                 # Screenshots
└─ .github/workflows/    # GitHub Pages deployment
```

### Local tests

Requires Node.js 18+ and a locally installed Edge or Chrome.

```bash
npm install
npm test
```

### License

[MIT](LICENSE)
