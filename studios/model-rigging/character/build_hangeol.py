"""Original Hangeol character authoring pipeline (Blender 4.3).
Run Blender in background; all modelling, weights and cycles are generated here.
"""
from __future__ import annotations
import bpy, math, sys, argparse, struct
from pathlib import Path
from mathutils import Vector, Quaternion, Matrix
from math import sin, cos, pi, sqrt

ARGS=argparse.ArgumentParser()
ARGS.add_argument('--out', type=Path, required=True)
ARGS.add_argument('--preview',type=Path)
ARGS.add_argument('--blend',type=Path)
ARGS.add_argument('--runtime',type=Path, help='Optional indexed WCR1 travel model')
opts=ARGS.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'; scene.render.fps=30

# Palette follows only this project's original portrait, not a third-party game asset.
def material(name,rgb,roughness=.82,metallic=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Roughness'].default_value=roughness; p.inputs['Metallic'].default_value=metallic
    return m
materials=[
    material('Charcoal indigo | woven jeogori',(.047,.052,.072)),
    material('Charcoal | raised fold',(.065,.071,.093)),
    material('Charcoal | edging and seam',(.030,.034,.045)),
    material('Unbleached linen | inner collar and cuff',(.60,.49,.36)),
    material('Linen | soft shadow',(.42,.33,.23)),
    material('Umber trousers',(.135,.095,.071)),
    material('Umber | raised weave',(.172,.125,.091)),
    material('Dark worn cloth shoes',(.046,.035,.029)),
    material('Warm skin',(.58,.337,.19),.86),
    material('Skin | ear / lips',(.42,.19,.125),.87),
    material('Black-brown hair',(.039,.025,.020)),
    material('Chestnut hair ridge',(.074,.042,.026)),
    material('Soft eye white',(.79,.69,.57)),
    material('Dark brown iris',(.100,.046,.026),.42),
    material('Eye and brow dark',(.020,.014,.011)),
    material('Catchlight',(.91,.82,.68),.3),
    material('Oiled brown leather',(.20,.105,.05),.69),
    material('Leather | seam and edging',(.093,.046,.024),.74),
    material('Leather | warm edge',(.32,.17,.079),.72),
    material('Tarnished brass',(.31,.18,.064),.45,.55),
]
JACKET,FOLD,EDGE,LINEN,LINEN_DARK,TROUSERS,TROUSER_FOLD,SHOES,SKIN,BLUSH,HAIR,HAIR_RIDGE,EYE,IRIS,DARK,LIGHT,BAG,BAG_SEAM,BAG_EDGE,BRASS=range(len(materials))
verts=[]; faces=[]; face_mats=[]; weights=[]
def addv(p,w):
    w=w(p) if callable(w) else w
    total=sum(w.values()); assert total>0
    verts.append(tuple(p)); weights.append({k:v/total for k,v in w.items() if v>1e-7}); return len(verts)-1
def face(ids,mat):faces.append(tuple(ids));face_mats.append(mat)
def mix(a,b,t):
    t=max(0,min(1,t)); return {k:a.get(k,0)*(1-t)+b.get(k,0)*t for k in a.keys()|b.keys()}
def smooth(t):t=max(0,min(1,t));return t*t*(3-2*t)
def blend_chain(pos, knots):
    if pos<=knots[0][0]:return {knots[0][1]:1}
    if pos>=knots[-1][0]:return {knots[-1][1]:1}
    for (a,an),(b,bn) in zip(knots,knots[1:]):
        if a<=pos<=b:return mix({an:1},{bn:1},smooth((pos-a)/(b-a)))
def torso_w(p):return blend_chain(p[2],[(.89,'pelvis'),(1.025,'spine'),(1.24,'chest')])
def head_w(p):return blend_chain(p[2],[(1.395,'neck'),(1.48,'head')])
def const(name):return {name:1.0}

# Generalized sewn/organic cross-section loft. Cross-sections follow a smooth path;
# continuous vertices span elbows/knees and are weighted jointly around the flexion.
def loft(rows,segments,mat,w,mod=None,basis=None,caps=True):
    # (xyz center, x radius, y radius)
    rr=[] 
    for j,(center,rx,ry) in enumerate(rows):
        center=Vector(center)
        if basis is None:
            ex=Vector((1,0,0));ey=Vector((0,1,0))
        else:
            prev=Vector(rows[max(0,j-1)][0]);nxt=Vector(rows[min(len(rows)-1,j+1)][0])
            tangent=(nxt-prev).normalized()
            seed=Vector(basis);ex=seed-tangent*seed.dot(tangent)
            if ex.length<.001:ex=Vector((0,1,0))-tangent*tangent.y
            ex.normalize();ey=tangent.cross(ex).normalized()
        row=[]
        for i in range(segments):
            theta=2*pi*i/segments; xx,yy=rx*cos(theta),ry*sin(theta)
            if mod:xx,yy=mod(j,theta,xx,yy)
            row.append(addv(center+ex*xx+ey*yy,w))
        rr.append(row)
    for j,(a,b) in enumerate(zip(rr,rr[1:])):
        for i in range(segments):
            m=mat(j,i) if callable(mat) else mat
            face((a[i],a[(i+1)%segments],b[(i+1)%segments],b[i]),m)
    if caps:
        for ids,center in ((rr[0],rows[0][0]),(rr[-1],rows[-1][0])):
            c=addv(center,w)
            for i in range(segments):
                face((c,ids[(i+1)%segments],ids[i]) if ids is rr[0] else (c,ids[i],ids[(i+1)%segments]),mat(0,i) if callable(mat) else mat)
    return rr

def vertical(rows,seg,mat,w,mod=None):
    return loft([((x,y,z),rx,ry) for z,x,y,rx,ry in rows],seg,mat,w,mod)
def ellipsoid(center,scale,mat,w,seg=20,rings=12):
    cx,cy,cz=center;rx,ry,rz=scale
    rows=[]
    for j in range(rings+1):
        a=-pi/2+pi*j/rings
        rows.append((cz+rz*sin(a),cx,cy,max(.0002,rx*cos(a)),max(.0002,ry*cos(a))))
    vertical(rows,seg,mat,w)
def tube(points,radius,mat,w,segments=8):
    rows=[(p,(r[0] if isinstance(r,tuple) else r),(r[1] if isinstance(r,tuple) else r)) for p,r in zip(points,radius)]
    return loft(rows,segments,mat,w,basis=(1,0,0))
def band(points,width,depth,mat,w,side=(1,0,0)):
    """A shaped solid ribbon, following a collar/strap path rather than a flat plate."""
    rows=[]; side=Vector(side)
    for j,p in enumerate(points):
        tangent=(Vector(points[min(j+1,len(points)-1)])-Vector(points[max(j-1,0)])).normalized()
        local=side-tangent*side.dot(tangent)
        if local.length<.05:local=Vector((0,1,0))-tangent*tangent.y
        local.normalize();normal=tangent.cross(local).normalized()
        wid=width[j] if isinstance(width,list) else width
        row=[]
        for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            row.append(addv(Vector(p)+local*(a*wid/2)+normal*(b*depth/2),w))
        rows.append(row)
    for a,b in zip(rows,rows[1:]):
        for i in range(4):face((a[i],a[(i+1)%4],b[(i+1)%4],b[i]),mat)
    face(tuple(reversed(rows[0])),mat);face(rows[-1],mat)

# Trousers: connected tapered cloth legs and soft gathered folds, with knee blends.
for s,lr in ((1,'L'),(-1,'R')):
    def legw(p,lr=lr):return blend_chain(p[2],[(.11,'shin_'+lr),(.395,'shin_'+lr),(.53,'thigh_'+lr),(.80,'thigh_'+lr),(.91,'pelvis')])
    def wrinkles(j,a,x,y):
        f=1+(.025+.05*sin(pi*j/12)**2)*cos(5*a+.55*j)+.024*sin(9*a-1.1*j)
        return x*f,y*f
    rows=[
        (.105,s*.094,0,.046,.053),(.128,s*.094,0,.051,.057),
        (.18,s*.096,.004,.065,.069),(.255,s*.098,.006,.072,.076),
        (.345,s*.101,-.004,.075,.082),(.425,s*.105,-.020,.078,.084),
        (.49,s*.108,-.005,.079,.089),(.56,s*.105,.006,.091,.098),
        (.65,s*.107,.007,.098,.106),(.735,s*.104,.005,.104,.111),
        (.816,s*.099,.003,.107,.113),(.885,s*.091,.001,.096,.101),
        (.926,s*.083,0,.070,.085)]
    vertical(rows,28,lambda j,i:TROUSER_FOLD if j in (2,4,7) and i in (3,4,5,19,20) else TROUSERS,legw,wrinkles)
    # Cloth shoes ellipse changes along foot, heel/toe not a box. Flat sole at z=.01.
    shoe_rows=[(.011,s*.095,-.052,.058,.133),(.022,s*.095,-.052,.061,.134),(.048,s*.094,-.050,.060,.130),(.065,s*.095,-.027,.052,.107),(.083,s*.094,.002,.043,.060),(.102,s*.094,.010,.036,.038)]
    vertical(shoe_rows,28,SHOES,lambda p,lr=lr:mix(const('foot_'+lr),const('toe_'+lr),smooth((-.075-p[1])/.075)))
    tube([(s*.095,-.17,.035),(s*.095,-.10,.066),(s*.095,-.005,.069)],[.003,.004,.003],EDGE,const('foot_'+lr),8)

# Jeogori/short coat, overlapping front, a longer draped back and fabric creases.
body=[
(.855,0,.006,.157,.112),(.868,0,.006,.174,.123),(.890,0,.008,.182,.130),
(.938,0,.008,.172,.130),(.990,0,.007,.160,.118),(1.053,0,.006,.154,.106),
(1.11,0,.003,.170,.105),(1.18,0,.004,.195,.112),(1.24,0,.004,.209,.118),
(1.30,0,.007,.210,.115),(1.355,0,.010,.193,.099),(1.397,0,.006,.111,.070),
(1.414,0,.003,.072,.058)]
def clothshape(j,a,x,y):
    amp=.035+.026*sin(pi*j/12)
    f=1+amp*cos(6*a+.47*j)+.021*sin(10*a-.37*j)
    return x*f,y*f
vertical(body,40,lambda j,i:FOLD if (j,i) in {(2,32),(3,32),(5,30),(7,6),(8,6),(9,34)} else JACKET,torso_w,clothshape)
# Tunic hem binding, front diagonal overlap and lowered seams.
vertical([(.853,0,.006,.160,.116),(.862,0,.006,.174,.125),(.870,0,.006,.175,.126)],40,EDGE,torso_w,clothshape)
band([(-.050,-.059,1.415),(-.088,-.087,1.372),(-.074,-.112,1.322),(-.038,-.120,1.267),(.019,-.124,1.205),(.072,-.121,1.153)],.033,.008,LINEN,torso_w)
band([(.058,-.056,1.415),(.085,-.087,1.371),(.068,-.112,1.323),(.035,-.125,1.273),(-.015,-.130,1.223),(-.070,-.118,1.163)],.035,.008,LINEN,torso_w)
band([(-.015,-.132,1.222),(-.075,-.122,1.161),(-.115,-.103,1.077),(-.138,-.085,.975),(-.145,-.082,.882)],.016,.004,EDGE,torso_w)
# Neck collar back: real ring instead of collar billboard.
vertical([(1.391,0,.004,.086,.068),(1.418,0,.003,.073,.060),(1.436,0,.003,.057,.047)],28,LINEN,lambda p:blend_chain(p[2],[(1.39,'chest'),(1.44,'neck')]))
# Restrained sculpted fabric fold seams, asymmetrically placed.
for pts in [
    [(-.14,-.092,1.270),(-.152,-.087,1.203),(-.133,-.111,1.11)],
    [(.13,-.098,1.31),(.15,-.090,1.23),(.12,-.111,1.14)],
    [(.112,-.087,.91),(.106,-.095,.96),(.106,-.098,1.024)],
    [(-.112,.092,.90),(-.111,.107,.95),(-.093,.111,1.035)],
    [(.112,.097,1.05),(.118,.114,1.14),(.126,.117,1.23)]
]:
    tube(pts,[.001,.005,.001],FOLD,torso_w,8)

# Torso-to-arm sleeve lofts, linen cuff, hand with actual thumb/finger silhouette.
for s,lr in ((1,'L'),(-1,'R')):
    def armw(p,lr=lr):return blend_chain(p[2],[(.94,'forearm_'+lr),(1.135,'forearm_'+lr),(1.235,'upper_arm_'+lr),(1.355,'upper_arm_'+lr),(1.405,'chest')])
    shoulder=(s*.188,.004,1.339)
    rows=[
        (shoulder,.069,.087),((s*.207,.001,1.317),.085,.089),
        ((s*.226,.001,1.280),.076,.083),((s*.242,-.001,1.229),.071,.073),
        ((s*.253,-.006,1.181),.068,.073),((s*.270,-.013,1.129),.070,.068),
        ((s*.278,-.020,1.083),.061,.061),((s*.284,-.021,1.034),.052,.053),
        ((s*.288,-.025,1.003),.046,.045),((s*.289,-.025,.987),.045,.043)]
    def sleeve_fold(j,a,x,y):
        f=1+.046*sin(5*a+j*.7)+.021*cos(8*a-j*1.1)
        return x*f,y*f
    loft(rows,28,lambda j,i:FOLD if j in (4,5,7) and (i%11==3 or i%11==4) else JACKET,armw,sleeve_fold,basis=(1,0,0))
    loft([((s*.286,-.022,1.014),.053,.051),((s*.292,-.024,.993),.054,.052),((s*.294,-.025,.977),.047,.047),((s*.295,-.026,.960),.040,.039)],24,lambda j,i:LINEN_DARK if j==2 else LINEN,armw,sleeve_fold,basis=(1,0,0))
    handw=const('hand_'+lr)
    vertical([(.872,s*.301,-.033,.023,.024),(.889,s*.301,-.034,.030,.025),(.925,s*.298,-.029,.031,.026),(.954,s*.296,-.026,.022,.022),(.967,s*.295,-.026,.021,.020)],20,SKIN,handw)
    # Fingers flexed lightly, not mitten; attached to hand bone for runtime.
    for j in range(4):
        x=s*(.281+.014*j);tip=.846+.007*abs(j-1.3)
        tube([(x,-.039,.899),(x,-.048,.875),(x,-.049,tip+.008),(x,-.042,tip)],[.010,.010,.008,.005],SKIN,handw,10)
    tube([(s*.278,-.035,.929),(s*.268,-.055,.910),(s*.270,-.066,.89),(s*.276,-.064,.881)],[.014,.013,.009,.006],SKIN,handw,12)

# Neck and sculpted ring face. Front is -Y. Asymmetric nose/eyes/ears make this
# a deliberately designed face rather than a sphere with stuck-on dots.
vertical([(1.381,0,.004,.061,.053),(1.421,0,.006,.051,.048),(1.459,0,.004,.050,.047),(1.489,0,.003,.056,.048)],24,SKIN,head_w)
headrows=[
    (1.463,0,-.005,.034,.036),(1.475,0,-.004,.047,.050),
    (1.489,0,-.001,.058,.061),(1.506,0,.004,.076,.066),
    (1.528,0,.005,.086,.070),(1.554,0,.006,.091,.076),
    (1.579,0,.007,.091,.079),(1.606,0,.009,.085,.080),
    (1.627,0,.013,.077,.078),(1.648,0,.014,.066,.067),
    (1.666,0,.015,.047,.049),(1.677,0,.017,.012,.016)]
def faceform(j,a,x,y):
    # broaden cheeks; flatten the brow/cheek plane while retaining jaw taper
    if sin(a)<-.4:
        f=(-sin(a)-.4)/.6
        y*=1-.11*f if j in (3,4,5,6,7) else 1
        if j in (4,5):y-=.004*f
        if j==6 and .025<abs(x)<.055:y+=.004*f
        if j==3:y-=.002*f
    return x,y
vertical(headrows,44,SKIN,head_w,faceform)
# Sculpt the bridge/nose with tapered loft, plus softly modelled nostril wings.
vertical([(1.530,0,-.070,.012,.010),(1.538,0,-.083,.019,.015),(1.546,0,-.091,.018,.022),(1.557,0,-.089,.013,.020),(1.576,0,-.083,.010,.013),(1.594,0,-.072,.009,.008)],24,SKIN,const('head'))
for s in (-1,1):
    ellipsoid((s*.016,-.089,1.541),(.010,.012,.009),SKIN,const('head'),14,9)
    ellipsoid((s*.013,-.100,1.538),(.005,.004,.0027),BLUSH,const('head'),12,7)
    # Visible ear rim and inset inner shell.
    ellipsoid((s*.090,.004,1.558),(.016,.023,.036),SKIN,const('head'),20,12)
    ellipsoid((s*.101,-.005,1.562),(.008,.013,.025),BLUSH,const('head'),15,10)
    tube([(s*.102,-.009,1.544),(s*.106,-.019,1.559),(s*.104,-.014,1.576),(s*.095,-.003,1.583)],[.003,.005,.004,.001],SKIN,const('head'),10)
    # Eye envelope as almond surface with flattened depth, deliberately narrow.
    cx=s*.039; cy=-.067; cz=1.582
    ring=[]
    for i in range(28):
        a=2*pi*i/28;x=cx+.021*cos(a);z=cz+.0078*sin(a)*(.85+.15*abs(sin(a)))
        y=cy+.006*(abs(x)/.075)**1.5+.001
        ring.append(addv((x,y,z),const('head')))
    c=addv((cx,cy-.007,cz),const('head'))
    for i in range(28):face((c,ring[i],ring[(i+1)%28]),EYE)
    ellipsoid((cx,cy-.0052,cz+.0006),(.0082,.0032,.0070),IRIS,const('head'),18,10)
    ellipsoid((cx,cy-.0080,cz+.0006),(.0038,.0018,.0040),DARK,const('head'),14,9)
    ellipsoid((cx-.0022,cy-.0092,cz+.0032),(.0015,.0009,.0015),LIGHT,const('head'),10,7)
    lid=[];brow=[]
    for j in range(9):
        t=j/8;x=cx+s*(t-.5)*.044
        lid.append((x,cy-.001+.005*(abs(x)/.075)**1.5,cz+.007*sin(pi*t)+.003*(t-.5)))
        brow.append((x,cy+.000+.006*(abs(x)/.075)**1.5,cz+.018+.006*sin(pi*t)-.002*t))
    tube(lid,[.0015+.0012*sin(pi*j/8) for j in range(9)],DARK,const('head'),8)
    tube(brow,[.001+.0034*sin(pi*j/8) for j in range(9)],HAIR,const('head'),8)
# Delicate closed mouth following lower plane.
tube([(-.023,-.064,1.515),(-.013,-.075,1.514),(0,-.079,1.513),(.013,-.075,1.514),(.023,-.064,1.516)],
     [.001,.0021,.0026,.0021,.001],BLUSH,const('head'),8)
tube([(-.012,-.074,1.507),(0,-.077,1.506),(.012,-.074,1.508)],[.001,.002,.001],SKIN,const('head'),8)

# Hair scalp cap with shaped hairline + individual wavy tapered sculpted locks.
# A broad head-radius cap is cut higher on the forehead and lower at the sides/nape.
hverts=[];seg=44;rings=15
for j in range(rings+1):
    t=j/rings;row=[]
    for i in range(seg):
        a=2*pi*i/seg
        end=1.72+.40*max(0,sin(a))-.30*max(0,-sin(a))+.09*cos(3*a)
        theta=max(.007,t*end)
        radial=1+.035*sin(7*a+theta*7)+.02*cos(13*a-theta*5)
        x=.098*sin(theta)*cos(a)*radial;y=.011+.090*sin(theta)*sin(a)*radial
        z=1.618+.108*cos(theta)+.007*cos(3*a)*sin(theta)
        row.append(addv((x,y,z),const('head')))
    hverts.append(row)
for a,b in zip(hverts,hverts[1:]):
    for i in range(seg):face((a[i],a[(i+1)%seg],b[(i+1)%seg],b[i]),HAIR)
# Curved volume strands laid on cap, not disconnected spikes. Banked curls flow
# from the left part toward the forehead, temple and nape.
def hairsurface(a,t,extra):
    return Vector(((.101+extra)*sin(t)*cos(a),.011+(.094+extra)*sin(t)*sin(a),1.620+(.109+extra)*cos(t)))
for i in range(26):
    a0=2*pi*i/26; points=[]; radii=[]
    front=max(0,-sin(a0)); tmax=1.50+.23*max(0,sin(a0))-.17*front
    for j in range(13):
        u=j/12;t=.20+(tmax-.20)*u
        a=a0+.40*(1-u)+.23*sin(u*2*pi+.7*i)*sin(pi*u)
        p=hairsurface(a,t,.004+.004*sin(pi*u));points.append(p)
        r=.001+.0105*sin(pi*u)**.8;radii.append((r*1.2,r*.65))
    tube(points,radii,HAIR_RIDGE if i%5==0 else HAIR,const('head'),10)
# Distinct sweeping front locks define the portrait's recognizable wavy fringe.
for k in range(6):
    pts=[];rad=[]
    for j in range(15):
        u=j/14;a=-2.28+k*.20+.40*sin(pi*u)-.27*u
        t=.65+(.82+.06*sin(k))*u
        p=hairsurface(a,t,.011+.006*sin(pi*u))
        if u>.78:p.z-=.018*smooth((u-.78)/.22)
        pts.append(p);r=.001+.014*sin(pi*u)**.69;rad.append((r,r*.57))
    tube(pts,rad,HAIR_RIDGE if k in (0,3) else HAIR,const('head'),12)

# Satchel strap: both sides of body, continuous diagonal over the shoulder.
strap_front=[(.158,-.077,1.383),(.145,-.113,1.297),(.092,-.130,1.213),(.040,-.137,1.143),(-.012,-.124,1.069),(-.078,-.119,.995),(-.150,-.106,.923),(-.213,-.081,.878)]
strap_back=[(.158,.078,1.383),(.132,.108,1.304),(.095,.127,1.230),(.040,.126,1.153),(-.034,.112,1.078),(-.105,.121,1.005),(-.172,.12,.938),(-.220,.09,.868)]
for pts in (strap_front,strap_back):
    band(pts,.033,.009,BAG,torso_w)
    for dx in (-.012,.012):tube([(x+dx,y+(-.005 if y<0 else .005),z) for x,y,z in pts],[.0018]*len(pts),BAG_EDGE,torso_w,6)
band([(.158,-.077,1.383),(.162,.0,1.407),(.158,.078,1.383)],.031,.009,BAG,torso_w)
# Bag body is a soft rounded leather volume, stitched flap and metal closure.
bw=const('pelvis')
def bagform(j,a,x,y):
    # superellipse approximates the squared sewn panel without a rigid box.
    def f(v):return math.copysign(abs(v)**.70,v)
    return f(cos(a))*abs(x/(cos(a) if abs(cos(a))>.0001 else 1)),f(sin(a))*abs(y/(sin(a) if abs(sin(a))>.0001 else 1))
vertical([(.705,-.224,.022,.069,.081),(.72,-.224,.022,.085,.100),(.744,-.224,.025,.090,.106),(.81,-.224,.026,.091,.106),(.876,-.222,.026,.087,.100),(.909,-.218,.025,.076,.083),(.922,-.216,.026,.069,.075)],28,BAG,bw)
# Flap and face panel sit on the outside (left) of satchel.
vertical([(.814,-.293,.026,.025,.094),(.836,-.300,.025,.024,.102),(.886,-.296,.024,.025,.098),(.912,-.275,.024,.038,.084)],24,BAG_EDGE,bw)
tube([(-.318,-.058,.839),(-.322,-.038,.816),(-.323,.025,.812),(-.322,.088,.816),(-.318,.111,.84)],[.0024]*5,BAG_SEAM,bw,8)
band([(-.326,.025,.884),(-.328,.025,.849),(-.329,.025,.807),(-.327,.025,.776)],.024,.004,BAG_SEAM,bw,side=(0,1,0))
ellipsoid((-.334,.025,.818),(.006,.015,.012),BRASS,bw,16,10)
for sign in (-1,1):tube([(-.301,.026+sign*.081,.736),(-.300,.026+sign*.093,.805),(-.296,.026+sign*.087,.886)],[.003,.003,.003],BAG_SEAM,bw,8)

# Articulated armature, metric bone lengths and a documented stable naming contract.
arm=bpy.data.armatures.new('Hangeol_Armature');rig=bpy.data.objects.new('Hangeol_Rig',arm);scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
bones={}
def bone(name,h,t,parent=None):
    b=arm.edit_bones.new(name);b.head=h;b.tail=t
    if parent:b.parent=bones[parent]
    b.use_deform=name!='root';bones[name]=b;return b
bone('root',(0,0,0),(0,0,.15))
bone('pelvis',(0,0,.875),(0,0,.975),'root')
bone('spine',(0,0,.975),(0,0,1.15),'pelvis')
bone('chest',(0,0,1.15),(0,0,1.38),'spine')
bone('neck',(0,.003,1.38),(0,.003,1.47),'chest')
bone('head',(0,.003,1.47),(0,.006,1.688),'neck')
for s,lr in ((1,'L'),(-1,'R')):
    bone('clavicle_'+lr,(0,.003,1.35),(s*.188,.004,1.339),'chest')
    bone('upper_arm_'+lr,(s*.188,.004,1.339),(s*.253,-.006,1.181),'clavicle_'+lr)
    bone('forearm_'+lr,(s*.253,-.006,1.181),(s*.295,-.026,.967),'upper_arm_'+lr)
    bone('hand_'+lr,(s*.295,-.026,.967),(s*.300,-.038,.854),'forearm_'+lr)
    bone('thigh_'+lr,(s*.094,0,.875),(s*.105,-.020,.463),'pelvis')
    bone('shin_'+lr,(s*.105,-.020,.463),(s*.094,0,.086),'thigh_'+lr)
    bone('foot_'+lr,(s*.094,0,.086),(s*.094,-.095,.034),'shin_'+lr)
    bone('toe_'+lr,(s*.094,-.095,.034),(s*.094,-.18,.031),'foot_'+lr)
bpy.ops.object.mode_set(mode='OBJECT')
# One skinned mesh with material-separated surfaces; no automatic heat-weight guess.
mesh=bpy.data.meshes.new('Hangeol_Original_Skin')
mesh.from_pydata(verts,[],faces);mesh.update()
ob=bpy.data.objects.new('Hangeol_Clothed',mesh);scene.collection.objects.link(ob)
for m in materials:mesh.materials.append(m)
for p,mat in zip(mesh.polygons,face_mats):p.material_index=mat;p.use_smooth=True
for b in arm.bones:
    if b.use_deform:ob.vertex_groups.new(name=b.name)
for i,ws in enumerate(weights):
    for name,w in ws.items():ob.vertex_groups[name].add([i],w,'REPLACE')
mod=ob.modifiers.new('Hangeol_Skin','ARMATURE');mod.object=rig
ob.parent=rig
# Normalize winding and smooth normals once in authoring tool.
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
bpy.context.view_layer.objects.active=rig
for p in rig.pose.bones:p.rotation_mode='QUATERNION'

# Rotations solved against fixed armature-space targets. In-place cycle has fixed
# ground height during stance, with toe clearance during swing; root motion is
# deliberately absent so the game can move the controller independently.
def update():bpy.context.view_layer.update()
def reset_pose():
    for p in rig.pose.bones:p.location=(0,0,0);p.rotation_quaternion=Quaternion();p.scale=(1,1,1)
    update()
def world_rotation(name,q):
    p=rig.pose.bones[name]
    p.rotation_quaternion=Quaternion();update()
    base=p.matrix.to_quaternion()
    p.rotation_quaternion=base.inverted()@q
    update()
def point_bone(name,target):
    p=rig.pose.bones[name];p.rotation_quaternion=Quaternion();update()
    old=(p.tail-p.head).normalized();desired=(Vector(target)-p.head).normalized()
    q=old.rotation_difference(desired)@p.matrix.to_quaternion()
    world_rotation(name,q)
def rotate_axis(name,axis,angle):
    p=rig.pose.bones[name];p.rotation_quaternion=Quaternion();update()
    world_rotation(name,Quaternion(Vector(axis),angle)@p.matrix.to_quaternion())
def position_pelvis(d):
    p=rig.pose.bones['pelvis'];p.location=p.bone.matrix_local.to_3x3().inverted()@Vector(d);update()
def target_leg(lr,ankle,foot_pitch=0):
    thigh=rig.pose.bones['thigh_'+lr]; hip=thigh.head.copy();ankle=Vector(ankle)
    a=arm.bones['thigh_'+lr].length;b=arm.bones['shin_'+lr].length
    v=ankle-hip;dist=max(.05,min(a+b-.0001,v.length));dir=v.normalized()
    bend=Vector((0,-1,0));bend=(bend-dir*bend.dot(dir)).normalized()
    base=(a*a-b*b+dist*dist)/(2*dist);height=sqrt(max(0,a*a-base*base))
    knee=hip+dir*base+bend*height
    point_bone('thigh_'+lr,knee);point_bone('shin_'+lr,ankle)
    rest=arm.bones['foot_'+lr].matrix_local.to_quaternion()
    world_rotation('foot_'+lr,Quaternion(Vector((1,0,0)),foot_pitch)@rest)
    world_rotation('toe_'+lr,Quaternion(Vector((1,0,0)),foot_pitch*.5)@arm.bones['toe_'+lr].matrix_local.to_quaternion())
def record(frame):
    for p in rig.pose.bones:
        p.keyframe_insert('rotation_quaternion',frame=frame,group=p.name)
        if p.name=='pelvis':p.keyframe_insert('location',frame=frame,group=p.name)
def animation(name,num,pose):
    rig.animation_data_create();a=bpy.data.actions.new(name);rig.animation_data.action=a
    for i in range(num+1):
        reset_pose();pose(i/num);record(i+1)
    # sampled interpolations, continuous loop (quaternion signs standardized).
    for f in a.fcurves:
        for k in f.keyframe_points:k.interpolation='LINEAR'
    return a
def idle(t):
    b=sin(2*pi*t);position_pelvis((.004*b,0,-.002+.002*cos(2*pi*t)))
    for s,lr in ((1,'L'),(-1,'R')):
        target_leg(lr,(s*.094,0,.086))
        rotate_axis('upper_arm_'+lr,(0,1,0),s*(.010+.012*b))
    rotate_axis('chest',(1,0,0),.012*b)
    rotate_axis('head',(0,0,1),.025*sin(2*pi*t+.5))
def walk(t):
    # The travel controller moves 1.20 metres per cycle; a non-slipping
    # 60% stance traverses 0.72m in place. Swing returns smoothly.
    stance=.60;half=.36;ground=.086
    targets={}
    for side,lr in ((1,'L'),(-1,'R')):
        u=(t+(0 if lr=='L' else .5))%1
        if u<=stance:
            y=-half+2*half*u/stance;lift=0;pitch=0
        else:
            v=(u-stance)/(1-stance)
            y=half-2*half*smooth(v);lift=.105*sin(pi*v)**1.35;pitch=.14*sin(2*pi*v)
        targets[lr]=(side*.094,y,ground+lift,pitch)
    # Adapt pelvis height to the furthest ankle instead of stretching the
    # skeleton at heel strike. A small margin preserves a bent knee.
    lateral=.014*cos(2*pi*t)
    low=-.052+.015*sin(2*pi*t)**2
    for lr,(x,y,z,pitch) in targets.items():
        reach=arm.bones['thigh_'+lr].length+arm.bones['shin_'+lr].length-.004
        low=min(low,z+sqrt(max(.0,reach*reach-y*y-lateral*lateral))-.875)
    position_pelvis((lateral,0,low))
    for lr,(x,y,z,pitch) in targets.items():
        target_leg(lr,(x,y,z),pitch)
    # Synchronized opposite arms, subtle counterrotation; held hand cloth deformation.
    rotate_axis('chest',(0,0,1),.045*sin(2*pi*t))
    for s,lr in ((1,'L'),(-1,'R')):
        rotate_axis('upper_arm_'+lr,(1,0,0),s*.31*cos(2*pi*t))
        rotate_axis('forearm_'+lr,(1,0,0),.11+.07*s*sin(2*pi*t))
    rotate_axis('head',(0,0,1),-.035*sin(2*pi*t))

idle_action=animation('Idle_Breathe',60,idle)
walk_action=animation('Walk_InPlace_Grounded',28,walk)
# glTF exporter exports two NLA tracks in a single file. Their ranges are local.
rig.animation_data.action=None
for a,end in ((idle_action,61),(walk_action,29)):
    tr=rig.animation_data.nla_tracks.new();tr.name=a.name
    st=tr.strips.new(a.name,1,a);st.action_frame_start=1;st.action_frame_end=end
    tr.mute=True
scene.frame_start=1;scene.frame_end=61
reset_pose();scene.frame_set(1);update()
# Validate author geometry before exporter: weights sum and continuous skinned shape.
assert len(weights)==len(verts)
assert all(abs(sum(w.values())-1)<1e-5 for w in weights)
assert len(arm.bones)==22
rig['asset_name']='Hangeol original clothed rig v1'
rig['units']='metre';rig['forward_blender']='-Y';rig['cycles']='Idle_Breathe; Walk_InPlace_Grounded'
def export_runtime(path):
    """WCR1: indexed, quantized rest mesh with 25 affine joint palettes."""
    joints=list(arm.bones); joint_ids={b.name:i for i,b in enumerate(joints)}
    # Blender (X, Y, Z) -> travel (-X, Z, Y), right handed and -Z forward.
    # Add 9mm so the authored flat shoe sole is at travel Y=0.020m.
    basis=Matrix(((-1,0,0,0),(0,0,1,.009),(0,1,0,0),(0,0,0,1)))
    inv=basis.inverted()
    sun=Vector((-.66,.75,.23)).normalized()
    def rgb(x):
        return max(0,min(1,12.92*x if x<.0031308 else 1.055*x**(1/2.4)-.055))
    records=[];indices=[];index_map={}
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        mi=tri.material_index
        mat=4 if mi<=TROUSER_FOLD or mi==SHOES else 1 if BAG<=mi<=BAG_EDGE else 8
        for li,vi in zip(tri.loops,tri.vertices):
            n=(basis.to_3x3()@mesh.corner_normals[li].vector).normalized()
            nq=tuple(round(v*127) for v in n)
            # Material splits and custom corner normals must be retained.
            k=(vi,mi,nq)
            i=index_map.get(k)
            if i is None:
                i=len(records);index_map[k]=i
                p=basis@mesh.vertices[vi].co
                pq=tuple(round(v*1000) for v in p)
                shaded=.62+.38*max(0,n.dot(sun))
                c=tuple(round(rgb(v)*shaded*255) for v in materials[mi].diffuse_color[:3])
                ws=sorted(weights[vi].items(),key=lambda kv:-kv[1])[:4]
                denom=sum(w for _,w in ws)
                wraw=[w/denom*255 for _,w in ws]
                wq=[int(w) for w in wraw]
                for wi in sorted(range(len(ws)),key=lambda j:-(wraw[j]-wq[j]))[:255-sum(wq)]:wq[wi]+=1
                ids=[joint_ids[name] for name,_ in ws]
                ids += [0]*(4-len(ids));wq += [0]*(4-len(wq))
                assert sum(wq)==255
                records.append(struct.pack('<3h3b3BB4B4B3x',*pq,*nq,*c,mat,*ids,*wq))
            indices.append(i)
    assert len(records)<65536 and len(indices)%3==0
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open('wb') as f:
        f.write(struct.pack('<4sIII',b'WCR1',len(records),len(indices),24))
        for v in records:f.write(v)
        f.write(struct.pack('<%dH'%len(indices),*indices))
        f.write(struct.pack('<I',len(joints)))
        for fn,t in [(idle,0.0)]+[(walk,i/24) for i in range(24)]:
            reset_pose();fn(t)
            for b in joints:
                m=basis@rig.pose.bones[b.name].matrix@b.matrix_local.inverted()@inv
                f.write(struct.pack('<12f',*(m[r][c] for r in range(3) for c in range(4))))
    reset_pose()
    print('HANGEOL_RUNTIME',path,len(records),len(indices)//3,len(joints),path.stat().st_size)

if opts.runtime:export_runtime(opts.runtime)
opts.out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
# Export all actions through Blender's action mode, including only this armature.
bpy.ops.export_scene.gltf(filepath=str(opts.out),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_step=1,export_skins=True,export_yup=True,export_lights=False,export_cameras=False,export_apply=False)
print('HANGEOL_EXPORT',opts.out, 'vertices',len(verts),'faces',len(faces),'joints',len(arm.bones),'actions',[a.name for a in (idle_action,walk_action)])
if opts.blend:bpy.ops.wm.save_as_mainfile(filepath=str(opts.blend))

if opts.preview:
    # Preview only; cameras and lighting are never included in the game asset.
    for tr in rig.animation_data.nla_tracks:tr.mute=True
    rig.animation_data.action=idle_action;scene.frame_set(16)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.01));plane=bpy.context.object;plane.data.materials.append(material('Preview warm gray',(.20,.17,.14),.9))
    def area(name,loc,power,color,size,target):
        d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size
        o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    area('Soft warm key',(-2.6,-3,4),450,(1,.76,.57),3,(0,0,.95))
    area('Cool fill',(2,-1,2),220,(.64,.77,1),2,(0,0,.95))
    area('Golden rim',(1.1,2.2,3.0),470,(1,.70,.40),2,(0,0,1.1))
    scene.world=bpy.data.worlds.new('Preview world');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.16,.16,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.33
    d=bpy.data.cameras.new('PreviewCamera');cam=bpy.data.objects.new('PreviewCamera',d);scene.collection.objects.link(cam);cam.location=(2.55,-4.5,1.95);cam.rotation_euler=(Vector((0,0,.86))-cam.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=2.0;scene.camera=cam
    scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
    scene.render.resolution_x=660;scene.render.resolution_y=900;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.filepath=str(opts.preview)
    scene.view_settings.view_transform='AgX'
    bpy.ops.render.render(write_still=True)
