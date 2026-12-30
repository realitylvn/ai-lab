# Parametric AI Lab

**Would you keep the fourth revision?** Watch the charge climb through Ignition or catch the instant a Presence eye meets your gaze. Choose between two moving versions before you know which came later.

[Download Motion Check · single HTML](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Motion-Check.html) · [Get the offline Lab](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Parametric-AI-Lab-0.4.0.zip) · [Guide](MOTION.md)

[![Two anonymous takes of a charging mechanism and an opening eye](entries/motion/2026-12-29-revisions/preview.jpg)](entries/motion/2026-12-29-revisions/entry.md)

Open the downloaded HTML in a desktop browser. Choose **Keep A**, **Keep B** or **No preference**. Reveal the order, compare your pick with the AI reviewers and replay any two of the five stages. Try **Your clips** to review two local videos with a shared timeline, a wipe and frame stepping. No sign-in or upload.

[Read the findings and reproduce the rankings](entries/motion/2026-12-29-revisions/entry.md). The judges ranked sampled stills. Your moving comparison is a separate decision. Nothing is submitted.

## Rig Check

**The joints match. Does the surface?** Check what happens when an animator switches control modes and returns to the starting pose. Inspect the example in a browser or measure a copy of your own rig in Maya.

[Try Rig Check · HTML](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Rig-Check.html) · [Get the Maya toolkit · ZIP](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Rig-Check-0.4.0.zip) · [Run the example](tools/rig-check/README.md)

[![Before the switch, after the return and the measured displacement on the sleeve](entries/rig-check/2026-12-19-switch/comparison.jpg)](entries/rig-check/2026-12-19-switch/entry.md)

In the example, **3,536 vertices** move more than 0.01 cm while all three joints return within tolerance. Open **Rig-Check.html** and drag across the top of the sleeve. Toggle **Lost support** and **Restored**. [See what happened on two production rigs](entries/rig-check/2026-12-19-switch/entry.md).

## Frame Check

Did an AI revision fix the detail you marked? Start with one render, mark what should change and protect what you want to keep. Review the return offline.

[Download Frame Check · HTML, 4.64 MB](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Frame-Check.html) · [Get the offline Lab · ZIP](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Parametric-AI-Lab-0.4.0.zip) · [Release notes](CHANGELOG.md)

[![Original, brighter, uniform and shaped light on the Presence gimbal](entries/presence/2026-12-18-band/detail.jpg)](entries/presence/2026-12-18-band/entry.md)

Both of the last two edits change **3,566 pixels** in the mark. Their average brightness differs by about a tenth on a 255-point scale. Which strip looks lit? [Try the Presence example offline](https://github.com/realitylvn/ai-lab/releases/download/v0.4.0/Presence.html) · [Check the numbers](entries/presence/2026-12-18-band/entry.md)

[@realitylvn](https://www.instagram.com/realitylvn/) builds tools for artists working with AI in 3D, motion and design. Each study starts with a decision from a real production.

## Review a revision

In **Frame-Check.html**, use **Open images** to open a single original. Mark the change, protect a second detail and save your marks. Share only the brief or crop you choose. Use **Open revised frame** with the same camera and dimensions, inspect the changes and save your decision. [How it works](GUIDE.md)

## Try a blind review

Open the downloaded **Frame-Check.html** in a desktop browser. It works offline without an account. If you have the repository, open the same file at the top level. To explore all three Ignition views and the rig chart, extract the Lab ZIP and open **index.html**.

1. Start with the corridor. Which frame makes the door easier to see? Drag the divider or press **1** and **2** to switch views.
2. Select **Mark area** and draw around the door. Add a note about the light you want to keep.
3. Choose A, B or **No preference**. The tool shuffles the frames each time you load a pair and reveals the names after your choice.
4. Edit the brief. Save the text alone or opt in to two matching crops. Review what you saved before giving it to Claude, Codex or another client.

For your own shot, open two identically sized stills with different filenames. Use **3** for split, **4** for difference, **+** and **−** to zoom. Drag to pan away from the divider. [Controls, file limits and privacy](GUIDE.md)

## Stuck on

| Question | Try it |
| --- | --- |
| How can I check an IK to FK round trip in Maya? | [Try the Rig Check comparison](entries/rig-check/2026-12-19-switch/entry.md) or [measure a copy of your own scene](tools/rig-check/README.md). |
| Can two changes measure the same and look different? | [Compare the Presence lights](entries/presence/2026-12-18-band/entry.md). |
| Why does the light inside a 3D turbine look flat? | Choose **Core replay** in Frame Check. [See the matched shots](entries/ignition/2026-12-17-core/entry.md). |
| Can a rig change shape when its joints return to the same pose? | [Check the surface after a switch](#same-pose-different-shape). |

[![Rig Check displacement on a mechanical sleeve](entries/rig-check/2026-12-19-switch/card.jpg)](entries/rig-check/2026-12-19-switch/entry.md)

[![Presence light comparison](entries/presence/2026-12-18-band/card.jpg)](entries/presence/2026-12-18-band/entry.md)

[![Ignition comparison of the original core and the star and gimbal](entries/ignition/2026-12-17-core/card.jpg)](entries/ignition/2026-12-17-core/entry.md)

## Same pose, different shape

In Maya we switched a limb from IK to FK and straight back without editing the pose. In the largest case the skin joints returned within **0.000005 cm** but a vertex moved **11.236 cm**. A roll control had reset while corrective shapes still depended on its value.

Peak change in centimetres on one rig, taking the larger whole-mesh result from the left and right tests.

| Limb switched | −20° | Neutral | +20° |
| --- | ---: | ---: | ---: |
| Arm | 6.461 | <0.001 | 6.327 |
| Middle leg | 9.591 | <0.001 | 9.763 |
| Rear leg | 11.236 | <0.001 | 10.893 |

**Try it on a copy of a scene.** Capture a frame, switch out and back, then capture it again. Keep the camera, time, lighting and exposure fixed. Use Difference to locate a change. Verify it in the 3D application by comparing the same vertices in world space. Frame Check compares pixels. The measurements above came from the private rig and cannot be reproduced from its images alone.

## Build and contribute

The HTML files are ready to open. To edit them, change [the sources](src/) and use Node.js 22 or later. No package installation is required.

```sh
npm run build
npm test
```

[Report a problem or contribute](CONTRIBUTING.md) · [Credits](CREDITS.md) · [Code license](LICENSE) · [Artwork, brand and font terms](NOTICE)

The application code uses Apache 2.0. The renders, signature and fonts have separate terms. Neither Motion Check nor Frame Check contacts RealityLVN or an AI provider. Notes, crops and file hashes may identify a project. The blind decision file includes filenames.
