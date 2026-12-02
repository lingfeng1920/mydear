# 森林邮局 · Forest Post Office

森林邮局是一个面向 3–5 岁儿童的学前游戏原型。孩子跟着小狐狸听英文、数邮票，用点击完成送信任务。

![森林邮局插画](public/assets/forest-post.webp)

## 现在可以玩什么

| 入口 | 邮局游戏 |
| --- | --- |
| 学英语 | 听 `cat` 或 `dog`，找到对应的小动物并送信 |
| 学数据 | 一张一张点数，给信封贴 1–3 张邮票 |

两关都从操作示范开始。语音可以重听，答错后可以在同一题继续试。网页使用本地插画和音频，无需注册或开通在线语音服务。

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

## 添加游戏

- `src/catalog.js` 定义学科入口和游戏菜单。新增游戏时，把组件和菜单信息注册到对应学科的 `games` 列表。
- `src/games/` 存放游戏组件。可以参考 `PostOfficeGame.jsx` 的入口、重听和返回逻辑。
- `src/narrator.js` 管理语音的播放、停止和点数队列。
- `public/assets/` 存放构建时一同分发的静态素材。

贡献前请查看[贡献指南](CONTRIBUTING.md)。项目代码和为本项目生成的 OpenAI 插画采用 [MIT 许可证](LICENSE)。音频的来源、署名和适用许可见[语音素材说明](public/assets/audio/SOURCES.md)。
