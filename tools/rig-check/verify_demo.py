"""Run with mayapy in this extracted folder. Always uses a new standalone process."""
from pathlib import Path
import json
import math
import os
import sys
import tempfile


def require(ok, why):
    if not ok:
        raise RuntimeError(why)


def verify():
    from maya import cmds
    import cuff
    import rig_check
    print("Host", cmds.about(version=True), cmds.evaluationManager(query=True, mode=True))
    require(cmds.about(batch=True), "Use mayapy in a new process")
    require(not cmds.file(query=True, sceneName=True), "The scene must be empty")
    cmds.autoKeyframe(state=False)
    cmds.currentUnit(linear='cm')
    mesh = cuff.build()
    reference = json.loads(Path(__file__).with_name('reports.json').read_text())
    for run in range(2):
        reports = cuff.run()
        for name, expected in reference.items():
            row = reports[name]
            item = row['surfaces'][0]
            ref = expected['surfaces'][0]
            print(run+1, name, "maximum cm", item['peak_cm'], "above", item['above'])
            require(row['joints_match'] and row['joint_count'] == 3, "Unexpected joint change")
            require(row['mode'] == expected['mode'] and row['support'] == expected['support'],
                    "Unexpected mode or support value")
            require(len(row['surfaces']) == 1 and item['vertices'] == 14592, "Different mesh")
            require(item['above'] == ref['above'] and row['surface_match'] == (name != 'loss'),
                    "Changed vertex count or status")
            require(abs(item['peak_cm']-ref['peak_cm']) < 0.00001, "Peak outside repeat range")
            require(mesh not in rig_check.summary(row), "Object name in aggregate report")
    review = rig_check.Review(mesh)
    cuff.to_fk()
    cuff.to_ik(drop=True)
    loss = review.check()
    require(loss['joints_match'] and not loss['surface_match'], "Failed to detect change")
    peak = review.select_peak()
    require(peak.endswith(".vtx[%d]" % loss['surfaces'][0]['vertex']), "Peak selection failed")
    require(review.check(surface_cm=2)['surface_match'], "Tolerance failed")
    cmds.setAttr(cuff.DIAL, 1)
    require(review.check()['surface_match'], "Recovery failed")
    require(review.select_peak() is None, "Passing mesh should not select a vertex")
    for limit in (-1, math.nan):
        try:
            review.check(surface_cm=limit)
        except ValueError:
            continue
        raise RuntimeError("Invalid threshold accepted")
    print("Rig Check demo verified")


if __name__ == '__main__':
    if 'maya.cmds' in sys.modules:
        raise RuntimeError("Run using mayapy outside an open Maya session")
    sys.dont_write_bytecode = True
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prefs:
        os.environ['MAYA_APP_DIR'] = prefs
        os.environ['MAYA_SKIP_USERSETUP'] = '1'
        import maya.standalone
        maya.standalone.initialize(name='python')
        try:
            verify()
        finally:
            maya.standalone.uninitialize()
