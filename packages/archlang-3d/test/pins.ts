/**
 * Pins read by more than one place: `test/glb.test.ts` and `scripts/prove-pack.ts`, which compares
 * the installed tarball's bytes with them.
 *
 * `PIN_GENERATOR` is the `asset.generator` the laneway digest is taken with: fixed, so a version bump
 * leaves the pin alone and a moved digest always means moved geometry or a changed writer. A real GLB
 * names the package's version (`GLB_GENERATOR`; `test/glb.test.ts` says so).
 */
export const PIN_VERSION = "0.0.0";
export const PIN_GENERATOR = `archlang-3d ${PIN_VERSION}`;
/** A Scene3D's `meta.tool` as a pin hashes it: both versions `PIN_VERSION`, so a bump of either moves no pin. */
export const PIN_TOOL = { archlang3d: PIN_VERSION, archlang: PIN_VERSION } as const;

/**
 * RM9.316 on 2a1f0a0b4. Previous SHA-256
 * 2b7c1f6f567cd46f33ac063e1a91d213c62fadec74af50a343ae52d4ce71be84
 * New SHA-256
 * 6672e4937833d32e9eba25e9777251f7f3d7990b566d10e4998ad4273b86fdce
 * Both chair stretchers move inwards. The mattress of bed_8 and
 * both chair seats shade their level caps as a single plane. Restoring the two
 * chairs' shells and main's normal weights reproduces the original GLB.
 *
 * laneway-house's GLB, SHA-256, written with `PIN_GENERATOR`. Taken on Windows / Node 24 at the commit
 * that adds the GLB writer (card A4); it moves with the Mesh3D (`LANEWAY_MESH_SHA256` in
 * `mesh.test.ts`) or the writer, and only with a reason recorded in the commit.
 *
 * Moved by card A2b (was bef25c7b…) with the Mesh3D alone: T0 furniture and the split wall bodies.
 * The writer's one change (a `wall:demolish` material) writes nothing for a plan without one.
 *
 * Moved by visual-assets cards V1–V3 (was 4bcbf8e0…) with the Mesh3D (the refined T0 furniture)
 * and the writer: a T0 piece's node now holds one primitive per material slot, material
 * `fixture:<slot>` from the shared palette (`src/materials.ts`). A node without slotted shells is
 * written as before: laneway's GLB with its furniture nodes removed hashes to 5d21c0d4… before and
 * after. 47 264 → 110 528 bytes.
 *
 * Moved by visual-assets cards V5/V6, red-team round 1 S3 on PR #461 (was d0c91a31…) with the
 * Mesh3D alone: the stove's oven door is now an `appliance` part with a dark `screen` window (the
 * core's `stove` material, V-D2), so its node gains an `appliance` primitive. With that stove edit
 * undone the GLB hashes to d0c91a31… exactly; the writer is unchanged.
 *
 * Moved by visual-assets card V9 (was 0b934378…) with the Mesh3D (each floor's `extras.finish`)
 * and the writer: every building material reads the one palette the viewer reads
 * (`KIND_PALETTE`, `FINISH_PALETTE`, `materials.ts`) instead of the writer's own massing colours,
 * a floor is written in `floor:<finish>` (laneway: `floor:timber`, `floor:tile`) and a window's
 * frame and glass in `window:frame` and `window:glass` (translucent, as the viewer draws it)
 * instead of one `window`. The binary chunk (every vertex and index) is byte-identical; only the
 * JSON's materials, the primitives' material indices and the three floor nodes' extras moved.
 * 111 908 → 112 436 bytes.
 *
 * Moved by product-roadmap card RM8.6 (was fe9df0cb…) with the Mesh3D: the 20 trim nodes of its
 * doors and windows (`lining`, `casing`; `reveal`, `sill`, `board`), and the three materials they
 * add (`window:reveal`, `window:sill`, `window:board`; a door's trim is written in its `door` oak).
 * The writer names a part's own material only where the shared palette has one
 * (`bodyMaterialName`); with the 20 nodes taken out of the Mesh3D the GLB hashes to fe9df0cb…
 * exactly. 112 436 → 137 844 bytes.
 *
 * Moved by RM9.6 CV13 split (PR #996, ruling RM-D73): the example source was edited, laneway-house gains
 * two chairs at its table (`chair_13`, `chair_14`) (was 73182a46…) with the Mesh3D alone: two `furniture:chair_*` nodes; the
 * writer is unchanged. Its table is named `t_dining` (was the auto id `table_6`), so the chairs can
 * face it. With those two nodes and the chair's two ledger rows taken out of the Mesh3D and the table's
 * id put back, the GLB hashes to 73182a46… exactly.
 *
 * Moved by RM9.6 CV11-examples (was 4ed1ffaa…) with the Mesh3D alone: the example source was edited
 * so the stove has a worktop abutting each side; a new `furniture:counter_15` node, and the stove
 * and sink nodes moved along the run. The writer is unchanged: the base source reproduces 4ed1ffaa…
 * exactly on this tree.
 *
 * RM8.12 (was fe3207f7…): the bed, sofa, two chairs, table and wardrobe change the vertex
 * and index data. The writer and PIN_GENERATOR are unchanged. Restoring the six previous
 * sets of shells reproduces the old GLB, including the header and material bindings.
 * Round 1 (was 3782713d…): the two pillows return to 120 mm and the four sofa feet
 * extend into the arms. Only their vertices move from 2bab91f9f. The generator stays fixed.
 * RM8.13 (was 9c6d4c75…): the new WC, basin and tray sections and the four stone
 * bevels move the vertex and index buffers. With those seven shell arrays from
 * f100a6fd5 the same writer and PIN_GENERATOR recover the old bytes.
 * RM8.14 (was 8bf4585ae131cc804a61014a2b6d14c507c633713dc31867312341e692af42f8):
 * NORMAL and crease vertices, shared accessors, local furniture coordinates with node translations,
 * and new wall, floor and fixture colours. Mesh3D is byte-identical. Writing it with the writer
 * and palette from 71772438c and the same PIN_GENERATOR recovers the previous digest.
 * RM8.14 review 1 (was 96177f35737a08b6f11e1719d0f076a4b83dd2b713c51d1e668a380dd5911e75):
 * area-weighted corner normals and the revised wall, timber and tile colours change the GLB.
 * The main digest above still reproduces from these shells with the main writer and palette.
 */
