# 网游人生模拟

「巷口刮刮乐」是项目的第一个小游戏。新一局从 100 个虚拟积分开始。拿起一张票可以先看玩法和概率，再决定买下或放回。余额达到 100 万分即达标，买不起最便宜的 5 分票时本局结束。

[打开网页试玩](https://woshimaxfive.github.io/mmo-life-sim/)

柜台有 15 款纸票，按 5、10、20、30、50 分排列，依次各有 2、3、5、2、3 款。同价的纸票一样高。

| 票价 | 判奖方式 | 初始回本率 | 最高奖 |
| --- | --- | ---: | ---: |
| 5 分 | 直刮奖金、顺数接力 | 40.27% | 10 万分 |
| 10 分 | 对子、直刮奖金、星阵连线 | 35.64%～39.06% | 30 万分 |
| 20 分 | 对号码、九宫连线、顺数接力、单格倍率 | 35.72%～37.44% | 78 万或 100 万分 |
| 30 分 | 九宫连线、灯阵加开盏双区 | 36.71%～38.26% | 100 万分 |
| 50 分 | 整票倍率、单格倍率、对号码 | 34.80%～37.04% | 100 万分 |

九份奖组的单张奖金和张数直接取自江苏体彩公告，金额以虚拟积分计。买走一张即扣除该奖级的一张，售罄后换下一组。拿票预览可看该款的初始回本率、净赚率和头奖比例，「玩法」中可展开整份奖表。回本率包含刚好回本和净赚。旧局沿用原有余额和目标，已买的旧票按购票时的规则兑奖。[生肖与贺岁票公告](https://api.js-lottery.com/tzgg/tzgg/cms/post-146169.html) · [灵蛇贺岁公告](https://api.js-lottery.com/tzgg/tzgg/cms/post-143351.html) · [20 元地方主题票](https://new.js-lottery.com/tzgg/tzgg/cms/post-144880.html) · [中国风及华夏寻宝公告](https://api.js-lottery.com/tzgg/tzgg/cms/post-147731.html)

点中纸票会把它提到眼前，放回时沿原路回到票架。确认买下才扣分。刮票时可以用鼠标或手指选择「细刮」或「宽刮」，也可以点「刮开一格」逐格揭开。全部刮完会标出中奖格和可兑金额。点「兑奖」直接回柜台，余额上方显示入账和这张票的净结果。左下角「账单」可以逐张回看。当前浏览器会保存购票记录、余额、在手票的票面和刮痕。

每款纸票从票架到手中都保留插画和刮区。对号票、连线票在买下后印出这张票的幸运号或连线奖。配对票用右侧金膜标出每排奖金，刮完后会圈出符合条件的横排。

「满街红」和「潮汐寻宝」刮到倍率时，中奖格会显示底奖、倍率和本格奖金。30 分「纸灯街」分银色灯阵区和金色开盏区，两区奖金一起入账。50 分「江湾拾贝」有五格奖金和一个独立倍率格，兑奖小票按顺序显示奖金小计、整票倍率和到账积分。

手机上可以横滑票架，或点柜台边沿的面额。兑奖回柜台时，如果积分已不够买刚才那档，票架会翻到当前买得起的最高面额。用键盘时，按 `Tab` 聚焦票面，按左右方向键选票，按 `Home` 或 `End` 跳到第一张或最后一张可买的票。按 `Enter` 拿起来看，按 `Esc` 放回或回柜台。逐格刮完后可以直接按 `Enter` 兑奖。

## 本地运行

在项目根目录启动静态服务器，再访问 [本地试玩](http://127.0.0.1:8765/)。

```bash
python -m http.server 8765 --bind 127.0.0.1
```

网页没有构建步骤，也没有第三方运行依赖。使用 Node.js 20 或较新的版本验证游戏规则和存档。

```bash
node --test
```

## GitHub Pages

本站从 `main` 分支的根目录自动发布。`index.html` 通过相对路径加载脚本、样式和图片，根目录的 `.nojekyll` 使 Pages 直接发布这些静态文件。

在自己的 fork 上发布时，打开 **Settings → Pages**，选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`。[GitHub Pages 发布来源配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-from-a-branch)

## 项目结构

- `index.html` 是游戏入口，包含彩票店页面。
- `modes/lottery/game.js` 管理购票、结算记账和存档数据。
- `modes/lottery/prize-tables.js` 记录官方奖级数据和各档对应的样本。
- `modes/lottery/tickets.js` 按奖组出票，生成票面并判奖。
- `modes/lottery/scratch.js` 处理 Canvas 涂层和鼠标、触摸输入。
- `modes/lottery/app.js` 把游戏规则、存档和柜台界面接在一起。
- `modes/lottery/sound.js` 合成纸票、刮膜和兑奖的音效。

## 素材和许可

店员、玩家、店景和票面插画均为本项目制作。

- [店员表情图](modes/lottery/assets/clerk-reactions.webp)、[玩家表情图](modes/lottery/assets/player-reactions.webp)和[巷口店景](modes/lottery/assets/alley-booth.webp)
- [纸票图集](modes/lottery/assets/ticket-art-atlas.webp)和[补充票面图集](modes/lottery/assets/ticket-art-neighborhood.webp)

项目源码和文档使用 MIT 许可证。[许可证正文](LICENSE)
