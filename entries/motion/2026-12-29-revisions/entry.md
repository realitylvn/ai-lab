Kind: comparison  
Built with: Motion Check, Node.js, FFmpeg

# Was the fourth revision worth it?

![Two versions of the Ignition charge at frame 64 and the Presence eye at frame 32](preview.jpg)

**Try the shots before reading the scores.** Extract the [offline Lab](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Parametric-AI-Lab-0.4.0.zip), keep the folders together and open [Motion Check](../../../Motion-Check.html). In **Revision study**, choose between two anonymous clips per shot. You see them in motion. The AI judges ranked all five versions from sampled stills.

## What changed

Four shots went through four revisions apiece. In Ignition, follow the blue charge until the clamps lock. In Presence, watch the pupil as the shutter opens. Each clip runs for four seconds and holds the final pose for half a second.

<details>
<summary>Reveal the AI rankings and the fourth revision in each shot</summary>

Rank 1 is best. Each shot score averages eight ranks across two judges and four criteria. Values below are rounded to three decimals. The verdict compares revisions 3 and 4 using the unrounded numbers.

| Shot | Original | R1 | R2 | R3 | R4 | R4 vs R3 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Ignition 01 | 4.875 | 2.250 | 3.000 | 2.125 | 2.750 | Unresolved |
| Presence 01 | 5.000 | 3.625 | 2.250 | 1.625 | 2.500 | Loss |
| Ignition 02 | 5.000 | 3.875 | 2.938 | 1.563 | 1.625 | Unresolved |
| Presence 02 | 5.000 | 3.625 | 2.625 | 2.625 | 1.125 | Gain |
| Mean | 4.969 | 3.344 | 2.703 | 1.984 | 2.000 | |

In **Presence 02**, the pupil waited off center through frame 32 and met the viewer by frame 48. Both judges favored the later take. In **Presence 01**, both favored the previous take. The average hides that split.

In **Ignition 01**, one judge found the extra lights easier to count. The other lost sight of the moving contact. In **Ignition 02**, the last two versions finished just 0.0625 ranks apart.

</details>

## Who did what

[@realitylvn](https://www.instagram.com/realitylvn/) directed the study. Codex agents built and revised the shots. A different agent took each pass, always starting with the immediately preceding version. Four other AI agents judged two shots each. For each shot, the two judges saw the same five versions in opposite orders with revision numbers hidden.

Each judge saw desktop frames 0, 16, 32, 48, 64 and 96 at 24 fps, plus a simulated phone view at 67% progress. They ranked communication, physical craft, progression and framing separately.

Run this from the repository root with Node.js 22 or later.

```sh
node entries/motion/2026-12-29-revisions/score.mjs
```

The script reads the [anonymous rankings](rankings.json). In each ballot, `order` maps A through E to stages 0 through 4. The four votes follow the listed criteria, best first. Tied versions share the mean of the places they occupy. A clear gain or loss requires both judges to favor the same version overall and a change of at least half a rank in their pooled mean. All other comparisons are unresolved.

## What failed

The judges saw snapshots, so the scores cannot establish playback smoothness. The four originals won earlier comparisons, and the maker changed with each pass. These ranks describe order within this sample. They cannot separate the effect of another revision from the effect of another maker, measure the size of a visual improvement or predict an artist’s preference. We did not test a fifth pass.
