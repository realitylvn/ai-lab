Kind: comparison  
Built with: three.js, Frame Check

# Can you see the light?

![The same blue strip in the original, a brighter attempt, a uniform control and a shaped revision.](detail.jpg)

## What changed

The blue strip looked painted on. Turning it up made it brighter. Giving it a narrow bright center and dark edges changed how it reads. Compare the last two crops. They have almost the same average brightness.

[Download the interactive comparison](https://github.com/realitylvn/ai-lab/releases/download/v0.2.0/Presence.html) or open **Presence.html** from this folder. Switch between **Uniform** and **Shaped**, then hide the marks. Does the central eye still draw your attention first?

![Original and revised gimbal from the same camera.](comparison.jpg)

## Who did what

[@realitylvn](https://www.instagram.com/realitylvn/) directed Presence and **chose the shaped lighting** after reviewing the comparison. Codex marked the band and eye before editing, made the variants and checked the captures. Codex tuned the uniform control after the shaped pass to compare them at similar mean brightness.

Run from the source root with Node.js 22 or later.

```sh
node entries/presence/2026-12-18-band/measure.mjs
```

| 33.50 s · 1280 × 720 | Pixels changed in mark | Mean luma | Spread across band | Eye pixels changed by more than one level |
| --- | ---: | ---: | ---: | ---: |
| [Original](original.png) | 0 | 81.90 | 1.00 | 0 |
| [Brighter](gain.png) | 3,566 | 151.45 | 0.79 | 0 |
| [Uniform](matched.png) | 3,566 | 88.90 | 0.91 | 0 |
| [Shaped](return.png) | 3,566 | 89.00 | 127.77 | 0 |

We counted RGB changes against the original in the 110 × 196 mark. The 225 × 150 eye box had 3 one-level changes for Uniform and 35 for Shaped. Repeat captures also showed one-level variation. The other bands share the change outside the mark.

For the brightness comparison, [row intervals](rows.json) select 3,260 fully covered band pixels from a separate identification render. Each row starts at image y = 114 plus its index. Each x pair includes the start and excludes the end. Luma uses 0.2126 R + 0.7152 G + 0.0722 B on encoded 8-bit values. Spread is the median of 196 row differences between the 90th and 10th percentiles. It describes variation across the strip. Only the marked side was matched.

## What failed

A pixel count alone gave all three edits the same result. The first motion check also caught changes before the lights switched on. We corrected the timing. The supplied stills let you check the table. They cannot verify the animation or decide which light belongs in the scene.
