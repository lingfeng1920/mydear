# 森林邮局 · Forest Post Office

森林邮局是一个面向 3–5 岁儿童的学前游戏原型。孩子跟着小狐狸听英文、数邮票和信件，帮森林邮局完成送信与送礼任务。

![森林邮局插画](public/assets/forest-post.webp)

## 现在可以玩什么

| 入口 | 游戏 | 怎么玩 |
| --- | --- | --- |
| 学英语 | 邮局游戏 | 认识小宠物、森林动物和池塘朋友共 10 个单词，再按听到的名字送信 |
| 学英语 | 给小动物送礼物 | 认识入门礼物、水果和玩具共 10 个单词，再帮小动物挑选礼物 |
| 学英语 | 字母找朋友 | 按组练习，把 A–Z 的大写和小写字母配成对 |
| 学数学 | 邮局游戏 | 用 1–10 张邮票练习点数，看格子逐张填亮，也能取回多贴的邮票 |
| 学数学 | 按数字分信 | 点信听数，把 1–10 封信送进同号邮袋，再比较两袋信的多少 |
| 学数学 | 小车送包裹 | 按数字把最多 5 件包裹分装到绿、黄两节车厢 |
| 学数学 | 小飞机送信 | 点亮格飞一格，练习绕路、取信和按顺序投递 |
| 学数学 | 萤火虫邮路 | 请萤火虫飞进或飞出灯笼，在五条邮路上逐步练习 10 以内加减 |
| 学数学 | 数字找朋友 | 把 1–10 的数字卡与圆点一样多的信袋配成对 |
| 学数学 | 数数果园 | 摘苹果、橙子或草莓，逐个放进篮子再回答总数 |
| 森林工坊 | 森林拼图 | 从三幅森林插画里选一幅，拖放或点选拼片，难度从 4 块升到 16 块 |
| 森林工坊 | 邮票描画室 | 给图形、A–J 和 0–9 选颜色，沿着彩色小点描画 |
| 故事书 | 小狐狸的晚安信和四本经典寓言 | 听小狐狸送信的故事，或逐页读《龟兔赛跑》《乌鸦喝水》《狮子和小老鼠》《北风和太阳》 |

送信、送礼、贴邮票和交通玩法提供操作示范。小车送包裹和小飞机送信使用 Three.js 显示立体场景，无 WebGL 2 时使用相同规则的平面画面。小飞机有 20 关，地图从 4×4 扩至 6×6，逐步加入水域、取信和最多四站的顺序投递。可以点相邻格，也可以用方向键飞行。两款游戏共用随离线版分发的渲染器，进到任一款时才加载。语音可以重听，英语送信和送礼关静音时提供图片提示。网页使用本地插画和音频，无需注册或开通在线语音服务。

英语示范页可以切换词组。点词卡会播放发音和动作，练完可以重玩或换词组。系统启用减少动态效果时，词卡显示静态插画。

贴邮票和按数字分信可选择 1–3、4–6 或 7–10。大数量按每行五个排列。分信时可以任意顺序逐封点数，每封只计一次。

经典寓言每本四页，支持触屏按钮和左右方向键翻页。每页有插画、中文正文和离线旁白，最后一页有一道亲子共读问题。原作和素材来源见[故事书来源](public/assets/stories/SOURCES.md)。

## 游戏截图

### 学英语

| 邮局游戏 | 给小动物送礼物 |
| --- | --- |
| [![英语送信游戏的池塘朋友词组，展示鸭子、青蛙、鱼和乌龟的中英词卡](docs/screenshots/english-post-office.webp)](docs/screenshots/english-post-office.webp) | [![送礼物游戏的玩具箱词组，展示风筝、火车、鼓和帆船的中英词卡](docs/screenshots/animal-gifts.webp)](docs/screenshots/animal-gifts.webp) |

### 学数学

| 邮局游戏 | 按数字分信 |
| --- | --- |
| [![贴邮票游戏的 10 张邮票关卡，已贴 7 张并点亮对应计数点](docs/screenshots/stamp-post-office.webp)](docs/screenshots/stamp-post-office.webp) | [![分信游戏的桌面上有 10 封信，已点数的信带编号，下方有 9 号和 10 号邮袋](docs/screenshots/mail-sorting.webp)](docs/screenshots/mail-sorting.webp) |

