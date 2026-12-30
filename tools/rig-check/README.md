# Rig Check · Maya 2027

RealityLVN · Lab 0.4.0 · Maya tool unchanged since 0.3.0

Open **Rig-Check.html** in a desktop browser to inspect the measured example without Maya. In the full Lab, find it in the Rig Check entry under entries. Move the divider across the crown of the sleeve, toggle the joints and compare the controls. The map shows displacement on the returned surface. Its colors are fixed. Adjusting the threshold recounts measured vertices.

## Reproduce the demonstration

For a numerical smoke test, run `mayapy verify_demo.py` from the extracted Rig Check folder using Maya 2027's Python interpreter. It builds the test scene in a fresh process, checks two repetitions against reports.json and tests peak selection and recovery. A successful check prints **Rig Check demo verified**. To inspect the scene visually, use the Script Editor steps below.

Tested in Maya 2027 on Windows with classic DG evaluation. Rig Check uses Maya's Python API. No plug-ins, account or model connection are required. Extract the folder first. Open a fresh empty scene with distance units set to centimeters and Auto Key off. In the Python tab of Maya's Script Editor run the following with the extracted folder path.

```python
import sys
sys.path.insert(0, r"REPLACE_WITH_EXTRACTED_FOLDER")
import cuff
cuff.build()
results = cuff.run()
for case, report in results.items():
    row = report["surfaces"][0]
    print(case, report["joints_match"], row["peak_cm"], row["above"])
```

The example builds a new two-bone coupling with three joints, an IK handle, a skinned polygon sleeve and an independent support shape. Run the demo only on this example. It switches to FK, copies the current joint rotations, then returns to the unchanged IK target. The control preserves support. The failure case deliberately drops support. Both use the same camera-independent measurement. The last step restores support. This is an injected failure. It makes no claim about a defect in Maya or a specific production rig.

On the measured run, the control and recovery had zero vertices beyond 0.01 cm. With support lost, 3,536 of 14,592 vertices crossed that threshold and the peak was about 1.349 cm. Two adjacent vertices at the crown can trade the peak under rounding. Use the region and size of the change to compare runs. Try each function separately to inspect the actual failure.

```python
import rig_check
demo = rig_check.Review(cuff.MESH)
cuff.to_fk()
cuff.to_ik(drop=True)
print(demo.check())
demo.select_peak()
# After inspecting the selected vertex, restore the example's support.
from maya import cmds
cmds.setAttr(cuff.DIAL, 1)
print(demo.check())
```

## Check your own rig

Work on a copy. Use only **rig_check.py** for your rig. Begin at the pose and frame you want to test. Import from the extracted folder as above. Example names below are placeholders.

```python
import rig_check
review = rig_check.Review(["SleeveMesh", "GloveMesh"])
```

Use the rig's own matching controls to switch IK to FK and back without editing the pose. Stay at the original time, with the original evaluation settings, geometry and selection of skin joints. Then run the next lines in the same Python session.

```python
print(review.check(surface_cm=0.01))
review.select_peak(surface_cm=0.01)
```

Review stores evaluated geometry and joint matrices in memory. Checking only reads them. Selecting the peak changes your Maya selection. It returns None if the surface passes. Repeat once with no edits to estimate noise on your rig. Disable or stabilize simulations for a pose check. Use explicit joint paths when discovery is incomplete or the history includes other skin clusters.

```python
review = rig_check.Review("SleeveMesh", joints=["Shoulder_JNT", "Elbow_JNT", "Wrist_JNT"])
```

For rigid parts attached through constraints, supply the joint paths explicitly. Automatic discovery requires a skin cluster on every input mesh. Choose all parts that should stay in place, including parts outside the limb you switch. The joint result describes only the selected joints.

## Share a result deliberately

Run `print(rig_check.summary(review.check()))` to preview an aggregate report for another artist or your own AI client. It omits scene paths, object names, frame numbers, geometry and vertex IDs. Even counts and measurements can be sensitive. Review the text before copying it. The raw result from `check()` contains mesh paths and vertex IDs. Keep it local.

## Reading the report

- Surface distance is the Euclidean displacement of corresponding evaluated vertices in world centimeters. Each mesh reports its peak, vertex index, root mean square distance and number strictly above the threshold. The example threshold is 0.01 cm.
- Joint translations use world distance in centimeters. Each joint's 3 × 3 world matrix basis checks rotation, scale and shear together. The defaults are 0.0001 cm and a maximum absolute basis element difference of 0.000001. This is not an angular tolerance.
- A joint pass with a surface failure points to an additional influence worth investigating. The check cannot identify a cause or fix the rig. A joint failure can also coexist with a passing surface.
- Use polygon shapes or their immediate transforms. Instancing, changing topology, ambiguous names and changes of time or object identity are unsupported. Correspondence depends on stable vertex IDs. A surface pass says nothing about materials, normals or what happens on other frames.
- The demo holds the IK target fixed and deliberately changes only the secondary channel for the failure. Use your own switch for production scenes. The sample rig and captures are original to the Lab.
