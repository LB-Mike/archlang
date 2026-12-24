/**
 * Wall dormers (`roof … ridge x|y … dormer <side> <from> <to> eaves <mm> pitch <deg> [ceiling <mm>]`, card
 * RM9.430): the byte-identity law.
 *
 * A plan that writes no `dormer` parses, resolves, draws, describes and lints exactly as before the form existed.
 * The rows are every top-level example and `test/tables/roof-dormer-plans.ts`.
 *
 * Each digest is {@link liningDigest} (every storey's SVG, `describe()`, `lint()`, `compile().diagnostics`, then
 * every storey's resolved roofs, their planes included), **measured against `src/` at `c8ec4d2`** (`main` before the
 * form), that tree's compiler handed that very digest body and these very rows (`test/helpers/roof-dormer-law.ts`).
 * No row moved.
 *
 * A digest here moving is a finding to explain before it is a diff to re-measure.
 */

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe as suite, expect, it } from "vitest";
import { compile, describe as describePlan, lint, resolvePlan } from "../src/index.js";
import { makeNodeWorld } from "../src/cli/io.js";
import { parse } from "../src/parser.js";
import { BUILTIN_REGISTRY } from "../src/registry.js";
import { type LiningApi, liningDigest } from "./helpers/roof-lining-law.js";
import { roofDormerLawRows } from "./helpers/roof-dormer-law.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const API: LiningApi = { compile, describe: describePlan, lint, resolvePlan };

