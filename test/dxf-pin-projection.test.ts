/**
 * The DXF pins that moved with card RM4.3f moved by its one byte-level change and nothing else: the
 * reserved blocks' BLOCK and ENDBLK went from layer `A-WALL-EXTR` to the format's own layer `0`.
 * With that undone (`test/helpers/dxf-projection.ts`) today's files hash to the digests pinned before
 * it. The undo itself is held: with no edit it gives the file back byte for byte, it touches exactly
 * the four reserved records, and a file with any further change does not reproduce the old digest.
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { compile, describe as describePlan, lint, renderAscii, toDxf } from "../src/index.js";
import { clearResolveCache, evaluationSteps, resolveAll } from "../src/ir.js";
import { link } from "../src/import.js";
import { parse } from "../src/parser.js";
import { BUILTIN_REGISTRY } from "../src/registry.js";
import { NULL_WORLD } from "../src/world.js";
import { AREA_BASIS_NOTE, type Scene } from "../src/scene.js";
import { renderSvg } from "../src/backends/svg.js";
import { fmtTenthsOf2dp } from "../src/num-format.js";
import { SHEET_WORDS } from "../src/sheet-text.js";
import { type ArcOpeningsLawApi, arcOpeningsLawDigest } from "./helpers/arc-openings-law.js";
import { sha256 } from "./helpers/digest.js";
import { UNDO_RESERVED_BLOCKS_ON_LAYER_0, undoDxf, withoutAreaBasis } from "./helpers/dxf-projection.js";
import { STRAIGHT_ROWS } from "./tables/arc-openings-plans.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OLD_NOTE = "Unmarked room areas follow room outlines";

/** Undo just the default net stamps and the sheet note on these single-storey English fixtures.
 * Annotated room ids identify stamps independently of room names and of coincident numbers.
 * Serialize the restored scene so the hatch knock-outs and CAD text placement are checked too. */
const beforeNetLabels: typeof compile = (src, opts) => {
  const out = compile(src, opts);
  const scene = out.scene!;
  const annotated = compile(src, { ...opts, annotate: true }).scene!;
  const rooms = new Map(describePlan(src).rooms.map((r) => [r.id, r]));
  expect(scene[AREA_BASIS_NOTE]).toBe(SHEET_WORDS.area_basis);
  const nodes = scene.nodes.map((n, i) => {
    const owner = annotated.nodes[i]!;
    const room = owner.elementKind === "room" && owner.elementId ? rooms.get(owner.elementId) : undefined;
    if (!room || n.prim.t !== "text" || !/^\d+\.\d m²$/.test(n.prim.value)) return n;
    expect(n.prim.value).toBe(`${fmtTenthsOf2dp(room.net_area_m2!)} m²`);
    return { ...n, prim: { ...n.prim, value: `${room.area_m2.toFixed(1)} m²` } };
  });
  const prior: Scene = Object.create(Object.getPrototypeOf(scene), Object.getOwnPropertyDescriptors(scene));
  prior.nodes = nodes;
  delete prior[AREA_BASIS_NOTE];
  const svg = renderSvg(prior, opts);
  prior[AREA_BASIS_NOTE] = OLD_NOTE;
  return { ...out, svg, scene: prior };
};

/** Restore the DXF from before RM9.45 and RM4.3f to check the older pins. */
function undone(dxf: string): string {
  // The rebuild from records gives this very file back, so the hash below compares only the undo.
  expect(undoDxf(dxf, []).text).toBe(dxf);
  return undoDxf(withoutAreaBasis(dxf, OLD_NOTE), UNDO_RESERVED_BLOCKS_ON_LAYER_0).text;
}

/** The digests pinned before RM4.3f, in `test/wall-status-drawing.test.ts`, `test/room-arc-edges.test.ts`
 *  and `test/arc-openings.test.ts`. */
const BEFORE = {
  // RM9.299: fridge redrawn (was 6270602d)
  remodelDxf: "82e6456e7f7a1288292a9f3e6ba8b29cc736df7aeff6befbbc698e99b2700e00", // a wall end stops flush, or is cut to the wall it meets (was 54b2ca5e)
  // RM9.299: fridge redrawn (was 4cc31ae7)
  remodelDxfFlat: "bc307897d1e1c32e6eb17851a1f98436f023c048999264219f731b63f9e37e56", // a wall end stops flush, or is cut to the wall it meets (was 2782a3f3)
  // RM9.299: fridge redrawn (was 90e952c9)
  bayDxf: "4038ac3c915d69208c87baa19de8dc01fda2ac9e2bf0503318c669244fc854c9",
  arc: [
    "416e2ecf921e1416b024260882b9160fffa2bc0a058e563de65d153b0db3f2b9",
    "464d18af59a01dbfce9c4cbce55fb5406d1f2ba3f3e41056664192eacac44ce0",
    "d28a2228527b3de71a4e444f6ed1284a8ad7b7f1520caa86aca550f3056764a4",
    "bf0c0532b3ca6519cadb74ca3451f40853d13c894a0adde99d52ca491097f569",
  ],
};

