# Parametric AI Lab

**Compare two renders before you see their names.** Mark the detail that matters and take a precise revision brief into your own AI client.

[Download Frame Check · HTML, 4.62 MB](https://github.com/realitylvn/ai-lab/releases/download/v0.1.0/Frame-Check.html) · [Get the offline Lab · ZIP](https://github.com/realitylvn/ai-lab/releases/download/v0.1.0/Parametric-AI-Lab-0.1.0.zip) · [Release notes](CHANGELOG.md)

[![Ignition cutaway showing the star behind the turbine housing](media/cutaway.png)](entries/ignition/2026-12-17-core/entry.md)

[@realitylvn](https://www.instagram.com/realitylvn/) builds tools for artists working with AI in 3D, motion and design. Each study starts with a decision from a real production.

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
| Why does the light inside a 3D turbine look flat? | Choose **Core replay** in Frame Check. [See the matched shots](entries/ignition/2026-12-17-core/entry.md). |
| Can a rig change shape when its joints return to the same pose? | [Check the surface after a switch](#same-pose-different-shape). |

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

The application code uses Apache 2.0. The renders, signature and fonts have separate terms. Frame Check does not contact RealityLVN or an AI provider. Your notes and crops may identify a project. The separate decision file includes filenames.
