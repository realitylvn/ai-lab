"""Read-only Maya surface check for a single frame. No scene saves or network calls."""
import math
import hashlib
from array import array

from maya import cmds
import maya.api.OpenMaya as om


def _path(name):
    if not isinstance(name, str) or not name or any(k in name for k in ('*', '?', '[', ']', '.')):
        raise ValueError("Choose an exact shape, transform or joint name")
    paths = cmds.ls(name, long=True, objectsOnly=True) or []
    if len(paths) != 1:
        raise ValueError("Use one unambiguous DAG path per object")
    path = om.MSelectionList().add(paths[0]).getDagPath(0)
    if path.isInstanced():
        raise ValueError("Instanced objects require per-instance sampling")
    return path


def _identity(path):
    return (path.fullPathName(), om.MFnDependencyNode(path.node()).uuid().asString())


def _mesh_paths(objects):
    paths = {}
    for obj in objects:
        p = _path(obj)
        n = p.fullPathName()
        shapes = [n] if cmds.nodeType(n) == 'mesh' else (
            cmds.listRelatives(n, shapes=True, fullPath=True, noIntermediate=True, type='mesh') or [])
        if not shapes:
            raise ValueError("Pass a polygon shape or its immediate transform")
        for name in shapes:
            if cmds.getAttr(name + '.intermediateObject'):
                raise ValueError("Choose the deformed mesh, not its intermediate input")
            path = _path(name)
            paths[_identity(path)] = path
    if not paths:
        raise ValueError("Supply at least one mesh")
    return paths


def _influences(paths):
    joints = set()
    for path in paths.values():
        history = cmds.listHistory(path.fullPathName(), pruneDagObjects=True) or []
        skins = cmds.ls(history, type='skinCluster') or []
        if not skins:
            raise ValueError("No skin cluster detected. Specify the joints explicitly.")
        for skin in skins:
            for node in cmds.skinCluster(skin, query=True, influence=True) or []:
                if cmds.nodeType(node) != 'joint':
                    raise ValueError("Non-joint skin influence. Specify the joints explicitly.")
                joints.add(node)
    return sorted(joints)


def snapshot(meshes, joints=None):
    """Sample evaluated vertices and joint matrices in world space. API distances are cm."""
    if isinstance(meshes, str):
        meshes = [meshes]
    shapes = _mesh_paths(meshes)
    if joints is None:
        joints = _influences(shapes)
    if isinstance(joints, str):
        joints = [joints]
    result = dict(frame=cmds.currentTime(query=True), surfaces={}, joints={})
    for key, path in shapes.items():
        mesh = om.MFnMesh(path)
        points = mesh.getPoints(om.MSpace.kWorld)
        sizes, indices = mesh.getVertices()
        signature = hashlib.sha256()
        for values in (sizes, indices):
            signature.update(len(values).to_bytes(8, 'little'))
            signature.update(array('I', values).tobytes())
        if not len(points):
            raise ValueError("Empty mesh")
        xyz = array('d', (x for pt in points for x in (pt.x, pt.y, pt.z)))
        if not all(map(math.isfinite, xyz)):
            raise ValueError("Invalid vertex position")
        result['surfaces'][key] = (signature.digest(), xyz)
    for joint in joints:
        path = _path(joint)
        if cmds.nodeType(path.fullPathName()) != 'joint':
            raise ValueError("Expected a joint")
        mat = tuple(path.inclusiveMatrix())
        if not all(map(math.isfinite, mat)):
            raise ValueError("Invalid joint matrix")
        result['joints'][_identity(path)] = mat
    if not result['joints']:
        raise ValueError("Select the joints driving this mesh")
    return result


def compare(before, after, surface_cm=0.01, position_cm=0.0001, basis_tol=0.000001):
    """Measure correspondence by vertex ID, refusing different frames, DAGs or connectivity."""
    if any(not math.isfinite(t) or t < 0 for t in (surface_cm, position_cm, basis_tol)):
        raise ValueError("Tolerances must be finite and nonnegative")
    if before['frame'] != after['frame']:
        raise ValueError("Return to the original frame")
    for field in ('surfaces', 'joints'):
        if before[field].keys() != after[field].keys():
            raise ValueError("Different " + field + " or DAG paths")
    position = basis = 0.0
    for key, first in before['joints'].items():
        last = after['joints'][key]
        position = max(position, math.dist(first[12:15], last[12:15]))
        basis = max(basis, max(abs(first[i] - last[i]) for i in (0,1,2,4,5,6,8,9,10)))
    rows = []
    for key, (topology, a) in before['surfaces'].items():
        signature, b = after['surfaces'][key]
        if topology != signature or len(a) != len(b):
            raise ValueError("Vertex count or indexed face connectivity changed")
        peak, vertex, total, moved = -1, 0, 0.0, 0
        for i in range(0, len(a), 3):
            d = math.dist(a[i:i+3], b[i:i+3])
            if d > peak:
                peak, vertex = d, i // 3
            moved += d > surface_cm
            total += d*d
        rows.append(dict(mesh=key[0], vertices=len(a)//3, above=moved, peak_cm=peak,
                         vertex=vertex, rms_cm=math.sqrt(total/(len(a)//3))))
    return dict(frame=before['frame'], space='world', unit='cm',
                thresholds=dict(surface_cm=surface_cm, position_cm=position_cm, basis=basis_tol),
                joint_count=len(before['joints']), joint_position_cm=position, joint_basis=basis,
                joints_match=position <= position_cm and basis <= basis_tol,
                surface_match=all(r['above']==0 for r in rows), surfaces=rows)


class Review:
    """Capture in memory, let the artist run the rig's own switch, then call check()."""
    def __init__(self, meshes, joints=None):
        self.before = snapshot(meshes, joints)

    def check(self, **tolerances):
        after = snapshot([k[0] for k in self.before['surfaces']],
                         [k[0] for k in self.before['joints']])
        return compare(self.before, after, **tolerances)

    def select_peak(self, **tolerances):
        """Explicitly change only Maya's selection. No changes when the surface passes."""
        report = self.check(**tolerances)
        if report['surface_match']:
            return None
        row = max(report['surfaces'], key=lambda s: s['peak_cm'])
        item = '{}.vtx[{}]'.format(row['mesh'], row['vertex'])
        cmds.select(item, replace=True)
        return item


def summary(report):
    """Return aggregate text for a local review or a manual AI handoff."""
    rows = report['surfaces']
    t = report['thresholds']
    return '\n'.join([
        'Rig Check | World space | cm',
        'Joints checked: %d. Within tolerance: %s.' %
        (report['joint_count'], report['joints_match']),
        'Peak translation %.8g cm (limit %.8g). Peak basis difference %.8g (limit %.8g).' %
        (report['joint_position_cm'], t['position_cm'], report['joint_basis'], t['basis']),
        'Meshes checked: %d. Within tolerance: %s.' % (len(rows), report['surface_match']),
        '%d of %d vertices moved more than %.8g cm. Peak displacement %.8g cm.' %
        (sum(r['above'] for r in rows), sum(r['vertices'] for r in rows),
         t['surface_cm'], max(r['peak_cm'] for r in rows)),
    ])