const arcApi = (dxf: (s: Scene) => string): ArcOpeningsLawApi => ({
  compile: beforeNetLabels,
  describe: describePlan,
  lint,
  stepsOf(src) {
    clearResolveCache();
    const { plan: ast } = parse(src, BUILTIN_REGISTRY);
    if (!ast) return 0;
    return evaluationSteps(resolveAll(link(ast, NULL_WORLD, BUILTIN_REGISTRY).plan, BUILTIN_REGISTRY, NULL_WORLD));
  },
  toDxf: dxf,
  renderAscii,
});

const remodel = (): Scene =>
  beforeNetLabels(readFileSync(join(ROOT, "examples/remodel.arch"), "utf8"), { noCache: true }).scene!;

describe("RM9.45: one DXF area-basis note per stamped sheet", () => {
  it("restoring outline stamps and the previous sheet note recovers all seven preceding pins", () => {
    const scene = remodel();
    const bay = beforeNetLabels(readFileSync(join(ROOT, "test/floor-unassigned/bay-bungalow-arc-living.arch"), "utf8"))
      .scene!;
    expect([scene, { ...scene }, bay].map((s) => sha256(toDxf(s)))).toEqual([
      // RM9.299: fridge redrawn (was 9916cc73)
      "25787875055536bee0f62ba4caa4809d2b909ba15db9642169511b929b3e0e06", // a wall end stops flush, or is cut to the wall it meets (was 8fb61ada)
      // RM9.299: fridge redrawn (was 694adcf0)
      "add5b1466fd1b7e2cd15bda05955b3659d9a95b96d74bfc929936ddfd248c94e", // a wall end stops flush, or is cut to the wall it meets (was d1255672)
      // RM9.299: fridge redrawn (was 34709126)
      "9e3a9e8401a9ade289d3eff2624a0421ac4c84356f9e11c4e57b16eb44d5c89d",
    ]);
    expect(STRAIGHT_ROWS.map(({ src }) => arcOpeningsLawDigest(arcApi(toDxf), src))).toEqual([
      "2738c0e8609ef05f3645aa5bbd1cda892b34a683ec9e47a1d1787e088ff15373",
      "a20604d7e38320c2ef54697cc82d9cdd2feab6ba87e17188550f771e0b5142fd",
      "6d7adf504129f0475cb76f75159e5ca3f295694614024e1eb4c80ac49031819e",
      "3d5461ede0645e95c96ae23d23e731051cae3b88e0dd6567f479f04d943e7c20",
    ]);
  });

  it("restoring only the English TEXT value recovers all seven round-one pins", () => {
    const original = (scene: Scene) =>
      toDxf(scene).replace(
        "\n1\nUnmarked room areas follow room outlines\n",
        "\n1\nUnmarked room areas use centreline basis\n",
      );
    const scene = remodel();
    const bay = beforeNetLabels(readFileSync(join(ROOT, "test/floor-unassigned/bay-bungalow-arc-living.arch"), "utf8"))
      .scene!;
    // RM9.299: fridge redrawn (was 9080d0f6)
    expect(sha256(original(scene))).toBe("e63d7cee1a82123f881c0fa4b40cd061bad80fe0f5ddb4b8e4e4c4e5d2853136"); // a wall end stops flush, or is cut to the wall it meets (was 5497c894)
    // RM9.299: fridge redrawn (was eef4badc)
    expect(sha256(original({ ...scene }))).toBe("95fa95dbcb34ecb46624ec7b7365ecce9f21ac0add6e68e5357a481e73d2adba"); // a wall end stops flush, or is cut to the wall it meets (was 3c2a8cb2)
    // RM9.299: fridge redrawn (was dc5e751f)
    expect(sha256(original(bay))).toBe("1a6936e0569d473d8ee59716b21fe5f88c99eded49b49e1a28cc7bd9f41934ec");
    const api = arcApi(original);
    expect(STRAIGHT_ROWS.map((row) => arcOpeningsLawDigest(api, row.src))).toEqual([
      "ac4dfc7e6ec86f8519b9e28fa04190e950efcf49ab3e89dfa0ead0499030175c",
      "d820448bc5d03b0962897f618958ee108ac8635ebd1ae70c6fd6f282d4d01cf1",
      "68f5872f58fd73ffc305dcdde5c80dd92ee5ef00b0c9c761c584260c0ad7a41b",
      "ed11b716c7f458816d7956e5d8e0c6eeab995eb0967377ced197468cc2c2f276",
    ]);
  });

  it("stripping it recovers the remodel files and Bay Bungalow byte for byte", () => {
    const scene = remodel();
    const bay = beforeNetLabels(readFileSync(join(ROOT, "test/floor-unassigned/bay-bungalow-arc-living.arch"), "utf8"))
      .scene!;
    expect(sha256(withoutAreaBasis(toDxf(scene), OLD_NOTE))).toBe(
      // RM9.299: fridge redrawn (was 9f2cbeae)
      "5f1e1a97f76bb4c7be78d5249ba328e775f4190f486e35d1d079c5e55b989e81", // a wall end stops flush, or is cut to the wall it meets (was e2076720)
    );
    expect(sha256(withoutAreaBasis(toDxf({ ...scene }), OLD_NOTE))).toBe(
      // RM9.299: fridge redrawn (was 71eb6ba3)
      "debb054350ead69f7c17a4f7f4ee44789a854d0921737a6b7611b69b59cf45db", // a wall end stops flush, or is cut to the wall it meets (was 99f3c587)
    );
    expect(sha256(withoutAreaBasis(toDxf(bay), OLD_NOTE))).toBe(
      // RM9.299: fridge redrawn (was 6d9f136e)
      "4270cf582b4c935167580978400509dbc9d051ab27082233608a12e9d11bf9bc",
    );
  });

  it("stripping it recovers every pre-RM9.45 arc-openings law digest", () => {
    const api = arcApi((scene) => withoutAreaBasis(toDxf(scene), OLD_NOTE));
    expect(STRAIGHT_ROWS.map((row) => arcOpeningsLawDigest(api, row.src))).toEqual([
      "7eea3c863ea8fed3928fd443f3116d3e8ad97627f83c79e0e3704041eed90bb4",
      "dd3c62b22b358cf79b4cacd9d6eee00832a811df5727cc41be1ce18ef9b6643d",
      "d5065369fbd25a54806aec9be6a370d8a37649fbc9bf70ab8938521383e1edbc",
      "3ed1c9ef525162741f7615044430bb47aa544c25398f956692afb1b0304121e5",
    ]);
  });
});