export const LANEWAY_GLB_SHA256 = "6672e4937833d32e9eba25e9777251f7f3d7990b566d10e4998ad4273b86fdce";

/**
 * The GLB of every test-corpus plan that builds (the shipped examples and the stress plans; none
 * writes `site { ground }`), SHA-256 by plan name, written with `PIN_GENERATOR` (card RM9.427,
 * `test/site-ground.test.ts`).
 *
 * Taken from `main` at 32e676491, which has none of that card: its own code built and wrote them, on
 * Node 18, 20, 22 and 24 on Linux, all four alike.
 *
 * A new or edited example: take it again from the code before the change. An intended mesh or writer
 * change: first check that the old code still gives this value, name the plans that moved and why, then
 * take it from the new code.
 *
 * RM9.288 (approved on PR #2349): garden-house, hillside-villa, townhouse, turning-stair and two-storey move. A stair's newels and handrail stand inside the
 * opening of the slab above instead of in the slab. Putting back the old railings, those of the voids beside them
 * and their `void-rail-trimmed-at-stair` rows gives the old values.
 *
 * RM9.547: courtyard-family moves. The assumed flat roof is open over its patio; no other node changes.
 * RM8.6c (2026-12-25): relational and two-bed move. A passage named after its two rooms (`open between a and b` with
 * no `id`) has its lining and casing, as one with an `id` had, except at an end where none of its wall is left. Taking
 * those nodes and their ledger rows away, with the old `opening-trim-omitted` rows back, gives the old values.
 * RM9.609 (coordinator's approval on #2477, 2026-12-26): aquarium and hexagon-pavilion move. A round wall and the walls
 * that end in it are cut at the same points, so the slivers up to 2 mm deep between their chords are gone. The code
 * without the change still gives the old values.
 * RM9.617 (coordinator's approval on #2512, 2026-12-26): aquarium moves. A straight wall runs along the rotunda where
 * the door `d_rot_n` stands, and the piece over the door is now cut at the same points as that wall: its outline gains
 * 865 mm², and the straight wall has 100 triangles for 92. The code without the change still gives the old value.
 * RM9.934 moves corner-cafe (was 91e81f0e), courtyard-family (was 2606f472), furnished-flat (was 1ceff6b5),
 * garden-house (was c3177cf2), hillside-villa (was c85de94a), practice-office (was 4ceda5de), relational (was
 * 7e362d0c). A symbol that draws its own seats is built on the top and the seats the plan draws (`symbolSeating`):
 * a `dining_table` was one top over its chairs' places, and the other seated pieces had their seats beside the
 * drawn places. Only those pieces' nodes and the ledger rows of `dining_table` (height, material) differ from the
 * old values' code.
 */
