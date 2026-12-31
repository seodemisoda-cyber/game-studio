import base64
import copy
import hashlib
import importlib.util
import json
import math
import struct
import tempfile
import unittest
import zipfile
from pathlib import Path

from infra.asset_pipeline import check_clip, check_gltf, fresh_review, inspect_file, make_package, pack
from infra.source_archive import build_source_archive
from infra.studio_contracts import StudioError, load_record
from infra.studio_state import Studio

ROOT = Path(__file__).resolve().parents[2]
RIGGING = ROOT / "studios/model-rigging"


def script(name):
    spec = importlib.util.spec_from_file_location(name, RIGGING / (name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class StudioIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.studio = Studio.read(ROOT)

    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.temp = Path(temporary.name)

    def test_catalog_and_educational_release_status(self):
        game = self.studio.games["wolnam-dream"]
        self.assertEqual(game["entry"], "cinematic/index.html")
        self.assertIn("wolnam-cinematic", game["asset_packages"])
        assets = self.studio.packages["wolnam-cinematic"]["assets"]
        self.assertEqual(len(assets), 77)
        self.assertIn("hero-adult-v15", {asset["id"] for asset in assets})
        self.assertIn("crisis-letter-v18", {asset["id"] for asset in assets})
        self.assertTrue({"sd-hero-v19", "sd-cast-v19", "sd-idle-v19"}.issubset({asset["id"] for asset in assets}))
        self.assertEqual({a["id"] for a in assets if a["kind"] == "animation"}, {"motion-storm", "motion-liberation", "motion-gesture", "motion-minu", "motion-minu-relieved", "motion-minu-hurt"})
        self.assertIn("hangeol-rig", {asset["id"] for asset in assets})
        self.assertTrue((ROOT / game["path"] / "investigation/index.html").is_file())
        self.assertIn('href="games/wolnam-dream/investigation/index.html"', (ROOT / "index.html").read_text())
        self.assertIn("wolnam-walk", self.studio.clips)
        self.assertTrue(any("rights" in reason for reason in self.studio.release_issues(game["id"])))

    def test_real_runtime_pack_and_clip(self):
        package = self.studio.packages["wolnam-runtime"]
        first = pack(ROOT, package, self.studio.sources, self.studio.clips.values(),
                     "internal-review", self.temp / "first.zip")
        second = pack(ROOT, package, self.studio.sources, self.studio.clips.values(),
                      "internal-review", self.temp / "second.zip")
        self.assertEqual(first.read_bytes(), second.read_bytes())
        with zipfile.ZipFile(first) as archive:
            receipt = json.loads(archive.read("package.json"))
            clip = json.loads(archive.read(receipt["clips"][0]))
            self.assertEqual(clip["asset"], "player-atlas")
            for asset in receipt["assets"]:
                self.assertEqual(hashlib.sha256(archive.read(asset["path"])).hexdigest(), asset["sha256"])
            self.assertFalse(any("masters/" in n for n in archive.namelist()))
        invalid = copy.deepcopy(clip)
        invalid["frames"][0]["x"] = 2000
        with self.assertRaisesRegex(StudioError, "outside"):
            check_clip(invalid, self.studio.packages, "clip")

    def test_rebuild_and_measure_two_joint_rig(self):
        path = ROOT / self.studio.packages["pipeline-calibration"]["mount"] / "signal-vane.gltf"
        doc = script("build_calibration").build()
        self.assertEqual(path.read_text(), json.dumps(doc, indent=2, ensure_ascii=False) + "\n")
        blob = base64.b64decode(doc["buffers"][0]["uri"].split(",", 1)[1])

        def values(accessor_index, fmt):
            accessor = doc["accessors"][accessor_index]
            view = doc["bufferViews"][accessor["bufferView"]]
            offset = view["byteOffset"]
            return list(struct.iter_unpack("<" + fmt, blob[offset:offset + view["byteLength"]]))

        skin = doc["skins"][0]
        self.assertEqual([doc["nodes"][i]["name"] for i in skin["joints"]], ["Base", "Hinge"])
        inverse = values(skin["inverseBindMatrices"], "16f")
        self.assertEqual(inverse[1][13], -doc["nodes"][1]["translation"][1])
        primitive = doc["meshes"][0]["primitives"][0]
        positions = values(primitive["attributes"]["POSITION"], "3f")
        weights = values(primitive["attributes"]["WEIGHTS_0"], "4f")
        self.assertEqual(len(positions), 6)
        self.assertEqual(len(values(primitive["indices"], "H")) // 3, 4)
        self.assertTrue(all(sum(row) == 1 for row in weights))
        sampler = doc["animations"][0]["samplers"][0]
        self.assertEqual(values(sampler["input"], "f"), [(0,), (0.5,), (1,)])
        rotations = values(sampler["output"], "4f")
        self.assertEqual(rotations[0], rotations[-1])
        self.assertAlmostEqual(math.degrees(2 * math.atan2(rotations[1][2], rotations[1][3])), 38, places=4)

    def test_intake_sidecars_and_release_evidence(self):
        source = self.temp / "export"
        (source / "geometry").mkdir(parents=True)
        (source / "data").mkdir()
        payload = source / "data/object.bin"
        payload.write_bytes(b"1234")
        mesh = source / "geometry/object.gltf"
        mesh.write_text(json.dumps({"asset": {"version": "2.0"},
                                    "buffers": [{"uri": "../data/object.bin", "byteLength": 4}]}))
        root = self.temp / "repo"
        path = make_package(root, "prop", [source], "local test original", "test creator",
                            "private review", "1.2.0", None)
        package = load_record(path, "asset-package")
        self.assertEqual({a["path"] for a in package["assets"]}, {"geometry/object.gltf", "data/object.bin"})
        with self.assertRaisesRegex(StudioError, "clearance"):
            pack(root, package, {}, [], "release", self.temp / "blocked.zip")
        self.assertFalse((self.temp / "blocked.zip").exists())
        (root / "review.txt").write_text("Internal automated fixture for the release path.\n")
        for asset in package["assets"]:
            asset["rights"].update(status="cleared", uses=["distribution", "commercial"],
                                   evidence="review.txt", reviewer="test fixture", reviewed_on="2020-01-01")
        pack(root, package, {}, [], "release", self.temp / "ok.zip")
        raw = root / package["mount"] / "data/object.bin"
        raw.write_bytes(b"4321")
        with self.assertRaisesRegex(StudioError, "changed"):
            pack(root, package, {}, [], "release", self.temp / "damaged.zip")
        self.assertFalse((self.temp / "damaged.zip").exists())
        payload.unlink()
        with self.assertRaisesRegex(StudioError, "missing file"):
            make_package(root, "broken", [source], "test", "test", "test", "1.0.0", None)
        self.assertFalse((path.parent.parent / "broken").exists())

    def test_glb_binary_padding_and_missing_payload(self):
        file = self.temp / "object.glb"
        metadata = json.dumps({"asset": {"version": "2.0"}, "buffers": [{"byteLength": 3}]}).encode()
        metadata += b" " * (-len(metadata) % 4)
        first = struct.pack("<I4s", len(metadata), b"JSON") + metadata
        second = struct.pack("<I4s", 4, b"BIN\0") + b"abc\0"
        for chunks, valid in ((first + second, True), (first, False)):
            file.write_bytes(struct.pack("<4sII", b"glTF", 2, 12 + len(chunks)) + chunks)
            if valid:
                check_gltf(file, self.temp, {file.name})
            else:
                with self.assertRaisesRegex(StudioError, "BIN"):
                    check_gltf(file, self.temp, {file.name})

    def test_private_archive_from_earlier_pack_and_digest_mismatch(self):
        game = {"id": "demo", "path": "games/demo", "asset_packages": []}
        data = b"private production original"
        name = "assets/art/masters/design.txt"
        source = {"id": "master", "archive_path": "games/demo/" + name, "sha256": hashlib.sha256(data).hexdigest(),
                  "bytes": len(data), "rights": fresh_review("test")}
        studio = Studio(self.temp, {"master": source}, {}, {}, {}, {"demo": game}, {})
        earlier = self.temp / "masters.zip"
        with zipfile.ZipFile(earlier, "w") as archive:
            archive.writestr(name, data)
        output = build_source_archive(studio, "demo", self.temp / "all.zip", [], earlier)
        with zipfile.ZipFile(output) as archive:
            self.assertEqual(archive.read(source["archive_path"]), data)
            self.assertEqual(json.loads(archive.read("ARCHIVE.json"))["files"][0]["sha256"], source["sha256"])
        saved = output.read_bytes()
        wrong = self.temp / "wrong.txt"
        wrong.write_text("other")
        with self.assertRaisesRegex(StudioError, "checksum"):
            build_source_archive(studio, "demo", output, ["master=" + str(wrong)], earlier)
        self.assertEqual(output.read_bytes(), saved)
        with self.assertRaisesRegex(StudioError, "master"):
            build_source_archive(studio, "demo", self.temp / "missing.zip", [])

    def test_local_npz_probe_with_synthetic_arrays(self):
        probe = script("inspect_smplx")
        path = self.temp / "fixture.npz"
        shapes = {"v_template": (3, 3), "f": (1, 3), "weights": (3, 2), "kintree_table": (2, 2),
                  "shapedirs": (3, 3, 1), "posedirs": (3, 3, 9)}
        def write_fixture():
            with zipfile.ZipFile(path, "w") as archive:
                for name, shape in shapes.items():
                    dtype = "<i4" if name in ("f", "kintree_table") else "<f4"
                    header = repr({"descr": dtype, "fortran_order": False, "shape": shape}).encode()
                    header += b" " * (-(11 + len(header)) % 64) + b"\n"
                    archive.writestr(name + ".npy", b"\x93NUMPY\x01\x00" + struct.pack("<H", len(header))
                                     + header + bytes(4 * math.prod(shape)))
        write_fixture()
        report = probe.inspect_model(path)
        self.assertEqual((report["vertices"], report["skin_joint_columns"]), (3, 2))
        self.assertEqual(report["sha256"], inspect_file(path)["sha256"])
        shapes["weights"] = (4, 2)
        write_fixture()
        with self.assertRaisesRegex(ValueError, "inconsistent"):
            probe.inspect_model(path)


if __name__ == "__main__":
    unittest.main()
