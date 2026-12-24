/**
 * The roof of a lower storey as the ceiling surface of the storeys above (card RM9.199): the byte-identity law.
 *
 * It adds no syntax and reads only what the opt-in clear-height surfaces ask for, so two things stay as they
 * were, over {@link roofStoreysLawRows} (`test/helpers/roof-storeys-law.ts`):
 * - on every row, the default surface: every storey's SVG, `describe()`, `lint()`, `compile().diagnostics`;
 * - on the rows with roof planes and the refused inline plans, the two facts and both overlays.
 *
 * RM9.312 extends the second check to every test .arch file and the WoFlV and stairs plans.
 * The extra digests come from before the sealed-ring change. Only inline:gable-attic has a
 * flue under these roofs. Its figures and drawings are pinned separately in roof-storeys.test.ts
 * and headroom-ridge-byte-identity.test.ts. Without planes, assert unchanged drawing and no
 * measured floor directly. A refusal need not produce any rooms.
 *
 * Since a roof closes the exterior ring of the storey above it, three of the four carried attics ({@link RING_CLOSED})
 * lose their two `W_EXTERIOR_RING_OPEN` warnings. Their digests did not move: they are held with the lint run as
 * it was, no roof handed to its rules, and beside it `lint()` is that list without those two findings and nothing
 * else. The fourth's gables are 1500 high, which that rule does not read.
 *
 * The digests were measured against `main`'s `src/` from before the change, that tree's compiler handed these
 * very rows and bodies.
 *
 * Proved able to fail, once each: with the rule "a roof of the room's own storey settles it" taken out of
 * `src/analyze/carried-roof.ts`, the two plans whose storeys each write a roof (`measured-living-room` and
 * `inline:two-own-roofs`) go red on the second digest; with the headroom fact computed unasked for on a plan
 * with a roof under another storey, those two and the four attics go red on the first.
 *
 * Filling even a roof's bearing ring changes the digest of inline:woflv-attic-before,
 * a room without a chimney.
 *
 * A digest here moving is a finding to explain before it is a diff to re-measure.
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe as suite, expect, it } from "vitest";
import { compile, describe as describePlan, lint, resolvePlan } from "../src/index.js";
import { makeNodeWorld } from "../src/cli/io.js";
import type { Diagnostic } from "../src/diagnostics.js";
import type { RRoof } from "../src/ir.js";
import { buildLintContext } from "../src/lint/context.js";
import { LINT_RULES } from "../src/lint/rules/index.js";
import { DEFAULT_RULESET } from "../src/lint/ruleset.js";
import { lintStoreys } from "../src/lint/storeys.js";
import type { CompilerApi } from "./helpers/byte-identity-payload.js";
import { clearHeightDigest, defaultDigest, roofStoreysLawRows } from "./helpers/roof-storeys-law.js";
import { corpusFiles, REPO_ROOT } from "./helpers/corpus.js";
import { woflvLawRows } from "./helpers/woflv-law.js";
import { STAIRS_ATTIC } from "./tables/roof-storeys-plans.js";

const API: CompilerApi = { compile, describe: describePlan, lint };

/** `[row, digest of the default surface]`, measured as the header says. */
// biome-ignore format: a row stays alone on its line, the one shape the secret scan reads as a digest row.
const BASELINE: [string, string][] = [
  ["examples/accessible.arch", "90db6dadceeb4c8ebda69435201a449aedb02e64e060f3a18b7c80b3b4cd9789"],
  ["examples/aquarium.arch", "356c4ad28367325ffb287da2209eba2a7215846c43f40cb9128ad5298a2aade4"], // a wall end stops flush, or is cut to the wall it meets (was 8e8dd808)
  ["examples/attached.arch", "d337c30863b6fa49153709bd8040af20ae9c909454d99f27a3466440d57c505d"],
  // RM9.299: fridge redrawn (was 53c2ffed)
  ["examples/bungalow.arch", "c83dd3aea8038ce0123b32b3c8636ca5d793b426e7d944375b810524881d0643"],
  ["examples/classroom-block.arch", "61c9d2de898408cf2c1e34ac4013d2dba6751be932d16ca7444b26b61aa48ec3"], // a wall end stops flush, or is cut to the wall it meets (was 99d88f74)
  ["examples/clinic.arch", "f1544fcb815d57b85c8f9d3152404b636cf60bc0787e703d5b4eb1b2f724496e"],
  // RM9.299: fridge redrawn (was d740f0f9)
  ["examples/corner-cafe.arch", "c13be8a595eb01189d90b109d6886256e77087972108b02c8de367f5fe0139ae"],
  ["examples/courtyard-family.arch", "b296d002716fce1849ff8f73980ae532f79a06d31f877255e5b4a81a5cee63b8"], // RM9.299: fridge redrawn (was 651f25bc). RM9.299: bunk_bed and crib redrawn (was 0710ea72)
  // RM9.299: fridge redrawn (was 889ec701)
  ["examples/courtyard-house.arch", "b9ef5206f792cf84fac58334e3cb8ec22309318c809ee5b07bf60e5509671442"],
  ["examples/furnished-flat.arch", "35fe5e2deee006d09d928ba461ee89ae8d5360b9f2b5c5aabf11b8b7f75be8de"], // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was a6c9de10). RM9.299: vanity redrawn (was 22ab6bd0); RM9.299: the bidet redrawn (was 18632c5a)
  ["examples/gallery-l.arch", "18a96064fb9da89162e146ddd18b316cb6db1b548a6eff89f186ba4ae1037bfa"],
  ["examples/garden-house.arch", "d2e64d738d6b768b9ffe27dd4ae6546ee1753bc4d97cac71137541683c00f68c"], // RM9.299: dryer, fridge redrawn (was 0a246a2e). RM9.299: the bicycle redrawn (was b23e8fb4)
  // RM9.299: fridge redrawn (was 0e156cc7)
  ["examples/garden-loft.arch", "c3ad3303c3e595f613cc868cfb076628a6511b636c2255375db7ce16deb85965"], // RM9.438: example source edited (was 30e7c6fd)
  ["examples/hexagon-pavilion.arch", "eb5c1e96d31304f27a1f06e5b5aa15c08d76e213e32d3501db70398a25a3a2c7"], // RM9.367: remove duplicate φ6000 (was 5e14cae9); a wall end stops flush, or is cut to the wall it meets (was 4e8e51f9)
  // RM9.299: dishwasher, dryer, fridge redrawn (was bc081e81)
  ["examples/hillside-villa.arch", "760ef6d1b8d39808a685a901f8cb864b513a81dc16d5a1deab69c2ca53c94dad"], // a wall end stops flush, or is cut to the wall it meets (was 96602d89); a shell an exterior wall divides has its gross area (was 4a5710a7); a wall between two enclosures is not in the gross area (was 2aac3220)
  ["examples/imports.arch", "949341c0b02b21c01e40ff3974bc5209daeb71fb31802ffd63dec43f74ed9dfa"],
  ["examples/knob-flat.arch", "78121ce7f68f9a8fff844f0c369160855971c9e9dec82f60d8195f6ccac71658"],
  // RM9.299: fridge redrawn (was 559e9ffd)
  ["examples/laneway-house.arch", "280a574d745a0740d87b2510e3238504aea87d8ecc750981ceed3d44eca70b44"],
  ["examples/lib/doors.arch", "f57eaea084d2e6e62b85b8450ef96675e9f1466bea9aff24e2869f2d6f0c9804"],
  ["examples/lib/fixtures.arch", "57d6c78e2eea8451a9b32a5828f3babb24b0251cc5c3b72675b431be22b3f310"],
  ["examples/lib/furniture.arch", "adf16d60e17d76d76f092f95fb24dab4b7ba5ebaa977ed32bcc3a8eaddc7e05b"],
  // RM9.299: fridge redrawn (was 9814b7cb)
  ["examples/library.arch", "d14896a61e680552837bd3f818930faf57fbe462dd8eef32cb6c68cad0e2e5e4"], // RM9.367: remove duplicate R8000 and φ16000 (was 505c9984)
  ["examples/materials.arch", "5afdefe5e527a4ef6fca45361497b43fab4545d9af4757a8a5d9b94770849cd8"], // RM9.424: the corner of two walls is mitred (was 576019fb); a wall end stops flush, or is cut to the wall it meets (was 84ed2b03)
  ["examples/museum-wing.arch", "4533ff6cff3dab15d558c785314f3b72bccc72a9f49e37b5dcaab815ce5ce6b6"],
  ["examples/museum-wings.arch", "155a190f4a063cbe32227be7bdfe4fc96b8b150837840b77e0a6a2d12724db05"], // a shell an exterior wall divides has its gross area (was 6ba8e1e8); a wall between two enclosures is not in the gross area (was 13eeaf14)
  ["examples/museum.arch", "65efe54e8fc184e91b697802cfcb2e493e8af25f78002ee8449dcc2eb3af16b3"],
  ["examples/one-room.arch", "3cb63c1c69dace44f28f1ebe13d7e334743be2234ef787cf2e831a1469cd67a5"],
  ["examples/parametric.arch", "5b07d8092c3f7fd4f7c354db8d04d95ac725556642db220d4caf37f6883768b5"], // a shell an exterior wall divides has its gross area (was 1d1e292f); a wall between two enclosures is not in the gross area (was fc1f7387)
  // RM9.299: fridge redrawn (was 1d151495)
  ["examples/practice-office.arch", "7af5a92058c6539631c4968a130dcffdb2e868f6ed6b715232d6016729ed4b1f"],
  // RM9.299: fridge redrawn (was 10e13b28)
  ["examples/relational.arch", "f6dc90078ef71c8d069b5730bd012e18ea23f5f7ba09e368c7fe5557e28dbf19"],
  // RM9.299: fridge redrawn (was 793b3090)
  ["examples/remodel.arch", "2556cbb3f02f0f3a522457e8c6d3fac603c2320d4d28f883ed805758d0049aa2"], // a wall end stops flush, or is cut to the wall it meets (was c040566d)
  ["examples/sheet-notes.arch", "4b57206ddc28314545753b20e4a1b560f48de9d4d613d29a90de924b66b34f7f"],
  // RM9.299: dishwasher, fridge redrawn (was fa34161f)
  ["examples/showcase/cafe-bakery.arch", "86c46b0f9a0f6a659dac7e18c7c0e874cedb527107fcfe364f1431d8f7a48c60"], // RM9.438: example source edited (was 15eb6948)
  ["examples/showcase/city-apartment.arch", "cb47d9a5cb192da53a53b91ee1ac72691bcf3efcf215ab47ed7c1f90929fb67d"], // RM9.438: example source edited (was 34ea0345). RM9.299: condenser, dishwasher, fridge redrawn (was 4eed0e3d). RM9.299: vanity redrawn (was 3cb8c464); RM9.299: the bidet redrawn (was ce3110e0)
  ["examples/showcase/courtyard-home.arch", "990123bfc8ee4dc231f2f0c05120a8b4c93bff1722710cbeabeedb6299680931"], // RM9.438: example source edited (was 330b8458). RM9.299: dishwasher, fridge redrawn (was 008ddfd0). RM9.299: bunk_bed and crib redrawn (was bb73aa8a); RM9.299: the bicycle redrawn (was 310ea148); a wall between two enclosures is not in the gross area (was 95042c99)
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was 91c3a002)
  ["examples/showcase/drafting-sheets.arch", "b30109efca34fac918ac34df42c611f005c8ebb42093fc46f2c004d83b57631a"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was cd4f5362)
  ["examples/showcase/drafting-sheets.blueprint.arch", "7f28799e13cc9570adc2571f9d7e87d39bca30ea73140c5dce2b20217cd3c1e7"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was fce3b93f)
  ["examples/showcase/drafting-sheets.dark.arch", "a29729b72c07ddef7ea42b5e0693d9549d9be28d26064dd947a3d3ec2c647cca"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was 6fa2e562)
  ["examples/showcase/drafting-sheets.materials.arch", "9402c5cabdc91c326136a64d4208afcef39f7f6a9d2378aa7b71f0b86ec4ce5e"], // a wall end stops flush, or is cut to the wall it meets (was 54e75c6e)
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was 4678d85d)
  ["examples/showcase/drafting-sheets.mono.arch", "ca8eedb9eb9a3f1553fdd4f7d15eab8129c2700423e00a27e91b2387193dab06"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was 16efdcc4)
  ["examples/showcase/drafting-sheets.presentation.arch", "df0907892934263d67ec32a2760ee6ffd41df8074a20debdeb7a8c7e0fabce46"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was 6aba76a8)
  ["examples/showcase/drafting-sheets.rendered.arch", "6be1348e6ff1349d9c4c6bdf8a524bc5afac44e7178011b36f0a4e45311996ed"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was a749d4c0)
  ["examples/showcase/drafting-sheets.theme-from.arch", "7c4437e99b3b30e951c60a5022381cb32eaf8c41c9148a50e2441a94cf1e98c5"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was b24128d3)
  ["examples/showcase/drafting-sheets.theme-override.arch", "b87003b5cc23bdadb573cfc9ab9e8b3352d2b719e157c153d1011ac2bdd98429"],
  // RM9.299: fridge redrawn (was ae036a3e)
  ["examples/showcase/ferry-terminal.arch", "07f33651a3aed1fd01e4a79edd7bdf16d78f6c33813f4faa179b6e064f2f1601"], // a wall end stops flush, or is cut to the wall it meets (was 7d660985)
  ["examples/showcase/first-room.arch", "bbf1c984ff87b61236077b584152d045d54400aed0187bc237b2159056811613"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was 835da8c9)
  ["examples/showcase/garden-cottage.arch", "f071aba65e71973564159434603d87275d9631706a4eaab6a6e906e3e0c42571"],
  // RM9.299: fridge redrawn (was 8a2d4f86)
  ["examples/showcase/garden-courtyard.arch", "5845f0d3682e756f0c48a8d9cfb283dbee2e38d79e1c9e9be35c3728323e1b82"],
  // RM9.299: fridge redrawn (was a334e747)
  ["examples/showcase/health-centre.arch", "5bcb330a39d05ab62bba24ea05cc6e02bac9e9d7bd3ace97b87ae796e8c4bcd7"],
  // RM9.299: dishwasher, fridge redrawn (was d3cf8af6)
  ["examples/showcase/kit-of-parts.arch", "4c4b7093f6ec6d185dec080d2f8f57cde2ef054697814f4cd9f635f09fc87736"],
  // RM9.299: dishwasher, fridge redrawn (was d3cf8af6)
  ["examples/showcase/kit-of-parts.inline.arch", "4c4b7093f6ec6d185dec080d2f8f57cde2ef054697814f4cd9f635f09fc87736"],
  ["examples/showcase/lib/bathrooms.arch", "3a82849517b2be87feaacf26f839adb6cc2a4ce37dc5ce0f48b50fc5be1b2dab"],
  ["examples/showcase/lib/furniture-sets.arch", "55be5f354a09b0b6515210be793da674401a7937cf007072e502e61516a5e0f6"],
  ["examples/showcase/lib/kitchens.arch", "5e2a982bff2bf07b886814c479afddd7eca4ad23d2b138b0381a55bf12ca9165"],
  // RM9.299: fridge redrawn (was ab9bf8a5)
  ["examples/showcase/library-pavilion.arch", "fea2963c3ded2b7ab068626ecc150591d444a7eec93fd1f2e1b651baf04fcad7"],
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was df63aca9)
  ["examples/showcase/renovation.arch", "5f3ab43734cfbcd1019c5ce7f77741f983211e21434dfb8948952f28f30653f9"], // RM9.438: example source edited (was bb22ad57); a wall end stops flush, or is cut to the wall it meets (was 848a7c7d)
  // RM9.299: dishwasher, dryer, fridge, laundry_sink redrawn (was 27899b44)
  ["examples/showcase/riverside-house.arch", "662f32808d4200ddbb586ef41000f848ac6f3cb9bd060b765cd10ba4d70757cd"],
  ["examples/showcase/row-houses.arch", "bb258065e83a87401ac0c36b4e862652ce5bbeeba7c7d0820215dae66eb104b3"], // RM9.299: fridge redrawn (was 6294fee6). RM9.299: the bicycle redrawn (was 70350e50); a shell an exterior wall divides has its gross area (was 16d6229c); a wall between two enclosures is not in the gross area (was 121f3131)
  // RM9.299: dishwasher, fridge redrawn (was fc7069f8)
  ["examples/showcase/studio-office.arch", "531c2aa797ccdf574483ccf9a912910dc723df8ff3e2ebee57b6a88f7995b381"], // a wall end stops flush, or is cut to the wall it meets (was 2254dad0)
  // RM9.299: fridge redrawn (was 596c87df)
  ["examples/studio.arch", "a9b58bb664be21438d87ceebcd84aef9ff13ff1cee874ce0353ee6184ee8dfef"],
  // RM9.299: fridge redrawn (was 84613296)
  ["examples/terrace-row.arch", "34aec58ce98d87b5128df49b6242072d76d6b22273e2bc392cdd22c09908b0d4"], // a shell an exterior wall divides has its gross area (was 590c3bbd); a wall between two enclosures is not in the gross area (was 03d5cbfa)
  ["examples/themed.arch", "b560bb35c21655923abdad5a3425836533c0341919ed3a1939bc538f9ebb60d1"],
  // RM9.299: fridge redrawn (was e3b75eb1)
  ["examples/tiny-house.arch", "cf0acbf812c70f2f540f822a962968d2aeca4aaac4aab3a4ff7c6e98f73f495b"], // RM9.438: example source edited (was 2007cec1)
  // RM9.299: fridge redrawn (was a8048bf0)
  ["examples/townhouse.arch", "cf47a396ff06064810fc03d831915667066f0c98b36b4af95f2ad6fd3ceb1f4b"], // a wall end stops flush, or is cut to the wall it meets (was ce645eaa)
  ["examples/transit-hall.arch", "c806b489447742f5b23c275f574cb3517bf03f9e19a81cedd53f554e50c786de"],
  ["examples/turning-stair.arch", "96bc8c1a796d342ba4815ffec3efe494ac9bef300ccfa4f80a2815d994ebe4af"],
  // RM9.299: fridge redrawn (was faa904f4)
  ["examples/two-bed.arch", "ba94c20998ccb7d7ffc2218b8b1f718b72aa5651a0a4649c17038feb9bf7d473"],
  // RM9.299: fridge redrawn (was b021c696)
  ["examples/two-storey.arch", "e40b0696d564fc6aa1fc48b53487922cd635cabcebdb1fd1e40b6c59edf50644"], // RM9.438: example source edited (was 626ffd42)
  ["test/fixtures/axes-grid.arch", "a5707603286515132e9d1bdc2fd68d8e371a79cc3886324c4eb08fbb107bd0d3"],
  ["test/fixtures/chain30.arch", "1fcb35a67ad17035f6b2f02b2fe4508af217fde6dcc08bc04a9d5bfd69bc94f5"],
  ["test/fixtures/corner-window/corner-window.arch", "134a5edba3bb9b7091a4fcedd9be36279f8d1320cd9ec2a772a15f6ea204a20d"],
  ["test/fixtures/dense-bays.arch", "a4a7b007c232ef42667a781ebf313e013320275a4757a757b45c1bc520afa173"],
  // RM9.299: fridge redrawn (was 25edd3ce)
  ["test/fixtures/dense-office.arch", "e13a79fe567db37046aeb1459bf6a10d463573e0e4e5e9a903c857c1480765a4"],
  ["test/fixtures/diff-a.arch", "4fe9279ce5da8a45169e71793bfb6c14068dafca84e41bed7d95321cb2f6f702"],
  ["test/fixtures/diff-b.arch", "8b352d9814ec1434d329b6d8c5dc1a5882c3bef22180bbca9975c8a44fc049e6"],
  ["test/fixtures/diff-circ-a.arch", "bc43392433c02b2d05e3b50f423a493071bd0f8c1788bd19ca10d8d897bc2ef3"],
  ["test/fixtures/diff-circ-b.arch", "18c3cf510f585a3ad7a8187ad0510f3c98b87410b14e98d9d4dd35b04924eeb9"],
  ["test/fixtures/gaps/gaps.arch", "b42feceb3890f3743475638b1b0a182ba05e2542b722bf158ea7ad165530aa54"],
  ["test/fixtures/lock-before.arch", "d79c1bbb7cfba5015694247f6792edb60d2482538d410e45f15f17cb1218761f"],
  ["test/fixtures/lock-partition-moved.arch", "6470c8ca56441c5fe55f7b0bc4fdce4ce2da48d8cffe23ed66b38dc0b2f44930"],
  ["test/fixtures/lock-window-moved.arch", "4a3b7f0a004e6ab484ee669708f2a64c3f6e07a8bd4928ef472243987684b9a8"],
  ["test/fixtures/off-path-bypass.arch", "41d4ddad4fe7fe876d929bf4404a8df49ab143439137ad4c342300dc8b4e4e50"], // a shell an exterior wall divides has its gross area (was f934032f); a wall between two enclosures is not in the gross area (was 5cf33d2d)
  ["test/fixtures/roof-planes/entry-canopy.arch", "7e02a0b4300c5317c2d5c71cc98f2517190ede7692dba9d206997e8b6504f810"],
  ["test/fixtures/roof-planes/gable-room.arch", "4bc73e0e392d3bf36fb76d4455a40d9db85197c9af46c30cba60948d29315675"],
  ["test/fixtures/roof-planes/measured-living-room.arch", "5fda283e4179dae1a69a3d5322bf2f66d73368cb44d3ad70e4386d4476471b9b"],
  ["test/fixtures/schedule-sheet.arch", "821338154783c54020a76c14e5379bf272ea9083ae1c4bdb461421879595a899"],
  ["test/fixtures/section/marks.arch", "2d8efdce98892518cd26625dc6c68d984d296d126374fe1cf93a3d11b12cfc9f"],
  ["test/fixtures/shared-grid/shared-grid.arch", "26c58f07943d2a8c94f9bd245d7d6663d7dbd1f419ceeab4830a2c0fac6fc53c"],
  ["test/fixtures/sheet-text/sheet-text.arch", "31fdd59ab04ca85d828cca8c71577ac843d08fd4696ee55486890d7b75eb9134"],
  ["test/fixtures/slab-clear/levels.arch", "86961eef77df1f470d139fd310208c676224176e96e25ebda65231677a24a2f8"],
  ["test/fixtures/slab-clear/single.arch", "065fe3fdf04851b6813c11db93514a2f56c323f96fb8aa9d28487897c69e9ee5"],
  ["test/fixtures/star30.arch", "e7e9ea55219ba15cfdf493c37e53ad1020ca1cfb24e390be276d7b4b18c39447"],
  // RM9.299: fridge redrawn (was 770d2088)
  ["test/fixtures/storeys-eaves-overflow.arch", "3302ed7123b0bd6d87fbc8b4bafe2c75f84bc0a0483dbd7bb9514141fa6d5cac"], // RM9.438: lint gains W_FURN_CLEARANCE (was 9cf9db2b)
  ["test/fixtures/wall-closure/annex-garage.arch", "a2b123c2d6ca6d76730475e752008c02ef934e3af86ea66de46e13d872b3b9bb"], // a wall end stops flush, or is cut to the wall it meets (was 5654674b)
  ["test/fixtures/wall-closure/annex-porch.arch", "abf2f407d0363cbb75d0c00e2fe5f3fb2f0390b1af24f1105e349a942b9c9f51"], // a wall end stops flush, or is cut to the wall it meets (was 66754811)
  ["test/fixtures/wall-closure/not-boundary-wall.arch", "8bbce02c8b2490d0ee64d1bf7fd7300755a847238adcffb5133d9f56a85dcd72"], // a wall end stops flush, or is cut to the wall it meets (was af70c2f1)
  ["test/fixtures/wall-closure/not-fence.arch", "692d41643167f965d0a9a9c755a23e49c12f2565e07a5992c4e0bb6ae686cc90"],
  ["test/fixtures/wall-closure/not-free-standing.arch", "0e11d7fe68f0239451796e63eb6470334ee71bf22fb25eaddc9ad58c7ccf7d42"], // a wall end stops flush, or is cut to the wall it meets (was b70325de)
  ["test/fixtures/wall-closure/not-garden-wall.arch", "c8ca2197f54beceed9144717a9d58d23367bc182670b4a80111e6fa0763da554"], // a wall end stops flush, or is cut to the wall it meets (was ca3f8787)
  ["test/fixtures/wall-closure/not-parapet.arch", "8a7c38a48110553e9674df9c7f71a7f12cb5ff87aea008887e82d40f85616cf1"], // a wall end stops flush, or is cut to the wall it meets (was 09a267a1)
  ["test/fixtures/wall-closure/not-roof-terrace.arch", "a9c4902a5d81adc659ed8baebfd5aa9a291fcfa6eb777546c6979a1ff57ecb4b"], // a wall end stops flush, or is cut to the wall it meets (was 1e494d56)
  ["test/fixtures/wall-closure/open-ring.arch", "784b41cbdbd6a44a6f8b8ab960f3a95ed412b58d2594ae1969be66fdcd2a25af"], // a wall end stops flush, or is cut to the wall it meets (was 374e2a82)
  ["test/fixtures/window-kinds/window-kinds.arch", "3aed9e3916d60de103a6f4f9ff67640683ae4538d674b5ee05e84545ab6c8547"],
  ["test/fixtures/zones-levels.arch", "21c4b504af358718519aea5578a13c3a441ea218c01732f688c8cafff5059d1c"],
  ["test/fixtures/zones-wings.arch", "765e742eb1654f83f553e480944b676eca5a4ca9e758d683bdeb68deb125a2ed"],
  ["test/recovery-corpus/attached.arch", "d337c30863b6fa49153709bd8040af20ae9c909454d99f27a3466440d57c505d"],
  ["test/recovery-corpus/clinic.arch", "ec668c04ae35258788c0374c32ffe3378cf2688a2d819815c79b5705e0df695e"],
  ["test/recovery-corpus/materials.arch", "560ddcc63cd70adf0b4c993314417035e7be95e137a7c20cba723cacd78b436c"], // RM9.424: the corner of two walls is mitred (was a87f36ff); a wall end stops flush, or is cut to the wall it meets (was 7faad0c0)
  ["test/recovery-corpus/parametric.arch", "a9fb0ac5d7d93974640cf20694d6297ad3a0b77451623e7e60972cff5c2a392e"], // a shell an exterior wall divides has its gross area (was d79c84a2); a wall between two enclosures is not in the gross area (was f3bf1445)
  // RM9.299: fridge redrawn (was f33d2325)
  ["test/recovery-corpus/studio.arch", "cf29579b2e7c1212501d8e8765f49abf930b43321a4400904123757423fdae24"], // RM9.438: lint gains W_FURN_CLEARANCE (was 1c832c85)
  // RM9.299: fridge redrawn (was e675c101)
  ["test/recovery-corpus/terrace-row.arch", "31daed12d97aa234d487fb473b42626d72eb2a8f67f76e213d628e1a86b4b9ac"], // a shell an exterior wall divides has its gross area (was 2ba32fb8); a wall between two enclosures is not in the gross area (was cc88a785)
  ["test/recovery-corpus/themed.arch", "15fd06ad46fbc80f52c3ecfccbffa784e1cb7862180bb1e4dbc2a59b04d1cd81"],
  ["test/recovery-corpus/two-storey.arch", "64704cb678fd6193b81215ec080ac8a5c5337f9a1cf1774bfb4fde911be8b7cb"], // RM9.438: the suggested shower stands clear of the basin (was 367887b6)
  ["eval/goldens/accessible-bath.arch", "c452bc67828c096a39d7bb8402e03f6e464936c9b8eb5eb696fcc860fad284c4"],
  ["eval/goldens/accessible-flat.arch", "90fe151efd6e436f2acb7c809e3ef408bc81a55f6497e45e9adc0d087ad629b9"],
  ["eval/goldens/against-wall-bath.arch", "0beb00aa8d53097b094015641cf405ffc51906c0d8e73ffed9ca0d0d53cdb591"],
  ["eval/goldens/anchor-furniture.arch", "d0cdcc6424ae2919c8b662dbe1e8331ec6326aa218f126df7dffde2d2e51085f"],
  ["eval/goldens/attach-openings.arch", "617ce2770236f6bb3cb5f7c17985c8fa7e7491266392a2f407fddd466f7d3864"],
  ["eval/goldens/bungalow.arch", "2dd3b1c94834fe56f913b8d569de45d9c535352989f0be2b1d2ec5c0c7542916"],
  ["eval/goldens/compact-studio.arch", "a7ccfca0f1d7b647a3504844afa39ad7eef477cbc234da93405395640563ac29"],
  ["eval/goldens/core-and-shell.arch", "c8a9da404d055a30e123def89980244de52c81aea6a8b2dfc44626414788a13b"],
  ["eval/goldens/dims-auto-cottage.arch", "fc95c51a41b795eb80ac4c0bf40825b7d0da14b3cace9c95b73fcfe95bed02c2"],
  // RM9.299: fridge redrawn (was 312847c1)
  ["eval/goldens/galley-kitchen.arch", "dd437cf1323e197bef04b07bdcf468b6f9cce0856919675bb555b6b569449275"],
  ["eval/goldens/l-shaped-flat.arch", "a7b3ecdc3e464a43f00a52bd3e0247e0ed6889e121f3a20e98ce18225daca46e"],
  ["eval/goldens/office.arch", "f394aabe8b4a39dc550664503f87cb696134bb27f429996408675bfbdb922a70"],
  ["eval/goldens/open-plan-loft.arch", "0f64c0a0516dd18e74f7444d7001d963219213b7d53414b56bf7ffa8d6764fa6"],
  ["eval/goldens/reception-suite.arch", "6f0bea0ee8fa5a9fc77bba7c1784f4c80112dc408632e9d91f9bc7c329b1bd1c"],
  ["eval/goldens/relational-studio.arch", "77457febe1ff4821f7899bcbe084b1375699367e66acdb1fea53ff31123dc64a"],
  ["eval/goldens/scripting-units.arch", "ce53f73791510fe9716df4d1fe58472b38aaf517a37545fdc2230f657a8a02d8"], // a shell an exterior wall divides has its gross area (was 9d273c35); a wall between two enclosures is not in the gross area (was b5cd8ba4)
  ["eval/goldens/sized-bedrooms.arch", "0d6cb81a6a118b56fdffcad61ecfe06a24a6a8fd8250bf4ff47d528762db1359"],
  // RM9.299: fridge redrawn (was b9aec50d)
  ["eval/goldens/sized-kitchen-flat.arch", "701f4a735a021b7c4431e45ae5dec4e055ae346dd1926f6aa3d63a9ab4648a5c"],
  // RM9.299: fridge redrawn (was 23e512a1)
  ["eval/goldens/sized-office-mix.arch", "387742a2399f2bd52a51874546e89ad08d23a2013eb65efc277feb0c03c88503"],
  // RM9.299: fridge redrawn (was c4a3f22b)
  ["eval/goldens/sized-wet-room.arch", "6de77e3d38b7a1e4abc4860e5e5f0cda8365e9fe46aaa6d66ceeb252f79441c1"],
  ["eval/goldens/strip-attach-clean.arch", "8c2005bcb8f883157bba82d621c2289f3bd515123406351cab46c4380e2eb003"],
  ["eval/goldens/strip-corridor.arch", "96e675ed7af30b91846458e7827eea187198ff48c02e318a8571bc1472492088"],
  // RM9.299: fridge redrawn (was 627e3d8e)
  ["eval/goldens/three-bed-2bath.arch", "ab24c116ab676c522c580364203dd0a1b86d2ca2481626520e44e54618edce20"],
  ["eval/goldens/two-bath-flat.arch", "931439dd0c739e954ba79a5723c552119047042b4dcdd794d6a2a1e945147b91"],
  ["eval/goldens/two-bed-hall.arch", "cd4d436c3d42988f559f77668bb9d5d8062d569c30433d4af9352d1e6de4ea53"],
  ["eval/faults/blocked-doorway.arch", "9b28603c677428ebcdbdbdef008a65e4bab54d99e8341b75a64642ea1b11d293"],
  ["eval/faults/combined.arch", "f6a73b0a53b94c70f65697d2cfaefa4e1dbdf76281274f527bbab8a19fbf2ab6"],
  ["eval/faults/furniture-through-wall.arch", "967b43f06cf645f2573a64da0c070f139a3e22b034fc9db8d0317c0c3475b572"],
  ["eval/faults/off-wall-door.arch", "e2f0339fd667c0fb4f48ff0ef6106a9ed7f4093d46d2385645f690777cbcafce"],
  ["eval/faults/off-wall-opening.arch", "f9bacff6744869c593495aeaf70bbad14fd83120ea1f6ac68b707689c0a93377"],
  ["eval/faults/off-wall-window.arch", "d7d4661ff74975a2165205c68bc0d9f10d8e7ead04c17322e2674408cd84caae"],
  ["eval/fidelity-plans/capped-wet-room.laundered.arch", "7c2981396af8b782810c0102809a9682c75bdb4db0639e2e76e46649b701e48f"],
  ["eval/fidelity-plans/four-bed-cap.laundered.arch", "7525664fdfbc475e349688370a01847126943c7d26483d31e7a1c29a9e19ded8"],
  ["eval/fidelity-plans/min-bedroom-flat.faithful.arch", "6e8ae65bfd5460f13e0b71a9c735ca3055b193bf18ce2b8e6b6f739ac7e790ee"],
  ["eval/fidelity-plans/min-bedroom-flat.laundered.arch", "caf68eb87bb0adc1656ebc9fc14291568e9fe4f87385d81cbafa5d1e5526efd7"],
  ["eval/fidelity-plans/over-programmed-flat.laundered.arch", "c90343386ad0401fd4dc52357c14783b264e00e5ce8db0a0791c5e1c50cab3da"],
  ["eval/fidelity-plans/two-bed-min-area.faithful.arch", "fc39790ad0866896d9ed268fbe8457374d96851b050197467ffffa494363c75d"],
  ["eval/fidelity-plans/two-bed-min-area.laundered.arch", "72254b54feb01c6d6db6a523968090e011b30647624b6912476497d1fa019726"],
  ["eval/fidelity-plans/wide-doorways.faithful.arch", "c1426b13fafdc78a243d7ab69df80af192ae687450b7ef0289ec2433e01e155e"],
  ["eval/fidelity-plans/wide-doorways.laundered.arch", "3402f681ffa3c1539560e5264060501a1b581b3aedb320b17ee02ccbe900f23c"],
  ["inline:gable-ceiling", "095f708d25ff9ccf6947809717c8727b7fae42e8a72a4bb69f75947be5a83c40"],
  ["inline:gable-ceiling-flat", "095f708d25ff9ccf6947809717c8727b7fae42e8a72a4bb69f75947be5a83c40"],
  ["inline:mono-ceiling-flat", "046ed1aaa06873e63f0984b5ccadb1fb6e4abcff0ed9fc12eb4d62dee4e028ac"],
  ["inline:constructed-section-degrees", "5edfd2f9ac33799ce7c78984e720e53d37fac31c1dcf90aaeba90e260c573cab"],
  ["inline:polygon-rise", "321584850150ada8672e5634e725127ba0825e09394dfac6c300cc87c2975b0d"],
  ["inline:refused-kneewall", "e42925fafe67d24d77fe60eb9f149459003911b100afd678a46a97fe1ac75c03"],
  ["inline:refused-collar", "6fcc4f13f1acefdf0d0d24f697718e269a94c9ef97d0cd887cfca47031633f83"], // RM9.464 (was 813f48b5): only the refusal's sentence moved, "must lie above `ceiling`" to "must lie no lower than `ceiling`"; swapping it back gives 813f48b5
  ["inline:slope-as-names", "d7b3d475cc4449e680a2a4ac9943cb4730cd1e6da1ca1b44002fe6b985142d82"],
  ["inline:slope-reassigned-after-roof", "8ad06fdabb16d1baed81561d579c39c587e371c5607bf7a4427d4466d55a4f9a"],
  ["inline:slope-called-after-roof", "b6fa7ba4895953097cf59afe2b48756f208a8413dea8b05afcef2546c12c640e"],
  ["inline:slope-after-flat", "360232154bc5bf752d7ea5d8f75dadc345b12fac78c26362dd47549cfe2d8472"], // roof status (was 8361f0c7): its `E_PARSE.expected` gains `status`, a new roof clause; taking it back out of every `expected` gives 8361f0c7
  ["inline:malformed-after-ceiling", "e7179989e5fa480cb902079ba30a5cc0d52eff632375dd0dc4fca753a6bd3489"], // roof status (was 6600d7fe): its `E_PARSE.expected` gains `status`, a new roof clause; taking it back out of every `expected` gives 6600d7fe
  ["inline:placed-gable-turned", "6c5015c500c4b801c1426bc1b796618329941c0e9e7573effe8512a98ac0146a"],
  ["inline:collar-edge-snap", "279d0bef3c0fff1ef0a561e5cff29f528c69fcecab6683fe40114ae8ff9e5186"],
  ["inline:attic-before", "bfd36afc58af85d4f182540a28ec674956000752ab619d069792c67a447c0a22"],
  ["inline:attic-flat-2000", "bfd36afc58af85d4f182540a28ec674956000752ab619d069792c67a447c0a22"],
  ["inline:attic-partition-void", "a69b5a80812bda51260cd9d6ccd6f88fdf15be9239095fe62515c1f599db81d7"], // a wall end stops flush, or is cut to the wall it meets (was 8ec61d2c)
  ["inline:attic-partly-covered", "2246d502c56708f506cacf52bb090b5b65033966eeaeb67d04a90ebcedc66a46"],
  ["inline:gable-attic", "cb74bc75081f7cfb4e4aed3ee3c3257ad6a1ac358c57cc76fdcc55055d39b51f"], // a wall end stops flush, or is cut to the wall it meets (was 33bc7172)
  ["inline:wing-attic", "c5586e57049a76661bedc1a97fbe5281fa4a29445e84458646a1e937c5e14661"], // a wall end stops flush, or is cut to the wall it meets (was 4d06d014); a shell an exterior wall divides has its gross area (was a856ac25); a wall between two enclosures is not in the gross area (was 612cba12)
  ["inline:section-attic", "fc80c8f0bed2277c53217990a91c3381554244d0b85526bb6bcd5623e3e1439d"], // a wall end stops flush, or is cut to the wall it meets (was cecaa897)
  ["inline:low-attic", "523cab282929bf63866eee1d901374a573bbe7d81cecae234e0749e028957529"], // a wall end stops flush, or is cut to the wall it meets (was ecbd4954)
  ["inline:two-own-roofs", "87af0988672ad148f7c8aae1743d86043baeb67c676f48e92793c7099ac6ff96"],
];

