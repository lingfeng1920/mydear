# 英语词卡插画

使用 Codex 内置 ImageGen 生成一张 4 × 4 透明图集，按格裁切并导出成 256 × 256 的透明 WebP。提示词要求学前词卡采用森林绘本风格的手绘水彩和水粉质感，每格只画一个主体，透明背景，无文字或边框。

图集按行排列为兔子、狐狸、小熊、松鼠，鸭子、青蛙、鱼、乌龟，香蕉、橙子、草莓、西瓜，风筝、玩具火车、鼓、玩具帆船。生成插画随本项目以 MIT 许可提供。

小猫、小狗、苹果和球沿用已有插画。词卡动作由项目 CSS 实现。

## 生成提示

> Generate ONE production sprite atlas for a preschool English vocabulary game, square 4 by 4 uniform grid, sixteen isolated hand-painted watercolor/gouache stickers in a cozy forest storybook style, true transparent background. Precisely adhere to this order: row 1 rabbit (white rabbit, long ears), fox (orange, white chest, fluffy tail), bear (brown cub), squirrel (red squirrel, curled tail); row 2 duck (yellow duckling, orange beak), frog (green frog), fish (orange goldfish side view), turtle (green with brown shell); row 3 banana (one curved yellow banana), orange (one whole orange fruit with a leaf), strawberry (one red berry with green leaves), watermelon (one triangular red slice black seeds and green rind); row 4 kite (diamond with short ribbon tail), train (red toy steam locomotive in side view facing right), drum (small red cylindrical toy drum with sticks), boat (small wooden toy sailboat). No text, no borders, no cells drawn, no background, no scenery, no puddles, no drop shadows. Each object centered exactly in the middle of its own equal size quarter-by-quarter cell, all 16 fully visible with generous 15% transparent clearance from each cell edge for cropping. Clear shapes at small size, vibrant warm natural colors, tactile paper grain. Sticker size varies only to respect each object's aspect ratio.

## 60 词主题词库扩充

新增 35 张物件、动物与天气水粉插画使用 Codex 内置 ImageGen 生成并切分成 256 × 256 透明 WebP。五张颜色卡使用本项目绘制的红、蓝、绿、黄、粉色块。生成插画和颜色卡随项目以 MIT 许可提供。

四张图集提示均要求森林绘本水彩和水粉质感、等距网格、每格单一主体、无字无边框，并留出裁切间距。图集的提示词主体顺序如下。

- 4 × 3 透明图集一：蓝色小鸟、绿梨、桃子、紫葡萄、柠檬、绿陶瓷杯、草帽、蓝运动鞋、绿布面书、梅花鹿、灰褐色猫头鹰、黄色校车。
- 4 × 3 透明图集二：红汽车、蓝自行车、拼图、系丝带的玩具熊、红蜡笔、黑白奶牛、粉色猪、绵羊、栗色马、橙色蝴蝶、红色瓢虫、刺猬。
- 3 × 2 透明图集三：菠萝、绿背包、红雨伞、蓝牙刷、橙柄圆头剪刀、三脚架上的蓝色天文望远镜。
- 3 × 2 白底天气图集：彩虹、太阳、六角雪花、黄色闪电、蓝色雨滴、留作备选的云朵。