/** Measured at `c8ec4d2` (see the header): `[digest, row]`. */
const BASELINE: [string, string][] = [
  ["b8a82cbd0301b1ca519eb0dd79dd587c1bc180e44ae7d75e88f3542568ff620b", "examples/accessible.arch"],
  ["2ac42535749f3f1182ad3d2e5b1fa7fa395d2bce996d60fd64dbe3d1c736645f", "examples/aquarium.arch"], // a wall end stops flush, or is cut to the wall it meets (was 254623ea)
  ["c693164adf32ccbf35c4b674c58d7d1d162f7eef6a5538c9ab52780aee053e1d", "examples/attached.arch"],
  ["0556782d4430247495fa9a526aac076b324a8b03cb16b354cbdc584844145cd5", "examples/bungalow.arch"],
  ["16474c3c4f1baf051ed83eb7f82a3fda629952de461959477a84bbcb9d219d53", "examples/classroom-block.arch"], // a wall end stops flush, or is cut to the wall it meets (was 1711960d)
  ["22b3ccccac4f6774ffbd6a28034bd04a298bc7e5930363213c0632bf53bd8425", "examples/clinic.arch"],
  ["7d1937ad56610b42e3b794ee1c494afb2075e42b8f4aee3c6595f82d81572402", "examples/corner-cafe.arch"],
  ["63cd654c0115c426443b6921514baf4137267d4845fc17625f517f50378efe8a", "examples/courtyard-family.arch"],
  ["63781f772b2d9ffcb0ed654bc499ce5a90f5e165c3581fea734bb9b8f5df5505", "examples/courtyard-house.arch"],
  ["906c22fc8a5d389a3f21860c4526c98af7f5de75eb1cf672cab2438fc59dfd6d", "examples/furnished-flat.arch"],
  ["0fbfb78a68df4a10427fab80739a8088fb0b2a601a3460912db79d599c9ec400", "examples/gallery-l.arch"],
  ["f3b6080d66c225aa5f1b51f5646ed717d467966d2d402b1854c3a22b64a363c6", "examples/garden-house.arch"],
  ["8952df035fd8928f5d9d0899c97190ad89f0b898c4206a1e5550eeacbd5cf62a", "examples/garden-loft.arch"], // RM9.438: example source edited (was bbb8682a)
  ["74db6a9ce6df2823eb21e4855a72b9ba2e38f956d381c61761a43af98199aba0", "examples/hexagon-pavilion.arch"], // a wall end stops flush, or is cut to the wall it meets (was b8537075)
  ["9e3124072b5f44e351f63eeb9de7a92d6a92b2220a408108764192244fff4aab", "examples/hillside-villa.arch"], // a wall end stops flush, or is cut to the wall it meets (was 6a32c0df); a shell an exterior wall divides has its gross area (was 4c872f4c); a wall between two enclosures is not in the gross area (was 1448baaf)
  ["482f8a845cc6d397ae64ea2dab999e03d0e9719eccfe4146bac65f71fc1524ce", "examples/imports.arch"],
  ["971f1173f28b12efdb16c7c05564f35f7c50e6a6d26c6f08f9680781e2f596e0", "examples/knob-flat.arch"],
  ["69c717a3a90d4a9724fd68714961a3f8ee195811cd14602cc98398234f72bcd8", "examples/laneway-house.arch"],
  ["9dbead9196e9411d2b2bd9680d7ceb76649502008ddce339d0c12729728fe3a4", "examples/library.arch"],
  ["ff83b23fc43bdadc2cde39056e1d18d7132570258dac0ac800384d84677bfcb0", "examples/materials.arch"], // RM9.424: the corner of two walls is mitred (was 346d7bc0); a wall end stops flush, or is cut to the wall it meets (was f767bb99)
  ["65d55eba364491af7f25d6e2b1d5ec04b9ca698168566b3784ec2c1a238a7a4a", "examples/museum-wing.arch"],
  ["5ffd3f446d8c11d2d53ab4606dfbc1583340318619e361c739ffa5120d1323d4", "examples/museum-wings.arch"], // a shell an exterior wall divides has its gross area (was 1b2c2360); a wall between two enclosures is not in the gross area (was 756b5fe1)
  ["2e07883602444af7574435591d14585498fceb03896c37f8e052ceb86859ff03", "examples/museum.arch"],
  ["acea3068233d3e12346d31d042ca44773ed9b42247eed137e2249a66dc6ddf74", "examples/one-room.arch"],
  ["7a4a67ef28663f36d7eb53aec2ac35b06e5f9fbe1fa141ad439479b384b1eac5", "examples/parametric.arch"], // a shell an exterior wall divides has its gross area (was fea07eb3); a wall between two enclosures is not in the gross area (was a55a570a)
  ["eeee7d85b9698b95c2a95310bcae005c11867390818a531de4db72a4cd0eee2a", "examples/practice-office.arch"],
  ["a38cea5066ab7f5f94a558b29c824014a1733c79d703fbac8776b0fba8cd7f7c", "examples/relational.arch"],
  ["06a808037eca40c0d76a4ecb6b6ffb73a0e34e15bab609962c3479d8f9654e94", "examples/remodel.arch"], // a wall end stops flush, or is cut to the wall it meets (was b4ace808)
  ["fdcaf7c6732040a44ffb32ef591e4fe5404af82a4fda41f8263ca66ac54f3e30", "examples/sheet-notes.arch"],
  ["801ad2e1649925be60fa04c8a80d3c028c4eaaa7d06cd2551726c9916d86d03f", "examples/studio.arch"],
  ["0608a1caa5d3d0b1487163b6c8ed0935faf48d64120f9ebd6e9e4f5174019b83", "examples/terrace-row.arch"], // a shell an exterior wall divides has its gross area (was c3ce52b7); a wall between two enclosures is not in the gross area (was 2bd8874b)
  ["08dad9b0bd38d01f5992975fba72db495b1bbc24d7d1fb1ca060a073e259967e", "examples/themed.arch"],
  ["734bc34c4508bf0a31866bfcee55e16079bdd4ecbc30d291ff9f81a7cdc2a3a8", "examples/tiny-house.arch"], // RM9.438: example source edited (was 4de50ecb)
  ["10aa4baf27be15373a97dfd79026c58b0d76d48e1acca8775e30f888df6b3d63", "examples/townhouse.arch"], // a wall end stops flush, or is cut to the wall it meets (was 7ee57d72)
  ["e18a890bfc13c69f158f962c443a28ed9be57230f6bee6e6e9fa8fd38404a73d", "examples/transit-hall.arch"],
  ["492ef9efd96a64edb32065e412f2bb84a1d2f4557bf2a7be66b4b4fbd18948dc", "examples/turning-stair.arch"],
  ["3a50d7b870612531d55fd208c7311581ec55c8a8e45e2071d6e49deddb85afda", "examples/two-bed.arch"],
  ["c1d1f3f0eabacf2d4b0546c9770e7146f1f8f530824197f9ec13a2c77a30c874", "examples/two-storey.arch"], // RM9.438: example source edited (was e97dc128)
  ["8118cf9a4259fd0ec8fdfb996b9d2399c42572a836397eef8f0a470d3c2109f7", "inline:gable"],
  ["82e39d459d03629c03641de2293c040eb7135e14a9356c7df106cc623ef53381", "inline:gable-lined"],
  ["65005eb89a1558dcdbbc8a8634736cc18490586869f123a0b2c390ed742cd3a3", "inline:gable-collar"],
  ["44020f4b11b3bd0a2f065a239dcfa81459bb1e078f1b69fea67f791ad824d94f", "inline:gable-sides"],
  ["eb0851c9edf310a81d0affd68569a1c83b0db1b19f3ac8e9c0d83ea732a6280b", "inline:gable-polygon-status"],
  ["9452867e737d4d3d09033a2fd2573967e94f379114b191f701b8745a2060825e", "inline:mono"],
  ["da06417114d1d14cc69612497aa921ba9e8e476245ebec0f80d37efe50a40eb9", "inline:edges"],
  ["305cdba3b5afd3055df639b5d4f6f2c20270f6eeb6b6c18833292187e9288383", "inline:gable-window"],
  ["d0071fec152510519bf210525b01b81d6c57d8c3b125449805cb517aff0bd556", "inline:wing"], // a shell an exterior wall divides has its gross area (was ca3e624e); a wall between two enclosures is not in the gross area (was 2cdd6ec3)
  ["3d5f7216a3ce0a1af54c37c79818199cb1db7eeb0fb2d5487ab8ea01d4c07446", "inline:attic-above"],
  ["ef2103ead25afa047a10f2754ebef4b9aea2506bf1e43bf2ca873669a0765f8e", "inline:dormer-as-a-name"],
  ["80ea0fb33cf1dd03bfeb386e580f4677f29c6199c0533be7b3400ffb37f83863", "inline:dormer-reassigned-after-roof"],
  ["9bb4d318e2f9e7f93a724bae1d6d5568e39c8f440e50b4221f5cb8d3205abff8", "inline:dormer-called-after-roof"],
  ["e916693318a13128918ce9338bd26394309ad920968ebbb8d96be3798d00ad9b", "inline:malformed-after-gable"],
  ["c916fb08f3467dbab72bf3fa1c02e20f30681c089b6df1c03a25d1e6bbe55af7", "inline:malformed-after-side"],
];

/** Does any roof of the plan, at any depth, write a `dormer`? */
function writesDormer(x: unknown): boolean {
  if (Array.isArray(x)) return x.some(writesDormer);
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (o.kind === "roof" && o.dormers !== undefined) || Object.values(o).some(writesDormer);
}

const ROWS = new Map(roofDormerLawRows(ROOT).map((r) => [r.name, r]));

suite("wall dormers — the byte-identity law", () => {
  it("the table and the rows are the same set", () => {
    expect(BASELINE.map(([, name]) => name)).toEqual([...ROWS.keys()]);
  });

  it.each(BASELINE.map(([digest, name]) => [name, digest]))(
    "%s: the payload measured before the form existed",
    (name, digest) => {
      const row = ROWS.get(name)!;
      expect(writesDormer(parse(row.src, BUILTIN_REGISTRY).plan?.body)).toBe(false);
      const world = row.dir ? makeNodeWorld(row.dir) : undefined;
      expect(liningDigest(API, row.src, world)).toBe(digest);
    },
    30_000,
  );
});