describe("RM4.3f: the moved DXF pins moved by the reserved blocks' layer alone", () => {
  it("the undo gives a file back byte for byte when there is nothing to undo, and touches the four reserved records", () => {
    const dxf = toDxf(remodel());
    expect(undoDxf(dxf, []).text).toBe(dxf);
    const result = undoDxf(dxf, UNDO_RESERVED_BLOCKS_ON_LAYER_0);
    expect(result.touched).toBe(4);
    expect(result.text).not.toBe(dxf);
  });

  it("examples/remodel.arch: its DXF, with blocks and without, is the pinned file with the layer undone", () => {
    const scene = remodel();
    expect(sha256(undone(toDxf(scene)))).toBe(BEFORE.remodelDxf);
    expect(sha256(undone(toDxf({ ...scene })))).toBe(BEFORE.remodelDxfFlat);
  });

  it("the Bay Bungalow's DXF is the pinned file with the layer undone", () => {
    const fx = readFileSync(join(ROOT, "test/floor-unassigned/bay-bungalow-arc-living.arch"), "utf8");
    expect(sha256(undone(toDxf(beforeNetLabels(fx).scene!)))).toBe(BEFORE.bayDxf);
  });

  it("the arc-openings straight-host law: every row's digest is the pinned one with the layer undone", () => {
    expect(STRAIGHT_ROWS).toHaveLength(BEFORE.arc.length);
    STRAIGHT_ROWS.forEach((row, i) => {
      expect(
        arcOpeningsLawDigest(
          arcApi((s) => undone(toDxf(s))),
          row.src,
        ),
        row.name,
      ).toBe(BEFORE.arc[i]);
    });
  });

  it("a file with one more change does not reproduce the old digest: the undo is not a licence", () => {
    const dxf = toDxf(remodel());
    // A planted second change: the first reserved BLOCK's name read as another block's flag (70).
    const at = dxf.indexOf("\n2\n*Model_Space\n70\n0\n");
    expect(at).toBeGreaterThan(0);
    const planted = `${dxf.slice(0, at)}\n2\n*Model_Space\n70\n1\n${dxf.slice(at + "\n2\n*Model_Space\n70\n0\n".length)}`;
    expect(sha256(undone(planted))).not.toBe(BEFORE.remodelDxf);
    // And undoing the wrong layer does not reproduce it either.
    const wrong = undoDxf(dxf, [{ ...UNDO_RESERVED_BLOCKS_ON_LAYER_0[0]!, set: [[8, "A-WALL-INTR", "0"]] }]).text;
    expect(sha256(wrong)).not.toBe(BEFORE.remodelDxf);
    // And an undo of a change the file does not hold throws rather than writing over it.
    expect(() =>
      undoDxf(dxf, [{ ...UNDO_RESERVED_BLOCKS_ON_LAYER_0[0]!, set: [[8, "A-WALL-EXTR", "A-DOOR"]] }]),
    ).toThrow();
  });
});
