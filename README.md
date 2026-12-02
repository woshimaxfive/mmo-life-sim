# 网游人生模拟

「巷口刮刮乐」是项目的第一个小游戏。带着 120 个虚拟积分走进彩票店，挑选不同价位的纸票，刮开涂层后兑奖。余额攒到 400 分就赢，余额低于最便宜的票价时结束本局。

[打开网页试玩](https://woshimaxfive.github.io/mmo-life-sim/)

- 青鸟连星（10 分）按横排匹配图案。
- 灯笼对号（25 分）用幸运号匹配格内号码。
- 潮汐寻宝（50 分）累加潮池内宝物的积分。

桌面用鼠标拖刮，手机用手指。也可以用「刮开一格」逐格揭开。余额、在手票和未刮完的涂层保存在当前浏览器里。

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

推送项目之后，在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，分支选 **main**，目录选 **/ (root)**。页面通过相对路径加载脚本、样式和图片，可以直接挂在仓库同名子路径。参见 [GitHub Pages 发布来源配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 项目结构

- `index.html` 是游戏入口，包含彩票店页面。
- `modes/lottery/game.js` 管理购票、中奖规则和存档数据。
- `modes/lottery/scratch.js` 处理 Canvas 涂层和鼠标、触摸输入。
- `modes/lottery/app.js` 把游戏规则、存档和柜台界面接在一起。

## 素材和许可

柜台插画由 OpenAI ImageGen 为本项目生成，网页使用 `modes/lottery/assets/corner-shop.webp`。彩票票面由 CSS 绘制。项目使用 [MIT 许可证](LICENSE)。

<details>
<summary>柜台插画生成提示词</summary>

```text
Use case: stylized-concept
Asset type: wide background illustration for an original Chinese browser-game lottery counter.
A little corner shop on a quiet Chinese residential lane at blue hour, seen from inside just behind a wooden counter. At right is a warm amber desk lamp with a green metal shade, a stack of plain paper slips and the condensation on a dark shop window. Behind it, tiled low-rise shopfronts, subtle wet pavement reflections and a bicycle silhouette. The left third is a simple dark pine-painted wall and an out-of-focus door frame so real site text can sit there. Cinematic analog film still with gently illustrated texture, tangible timber and painted metal, delicate mist, dark evergreen tones with amber light. Landscape panoramic framing for an approximately 4:1 hero crop, keep the lamp and window details in the middle horizontal band. Keep the lighting calm and grounded.
No people, readable text, real store names, brand marks, lottery logos, watermarks, or UI elements. Original setting and composition.
```

</details>
