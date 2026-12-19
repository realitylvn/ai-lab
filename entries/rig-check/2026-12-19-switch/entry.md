Kind: comparison  
Built with: Rig Check, Autodesk Maya, Blender, mGear

# The joints match. Does the surface?

![Original sleeve, lost support after the return and measured surface displacement](comparison.jpg)

## What changed

We switched an elbow from inverse kinematics (IK) to forward kinematics (FK) and back. All three joint transforms returned within tolerance. The crest of the sleeve still dropped **1.349 cm** when the switch discarded a separate shape setting. Restoring that one setting recovered the surface.

[Open the offline viewer](https://github.com/realitylvn/ai-lab/releases/download/v0.3.0/Rig-Check.html) or [download the Maya toolkit](https://github.com/realitylvn/ai-lab/releases/download/v0.3.0/Rig-Check-0.3.0.zip). In the viewer, drag the divider over the crest, choose **Change map**, then switch between **Lost support** and **Restored**.

## Who did what

[@realitylvn](https://www.instagram.com/realitylvn/) directed the investigation. Codex built an original demonstration, implemented Rig Check and tested it on two private production rigs. Blender rendered the evaluated Maya surfaces from a fixed camera.

From the extracted toolkit folder, run the numerical test using Maya 2027’s Python interpreter.

```sh
mayapy verify_demo.py
```

| Example return | Joint transforms | Peak displacement | Vertices over 0.01 cm |
| --- | --- | ---: | ---: |
| Control | Match | <0.000002 cm | 0 |
| Support lost | Match | 1.348558 cm | 3,536 |
| Support restored | Match | <0.000002 cm | 0 |

The example deliberately drops support. It contains 14,592 vertices and runs without mGear. The [guide](../../../tools/rig-check/README.md) covers the test, tolerances and how to check a copy of your own scene.

## What failed

The two production rigs failed in different ways. We tested unedited round trips at a single frame in Maya 2027 on Windows, with classic DG evaluation and mGear 5.4.5. These are observations from private scenes. Only the sleeve ships with this entry.

- **Skinned mesh.** The neutral arm passed. With roll applied, all 247 skin joints matched, but 7,031 vertices exceeded 0.01 cm on the arm test. A separate rear-leg test shifted the surface by up to 11.236 cm.
- **Rigid parts.** The first switch passed in every case. On the return, a generic matcher moved both the sampled joints and the geometry. The production matcher preserved both in all four poses tested across 930 rigid parts.

| Loaded return | Highest vertex displacement | Vertices over 0.01 cm |
| --- | ---: | ---: |
| Left · generic | 13.743 cm | 197,328 |
| Right · generic | 46.366 cm | 188,612 |
| Left and right · production matcher, each | <0.000001 cm | 0 |

The generic matcher failed on this particular mechanical setup. The test makes no general claim about mGear. Measure both the joints and the surface on the return. A pass at one frame cannot establish continuity across a shot.