| 小车送包裹 | 小飞机送信 |
| --- | --- |
| [![小车游戏的立体货场里，绿车厢和黄车厢各装有一件包裹](docs/screenshots/parcel-train.webp)](docs/screenshots/parcel-train.webp) | [![小飞机在立体地图上飞向邮筒，相邻可飞格已标示](docs/screenshots/air-mail.webp)](docs/screenshots/air-mail.webp) |

## 本地运行

需要 Node.js 22.12+ 和 npm。项目使用 React、Vite 和 JavaScript。

```bash
git clone https://github.com/lingfeng1920/mydear.git
cd mydear
npm ci
npm run dev
```

打开终端显示的本地地址。生成静态构建并预览：

```bash
npm run build
npm run preview
```

构建完成后也可以直接用浏览器打开 `dist/index.html`。复制构建版时请保留整个 `dist/` 目录，以便一起带上脚本、插画、语音和许可说明。

## 浏览器冒烟测试

```bash
npx playwright install chromium
npm run build
npm test
```

测试覆盖小游戏的操作、键盘、离线素材、音频切换和减少动态效果，也验证拼图吸附、描画手势，以及装车和飞行关的 WebGL 渲染与平面切换。GitHub Actions 会运行同一套测试。

## 项目结构

| 目录 | 职责 |
| --- | --- |
| `src/app/` | 首页、学科菜单、路由和游戏注册 |
| `src/games/english-post-office/` | 英语送信，负责听词、示范和选动物 |
| `src/games/stamp-post-office/` | 数学贴邮票，负责点数、贴取邮票和校验 |
| `src/games/mail-sorting/` | 按数字分信，负责数信与邮袋匹配 |
| `src/games/animal-gifts/` | 给小动物送礼物，负责发音、图片匹配和礼物反馈 |
| `src/games/parcel-train/` | 小车送包裹，负责分装、计数、Three.js 车厢和平面显示 |
| `src/games/air-mail/` | 小飞机送信，负责路线、投递顺序和 3D 飞行地图 |
| `src/games/shared/` | 邮局游戏共用的界面、反馈动画和焦点恢复 |
| `src/shared/` | 跨模块使用的 UI、语音服务和素材地址工具 |
| `public/assets/` | 随静态构建分发的插画和语音 |

## 添加游戏

1. 在 `src/games/<game-name>/` 创建模块。游戏组件负责题目、操作、反馈和重听，专用样式放在模块里并限定在游戏容器内。
2. 在模块的 `index.js` 导出 `id`、`title`、`description`、`icon`、`Component` 和可选的 `playIntro(narrator)`。同一学科内的 `id` 需要唯一。
3. 在 [学科目录](src/app/catalog.js) 的对应 `games` 列表注册模块。菜单地址由学科和游戏 ID 生成，例如数学分信的入口是 `#/data/mail-sorting`。
4. 用 `backHref` 和 `navigate` 返回菜单，通过 `narrator` 播放语音，使用 `announce` 通知读屏软件。重听按钮可以调用 `enableSound()` 并重播当前提示，组件也可暴露 `ref.replay()` 供全局声音开关调用。素材可放在 `public/assets/`，通过素材地址工具或语音服务引用，以便离线构建版也能加载。

后续里程碑、玩法和验收条件见 [下一阶段开发计划](docs/next-phase.md)。

拼图和练习玩法参考 [open-jigsaw](https://github.com/code4fukui/open-jigsaw) 与 [Ehaan Games](https://github.com/amims71/ehaan-games)。森林邮局使用自己的 React 实现和素材。照料、乐队和明信片见 [Little Explorer’s World 玩法规划](docs/little-explorer-plan.md)。

贡献前请查看[贡献指南](CONTRIBUTING.md)。项目代码和为本项目生成的 OpenAI 插画采用 [MIT 许可证](LICENSE)。素材来源见[语音](public/assets/audio/SOURCES.md)、[礼物插画](public/assets/gifts/SOURCES.md)和[游戏场景](public/assets/game-scene/SOURCES.md)说明。
