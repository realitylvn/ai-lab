Kind: comparison  
Built with: Blender, Frame Check

# Does the core read as a sphere?

![Same camera. A flat blue disc on the left, a star crossed by a steel ring on the right.](core-comparison.jpg)

## What changed

The first cutaway showed a uniformly lit disc. In the second, a ring crosses the light in front and disappears behind it. Follow that ring past the crossbar to see the depth.

## Who did what

[@realitylvn](https://www.instagram.com/realitylvn/) spotted the flat core. Codex recovered the star and gimbal from Ignition and rendered the change in Blender. The same camera frames both versions. Frame Check replays the decision after the fact.

## Check the pair

Open Frame Check and choose **Core replay**. Mark the edge of the light. Switch between A and B before choosing the stronger frame. The order changes on reload of the example.

Both [original](original-core.png) and [revised](ignition-core.png) crops measure 536 × 512 pixels. From the source root, run `node --test tests/release.test.mjs` to check the dimensions and embedded images.

## What failed

The uniform glow hid the curvature of the original sphere. The ring supplies an occlusion cue. This comparison changes the core and its lighting together, so it cannot isolate how much each contributed. The stills cover one camera and one ring position.
