# Frame Check · Artist guide

Open **Frame-Check.html** directly in a desktop browser. Everything needed for both examples is in the file. No project files are needed to try it.

## Inspect the same detail

Open two static PNG, JPEG or WebP files together, or drop them on the page. Use distinct filenames and matching pixel dimensions after orientation. The limits are 40 MB per file, 24 megapixels per image and 16,384 pixels per side. Export a still first for animation, HDR or scene files.

| Action | Control |
| --- | --- |
| Compare full frames | 1 for A, 2 for B |
| Wipe across the pair | 3, then drag the divider or focus the slider and use the arrow keys |
| Locate changes | 4 shows absolute RGB difference multiplied by four |
| Inspect a detail | + or − zooms from fit to 8×. Drag away from the divider or focus the viewer and use the arrow keys to pan. Click the zoom value to fit. |
| Record a region | Mark area, then drag. Escape cancels. Mark center selects the middle third of each visible image dimension at fit. Zoom and pan to refine it. |
| Change a pick | Edit decision keeps the original note and resets the edited brief. The names have already been revealed. |

Difference compares the browser’s displayed pixels at the current zoom. Black means the displayed values match. Bright areas can come from compression, exposure, sampling or a moving camera. Transparent pixels are composited over black. This view is unsuitable for measuring scene distances or judging color accuracy.

## What leaves a review

Frame Check makes no model calls and has no account, analytics or upload service. Image processing and file generation run in the browser. Reloading starts over. Files you download remain on your device. Browser extensions, synced folders and external AI clients have their own data handling.

| Save option | Contents |
| --- | --- |
| Brief | Editable UTF-8 text with the question, choice, image dimensions, region, note and revision request. No source names are added automatically. |
| Brief and crops | A ZIP containing only brief.txt, A.png and B.png. The same rectangle is exported from both frames, up to 8 megapixels per crop, with transparency over black. |
| Decision | A separate JSON record including both filenames in A/B order, the original note, pick, dimensions, pixel box and time. A tie is recorded as null. Keep this file for your own reference. |

**Example from a core replay**, with the revised image in A. Your A/B order may differ.

```text
Review question — Does the core read as a sphere?
Preserve frame A as the starting point.
Original dimensions — 536 × 512 pixels.
Marked area — 257 × 256 px at (75, 195), measured from the top left.
Artist note — Keep the silhouette of the turbine blades. Preserve the ring crossing the light.
```

Read the brief and examine both crops before sharing. Check for project names, faces, overlays and identifying details. To work with an AI client, share just the text or extract the ZIP and attach the files you choose. Keep the decision JSON separate. Nothing is sent automatically.

## Quick checks

If the HTML appears as code on GitHub, download the file and open the saved copy. If the two stills fail to load, check their dimensions and export them as standard PNGs. An invalid pair leaves the previous review in place. If crop export is unavailable, mark a smaller area and choose again.
