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

数学 1–10 练习新增六至十的单独读音（`six.wav` 至 `ten.wav`）、四至十张邮票的题目和总数提示（`math-task-4.wav` 至 `math-task-10.wav`、`math-total-4.wav` 至 `math-total-10.wav`），以及保留四或八张邮票的提示（`math-adjust-4.wav`、`math-adjust-8.wav`），沿用相同音色、参数和导出规格。

小飞机送信的示范、关卡提示、取信和多站进度、重试、通关录音（`air-*.wav`）使用相同的合成与音量参数。送达时复用 `success.wav`。

「照料新来的小兔」的开场提示 `rabbit-care-intro.wav` 和喂食反馈 `rabbit-care-fed.wav` 沿用同一晓晓音色、合成参数和导出规格。

睡前故事《小狐狸送出最后一封晚安信》的 `../stories/goodnight-letter.wav` 使用相同的晓晓音色、合成参数和音量处理。13 段旁白按五幕拼接并加入停顿。字幕以合成后音轨的片段起点为准，踏上木桥、递信、挂灯笼和熄灯等动作按旁白的逐词时间点编排。

## 英文单词

以下美式英语发音由 Dvortygirl 录制，采用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。

- [En-us-cat.ogg](https://commons.wikimedia.org/wiki/File:En-us-cat.ogg) 对应 `cat.wav`
- [En-us-dog.ogg](https://commons.wikimedia.org/wiki/File:En-us-dog.ogg) 对应 `dog.wav`
- [En-us-apple.ogg](https://commons.wikimedia.org/wiki/File:En-us-apple.ogg) 对应 `apple.wav`
- [En-us-ball.ogg](https://commons.wikimedia.org/wiki/File:En-us-ball.ogg) 对应 `ball.wav`
- [En-us-banana.ogg](https://commons.wikimedia.org/wiki/File:En-us-banana.ogg) 对应 `banana.wav`
- [En-us-duck.ogg](https://commons.wikimedia.org/wiki/File:En-us-duck.ogg) 对应 `duck.wav`
- [En-us-pear.ogg](https://commons.wikimedia.org/wiki/File:En-us-pear.ogg) 对应 `pear.wav`
- [En-us-pig.ogg](https://commons.wikimedia.org/wiki/File:En-us-pig.ogg) 对应 `pig.wav`

游戏素材由上述原始录音转成 24 kHz、16 位单声道 PCM WAV，按同样标准调整音量，在首尾分别补 65 ms 和 110 ms 静音。处理后的录音同样采用 CC BY-SA 3.0。

`fish.wav` 使用 Dvortygirl 的美式英语真人录音 [En-us-fish.ogg](https://commons.wikimedia.org/wiki/File:En-us-fish.ogg)，作者已将原录音发布到公有领域。保留原语速和完整词尾，调整音量并保留首尾留白，导出为 24 kHz、16 位单声道 PCM WAV。

`kite.wav` 使用 Mx. Granger 的美式英语真人录音 [En-us-kite.ogg](https://commons.wikimedia.org/wiki/File:En-us-kite.ogg)，原录音采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。保留原语速，调整音量和留白，导出为 24 kHz、16 位单声道 PCM WAV。

森林动物、池塘朋友、水果篮和玩具箱中其余 12 个发音使用 Piper 的美式英语 `en_US-libritts_r-medium` 音色离线合成（speaker ID 0，语速比例 `1.12`）。音频统一转成 24 kHz、16 位单声道 PCM WAV，匹配入门发音的音量与留白。音色模型来自 [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/libritts_r/medium/MODEL_CARD)，训练数据 [LibriTTS-R](https://www.openslr.org/141/) 采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。

分级主题词库扩充的 40 个新词中，其余 38 个沿用同一个 Piper 美式英语音色、speaker ID 0 和 `1.12` 语速比例离线合成，导出为 24 kHz、16 位单声道 PCM WAV。单词册、翻牌和拼词共用这批录音。

## 萤火虫邮路

`firefly-*.wav` 的普通话关卡提示、答题反馈和送达旁白沿用晓晓音色、合成参数和导出规格。`firefly-chime.wav` 是用正弦波生成的飞行提示音。游戏点数复用已录制的普通话数字。
