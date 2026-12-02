# 森林邮局语音来源

- [En-us-cat.ogg](https://commons.wikimedia.org/wiki/File:En-us-cat.ogg)，录音者 Dvortygirl，采用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。
- [En-us-dog.ogg](https://commons.wikimedia.org/wiki/File:En-us-dog.ogg)，录音者 Dvortygirl，采用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。

游戏使用的 `cat.wav` 与 `dog.wav` 由上述原始录音转成单声道 WAV，调整了音量，并在首尾补了短停顿。处理后的两段录音同样采用 CC BY-SA 3.0。

普通话提示和计数由本项目编写台词，使用 [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh/tree/01e7505bd6a7a2ac4975463114c3a7650a9f7218) 的内置 `zf_001` 音色本地合成。上游模型采用 [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)。语音按 0.91 倍速生成后调整音量和首尾停顿，保存为 24 kHz 单声道 WAV。生成后的普通话语音适用项目的 [MIT 许可证](https://github.com/lingfeng1920/mydear/blob/main/LICENSE)，许可证正文也随离线构建版提供。