export const NO_GROUND_GLBS: Readonly<Record<string, string>> = {
  "accessible.arch": "dd40ce66d84b073ea86a0c488c074917fae024829975633d49eafd84a5ed51a3",
  "aquarium.arch": "2ad12f277275ad4affdb2b01bc216580b0af39bd198238375c73a91f99ca77cf",
  "attached.arch": "9cb94a7fee8a1d1be2bb9c14de1beb661550ce66f05f42407bab42db85003193",
  "bungalow.arch": "5d09b4a58c84bff34b3696c1008ab6893979b72ff1027106d99369e52c961ee4",
  "classroom-block.arch": "1fadc91d41efe3e3abd97f1567c1ab6a1ba9821abae6f97a97ab3ef98ef8c94f", // RM9.510: a free wall end stops on its last point (was 1d249027). RM9.542: classroom-block's first pupil pan stands 25 mm along its wall (was 2dc8654e)
  "clinic.arch": "df524b98e5f810606b52e0f7c0f6e7b88f0432dc7ef0fe2bb7cb1d280410d6cf",
  "corner-cafe.arch": "91e81f0e8f0a5b890e64a53988e9f007e776b8146d899d1e0e877174e1fa5a42",
  "courtyard-family.arch": "824e299bcdf86981b81991a34199a1b70ef8aea7e90fea7a2a3270c8cddb1786",
  "courtyard-house.arch": "8b326609c7b787bdb0c5639bb1ee503a4b1e11d922f0d0494821936a39cbfffb",
  "furnished-flat.arch": "116bcf32ed19bb155fbf2978d1ec4f5b8f7a4626b41f6246afc23ae41ba520a8",
  "gallery-l.arch": "1f4c8f41d03c5aaa465c660c9ac90e66e30f6684afe34d211f9b7b516d4dec7d",
  "garden-house.arch": "c3177cf21a11a71d27c895a552e0678f27d213d61df2b82a18ae0c97d36e86d6",
  "garden-loft.arch": "ced5e9028dff57043347a7769e1327ff00342144d2a841a4a6d7c365bcfdc283", // RM9.438: example source edited (was 35df1af3)
  "hexagon-pavilion.arch": "e9cb58d9d7a5a29025abaafb660bce44edef5ad295a851907266862df08d75a0", // RM9.510: a free wall end stops on its last point (was 20ae57d7).
  "hillside-villa.arch": "0f519d8ad1247ec9f0c30035b2a1716e3594d489776906d9e51d54e6b4df7cb4",
  "imports.arch": "302dd35e4b6f071c1472946eff0272bf2dbe1dba541bb7774f92d0a1b075c7e8",
  "knob-flat.arch": "5d42b3119eb1d63a8a6860e9341b201b03f1536d2c4d62d78c1cfd8276ecfa97",
  "laneway-house.arch": "6672e4937833d32e9eba25e9777251f7f3d7990b566d10e4998ad4273b86fdce",
  "library.arch": "b19f85930e1bf2dc397fe325420dfd709ca2b55f83ed1501189fa60e56749981",
  "materials.arch": "a4491ef71ba20709f9f970632881d648695100c88df40c34a68ee70ed43525f4", // RM9.424: the corner of two walls is mitred (was 32608081)
  "museum-wing.arch": "a9143e0a7950b7e2fc4fee74c0d7e29ddf2f99ada0f55d4e64802c44d0c9f83c",
  "museum-wings.arch": "895de6b8c64c1783ed8a03ee4a144663bdb9de6c790f0b011b307ad575177c58",
  "museum.arch": "28614f5fd5bd9c86a035eb7f0758fb548cb18e1cc828cf46c9f4ffd0b21e4ee3",
  "one-room.arch": "a179754c8a7e4c39d6b23f35a02a82444a72fa732d7360ac3ca77ee3a024a052",
  "parametric.arch": "9fc9e63fa39fb24101ab2a430201741f36b271515adf65b822d02fd120a78c58",
  "practice-office.arch": "4ceda5de140c5c2495f6f9bfe8fb8ce34f7c24ae0530bcdad49cf6d1ace848e7",
  "relational.arch": "091209fc9ed710d2d436f94c28226e8a6048c4123eb30ae7f9fd202156350c16", // RM8.6c: a passage has its lining and casing (was 1ff31ff0)
  "remodel.arch": "3b06753d01a7a80a7cc81be03bbbb5df4c3179f66ae2ee6ec67aafe9e88a0b5e",
  "sheet-notes.arch": "8fb5ebf9aca6be8b8dbe9433b64633539026ed11e169ed5eff7132aaefdc1b0d",
  "studio.arch": "7a18485af7a7bdd29d138428b5519a8b2b17a4c97ceafc123a822d2f236b1642",
  "terrace-row.arch": "fbe73d1c12ad158ef3fd752f3eeacec850f4e7db038c452067854734cd2c1f99",
  "themed.arch": "fac44c4b63f2bf89b3cb119d1fe9b481be55a7f3f6fc567e547caa427a3afb80",
  "tiny-house.arch": "88b34b104cc1a266589c51f934ff6a15511461f570406c3a7947890bb125f8d2", // RM9.438: example source edited (was 5ea8711e)
  "townhouse.arch": "1582d080ac65effc0e5a0a4636f52d522aee1a88e48aa9bafa504df3ec5debfb",
  "transit-hall.arch": "ed8dbb96bfd2033bd0890b1c7197d2757e98b9a5de0252b5ffd40adfc24a07a1",
  "turning-stair.arch": "d1bb98f3300230584fbe3d8ba6af358e46211de2d710462d7461e552c1fe3f6f",
  "two-bed.arch": "4e3387056f2cc068b76e8c14eba962bf8197329a3a4786d2ce440dd2ef6a63a7", // RM8.6c: a passage has its lining and casing (was cee1fb23)
  "two-storey.arch": "ec981e16f64c866360a43f074c668df83f66d14486ef4b178031a7a1f31090f3", // RM9.438: example source edited (was 93340a48)
  "s1-t-junction": "1cd87492f670e2f16ace6689b42a72f74a85b93da722596f1d3ece72ba26ec53",
  "s10-angled-door": "9696edcc9b9347707b9efa4c83eeab4b255f67ba09ca0a31753804ba8dfa029d", // RM9.510: a free wall end stops on its last point (was 4e7e3b95).
  "s11-mixed-thick-low": "c94a990cc85dc2109e3f31072f7fffa34803cbb9fa17d0108a3cc0d6c9d2907e", // RM9.510: a free wall end stops on its last point (was 8b9b2f4d).
  "s2-cross": "69a45d89d0fea16ed9ef86df67419312583c32c338fbf5efd8d1907c04831389", // RM9.510: a free wall end stops on its last point (was 53c80421).
  "s3-y-60deg": "5ddaab3303d77e4ea2305a1cd7b2efc5b8098f178e407f35ae49b6f40e079a0b", // RM9.510: a free wall end stops on its last point (was 49d836ed).
  "s4-mixed-height": "e89966048224de4570b946583e8a11ff0f834b497256782ac892a70b3f0f2f1a",
  "s5-door-on-arc": "0378e085cb1d29bbcdbd722639817259bf7eb494a0185845304ad3bb153f83bf",
  "s6-acute-20deg": "ac71feb3019809b83a916b33e6541b2c35807cd9fbf98f6c01e695c2c751a9a7", // RM9.510: a free wall end stops on its last point (was 0ead6b09).
  "s7-collinear-diff-thickness": "c0108dfc51ef858f81c752de988e00345a215d1e05f3ffb66302633a49fdd95f", // RM9.510: a free wall end stops on its last point (was 7618b17b).
  "s8-duplicate-overlap": "c60e256e3cf2baf192703d5465b338ba731723b660ed489463197eec2ca25b22", // RM9.510: a free wall end stops on its last point (was 1a0d2cab).
  "s9-sliver-parallel": "b08aad24f42bd639fe03be44032537105e0b9e176bb712bbc14833ae2f56629e",
};

