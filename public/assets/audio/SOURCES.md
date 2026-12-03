# 森林邮局语音来源

## 普通话旁白

小游戏和睡前故事的普通话旁白、操作提示和计数使用 [Microsoft Edge 大声朗读](https://www.microsoft.com/en-us/edge/features/read-aloud) 的晓晓音色（`zh-CN-XiaoxiaoNeural`）。沿用邮局游戏的合成参数，语速 `-6%`、音调 `-2Hz`、音量 `+0%`。

台词由本项目编写。可用以下命令生成新台词。

```bash
edge-tts --voice zh-CN-XiaoxiaoNeural --rate=-6% --pitch=-2Hz --volume=+0% --text '试试亮起来的邮袋。' --write-media sort-hint.mp3
```

转成 24 kHz、16 位单声道 PCM WAV。修剪多余静音时，在有效语音前后分别最多保留 60 ms 和 100 ms，再分别补 25 ms 和 45 ms 静音。按有效语音的 RMS 约 −20.5 dBFS 对齐音量，峰值限制为约 −1.6 dBFS。普通话音频的使用条件参照相应的 Microsoft 服务条款。

本轮新增的 `english-route.wav`、`gift-double.wav`、`math-adjust-1.wav`、`math-adjust-2.wav`、`sort-more.wav` 和 `sort-fewer.wav` 均沿用这套参数。

小车送包裹的 `cargo-demo.wav`、`cargo-question.wav`、`cargo-retry.wav`、`cargo-complete.wav` 、空车厢提示 `cargo-zero.wav` 和数字四、五的提示也使用晓晓的同一参数。

小飞机送信的示范、关卡提示、取信和多站进度、重试、通关录音（`air-*.wav`）使用相同的合成与音量参数。送达时复用 `success.wav`。

睡前故事《小狐狸送出最后一封晚安信》的 `../stories/goodnight-letter.wav` 使用相同的晓晓音色、合成参数和音量处理。13 段旁白按五幕拼接并加入停顿。字幕以合成后音轨的片段起点为准，踏上木桥、递信、挂灯笼和熄灯等动作按旁白的逐词时间点编排。

## 英文单词

以下美式英语发音均由 Dvortygirl 录制，采用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。

- [En-us-cat.ogg](https://commons.wikimedia.org/wiki/File:En-us-cat.ogg) 对应 `cat.wav`
- [En-us-dog.ogg](https://commons.wikimedia.org/wiki/File:En-us-dog.ogg) 对应 `dog.wav`
- [En-us-apple.ogg](https://commons.wikimedia.org/wiki/File:En-us-apple.ogg) 对应 `apple.wav`
- [En-us-ball.ogg](https://commons.wikimedia.org/wiki/File:En-us-ball.ogg) 对应 `ball.wav`

游戏素材由上述原始录音转成 24 kHz、16 位单声道 PCM WAV，按同样标准调整音量，在首尾分别补 65 ms 和 110 ms 静音。处理后的录音同样采用 CC BY-SA 3.0。