/** `[row, digest of the clear-height surfaces]`, including the carried attics without a flue. */
// biome-ignore format: a row stays alone on its line, the one shape the secret scan reads as a digest row.
const CLEAR_HEIGHT: [string, string][] = [
  // RM9.200 wide rule: each room with no lining on a storey with no measured headroom is named (was c7c7d5a2)
  ["test/fixtures/roof-planes/entry-canopy.arch", "7fbfe11edcddbf22e95921b4986b0653dbfeba52b4643a94091b2b80d17d05b4"],
  ["test/fixtures/roof-planes/gable-room.arch", "9b754de2ab55068b6417184d6f52fbd7cfea8f6942caefaeb1fe56d734a571be"],
  ["test/fixtures/roof-planes/measured-living-room.arch", "1f1e84e3e7ebf33586e10378d82d9e7dfa4a2830a5d913066af0764869d7a219"],
  ["inline:gable-ceiling", "abfaf894b269dca7aac51df34cbd061e430eea6b040d58f8303b8a232927f8d8"],
  ["inline:gable-ceiling-flat", "35deba3fd26f5ee571f2980999e10981a8cc13d7244ae0885bdd98f6153f9c1f"],
  ["inline:mono-ceiling-flat", "472fd692aaa3dab6ed9ab38f5a685cb13a50f8281b58dc85e5b2e1247f3cf789"],
  ["inline:constructed-section-degrees", "7900dfb06b7a60809ce8f5b93bafc4282d88e32ae05dd1f621f4957177628595"],
  // RM9.200 wide rule: each room with no lining on a storey with no measured headroom is named (was 0781dd05)
  ["inline:polygon-rise", "5b5402831650568b3d2eb937c09a0d25ac28e0d5b3133f275e52848dd8dec9ad"],
  ["inline:refused-kneewall", "b7adaa6550e5a51e8c3a270a07e5e21d1beeed66d6a44d4b12995b2952b41f41"],
  ["inline:refused-collar", "8cd4bd7797884cafb00118d5aec5c89dfea5cf9e6cd715f3c14156ea56289910"], // RM9.464 (was 3d9daee1): only the refusal's sentence moved, "must lie above `ceiling`" to "must lie no lower than `ceiling`"; swapping it back gives 3d9daee1
  ["inline:slope-as-names", "5b0eff456a420d9bbcb1635582ed22edbb2ca7d82b6fdb78ae8828cc6369d240"],
  ["inline:slope-reassigned-after-roof", "2aedd364b81842d3f7b81fe1d98873632adf911cbf0a110c9f37080d8848dd3a"],
  ["inline:slope-called-after-roof", "595a3e1587ba0466e0dc460e089ae785c10d6453b775759f3d0889c52f21aa7a"],
  ["inline:slope-after-flat", "f3d6b6bf1dd392cdfc4bab5d217882406378591a9b98747adc09cbf165152053"], // roof status (was e66b2017): its `E_PARSE.expected` gains `status`, a new roof clause; taking it back out of every `expected` gives e66b2017
  ["inline:malformed-after-ceiling", "4b3d2561ab741be44ee4791303cbb484f03d47b823df5608e77cfe07202352cd"], // roof status (was f397ed28): its `E_PARSE.expected` gains `status`, a new roof clause; taking it back out of every `expected` gives f397ed28
  ["inline:placed-gable-turned", "fa0e3783a0f48589b3fd803d17f1f0aefd8f156758a6582e384d8fee4014b8bb"],
  ["inline:collar-edge-snap", "a4495eec946d1cf30076b963d8c073f0bd50ebd8ef1aa97a12f3e9669a4813d0"],
  ["inline:attic-before", "32551e38569b159f20bac492d82326774f828c7a3775676af360787043a5e228"],
  ["inline:attic-flat-2000", "17e4e5c9a840c495e815df6e350462656e963511e7b03976434775fdcc09c612"],
  ["inline:attic-partition-void", "9f90a54839a84fb34aab8e3a308f406c74185e9ff8272343b4f475583063dc99"], // a wall end stops flush, or is cut to the wall it meets (was 4049aaa0)
  ["inline:attic-partly-covered", "688f3768b2586cb3c1d72b8453e79a065458a9482604393394caf2d8c30f7e7d"],
  // RM9.314 (owner ruling RM-D343): the hall's floor under the wing's lining goes to the 2 m band (11.93 to 7.21 m² under it), the 2.00 m line turns at the wing, the wing's ridge ends at its valleys (was 3a0657aa)
  ["inline:wing-attic", "1092296690cd116dc5da61fe28428b8026c43c78c3e92d4524119e36d8b2a7d0"], // a wall end stops flush, or is cut to the wall it meets (was d2b527f8); a shell an exterior wall divides has its gross area (was 4ef87584); a wall between two enclosures is not in the gross area (was 2ff9082e)
  ["inline:section-attic", "779dafc5d1637fe42ca131084a037090640472dcdd84e7e5b6f7f4edf757e9e4"], // a wall end stops flush, or is cut to the wall it meets (was 89c9e5e2)
  ["inline:low-attic", "89360b40b67873ff961ddb9829394abbdec5f9d489e57b89314c89ad9331638b"], // a wall end stops flush, or is cut to the wall it meets (was 7db56388)
  ["inline:two-own-roofs", "dfec8032d704d879ea9d5eee79f257e7819143ac87313a19440b0f260998264d"],
  ["inline:woflv-no-use", "100b2da74b425d10b4e4c3adf9cd50f92ac78b92acff04ef3b73393c3dde07ef"],
  ["inline:woflv-storage", "7be7d7a1983a5db025f4a67b8fd5caff87f7c29ba060ca24914b968350d6f127"],
  ["inline:woflv-terrace", "ab8279fbee9d40bd44f2ef7ccde8d9746b18354640ff21000f5f2df7294a22e3"],
  ["inline:woflv-stair", "ccfd525ecea212c0a24cea57e8a3c7a1530b081576b3416924a8631d003de997"],
  ["inline:woflv-column", "14a0ca0d98eb3a273c2d2357fc660fb0982f0d02babe962a782f6ed65f5626dc"],
  ["inline:woflv-fireplace", "e83623515ac6016a53ead619b9c5397189066cbb5734cd2a512bf7f537816e60"],
  ["inline:woflv-raised", "9dafc4074bcf31ecb07f9635dc099794146c5a6e9c9bc2e78cbb02cf5fd214ac"],
  ["inline:woflv-attic-before", "b989932f23bbb48c07f4e49dc79f8494620d5e6c7078152ccd8211eaf9c1f20a"],
  ["inline:woflv-attic-after", "50db95ac15230a58781cb39ab265d288d532f07ca45a64ab881135b7040b2a0b"],
  ["inline:woflv-partition", "f04a00b4322abfa7f39a2b5bd0056a361bcb4fd33ed0a9c81a1c8615f87e399b"],
  ["inline:woflv-partly-covered", "3d8b49bdbab85e36700b089a94e29d0fb13c898e9965016d263f0ea5b882b875"],
  ["inline:woflv-round-room", "f7dd29279a9d3ee3a198d127b93d5463a0958b057896d05d8d01f539b87fddfd"],
  ["inline:woflv-overlap", "02db10f4675d0984d6988df7e56563871459cf97b2f4eda2547242db4b66bc46"],
  ["inline:woflv-lift", "9e8f1596d7fc62951549c728fd0f1a914da874d5231fc5fa11e785718ee95955"],
  ["inline:woflv-escalator", "261a46c01eeb280ae9ef49bb33c53bea0eb50ecaeef77ca02bd28504fb33cadf"],
  ["inline:woflv-sliver", "d8b4a5515f99f15cab37f6d68d7ba0fbbea597027bc15a4777bac4df88ed5214"],
  ["inline:woflv-l-stair", "5c97d9f9a44664e79c0a8cc5a8fae674b2b572ac377764a26e6032a176ce79d2"],
  ["inline:woflv-column-in-wall", "19c0f5a7ef2bef905e9008433adb53492da09b1d598edf7dbabfc3f799329305"],
  ["inline:woflv-column-in-partition", "d9e71ca8a0e9dbf6dcd3a148879254b1a3993db5daeecfeab3e8cca988803834"],
  ["inline:woflv-stair-in-partition", "908a37db6faaee6931be000157898c9708242e0ec4a205e02f03c6debb7add36"],
  ["inline:woflv-column-on-floor", "485f43655b9e20e90e29028dd1f4b947fcd042b0802cf779cee661e06b59050b"],
  ["inline:woflv-pile-400", "91c9eeb6d4773874bf5fc65a67204f2d6e02ebdc27a5889e35985849c820cae6"],
  ["inline:woflv-pile-720", "58d9f07bab544eb44b8aefcf8906017ad11047d99453b85085da969282a44813"],
  ["inline:woflv-turning-stair-roof", "07e0a540a3aea32d0612a1497cb461230676732ee6c511210eaf8878d40b98a5"],
  // RM9.200 wide rule: each room with no lining on a storey with no measured headroom is named (was f0da9476)
  ["inline:stairs-attic", "ef5e1b1cdd45002795aa4b572873fc32e2ee2bde6a8c9a28b9639077fbb382d8"], // a wall end stops flush, or is cut to the wall it meets (was 206c4213)
];

