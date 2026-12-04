# 故事书来源

## 经典寓言

森林邮局为学龄前共读重新编写中文正文和页末问题。故事参考美国国会图书馆馆藏 *The Æsop for Children*，分镜和短句写法参考 [Pratham Books 的 StoryWeaver](https://prathambooks.org/our-work/#storyweaver) 启蒙阅读资源。

| 森林邮局故事 | 参考原作 |
| --- | --- |
| 龟兔赛跑 | [The Hare & the Tortoise](https://read.gov/aesop/025.html) |
| 乌鸦喝水 | [The Crow & the Pitcher](https://read.gov/aesop/012.html) |
| 狮子和小老鼠 | [The Lion & the Mouse](https://read.gov/aesop/007.html) |
| 北风和太阳 | [The North Wind & the Sun](https://read.gov/aesop/143.html) |

四套插画使用 OpenAI 内置 ImageGen 生成，按页裁切并转为 WebP。绘图提示使用横版四格分镜、暖色水粉和彩铅纸纹，角色造型跨页一致，图内无字。分镜顺序如下。

- 《龟兔赛跑》画林间起跑、兔子领先、乌龟走过睡着的兔子、乌龟率先到终点。
- 《乌鸦喝水》画乌鸦找到陶罐、低头看罐里的水、往罐中投小石子、在罐口喝到水。
- 《狮子和小老鼠》画小老鼠碰到狮子的爪子、狮子放走小老鼠、小老鼠啃绳网、两只动物在草地上重聚。
- 《北风和太阳》画红斗篷旅人走过山坡、北风吹得旅人裹紧斗篷、阳光下解开斗篷、旅人到树荫里休息。

普通话旁白使用 [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 的 `zf_001` 合成（语速 `0.9`），逐页保存为 24 kHz 单声道 PCM WAV。模型采用 Apache-2.0 许可。构建只分发合成后的音频。

## 小狐狸送出最后一封晚安信

旁白来源见[森林邮局语音来源](../audio/SOURCES.md)。
