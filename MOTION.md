# Motion Check

Download [Motion-Check.html](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Motion-Check.html) and open it in a desktop browser. The standalone file contains all 20 videos. In the source or offline Lab, extract the archive first and keep the entries folder beside Motion-Check.html. No installation or server is required.

## Review a shot

1. Open **Revision study**. Choose an Ignition mechanism or a Presence eye. Each pair shows revisions three and four in random order. Your choice applies to this shot.
2. Play both clips. Drag the timeline or step one review frame at a time. **Wipe** layers the clips on top of each other. Drag the divider to inspect an edge. Use the arrow keys on a focused slider. With focus outside controls, Space toggles playback and the horizontal arrows step.
3. Choose **Keep A**, **Keep B** or **No preference**. See the revision labels and the AI reviewers’ finding. Use **Replay any two** to review earlier passes. Selecting the other pane’s revision swaps the two. This preserves the original choice.
4. Choose **Next shot**. After four decisions, compare the results. **Save decisions** downloads the completed choices for this mode as JSON. **Reset study** clears the study and reshuffles it.

The [study](entries/motion/2026-12-29-revisions/entry.md) explains how the judges ranked sampled views. Their five-way task differs from a two-way playback choice. The interface hides the labels until you choose. The underlying files and developer tools can still reveal the order.

## Bring your own clips

Select **Your clips** and pick two videos together with distinct filenames. Start both on the same action. Match their framing for the wipe. Choose a review rate and optionally enter a question. Select **Shuffle and compare**. The review is silent and stops at the end of the shorter clip. Save a decision before replacing the pair.

Use short, locally stored clips. H.264 MP4 is the format used in the study. Playback depends on the browser and operating system. If a pair fails, try matching H.264 exports. Offline tests used desktop Edge on Windows. Narrow screens were tested with browser viewports.

Review frame zero is the start. The rate controls sampling intervals, so 24 means steps of 1/24 second. Playback follows a common clock with drift correction. Decoding, variable source rates and performance can cause repeated, skipped or briefly misaligned frames. For precise timing measurements, check the original frames in an editor.

Review data stays in memory until reload or close. No analytics or uploads. JSON contains the original A/B mapping, question, review frame at selection, rate and choice. For personal clips it includes filenames. Inspect the export before sharing.

## Rebuild

Use Node.js 22 or later from the repository root. The final command requires a new output path.

```sh
npm run build
npm test
node build.mjs --standalone ../Motion-Check.html
```