const GABLE = "inline:gable-attic";

/** Those whose gables, on that roof's line, leave the exterior ring open without it. */
const RING_CLOSED = ["inline:wing-attic", "inline:section-attic", "inline:low-attic"];

/** `lint()` of a plan of several storeys with no lower roof handed to its rules: what it was before one was read. */
function lintWithoutRoofs(src: string): Diagnostic[] {
  const { ir, levels, plan } = resolvePlan(src);
  return lintStoreys(ir!, levels, DEFAULT_RULESET.tolMm, { plan, roofs: () => () => undefined }).flatMap((st) => {
    const ctx = buildLintContext(st.ir, DEFAULT_RULESET, LINT_RULES, st.building, () => {});
    return LINT_RULES.flatMap((r) => r.check(ctx)).map((d) => ({ ...d, level: st.level! }));
  });
}

const ROWS = new Map(roofStoreysLawRows().map((r) => [r.name, r]));
const allRows = new Map(ROWS);
for (const r of woflvLawRows(REPO_ROOT)) if (r.name.startsWith("inline:")) allRows.set(r.name, r);
allRows.set("inline:stairs-attic", { name: "inline:stairs-attic", src: STAIRS_ATTIC });
for (const name of corpusFiles({ dirs: ["test"] })) {
  if (!allRows.has(name))
    allRows.set(name, { name, src: readFileSync(name, "utf8"), dir: dirname(join(REPO_ROOT, name)) });
}
const CLEAR = new Map(CLEAR_HEIGHT);

