# 网游人生模拟

「巷口刮刮乐」是项目的第一个小游戏。带着 120 个虚拟积分走进彩票店，挑选不同价位的纸票，刮开涂层后兑奖。余额攒到 400 分就赢，余额低于最便宜的票价时结束本局。

[打开网页试玩](https://woshimaxfive.github.io/mmo-life-sim/)

- 青鸟连星（10 分）按横排匹配图案。
- 灯笼对号（25 分）用幸运号匹配格内号码。
- 潮汐寻宝（50 分）累加潮池内宝物的积分。

点一张纸票，票会从票架滑到手边，右下角一直能看到余额。用鼠标或手指带动硬币刮开银膜，也可以用「刮开一格」逐格揭开。兑奖单会留在刮过的票旁边，可以直接再拿一张同款。店内音效可随时关掉。余额、在手票和刮痕保存在当前浏览器里。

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
- `modes/lottery/sound.js` 合成纸票、刮膜和兑奖的音效。

## 素材和许可

蓝围裙店员和三张票的印刷图案由 OpenAI 内置 ImageGen 为本项目生成，分别保存在 `modes/lottery/assets/clerk-blue-apron.webp` 和 `modes/lottery/assets/ticket-print.webp`。柜台、票面排版和边框使用 CSS，音效由 Web Audio 合成。项目使用 [MIT 许可证](LICENSE)。

<details>
<summary>蓝围裙店员和票纹生成提示词</summary>

```text
Use case: stylized-concept. Asset type: transparent, original half-body game sprite for a comfortable neighborhood scratch-ticket kiosk interface. Design a new cheerful young-adult Chinese woman clerk, around 28 to 32 years old, with a neat dark espresso chin-length bob swept behind one ear and a small uneven side fringe. She has bright softly curved open eyes, natural eyebrows, a small relaxed smile, no glasses, and an expressive friendly face. Make her visually appealing through a pleasing silhouette and lively eyes. Outfit: a rolled-sleeve warm cream cotton shirt and muted peacock-blue work apron with an ochre stitch detail. She is leaning comfortably forward, with her forearms resting lightly on an invisible counter at the bottom of the image, facing the viewer with a subtle three-quarter turn towards screen right. A crisp, elegant, flat 2D hand-inked neighborhood comic sprite, clean expressive outlines, delicate limited-color print hatching in the fabric only, restrained warm skin tones, refined crisp cel shading, reads strongly at small size. Wide upper-body composition with both elbows and all hair in frame, canvas aspect ratio approximately square. Fully transparent backdrop. No desk, floor, text, lettering, jewelry-heavy costume, logos, animal ears, pasted photo, realism, celebrity likeness, copied character, or interface.
```

```text
Use case: stylized-concept. Asset type: three original high-contrast planar graphic print patterns for imaginary scratch-ticket paper, in a 3-column contact sheet.
Exactly three equal vertical graphic panels abut one another edge-to-edge, each taking one third of a wide landscape canvas: left emerald and jade green with an original angular crane-like bird made of cut paper, lucky starbursts and a pale mint rosette; middle bright vermilion red and warm golden orange with two simple round line-drawn Chinese paper lanterns, dots and short radiating beams; right saturated sapphire and navy with a scallop shell and a small warm gold anchor, bubbles and wavy lines. The icons and detail are dense celebratory ink printing, slightly imperfect registration and halftone accents, flat comic vector-style fills. Fill the entire sheet edge to edge with printed marks, solid color and two-tone motifs, clearly delineate the three edges at exactly one-third and two-thirds of the canvas. Large center motifs read at thumbnail size. This is straight-on decorative artwork. Do not render separate physical objects, text, numbers, words, calligraphy, logos, currency, QR codes, scratch-reveal areas, borders, or casts of light. Original color blocks and icon silhouettes.
```

</details>

<details>
<summary>早期版本的柜台插画生成提示词</summary>

```text
Use case: stylized-concept
Asset type: wide background illustration for an original Chinese browser-game lottery counter.
A little corner shop on a quiet Chinese residential lane at blue hour, seen from inside just behind a wooden counter. At right is a warm amber desk lamp with a green metal shade, a stack of plain paper slips and the condensation on a dark shop window. Behind it, tiled low-rise shopfronts, subtle wet pavement reflections and a bicycle silhouette. The left third is a simple dark pine-painted wall and an out-of-focus door frame so real site text can sit there. Cinematic analog film still with gently illustrated texture, tangible timber and painted metal, delicate mist, dark evergreen tones with amber light. Landscape panoramic framing for an approximately 4:1 hero crop, keep the lamp and window details in the middle horizontal band. Keep the lighting calm and grounded.
No people, readable text, real store names, brand marks, lottery logos, watermarks, or UI elements. Original setting and composition.
```

</details>

<details>
<summary>早期版本的写实店主生成提示词</summary>

```text
Use case: stylized-concept. Asset type: a transparent 2D character sprite for an original browser game about a neighborhood scratch-ticket counter.
One original middle-aged Chinese woman who runs a small residential corner shop, shown waist-up behind an invisible counter, three-quarter facing slightly towards screen left and looking gently towards the player. She has a neat black-and-silver short bob, narrow rectangular brass eyeglasses, a lightly wry smile, and wears a worn brick-red knit cardigan over an oatmeal blouse. Her forearms rest comfortably along the invisible counter line. Light her with a warm amber lamp from the upper right and a subtle cool twilight fill from the left. Expressive hand-painted realistic proportions, tactile brush grain, slightly simplified gaming NPC silhouette, walnut shadows, warm everyday atmosphere. Keep clean legible silhouette and room around her head and arms. Grounded expressions without cartoon exaggeration. Transparent backdrop with no floor, desk, shadow on the ground, lettering, logo, other people, recognizable character, or UI. Vertical aspect ratio, close crop.
```

</details>