/**
 * The Mesh3D of every plan above and the viewer's ground plane over it (`replayPayload().ground`): the SHA-256
 * of both as JSON (card RM9.432, `test/outdoor-steps.test.ts`). None writes `steps`. Taken
 * with the package's `src/` at d26b029c4, which does not draw them; it moves as `NO_GROUND_GLBS` does.
 *
 * RM9.288 (approved on PR #2349): garden-house, hillside-villa, townhouse, turning-stair and two-storey move. A stair's newels and handrail stand inside the
 * opening of the slab above instead of in the slab. Putting back the old railings, those of the voids beside them
 * and their `void-rail-trimmed-at-stair` rows gives the old values.
 *
 * RM9.547: courtyard-family moves, its assumed flat roof open over the patio, and the ledger says so. library and
 * s1-t-junction gain one ledger row each, `roof-over-no-room`; without it both give the old values.
 * RM8.6c (2026-12-25): knob-flat, relational and two-bed move. A passage named after its two rooms (`open between a
 * and b` with no `id`) has its lining and casing, as one with an `id` had, except at an end where none of its wall is
 * left. Taking those nodes and their ledger rows away, with the old `opening-trim-omitted` rows back, gives the old
 * values. knob-flat builds what it built: none of its passage's wall is left, and only its ledger row differs.
 * RM9.609 (coordinator's approval on #2477, 2026-12-26): aquarium and hexagon-pavilion move. A round wall and the walls
 * that end in it are cut at the same points, so the slivers up to 2 mm deep between their chords are gone. The code
 * without the change still gives the old values.
 * RM9.617 (coordinator's approval on #2512, 2026-12-26): aquarium moves. A straight wall runs along the rotunda where
 * the door `d_rot_n` stands, and the piece over the door is now cut at the same points as that wall: its outline gains
 * 865 mm², and the straight wall has 100 triangles for 92. The code without the change still gives the old value.
 * RM9.934 moves corner-cafe (was ca453331), courtyard-family (was 1287abcb), furnished-flat (was ad2ae3c2),
 * garden-house (was 32123cb0), hillside-villa (was 215e4a91), practice-office (was e1852a30), relational (was
 * dfb07b55). A symbol that draws its own seats is built on the top and the seats the plan draws (`symbolSeating`):
 * a `dining_table` was one top over its chairs' places, and the other seated pieces had their seats beside the
 * drawn places. Only those pieces' nodes and the ledger rows of `dining_table` (height, material) differ from the
 * old values' code.
 */
