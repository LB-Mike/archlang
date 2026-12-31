/**
 * `keep site setback | coverage | far` (ADR 0038; RM9.9): the weak byte-identity law.
 *
 * A plan that writes none of the three forms renders, describes and lints exactly as before, with
 * the same `compile().diagnostics`. The digests below are the whole agent-facing payload
 * ({@link allStoreysDigestWithDiagnostics}: every storey's SVG, `describe()` and `lint()`, plus
 * `compile().diagnostics`), **measured against `src/` at `8fc0d42c4`** (the `main` this branch
 * starts from; measured again at `e5718fcbe`, the `main` merged in before review, and once more there after the first review round, each time with the same rows), that tree extracted by `git archive` and handed this suite's own digest body
 * (`test/helpers/byte-identity-digest.ts`), never a rebuilt working tree. The rows are every plan
 * of `examples/` and of `test/keep-corpus/`: the second because the change is in the keep
 * pipeline (a keep's default grade is now read per form, a root keep of a storey plan is sorted
 * into the plan's pass, and the results are merged in source order), so the plans that already
 * write keeps are the ones it could move. None moved.
 *
 * The sweep was proved able to fail before it was trusted: with the default grade planted as
 * `advisory` for every form, the keep-corpus rows whose hard keeps are broken went red (their
 * `W_KEEP_VIOLATED` and `grade` moved).
 *
 * Why the rows hold: the parser reaches the new branch only on `keep site`, which was a parse
 * error; every other keep takes the path it took, and a plan with no site keep never calls
 * `evaluateSiteKeeps`.
 *
 * A digest here moving is a finding to explain before it is a diff to re-measure.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe as suite, expect, it } from "vitest";
import { compile, describe as describePlan, lint } from "../src/index.js";
import { isSiteKeep } from "../src/keep.js";
import { type CompilerApi, allStoreysDigestWithDiagnostics } from "./helpers/byte-identity-digest.js";
import { keepNodes } from "./helpers/keep-harness.js";
import { WHOLE } from "./corpus-digests/whole.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const API: CompilerApi = { compile, describe: describePlan, lint };
const DIRS = ["examples", "test/keep-corpus"];

/** Measured at `8fc0d42c4` (see the header). */
const BASELINE: [string, string][] = WHOLE.rows([
  "examples/accessible.arch",
  "examples/aquarium.arch",
  "examples/attached.arch",
  "examples/bungalow.arch",
  "examples/classroom-block.arch",
  "examples/clinic.arch",
  "examples/corner-cafe.arch",
  "examples/courtyard-family.arch",
  "examples/courtyard-house.arch",
  "examples/furnished-flat.arch",
  "examples/gallery-l.arch",
  "examples/garden-house.arch",
  "examples/garden-loft.arch",
  "examples/hexagon-pavilion.arch",
  "examples/hillside-villa.arch",
  ["examples/imports.arch", WHOLE.of("examples/imports.arch (no world)")],
  "examples/knob-flat.arch",
  "examples/laneway-house.arch",
  "examples/library.arch",
  "examples/materials.arch",
  "examples/museum-wing.arch",
  ["examples/museum-wings.arch", WHOLE.of("examples/museum-wings.arch (no world)")],
  "examples/museum.arch",
  "examples/one-room.arch",
  "examples/parametric.arch",
  "examples/practice-office.arch",
  "examples/relational.arch",
  "examples/remodel.arch",
  "examples/sheet-notes.arch",
  "examples/studio.arch",
  "examples/terrace-row.arch",
  "examples/themed.arch",
  "examples/tiny-house.arch",
  "examples/townhouse.arch",
  "examples/transit-hall.arch",
  "examples/turning-stair.arch",
  "examples/two-bed.arch",
  "examples/two-storey.arch",
  // RM9.15: W_KEEP_VIOLATED suffix (was ca75d51c).
  // RM9.667: round deducted stamps once (was ccc3502d).
  ["test/keep-corpus/align-equal.arch", "94cc5ec2bfdc68347b97b848ac0e4e0091ece17ebaf46ed52b84b17c99f72d4b"],
  // RM1.5b: a printed negative half rounds away from zero (was c06fab09)
  // RM9.15: W_KEEP_VIOLATED suffix (was bd48b4a0).
  ["test/keep-corpus/grid50-cx.arch", "a8fda55fb44e63e4588529ce08923f505f8a0448233b53c016d0ff49bf83c7fd"],
  // RM9.15: W_KEEP_VIOLATED suffix (was 6b3a4174).
  ["test/keep-corpus/instance.arch", "b8cd708818093aa427ef449f07ae82d6b97d8be1885208631c1fcca1025b8fb8"],
  ["test/keep-corpus/loops.arch", "f58ef7e7272693575529d3598cf57bd424557a315ed10cc23e043e61f31bca6b"],
  // RM1.5b: a printed negative half rounds away from zero (was 312d45db)
  ["test/keep-corpus/min-clear-arcbbox.arch", "fd9354e0dffd72b93bee3c0b8b3c091b32220e7084598cbbb47bfd35905a7bbc"], // RM9.510: a free wall end stops on its last point (was 2ca87291).
  ["test/keep-corpus/min-clear-derived.arch", "9d01238394adb6ce67d83e97a6a6034be5655576b764eb0916c4b7515f1548f3"],
  ["test/keep-corpus/min-clear-joins.arch", "b8aec42634002555a7ef3ac2b7fd6acf7b8b61c71d0c82e77a8fdc0454afb75a"],
  ["test/keep-corpus/min-clear-lining300.arch", "7c26524e64eed9c14b7b5783b53e6dc0be6a71da8294774f44df9db6e1bb598a"],
  ["test/keep-corpus/min-clear-nib100.arch", "3ca472d54a505d98535d5b392df94c54447821ee66c45a5d3b9b1b3eb4b68e1d"],
  ["test/keep-corpus/min-clear-t45.arch", "2c20cae416ed9f577788a55cb861d07acea9a4ba5eb3e999330114fc15389e28"], // RM9.510: a free wall end stops on its last point (was 74e56c50).
  ["test/keep-corpus/min-clear-thick2face.arch", "2e8669cb3a688895176d05595a607cb5ed6dc107e816f017e2eb49f55f296858"],
  ["test/keep-corpus/min-clear-thick2full.arch", "1a52bae7fd37714cb53b9b9c94d9ce01dfcb9ca723697fe2d9f412880d487c71"],
  ["test/keep-corpus/min-clear-thick4b.arch", "c5d32b1c43afc69b6f809930b2c8f79b261ebcdb37b095ec2978a8859fd8c4d0"],
  ["test/keep-corpus/min-clear.arch", "98c26043973a7307b8c8ac58e9c8f5588dc2049a752b407c2a0c5b6d15fbcf2f"], // RM9.510: a free wall end stops on its last point (was ef5800a8).
  ["test/keep-corpus/offset-fixed.arch", "480441f13c7dbed1096464406beae79a81f8eee8a5e38ddeb3f809072db78097"],
  ["test/keep-corpus/on-axis.arch", "a454fa870efa8822ac96e9b7ccfe95f4c43a12e5fefc849a125e23f4e876ee0f"],
  // RM9.528: a stair brings people to a room; RM9.9 pinned the row before it (was 8dead2d8)
  // RM9.718 (was dbf74359). W_HABITABLE_NO_WINDOW hint only.
  ["test/keep-corpus/paper.arch", "8e4256e40c6baf5764750bd683afb1ca9ca47c1e5f1bb945c5faa6d02a03089b"],
  ["test/keep-corpus/refused-limit.arch", "aa9205b540a3532d3f86b03a0a86e0ef96cc87e6f91c66ec88594d938c7bd900"],
  ["test/keep-corpus/refused-placement.arch", "d20aded34f23672cb7db1f141016cff687e6fa8e3b64a852c87fd6fe6d38eb3a"],
  ["test/keep-corpus/refused.arch", "5092101cc42915e4a5f5eca98dfafdad47c72dc9ee8836d1afa58838a40397ad"],
  ["test/keep-corpus/single-storey-stacked.arch", "910eb9dae07a03aabad774866090c9d3b50378ffb960a9e3ea5754fb6c391584"],
  // RM9.15: W_KEEP_VIOLATED suffix (was 4d32a4a3).
  // RM9.347: bed-head warning added (was 4d32a4a3).
  // RM9.718 (was 1d2ca414). W_HABITABLE_NO_WINDOW hint only.
  ["test/keep-corpus/widen-after.arch", "1b7ed80eb8a686f44d5a2282a141f8b2c92daf7dbfe2d69ee217f20ec06fdb99"],
  // RM9.347: bed-head warning added (was 29730b42).
  // RM9.718 (was 18486306). W_HABITABLE_NO_WINDOW hint only.
  ["test/keep-corpus/widen-before.arch", "4951b338281501bed84edb9222d909ff2dc100941c5d781536ef3b47b4b33acd"],
]);

suite("keep site: a plan that writes none of the forms is unchanged", () => {
  it("the table lists every plan of the swept directories", () => {
    const onDisk = DIRS.flatMap((d) =>
      readdirSync(join(ROOT, d))
        .filter((f) => f.endsWith(".arch"))
        .sort()
        .map((f) => `${d}/${f}`),
    );
    expect(BASELINE.map(([f]) => f)).toEqual(onDisk);
  });

  it("no swept plan writes a site keep, so every row is the law's", () => {
    for (const [file] of BASELINE) {
      const src = readFileSync(join(ROOT, file), "utf8");
      // A plan that does not parse has no keep to read; its digest still pins its diagnostics.
      let nodes: ReturnType<typeof keepNodes> = [];
      try {
        nodes = keepNodes(src);
      } catch {
        nodes = [];
      }
      expect(nodes.filter(isSiteKeep), file).toEqual([]);
    }
  });

  it.each(BASELINE)(
    "%s",
    (file, digest) => {
      expect(allStoreysDigestWithDiagnostics(API, readFileSync(join(ROOT, file), "utf8"))).toBe(digest);
    },
    60_000,
  );
});