const worldOf = (name: string) => {
  const { dir } = allRows.get(name)!;
  return dir ? makeNodeWorld(dir) : undefined;
};

/** Whether any storey of the row has a roof plane, its own or an imported one, or the original law pins a refusal. */
const planedOrRefused = (name: string): boolean => {
  // A plan with no `level` has its one storey in `ir`.
  const { ir, levels } = resolvePlan(allRows.get(name)!.src, { world: worldOf(name) });
  if (!ir && levels.length === 0) return ROWS.has(name);
  const storeys = [ir, ...levels.map((l) => l.ir)];
  return storeys.some((s) => s?.elements.some((e) => e.kind === "roof" && (e as RRoof).surfaces));
};

suite("a roof carried across storeys — the byte-identity law", () => {
  it("the table and the rows are the same set", () => {
    expect(BASELINE.map(([name]) => name)).toEqual([...ROWS.keys()]);
  });

  it("pins every roof plane except the gable with flues, plus the original refusals", () => {
    expect(allRows.size).toBe(615); // ST.4: a stair that ends on winders, no roof (was 614); RM9.376: two appliance pairs (was 610)
    const due = [...allRows.keys()].filter(planedOrRefused);
    expect(CLEAR_HEIGHT.map(([name]) => name)).toEqual(due.filter((name) => name !== GABLE));
    expect(due.filter((name) => !CLEAR.has(name))).toEqual([GABLE]);
  }, 30_000);

  it.each(BASELINE)(
    "%s: the surfaces measured before a roof was carried",
    (name, standard) => {
      const { src } = ROWS.get(name)!;
      const world = worldOf(name);
      const closed = RING_CLOSED.includes(name);
      expect(defaultDigest(closed ? { ...API, lint: lintWithoutRoofs } : API, src, world)).toBe(standard);
    },
    30_000,
  );

  it.each(CLEAR_HEIGHT)(
    "%s keeps both facts and both overlays",
    (name, clear) => {
      const { src } = allRows.get(name)!;
      const world = worldOf(name);
      expect(clearHeightDigest(API, src, world)).toBe(clear);
    },
    30_000,
  );

  it.each([...allRows.keys()].filter((name) => name !== GABLE && !CLEAR.has(name)))(
    "%s has no measured floor or overlay ink without planes",
    (name) => {
      const { src } = allRows.get(name)!;
      const world = worldOf(name);
      const d = describePlan(src, { world, facts: ["headroom", "woflv"] });
      for (const level of [d, ...(d.levels ?? [])]) {
        const { headroom, woflv } = level;
        if (!headroom && !woflv && !level.rooms.length) continue;
        expect(headroom!.rooms.map((r) => r.id)).toEqual(level.rooms.map((r) => r.id));
        for (const r of headroom!.rooms) {
          expect(["no-lining", "curved-room"]).toContain(r.omitted);
          expect(r).toEqual({ id: r.id, omitted: r.omitted });
        }
        if (level.rooms.length) expect(woflv!.totals).toEqual({});
        expect(woflv!.rooms).toEqual(
          headroom!.rooms.map((r) => ({
            id: r.id,
            withheld: "coverage",
            withheld_by: [r.omitted],
          })),
        );
      }
      const drawn = (overlays: ("headroom" | "woflv")[]) => {
        const { svg, pages, diagnostics } = compile(src, { world, noCache: true, overlays });
        return { svg, pages: pages?.map((p) => p.svg), diagnostics };
      };
      expect(drawn(["headroom", "woflv"])).toEqual(drawn([]));
    },
    30_000,
  );

  it.each(RING_CLOSED)("%s: lint() moves by its two ring warnings, and by nothing else", (name) => {
    const { src } = allRows.get(name)!;
    const before = lintWithoutRoofs(src);
    const ring = before.filter((d) => d.code === "W_EXTERIOR_RING_OPEN");
    expect(ring.map((d) => d.level)).toEqual([3, 3]);
    expect(JSON.stringify(lint(src))).toBe(JSON.stringify(before.filter((d) => !ring.includes(d))));
  });
});