export const NO_STEPS_MESHES: Readonly<Record<string, string>> = {
  "accessible.arch": "53ba297a17834f9c11d05417d4b91bcaf059adbe89903f29b12915db534814b6",
  "aquarium.arch": "dc54f6cabda9c585d58c39c5f75a54e48e79cb0f138e9c9f87b77e271d0ec0d9",
  "attached.arch": "a734dc44aac26fa8e951a07ad95835f8c3ab1b3fe3087bc298fe2325e74aef2b",
  "bungalow.arch": "d42037c695a25544054b9f8c4e083f121911a9f8bf25d9775841127589782014",
  "classroom-block.arch": "89316767cd8f5425c847349786c262b38f813973f8aab3954b29bb65f743b6fd", // RM9.510: a free wall end stops on its last point (was aebc1f61). RM9.542: classroom-block's first pupil pan stands 25 mm along its wall (was 3b0f7446)
  "clinic.arch": "c440f2c8cc4ee1e68685717add5f2c201eb4a18d8c93f4eb2dc09570529e3dd9",
  "corner-cafe.arch": "ca4533310c2282e53f31606663943dceb3779fbf7e9c979b74da5388b07738a1",
  "courtyard-family.arch": "5340cdcf834f8bc3052022d28e62e0fd803b9f4f7e66448a732a0263f3a89a2d",
  "courtyard-house.arch": "28453e95836c5cccde64b56ed60d17ca624db1dac0862424a35795d950bbab9d",
  "furnished-flat.arch": "538595786ad064bcd60b13ade298594d426552199eebbbf519cc61c735fb81f1",
  "gallery-l.arch": "623e9afdf81176fe8e608c00ea5470a7e7d9f5b6fd8b96f075f88dc12b38d904",
  "garden-house.arch": "32123cb0e70131adc76de3927d40fdc0db94512d81cfec7c09019bc5c1913148",
  "garden-loft.arch": "92343d64ad335c50d837342585b2d4bab72d53817bdd374e01605cbee8aba85e",
  "hexagon-pavilion.arch": "3a16b4e4abae6723796588b26dda5356f4ab5d13f4e590482cfd297a0e84122a", // RM9.510: a free wall end stops on its last point (was dd7885d4).
  "hillside-villa.arch": "ad1dfcebaae528249a1ae1d4fa8fa62d2de30229137e08c8f58c7af3577c173d",
  "imports.arch": "4f2190f700290bda98d5227f95ee358eb96fb6d3b26ac4126daaabf8ba13dbca",
  "knob-flat.arch": "493314a1caa704e1b932d81ce300deeef09ffa74ceeda5dd01260e843426aec1", // RM8.6c: a ledger row alone (was b7392222)
  "laneway-house.arch": "dbf37ee6cc022fae7dd1d5916868a1a2e2921444701365ca0eb4eb2d766ae387",
  "library.arch": "73f01f03fa7abdd75be5e2063a00c6e59b6811c5f508f7730bf660b902a72007",
  "materials.arch": "ef07caf6d2fc7050bdc42cb0bf1dbf663b777d4f91c5aecb08d51307404a846b", // RM9.424: the corner of two walls is mitred (was 7921cee7)
  "museum-wing.arch": "8f34648eacd50c21e9e2152bfb1ca55a3532bdcea15324285c1324f9a603c4ac",
  "museum-wings.arch": "9ccc2f318828ac41ad7cc0db763da44390ae5b893bcb30532ecd9a92c24d4165",
  "museum.arch": "d21a2d5bbfbc67ecf0c48c3061603986f21c61f02d25dc7c1c4d51ba82503fd3",
  "one-room.arch": "d676cbba1460cc52f6b998a8d9234f314f42928f754114d106ed048dc93b5f45",
  "parametric.arch": "5d335059855baab6d8bf5f623e04724892ad5dbb9fdc3c53479644b90def0323",
  "practice-office.arch": "e1852a3048fa5f992d4c0c5197f326b6394a902269037d6fd72d10f8c80a1f66",
  "relational.arch": "7fa8490cac0c6717d34be3e003ffc756b7b231d1aca562c07ca4ad8bdddb3925", // RM8.6c: a passage has its lining and casing (was 9d11c6d6)
  "remodel.arch": "ed3c657b58919b14e97e0f3c3d77330f976e98ce4ee4af40dfee95626abec83f",
  "sheet-notes.arch": "5abc4e3d09c8496d45b9d3b5a18acdd20a1f2cb7b19ea20e4c93c4ca6aa28e42",
  "studio.arch": "4bf7c9c425a909b7fba1d5194103768889c04b4da37b02b0e487a7a11de7da5d",
  "terrace-row.arch": "77d37cc97c8a268f45ac96bc6bd633d91418735ea7c1a6570edcc1fb635dc27f",
  "themed.arch": "3ce4a1ed78d282ba29df63ec76cae5342e2ca06e660b3e5d4f0445f846d9de2e",
  "tiny-house.arch": "7446a502e78dd3e0521fabc081542bd5b694af14c1fab50ceb3c36d8150ea8ed",
  "townhouse.arch": "30d1c8775f4e3f878b036dd30516bf71af24d7da5c249538ab7a6d4ec4c848c7",
  "transit-hall.arch": "b7f52edd310998acb44c74b318d9bc0306dc8009b6cbd4a0bfdb906cad96fca9",
  "turning-stair.arch": "135321e3a9ab6e0a00090f5b20cb13a16d080dfbff2825f6fccc6faf50d0ac58",
  "two-bed.arch": "25c73a816c15fb75588f586c5816edab5131eeda4f8366aea1b0a61893193a5b", // RM8.6c: a passage has its lining and casing (was 00738913)
  "two-storey.arch": "0f9a1048108ef3b6ddb70adb3b81371026d123bb97f8c51126f687a4499cb1d7",
  "s1-t-junction": "116dab950715fe699f0944370e5df3f8a43bb1a768b03ff1cd53528bc1bbb364",
  "s10-angled-door": "97c5612ab4e42484512df264e0a7c4b73980aafd62ed779e529af33e4dc70356", // RM9.510: a free wall end stops on its last point (was 0d938f76).
  "s11-mixed-thick-low": "f6f04cf1be8175cb1f0bd28b640004f6e24fd943bcdd716009f4df3974e7ad91", // RM9.510: a free wall end stops on its last point (was 18b13fc4).
  "s2-cross": "accda73ff66820e2909ab69294eae158934cc568f68bfc9a633d1e3f666a5c2b", // RM9.510: a free wall end stops on its last point (was 485d6460).
  "s3-y-60deg": "c7e058adca49ba52cb291446032856283fa5f4d4e605599932f24afd72a4a54e", // RM9.510: a free wall end stops on its last point (was 52e92a75).
  "s4-mixed-height": "efd90e8fd24cbeea245bda6403208d2c1dd3e1116c9765e58036e3101cbe8c71",
  "s5-door-on-arc": "e9478a2721c0f806898ae61720773c76942f553a85876269d851ce1fa9f0d96f",
  "s6-acute-20deg": "3ae925e889eb7a5295bb0927ab5b520b8ded4bd15c5519d22e84a61b3746d797", // RM9.510: a free wall end stops on its last point (was d5d235e5).
  "s7-collinear-diff-thickness": "231f0698ad83108fc4c32e09117cb81920228b5b3e85ea5af8f633960ddd525b", // RM9.510: a free wall end stops on its last point (was 3f991914).
  "s8-duplicate-overlap": "b8931bd5c0827316da6be891d72ff475104726c24e31c3e0a7a2714b68bf545d", // RM9.510: a free wall end stops on its last point (was ebac214b).
  "s9-sliver-parallel": "661d52aae644709c9d27c266dea767286fcaea3b7b9e618f8f2c1c4990b9acd7",
};
