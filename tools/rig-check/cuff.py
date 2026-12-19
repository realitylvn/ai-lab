"""Original two-bone Maya demonstration. Build only in a new empty scene."""
import math
from maya import cmds as c
import maya.api.OpenMaya as om
from rig_check import snapshot, compare

SEGMENTS = 96
MESH = 'FlexCoupling'
ROOT, HINGE, END = 'Base_JNT', 'Hinge_JNT', 'Tip_JNT'
HANDLE = 'Reach_IK'
DIAL = 'Reach_IK.support'
SHAPE = 'SleeveSupport.weight[0]'


def contours():
    # Swept profile. Each row defines the local axial position, radius and face finish.
    left = [(-10.9,1.4,1),(-10.9,2.62,1),(-10.77,2.78,1),(-10.4,2.78,1),
            (-10.3,2.68,2),(-10.15,2.68,2),(-10.15,2.9,0),(-10.04,3.02,0),
            (-9.55,3.02,0),(-9.45,2.9,2),(-9.4,2.72,2),(-9.15,2.72,3),
            (-9.15,2.89,3),(-8.93,2.89,3),(-8.93,2.72,2),(-8.78,2.72,2),
            (-8.78,3.0,1),(-8.66,3.12,1),(-7.0,3.12,1),(-6.9,3.02,2),
            (-6.9,2.8,2),(-6.78,2.8,0),(-6.78,3.18,0),(-6.68,3.28,0),
            (-6.21,3.28,0),(-6.11,3.18,0),(-6.11,2.75,2),(-5.91,2.75,2),
            (-5.91,2.82,1),(-5.7,2.82,1),(-5.58,2.7,2),(-5.5,2.45,2)]
    rings=[]
    for i in range(11):
        x = -5+i
        for offset, r, mat in [(-.43,2.46,2),(-.32,2.52,2),(-.22,2.95,4),
                                (-.13,3.02,4),(.13,3.02,4),(.22,2.95,4),
                                (.32,2.52,2),(.43,2.46,2)]:
            rings.append((x+offset,r,mat))
    return left+rings+[(-x,r,m) for x,r,m in reversed(left)]


def geometry(weight):
    points, faces = [], []
    for i,(x,r,mat) in enumerate(contours()):
        for j in range(SEGMENTS):
            a = 2*math.pi*j/SEGMENTS
            # Independent compensating bulge around the outside of the elbow.
            lobe = max(0, math.cos(a))**2
            u = max(0., min(1., (x+5.5)/11.))
            radius = r + weight*1.65*lobe*math.sin(math.pi*u)**2
            points.append(om.MPoint(x,radius*math.cos(a),radius*math.sin(a)))
            if i:
                p = (i-1)*SEGMENTS+j
                q = (i-1)*SEGMENTS+(j+1)%SEGMENTS
                faces.extend([p,q,q+SEGMENTS,p+SEGMENTS])
    return points,faces


def make(name,weight):
    pts, faces = geometry(weight)
    transform = c.createNode('transform', name=name)
    parent = om.MSelectionList().add(transform).getDependNode(0)
    node = om.MFnMesh().create(pts,[4]*(len(faces)//4),faces,parent=parent)
    c.rename(om.MFnDagNode(node).fullPathName(), name+'Shape')
    c.sets(transform,edit=True,forceElement='initialShadingGroup')
    return transform


def build():
    extra = set(c.ls(assemblies=True) or []) - {'persp','top','front','side'}
    if c.file(query=True,sceneName=True) or extra or c.ls(type='mesh') or c.ls(type='joint'):
        raise RuntimeError('Build the example only in a fresh unsaved Maya scene')
    if c.currentUnit(query=True,linear=True)!='cm':
        raise ValueError('Create the demo in centimeters')
    if c.autoKeyframe(query=True, state=True) or c.namespaceInfo(currentNamespace=True) != ':':
        raise RuntimeError('Turn Auto Key off and use the root namespace for the demo')
    if any(c.objExists(n) for n in (MESH, ROOT, HINGE, END, HANDLE, 'SleeveSupport', 'SleeveSkin', 'ExtendedSleeve')):
        raise RuntimeError('The demo names are already in use')
    c.select(clear=True)
    for n,x in zip([ROOT,HINGE,END],[-11,0,11]):
        c.joint(name=n,position=(x,0,0))
    mesh = make(MESH,0)
    target = make('ExtendedSleeve',1)
    c.blendShape(target,mesh,name='SleeveSupport')
    c.delete(target)
    skin = c.skinCluster(ROOT,HINGE,END,mesh,toSelectedBones=True,normalizeWeights=1,
                         maximumInfluences=2,name='SleeveSkin')[0]
    for i,(x,_,_) in enumerate(contours()):
        f=max(0.,min(1.,(x+5.5)/11.))
        w=f*f*(3-2*f)
        component='{}.vtx[{}:{}]'.format(mesh,i*SEGMENTS,(i+1)*SEGMENTS-1)
        c.skinPercent(skin,component,transformValue=[(ROOT,1-w),(HINGE,w),(END,0)],zeroRemainingInfluences=True)
    c.setAttr(ROOT+'.rotateZ',25)
    c.setAttr(HINGE+'.rotateZ',-50)
    c.joint(ROOT,edit=True,setPreferredAngles=True,children=True)
    c.ikHandle(name=HANDLE,startJoint=ROOT,endEffector=END,solver='ikRPsolver')
    c.setAttr(HANDLE+'.translateX',7)
    c.addAttr(HANDLE,longName='support',attributeType='double',min=0,max=1,defaultValue=1,keyable=True)
    c.connectAttr(DIAL,SHAPE)
    c.select(clear=True)
    return mesh


def to_fk():
    rotations=[c.getAttr(n+'.rotate')[0] for n in (ROOT,HINGE,END)]
    c.setAttr(HANDLE+'.ikBlend',0)
    for n,angles in zip((ROOT,HINGE,END),rotations):
        c.setAttr(n+'.rotate',*angles)


def to_ik(drop=False):
    # Reusing the incoming handle is valid for this no-edit round trip.
    c.setAttr(HANDLE+'.ikBlend',1)
    if drop:
        c.setAttr(DIAL,0)


def run(record=None):
    if c.getAttr(HANDLE+'.ikBlend')!=1 or c.getAttr(DIAL)!=1:
        raise ValueError('Start in the demo IK pose with support at 1')
    base=snapshot(MESH)
    def sample(label):
        snap=snapshot(MESH)
        if record:
            record(label,snap)
        report=compare(base,snap)
        report['mode']=c.getAttr(HANDLE+'.ikBlend')
        report['support']=c.getAttr(DIAL)
        return report
    output={'repeat':sample('start')}
    try:
        for case,drop in [('control',False),('loss',True)]:
            to_fk()
            output[case+'_fk']=sample(case+'_fk')
            to_ik(drop)
            output[case]=sample(case)
    finally:
        c.setAttr(HANDLE+'.ikBlend',1)
        c.setAttr(DIAL,1)
    output['restore']=sample('restore')
    return output
