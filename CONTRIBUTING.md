# 贡献指南

欢迎提交玩法建议、问题报告和小而明确的改动。新增游戏可以参考[接入步骤](README.md#添加游戏)、[英语送信](src/games/english-post-office/index.js)和[数学贴邮票](src/games/stamp-post-office/index.js)。

提交代码前运行 `npm ci`、`npx playwright install chromium`、`npm run build` 和 `npm test`。涉及界面或游戏逻辑时，请从学科菜单进入对应关卡，试过示范、重听、答错后重试和返回菜单。涉及移动端时，请用窄屏再试一次。涉及路由、样式入口或素材时，直接打开 `dist/index.html` 再试一次。

PR 请说明孩子会看到什么变化、如何复现或手动验证。新增或修改素材时，请附上来源、许可和署名。提交的问题、截图和录屏请避免包含儿童姓名、照片和其他可识别信息。

讨论时请尊重参与者，围绕实际问题提供具体反馈。

## 游戏语音

新增关卡的普通话旁白、提示和计数统一用邮局游戏的晓晓音色（`zh-CN-XiaoxiaoNeural`），沿用语速 `-6%`、音调 `-2Hz`、音量 `+0%`。已有的通用语音可直接复用。新增英文单词优先沿用 Dvortygirl 的美式英语录音。导出规格、来源和署名见[语音素材说明](public/assets/audio/SOURCES.md)。
