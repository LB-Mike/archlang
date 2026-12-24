/**
 * A gable's two sides (`roof … ridge x|y pitch … [up|down|left|right [pitch …] [eaves …] [ceiling …]]…`, card
 * RM9.207, `docs/plans/product-roadmap/design/gable-sides-and-verge.md`): the byte-identity law.
 *
 * A plan that gives no side values of its own and writes no `verge` parses, resolves, draws, describes and lints exactly as before the
 * form existed. The rows are every top-level example and `test/tables/roof-sides-plans.ts`.
 *
 * Each digest is {@link liningDigest} (every storey's SVG, `describe()`, `lint()`, `compile().diagnostics`, then
 * every storey's resolved roofs, their planes included), **measured against `src/` at `7c7257f56`** (`main` before
 * the form), that tree's compiler handed that very digest body and these very rows (`test/helpers/roof-sides-law.ts`).
 *
 * No row moved for that form. RM9.367 (RM-D390) later moved the two rows marked below. `inline:malformed-after-gable` (`… eaves 2400 foo`) keeps its parse error's `expected` list too:
 * a side word is read only where it stands, as `edges` is.
 *
 * Proved able to fail: with the "equal sides meet midway" branch of `ridgeAt` dropped, `inline:gable-about-origin`
 * went red (the general formula leaves float noise beside a midpoint near 0). While the form was written, a second
 * plane that lost its `source` turned every gable row red.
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
import { roofSidesLawRows } from "./helpers/roof-sides-law.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const API: LiningApi = { compile, describe: describePlan, lint, resolvePlan };

/** Measured at `7c7257f56` (see the header): `[digest, row]`. */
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
  ["74db6a9ce6df2823eb21e4855a72b9ba2e38f956d381c61761a43af98199aba0", "examples/hexagon-pavilion.arch"], // RM9.367: remove duplicate φ6000 (was 5ae99dd9); a wall end stops flush, or is cut to the wall it meets (was b8537075)
  ["9e3124072b5f44e351f63eeb9de7a92d6a92b2220a408108764192244fff4aab", "examples/hillside-villa.arch"], // a wall end stops flush, or is cut to the wall it meets (was 6a32c0df); a shell an exterior wall divides has its gross area (was 4c872f4c); a wall between two enclosures is not in the gross area (was 1448baaf)
  ["482f8a845cc6d397ae64ea2dab999e03d0e9719eccfe4146bac65f71fc1524ce", "examples/imports.arch"],
  ["971f1173f28b12efdb16c7c05564f35f7c50e6a6d26c6f08f9680781e2f596e0", "examples/knob-flat.arch"],
  ["69c717a3a90d4a9724fd68714961a3f8ee195811cd14602cc98398234f72bcd8", "examples/laneway-house.arch"],
  ["9dbead9196e9411d2b2bd9680d7ceb76649502008ddce339d0c12729728fe3a4", "examples/library.arch"], // RM9.367: remove duplicate R8000 and φ16000 (was dcc2cbe0)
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
  ["d58d91382f1e7ab24dfbdc895ca0e17d0243431ad807d5587a9cbc653664ad60", "inline:gable-storey"],
  ["07157653f9b2fca10bdd457563e259dcb318cbad8cc2c058b535afc343febccd", "inline:gable-lined"],
  ["734b2587135fb5b70a4fe3fff2766f5acd96f7fface24c33c27c866b95bdf982", "inline:gable-collar"],
  ["75fd2b25f8e951460773aa251fb9aeebcac95275243d5e5da00e07ef3f846a60", "inline:gable-own-slope"],
  ["090d7122e1677a4df0d5bb3332b1a234695d0cee84f6e3f4054c445cb8df5e50", "inline:gable-polygon"],
  ["e584eb9903f9314e68724301fba8b9b42f51dc9f175251de77e1336154bb02b8", "inline:gable-about-origin"],
  ["35f0bbb73c4ee6c2c3e030c22c6dac09a37dd2a1237fc43fdca44a2f8b37b0db", "inline:mono"],
  ["17f31151fa4260c566052116a7da9d866fba4dd17e123a8d426b4ecf67c35e0e", "inline:edges"],
  ["d03bc482c95f0ee825c2654e1ebb38356dc5b2a534092a79a4a47a1e883cd76a", "inline:refused-kneewall"],
  ["87845ec0804fe613a259c85994fb486b7365eaa44a06eea0cf569c9fe8d906ce", "inline:refused-collar"], // RM9.464 (was 5375457d): only the refusal's sentence moved, "must lie above `ceiling`" to "must lie no lower than `ceiling`"; swapping it back gives 5375457d
  ["ed45a12bdec98083c3e9190d1c29afa2aec4ebc3f88e6ba40b867befc5159557", "inline:side-words-as-names"],
  ["62e37296fc0a9e427e6ec4ba31e2a29f548fd53e98f31a77937fb761a7d6fd69", "inline:up-reassigned-after-roof"],
  ["011252d393a7111811e1b8af6c89f7f686507d2ed49e0ca3f8037d77e243e1b4", "inline:verge-called-after-roof"],
  ["e88453dfee722df2d3922fe0a386885f4f5bab7768e549af3ba707cfa16c6bec", "inline:malformed-after-gable"],
];

/** Does any statement of the plan, at any depth, give a side of a roof values of its own, or write `verge`? */
function writesSides(src: string): boolean {
  const seen = (x: unknown): boolean => {
    if (Array.isArray(x)) return x.some(seen);
    if (typeof x !== "object" || x === null) return false;
    const o = x as Record<string, unknown>;
    const planes = (o.slope ?? o.edges) as { sides?: unknown } | undefined;
    if (o.kind === "roof" && (planes?.sides !== undefined || o.verge !== undefined)) return true;
    return Object.values(o).some(seen);
  };
  return seen(parse(src, BUILTIN_REGISTRY).plan?.body);
}

const ROWS = new Map(roofSidesLawRows(ROOT).map((r) => [r.name, r]));

suite("roof sides — the byte-identity law", () => {
  it("the table and the rows are the same set", () => {
    expect(BASELINE.map(([, name]) => name)).toEqual([...ROWS.keys()]);
  });

  it.each(BASELINE.map(([digest, name]) => [name, digest]))(
    "%s: the payload measured before the form existed",
    (name, digest) => {
      const row = ROWS.get(name)!;
      expect(writesSides(row.src)).toBe(false);
      const world = row.dir ? makeNodeWorld(row.dir) : undefined;
      expect(liningDigest(API, row.src, world)).toBe(digest);
    },
    30_000,
  );
});
