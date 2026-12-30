"""QA of the actual exported GLB and compact WCR1 travel mesh.

Run: python validate_hangeol.py --glb hangeol-v1.glb --runtime /path/hangeol.wcr
Requires Python 3 and NumPy. This checks export data independently of Blender.
"""
from __future__ import annotations
import argparse
import json
import struct
from pathlib import Path
import numpy as np


def validate_glb(path):
    raw = path.read_bytes()
    magic, version, size = struct.unpack_from("<4sII", raw)
    assert (magic, version, size) == (b"glTF", 2, len(raw))
    chunks = {}
    pos = 12
    while pos < size:
        n, typ = struct.unpack_from("<I4s", raw, pos)
        chunks[typ] = raw[pos + 8:pos + 8 + n]
        pos += 8 + n
    doc = json.loads(chunks[b"JSON"])
    blob = chunks[b"BIN\0"]
    dtypes = {5120:"i1",5121:"u1",5122:"<i2",5123:"<u2",5125:"<u4",5126:"<f4"}
    widths = {"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4,"MAT4":16}

    def read(i):
        a = doc["accessors"][i]; v = doc["bufferViews"][a["bufferView"]]
        dt = np.dtype(dtypes[a["componentType"]]); w = widths[a["type"]]
        offset = v.get("byteOffset",0)+a.get("byteOffset",0)
        stride = v.get("byteStride",dt.itemsize*w)
        arr = np.ndarray((a["count"],w),dtype=dt,buffer=blob,offset=offset,strides=(stride,dt.itemsize))
        return arr.astype(float)/(np.iinfo(dt).max if a.get("normalized") and dt.kind in "ui" else 1)
    assert len(doc["skins"]) == 1
    skin = doc["skins"][0]; n_joint = len(skin["joints"])
    assert n_joint == 22 and len(set(skin["joints"])) == n_joint
    bind = read(skin["inverseBindMatrices"])
    assert bind.shape == (n_joint,16) and np.isfinite(bind).all()
    assert abs(np.linalg.det(bind.reshape((-1,4,4)))).min() > .01
    skin_nodes = [n for n in doc["nodes"] if n.get("skin")==0 and "mesh" in n]
    assert len(skin_nodes)==1
    primitives=doc["meshes"][skin_nodes[0]["mesh"]]["primitives"]
    nv=nt=0
    for p in primitives:
        a=p["attributes"]
        xyz=read(a["POSITION"]); norm=read(a["NORMAL"]); j=read(a["JOINTS_0"]); wt=read(a["WEIGHTS_0"])
        ix=read(p["indices"]).astype(int)
        assert xyz.shape[1]==3 and np.isfinite(xyz).all()
        assert len(j)==len(wt)==len(xyz)==len(norm)
        assert j.min()>=0 and j.max()<n_joint and wt.min()>=0 and wt.max()<=1
        assert np.max(abs(wt.sum(1)-1))<1e-4
        assert np.max(abs(np.linalg.norm(norm,axis=1)-1))<1e-4
        assert ix.min()>=0 and ix.max()<len(xyz) and ix.size%3==0
        nv+=len(xyz);nt+=ix.size//3
    clips={}
    for clip in doc["animations"]:
        assert len(clip["channels"])>=20
        duration=0
        for channel in clip["channels"]:
            s=clip["samplers"][channel["sampler"]]; t=read(s["input"]).ravel(); value=read(s["output"])
            assert np.isfinite(t).all() and np.isfinite(value).all() and len(value)==len(t)
            assert (np.diff(t)>0).all()
            duration=max(duration,float(t[-1]-t[0]))
            target=channel["target"]["path"]
            if target=="rotation":
                assert np.max(abs(np.linalg.norm(value,axis=1)-1))<1e-4
                assert abs(np.dot(value[0],value[-1]))>.999
            elif target=="translation":
                assert np.max(abs(value[0]-value[-1]))<.002
        clips[clip["name"]]=round(duration,3)
    assert {"Idle_Breathe","Walk_InPlace_Grounded"} <= set(clips)
    return {"bytes":size,"joints":n_joint,"vertices":nv,"triangles":nt,"primitives":len(primitives),"animation_seconds":clips}


def validate_runtime(path):
    raw=path.read_bytes()
    magic,nv,ni,nf=struct.unpack_from("<4sIII",raw)
    assert magic==b"WCR1" and nv<65536 and ni%3==0 and nf==24
    dtype=np.dtype({"names":["p","n","c","m","j","w","pad"],
                    "formats":[("<i2",3),("i1",3),("u1",3),"u1",("u1",4),("u1",4),("u1",3)],
                    "offsets":[0,6,9,12,13,17,21],"itemsize":24})
    v=np.frombuffer(raw,dtype=dtype,count=nv,offset=16)
    indices=np.frombuffer(raw,dtype="<u2",count=ni,offset=16+24*nv)
    joint_offset=16+24*nv+2*ni
    nj=struct.unpack_from("<I",raw,joint_offset)[0]
    assert nj==22 and len(raw)==joint_offset+4+(nf+1)*nj*12*4
    assert v["w"].sum(1).min()==v["w"].sum(1).max()==255
    assert v["j"].max()<nj and indices.max()<nv and not v["pad"].any()
    assert set(v["m"])<={1,4,8} and np.max(abs(np.linalg.norm(v["n"]/127,axis=1)-1))<.012
    matrices=np.frombuffer(raw,dtype="<f4",offset=joint_offset+4).reshape(nf+1,nj,3,4)
    assert np.isfinite(matrices).all()
    assert np.max(abs(np.linalg.det(matrices[:,:,:,:3])-1))<.001
    xyzw=np.concatenate([v["p"]/1000,np.ones((nv,1))],axis=1)
    posed=np.array([np.einsum("vkij,vj,vk->vi",m[v["j"]],xyzw,v["w"]/255) for m in matrices])
    assert np.isfinite(posed).all()
    min_y=float(posed[:,:,1].min())
    assert .018<min_y<.022 # no floor penetration under quantization
    assert .04<np.sqrt(np.mean((posed[1:]-posed[0])**2))<.2 # actually deforms
    stance_errors=[]
    for side,phase_offset in [(-1,0),(1,.5)]:
        # Sole geometry, not the foot joint. The foot slides back by exactly the
        # distance moved forward by the character controller in a 1.20m cycle.
        sole=(v["p"][:,0]*side>30)&(v["p"][:,1]<=22)
        assert sole.sum()>20
        sole_pose=posed[1:,sole]
        for i in range(nf):
            u=(i/nf+phase_offset)%1
            if u<=.60:
                assert abs(float(sole_pose[i,:,1].min())-.02)<.002
            nxt=(i+1)%nf
            u_next=(nxt/nf+phase_offset)%1
            if u<=.60 and u_next<=.60 and u_next>u:
                delta=np.median(sole_pose[nxt,:,2]-sole_pose[i,:,2])
                stance_errors.append(abs(float(delta)-1.2/nf))
        assert sole_pose[:,:,1].max()>.11
    assert max(stance_errors)<.0015
    wrap_step=float(np.linalg.norm(posed[-1]-posed[1],axis=1).max())
    assert wrap_step<.13
    return {"bytes":len(raw),"joints":nj,"indexed_vertices":nv,"triangles":ni//3,"walk_keyposes":nf,
            "idle_keyposes":1,"rest_height_m":round(float(v["p"][:,1].max()/1000),3),
            "minimum_sole_y_m":round(min_y,6),"max_stance_step_error_mm":round(max(stance_errors)*1000,4),
            "loop_wrap_max_vertex_step_m":round(wrap_step,4)}


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--glb",type=Path,required=True)
    parser.add_argument("--runtime",type=Path,required=True)
    args=parser.parse_args()
    print(json.dumps({"glb":validate_glb(args.glb),"runtime":validate_runtime(args.runtime)},indent=2))
