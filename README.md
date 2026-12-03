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

本站从 `main` 分支的根目录自动发布。`index.html` 通过相对路径加载脚本、样式和图片，根目录的 `.nojekyll` 使 Pages 直接发布这些静态文件。[部署记录](https://github.com/woshimaxfive/mmo-life-sim/actions/workflows/pages/pages-build-deployment)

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

试玩版的店员、玩家、店景和票面插画使用 ImageGen 为本项目生成。票纸版式和柜台使用 CSS，纸票、刮膜和兑奖声音由 Web Audio 合成。

- [店员表情图](modes/lottery/assets/clerk-reactions.webp)、[玩家表情图](modes/lottery/assets/player-reactions.webp)和[巷口店景](modes/lottery/assets/alley-booth.webp)
- [纸票图集](modes/lottery/assets/ticket-art-atlas.webp)和[补充票面图集](modes/lottery/assets/ticket-art-neighborhood.webp)

项目源码和文档使用 MIT 许可证。[许可证正文](LICENSE)

<details>
<summary>青围裙店员和补充票面图集的 ImageGen 提示词</summary>

使用内置 ImageGen 分别生成透明店员立绘和 2 列 2 行的补充票面图集，再编码为 WebP。

```text
Use case: stylized-concept.
Asset type: one transparent character sprite for an original Chinese neighborhood browser game, to be composited on the right behind a counter.
An appealing, approachable young adult Chinese woman shopkeeper, about 28 years old. Chest-up through the waist, one person, three-quarter angle turned slightly toward screen-left and looking invitingly toward the customer. Attractive relaxed features with softly shaped cheeks, clear almond-shaped dark eyes and a small genuine smile. Dark espresso shoulder-length hair half-tied low with a simple rust ribbon, side-part with a few natural loose strands. Her outfit is a relaxed warm-cream collared work shirt with rolled sleeves under a dusty teal canvas apron, stitched pockets, and a subtle ochre seam. She leans forward just a little in a calm, capable way. Arms low and natural, forearms come to rest below the crop. Her complete head, hair outline, and both shoulders fit easily inside the canvas with 5 percent air around the head and sides. Frame her at a comfortable medium close-up with head and top of apron emphasized. Straight sightline, no foreshortened hands.
Original polished hand-illustrated 2D graphic novel art. Warm humane character drawing, flowing confident dark ink outlines, soft gouache/cel colors, restrained flecks of risograph grain and directional hatching just in clothes and hair. Eyes and face sharply legible when the final sprite is 200 px wide. Balanced semi-realistic proportions, soft warm light, muted palette, an unforced everyday charm. Transparent background with clean alpha to all outer edges; no wall, furniture, countertop, written words, border, glasses, glamour makeup, exaggerated caricature, mascot ears, existing character, model likeness, or objects. One single original character, not a design sheet. Portrait composition.
```

```text
Use case: stylized-concept.
Asset type: one original flat square raster atlas for four independently cropped imaginary paper tickets, exactly 2 columns by 2 rows, four equal square tiles that reach the image edges with no gutters or framing. Make each tile flat printed illustration across the full tile.
Top left: indigo and jade kingfisher above a curl of moving river with pale reeds and a cream circle. Top right: coral-red kite with a long yellow tail against an olive and dusty orange sky in an alley, with a simple wooden rooftop silhouette. Bottom left: a broad orange calendula and amber marigolds surrounded by carved blue leaf marks against a prussian blue background. Bottom right: ochre and wine-red firecracker blossoms amid enamel red geometric decorative petals and a few cream sparks. Clearly different central icons that remain legible when tightly cropped. Make the imagery a restrained Chinese neighborhood letterpress feel with lively warm colors, realistic mottled matte paper grain, dense tiny illustrated embellishments and fine pen-drawn lines with slightly imperfect block-print registration. Four genuinely independent compositions, edges meet precisely halfway, no shadows or depth between tiles. Graphic artwork only, no photographs, type, letters, currency glyphs, numbers, logos, border, objects outside artwork, or scratch coating.
```

</details>

<details>
<summary>十二款纸票图案的 ImageGen 提示词</summary>

使用内置 ImageGen 生成 4 列 3 行的图集，再编码为 WebP。三行分别为飞鸟、灯笼和海洋题材，每个格子是一款独立图案。

```text
Use case: stylized-concept. Asset type: one flat raster atlas of twelve independent original print illustrations for a fictional neighborhood browser game.
Make a precise 4-column by 3-row contact sheet, landscape 4:3. Equal rectangular cells. Divisions at 25%, 50%, 75% of the width and 33.33%, 66.67% of the height. Each illustration fills its cell entirely with its own colored background. Straight invisible divisions, no margins, no gaps, no gutters, no lines crossing cells, no camera perspective. These are the artwork plates behind the real HTML title and foil, not objects sitting on a background.
Exact subjects, read left to right on each row. Row 1: mint folded paper crane and leaf clusters on deep jade; silver sparrow in a geometric bamboo window on dark blue green; white swallows at a russet sunset on soot red and olive; white egret over stylized gold stepped clouds on mustard and dark sepia. Row 2: a large classic red paper lantern with orange radial rays on vermilion and dark red; a string of small moon lanterns over a dark brick alley in persimmon and slate; three violet floral lanterns under a night arch on midnight indigo; a faceted hanging bronze lamp surrounded by geometric embroidery shapes on saffron and deep brown. Row 3: celadon nautilus and broad river ripples on petrol teal; ivory sea shell and breaking foam on cobalt and navy; fan coral and sea glass in warm red on plum and slate blue; a weathered anchor tangled in kelp and rolling waves on dark aubergine.
A cohesive collection of vintage Chinese neighborhood print-shop illustration. Actual aged ink on matte paper, imperfect halftone, restrained area of brilliant pigment against strong dark printed outlines, graphic light and dark structure, tactile and analog, simple bold silhouettes legible shrunk to 130 pixels. Each cell has a distinct composition and subject. Continue each pale or dark ground right to the edge of its cell and fill the full canvas. Subtle paper fiber and little ink imperfections. No typography, letters, numbers, marks resembling letters, brand logos, barcodes, QR codes, cards, realistic currencies, frames, outlines around the panel grid, UI buttons, shadows cast outside an illustration, glossy finish, or photographic backgrounds.
```

</details>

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
<summary>店员表情和店景生成提示词</summary>

以本项目的蓝围裙店员为参考图生成表情。

```text
Use case: stylized-concept. Asset type: one transparent 2-by-2 sprite atlas for the original shop clerk in the attached reference image, which is the edit target and the exact character/style reference. Four isolated aligned upper-body copies of the same adult Chinese woman with her dark espresso asymmetrical chin-length bob, cream rolled sleeve cotton shirt and dark muted teal apron with orange stitch, hands at the same invisible counter line. Keep the silhouette, character design, ink line, scale, proportions, warm skin tones, clothes, and viewing angle faithful to the attached sprite. The only variations are facial expressions and a very small natural head tilt; wrists, forearms and shoulders remain in the same position so the four game sprites can be interchanged smoothly. Top left: looking down a little at the ticket, interested with a small closed mouth and attentive brows. Top right: pleased at a small win, bright cheeks, distinct gently closed smile eyes, modest cheerful teeth smile. Bottom left: sympathetic disappointment at a miss, one eyebrow tilts up and eyes glance toward the ticket, gentle flat concerned mouth, a slight sympathetic exhale. Bottom right: warmly concerned at a closing moment, gaze lowered and eyebrows knitted, soft parted mouth, shoulders relaxed. Subtle and believable reactions, clear enough to read at 150 pixels. Exactly four equal square cells in a square 2×2 contact sheet on a fully transparent background. Each sprite is individually centered within its own quadrant, full head and both elbows visible, arms close to the bottom of its tile. At least 14 pixels of completely transparent gutter at each quadrant edge; no part crosses the center lines. No words, labels, border, boxes, shadows cast on the floor, confetti, other props or new characters. Original character art.
```

```text
Use case: stylized-concept. Asset type: an original landscape environmental artwork layer for an illustrated neighborhood game. The attached image is only a style reference for the original game's warm ink lines, cream and muted peacock-teal colors, and clean flat cel shading. Do not include any character or part of the reference image in the output. Paint the back wall of an intimate lane-side Chinese corner-shop booth at the start of evening, looking level and straight through the counter from customer height. Long horizontal composition that remains legible when tightly cropped to just the middle 34 percent of height, keep all important detail between 37 and 63 percent of the image height. On the left, an old deep-green wooden horizontal window frame looking out onto a bit of a residential lane with blue-grey tiled eaves and a couple of warm windows, a diagonal suggestion of dusk on the glass, no intense glare. At the left-center a quiet low-contrast patch across the window for the one foreground character we will composite separately. At the center-right a slightly worn soft beige sage wall with gentle amber light, two believable small original props such as a shallow dark timber pigeonhole with paper bundles and a simple dusty-green metal shade wall lamp at far right. Keep main vertical lines straight and establish a clear cozy warm inside/cool outside contrast. Small perfectly readable environmental details where necessary, controlled detail, focus on material character and lovely warm/cool depth. Colors #27483c green, #a7ae91 sage, dusty amber against cool blue-grey. Delicate etched ink lines and lightly visible paper grain, matte painted finish. The brightest part is a small warm pool on the right wall. No counter or tabletop in foreground, no text, numerals, writing, lottery logos, screens, cards, stickers, labels, flags, people, silhouettes of people or hands. No fisheye, no big vanishing-point tunnel, no neon or cyberpunk. Vintage neighborhood atmosphere, composed as a horizontal 2.4:1 image.
```

</details>

<details>
<summary>玩家表情图提示词</summary>

使用内置 ImageGen 生成透明四格表情图，并保留透明背景编码为 WebP。

```text
Create a single 2-by-2 transparent sprite atlas for the original browser game 巷口刮刮乐 (never render this or any text). Four equal square transparent cells in a square image, exactly aligned, each with the same original attractive adult Chinese man around 27 years old, a warm everyday neighborhood customer. Appealing face with short textured black hair with a subtle left part, straight soft eyebrows, clean-shaven, clear dark eyes. Distinct clothing: a burnt terracotta short windbreaker over a light oat-colored cotton tee with a folded round neck. Draw a head-and-shoulders bust at a subtle three-quarter turn toward the left of the screen, where the counter is. Every rendering has the same warm pen-and-ink line work, clean cel shading, delicate short dry-ink hatching on the jacket, subdued harmonious natural colors of an illustrated Chinese alley at dusk. Matte, crisp, graphically legible game portrait, not a photo. Kind, low-key humor, age and features consistent. Use the SAME scale, silhouette, jaw shape, coat, shoulder placement and steady pose in all four tiles. Full head and shoulders entirely inside each quadrant, clear transparent margin 24px on all sides of every tile. Top-left: attentive neutral half-smile, eyes looking left. Top-right: eyes brighten, clearly pleased genuine toothy smile with raised eyebrows. Bottom-left: slight rueful frown with asymmetrical eyebrows, looks down at the counter. Bottom-right: quietly focused, mouth closed, looks down-left, brow relaxed. Isolated original character. No background of any kind, no opaque backing, no UI, no border, no frame, no hands, no extra objects, no print logos, no text, no visual resemblance to any game's character, no animal ears or meme collage.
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
