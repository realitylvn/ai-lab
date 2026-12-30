# Release notes

## 0.4.0 · Motion Check

Compare two muted clips on a shared timeline. Step through the action, drag the wipe and choose a take before revealing its name. Export your decision locally. The [guide](MOTION.md) covers browser support, timing and privacy.

Try the [revision study](entries/motion/2026-12-29-revisions/entry.md) with four Ignition and Presence shots. See how each changed over five stages. Anonymous AI rankings and a replayable scoring script accompany the clips. The Frame Check and Rig Check workflows remain available.

## 0.3.0 · Rig Check

Measure world-space joint transforms and visible vertices before and after a switch in Maya. Inspect an original sleeve in the offline viewer, reproduce the controlled failure and recovery, or check a copy of your own rig. The Maya tool can print a short report without object names for manual sharing.

Tested in Maya 2027 on Windows in classic DG evaluation. See the [guide](tools/rig-check/README.md) for tolerances and limits. The two production rigs stay private.

## 0.2.0 · Review a revision

Start from one render. Mark a change and a protected detail, save the marks and compare a returned frame to the original. Count exact changes or ignore a single RGB level. Save your decision with a reason. Two-image blind reviews remain available.

**Presence.html** opens a marked production example. Switch between two lighting passes and check the eye. The offline ZIP includes the example, stills and a Node.js measurement script. Open **index.html** after extraction. See the [guide](GUIDE.md) for the limits of a fixed mark.

## 0.1.0 · Frame Check

Compare two renders locally, mark one area and save an editable revision brief. Try a blind corridor lighting choice or replay the Ignition core correction. The offline Lab also includes three views of the turbine and a Maya rig study.

- **Frame-Check.html** is the complete standalone tool with both examples.
- **Parametric-AI-Lab-0.1.0.zip** includes the Lab and tool. Extract the folder and open index.html.
- **SHA256SUMS.txt** lists the hashes of the downloads. Compare the saved file using `Get-FileHash .\Frame-Check.html -Algorithm SHA256` in PowerShell or `shasum -a 256 Frame-Check.html` on macOS.

This version handles two equal-size static images and one rectangular mark per review. The AI handoff is manual. There is no integrated sign-in, model inference or session recovery. Use a desktop browser for file downloads. See the [guide](GUIDE.md) before sharing a review.
