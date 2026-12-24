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
 * 12ef84dd515e8b0db179943b6f7431f16c28d8aea444d34984d1aa391699d62d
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
 * Separate walls cut to each other where they meet (was 12ef84dd…): as `LANEWAY_MESH_SHA256` (`test/mesh.test.ts`).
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
 * Wall ends (`src/geometry/wall-ends.ts`) moved 29 of the 49 here and in `NO_STEPS_MESHES`: with `wallEndCuts` giving
 * no cut, every row is as before. Free ends are flush in aquarium, classroom-block, hexagon-pavilion, s2, s3, s9, s10
 * and s11. A thick wall's square end no longer shows past a thinner one it meets in hillside-villa, materials,
 * townhouse, s1 and s6; s7's two walls in line step at the end they share; s8's two walls drawn on each other stop
 * flush. In the other 14 the outline is the same, and only the line where one wall hands over to the next moved.
 */
export const NO_GROUND_GLBS: Readonly<Record<string, string>> = {
  "accessible.arch": "dd40ce66d84b073ea86a0c488c074917fae024829975633d49eafd84a5ed51a3",
  "aquarium.arch": "5b61f722f6c4d2fdaa4e78dd7c65af62d8f17975fff6b83798be07d375132644",
  "attached.arch": "9cb94a7fee8a1d1be2bb9c14de1beb661550ce66f05f42407bab42db85003193",
  "bungalow.arch": "5d09b4a58c84bff34b3696c1008ab6893979b72ff1027106d99369e52c961ee4",
  "classroom-block.arch": "f1ae26e409e789dc32d979d8758694c2b9fb82e83e9730c140dc92b8b5f99927",
  "clinic.arch": "df524b98e5f810606b52e0f7c0f6e7b88f0432dc7ef0fe2bb7cb1d280410d6cf",
  "corner-cafe.arch": "91e81f0e8f0a5b890e64a53988e9f007e776b8146d899d1e0e877174e1fa5a42",
  "courtyard-family.arch": "9f9ce615864a9060eb5b74c23d88a0c30685e7e3f9620e8dad6f8ee07b741f7a",
  "courtyard-house.arch": "8b326609c7b787bdb0c5639bb1ee503a4b1e11d922f0d0494821936a39cbfffb",
  "furnished-flat.arch": "116bcf32ed19bb155fbf2978d1ec4f5b8f7a4626b41f6246afc23ae41ba520a8",
  "gallery-l.arch": "1f4c8f41d03c5aaa465c660c9ac90e66e30f6684afe34d211f9b7b516d4dec7d",
  "garden-house.arch": "d9b4a7202721fb9dcf25eb258233d3a6df5ba4b534212f06194db88e2277b885",
  "garden-loft.arch": "ced5e9028dff57043347a7769e1327ff00342144d2a841a4a6d7c365bcfdc283", // RM9.438: example source edited (was 35df1af3)
  "hexagon-pavilion.arch": "e9cb58d9d7a5a29025abaafb660bce44edef5ad295a851907266862df08d75a0",
  "hillside-villa.arch": "2a9ce4b6f1dc5f3c3d9ddbfd1e1bece2526f03145642a01ca7cb2870ee89b931",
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
  "relational.arch": "754a109d0859c816bdab186a035ce9b20bbcf6b8c90a38154f4fd0999446b40e",
  "remodel.arch": "3b06753d01a7a80a7cc81be03bbbb5df4c3179f66ae2ee6ec67aafe9e88a0b5e",
  "sheet-notes.arch": "8fb5ebf9aca6be8b8dbe9433b64633539026ed11e169ed5eff7132aaefdc1b0d",
  "studio.arch": "7a18485af7a7bdd29d138428b5519a8b2b17a4c97ceafc123a822d2f236b1642",
  "terrace-row.arch": "fbe73d1c12ad158ef3fd752f3eeacec850f4e7db038c452067854734cd2c1f99",
  "themed.arch": "fac44c4b63f2bf89b3cb119d1fe9b481be55a7f3f6fc567e547caa427a3afb80",
  "tiny-house.arch": "88b34b104cc1a266589c51f934ff6a15511461f570406c3a7947890bb125f8d2", // RM9.438: example source edited (was 5ea8711e)
  "townhouse.arch": "3c18159edbeb9f0d6568911f54fe1e0379a1965fbae2004666ded8edbfb42cf7",
  "transit-hall.arch": "ed8dbb96bfd2033bd0890b1c7197d2757e98b9a5de0252b5ffd40adfc24a07a1",
  "turning-stair.arch": "5b843d6aa80467c667afeb6cd05371d2571a6943333809c77c8aaba3d6afd900",
  "two-bed.arch": "ab417a478bc85b77dee7e67bc43b2893472e4f3dee7f3c089bcf3b4cc24b1132",
  "two-storey.arch": "15c1b539c1ae96715efccd4f954e892374102f712c01fa423c39564a2f5f8243", // RM9.438: example source edited (was 93340a48)
  "s1-t-junction": "1cd87492f670e2f16ace6689b42a72f74a85b93da722596f1d3ece72ba26ec53",
  "s10-angled-door": "9696edcc9b9347707b9efa4c83eeab4b255f67ba09ca0a31753804ba8dfa029d",
  "s11-mixed-thick-low": "c94a990cc85dc2109e3f31072f7fffa34803cbb9fa17d0108a3cc0d6c9d2907e",
  "s2-cross": "69a45d89d0fea16ed9ef86df67419312583c32c338fbf5efd8d1907c04831389",
  "s3-y-60deg": "5ddaab3303d77e4ea2305a1cd7b2efc5b8098f178e407f35ae49b6f40e079a0b",
  "s4-mixed-height": "e89966048224de4570b946583e8a11ff0f834b497256782ac892a70b3f0f2f1a",
  "s5-door-on-arc": "0378e085cb1d29bbcdbd722639817259bf7eb494a0185845304ad3bb153f83bf",
  "s6-acute-20deg": "ac71feb3019809b83a916b33e6541b2c35807cd9fbf98f6c01e695c2c751a9a7",
  "s7-collinear-diff-thickness": "c0108dfc51ef858f81c752de988e00345a215d1e05f3ffb66302633a49fdd95f",
  "s8-duplicate-overlap": "c60e256e3cf2baf192703d5465b338ba731723b660ed489463197eec2ca25b22",
  "s9-sliver-parallel": "18ce8ce4f6f690f691eb660e719a72e7be0c002430b724058aabd9767477a50c",
};

/**
 * The Mesh3D of every plan above and the viewer's ground plane over it (`replayPayload().ground`): the SHA-256
 * of both as JSON (card RM9.432, `test/outdoor-steps.test.ts`). None writes `steps`. Taken
 * with the package's `src/` at d26b029c4, which does not draw them; it moves as `NO_GROUND_GLBS` does.
 */
export const NO_STEPS_MESHES: Readonly<Record<string, string>> = {
  "accessible.arch": "53ba297a17834f9c11d05417d4b91bcaf059adbe89903f29b12915db534814b6",
  "aquarium.arch": "0133bf946dcc45a5ff14fded7c52d06a5d722384a1712de328024975a1cfd736",
  "attached.arch": "a734dc44aac26fa8e951a07ad95835f8c3ab1b3fe3087bc298fe2325e74aef2b",
  "bungalow.arch": "d42037c695a25544054b9f8c4e083f121911a9f8bf25d9775841127589782014",
  "classroom-block.arch": "6e602bb192104978f4dbda474e2189e508fa1f4abc41df372133997c7d95bc3e",
  "clinic.arch": "c440f2c8cc4ee1e68685717add5f2c201eb4a18d8c93f4eb2dc09570529e3dd9",
  "corner-cafe.arch": "ca4533310c2282e53f31606663943dceb3779fbf7e9c979b74da5388b07738a1",
  "courtyard-family.arch": "ee43bf655b136d71a5b46dd0427e9c06ee31dd30a0375b48cdefa13c003c5142",
  "courtyard-house.arch": "28453e95836c5cccde64b56ed60d17ca624db1dac0862424a35795d950bbab9d",
  "furnished-flat.arch": "538595786ad064bcd60b13ade298594d426552199eebbbf519cc61c735fb81f1",
  "gallery-l.arch": "623e9afdf81176fe8e608c00ea5470a7e7d9f5b6fd8b96f075f88dc12b38d904",
  "garden-house.arch": "67cd67ab92e9c59cf311cae9c285987ea21d31ee1cd403e6ec7d22db14480d02",
  "garden-loft.arch": "92343d64ad335c50d837342585b2d4bab72d53817bdd374e01605cbee8aba85e",
  "hexagon-pavilion.arch": "3a16b4e4abae6723796588b26dda5356f4ab5d13f4e590482cfd297a0e84122a",
  "hillside-villa.arch": "3fa73f6b8859f3b02f60607add08ea03e6d9fd8b3517866f56421723ff860d11",
  "imports.arch": "4f2190f700290bda98d5227f95ee358eb96fb6d3b26ac4126daaabf8ba13dbca",
  "knob-flat.arch": "37a2096ee761086f57e32c5ba2036d0795f4eb9c427b9eefb3a5e4855242b562",
  "laneway-house.arch": "dbf37ee6cc022fae7dd1d5916868a1a2e2921444701365ca0eb4eb2d766ae387",
  "library.arch": "7d2c4b0a6a6920e3769d369498320cbf9bbb3b481de58d26beee3449a15dd54e",
  "materials.arch": "ef07caf6d2fc7050bdc42cb0bf1dbf663b777d4f91c5aecb08d51307404a846b", // RM9.424: the corner of two walls is mitred (was 7921cee7)
  "museum-wing.arch": "8f34648eacd50c21e9e2152bfb1ca55a3532bdcea15324285c1324f9a603c4ac",
  "museum-wings.arch": "9ccc2f318828ac41ad7cc0db763da44390ae5b893bcb30532ecd9a92c24d4165",
  "museum.arch": "d21a2d5bbfbc67ecf0c48c3061603986f21c61f02d25dc7c1c4d51ba82503fd3",
  "one-room.arch": "d676cbba1460cc52f6b998a8d9234f314f42928f754114d106ed048dc93b5f45",
  "parametric.arch": "5d335059855baab6d8bf5f623e04724892ad5dbb9fdc3c53479644b90def0323",
  "practice-office.arch": "e1852a3048fa5f992d4c0c5197f326b6394a902269037d6fd72d10f8c80a1f66",
  "relational.arch": "f424d9c640550753a1e9f52b4e1429d781bf7d3bde973b409b453e603240d4ce",
  "remodel.arch": "ed3c657b58919b14e97e0f3c3d77330f976e98ce4ee4af40dfee95626abec83f",
  "sheet-notes.arch": "5abc4e3d09c8496d45b9d3b5a18acdd20a1f2cb7b19ea20e4c93c4ca6aa28e42",
  "studio.arch": "4bf7c9c425a909b7fba1d5194103768889c04b4da37b02b0e487a7a11de7da5d",
  "terrace-row.arch": "77d37cc97c8a268f45ac96bc6bd633d91418735ea7c1a6570edcc1fb635dc27f",
  "themed.arch": "3ce4a1ed78d282ba29df63ec76cae5342e2ca06e660b3e5d4f0445f846d9de2e",
  "tiny-house.arch": "7446a502e78dd3e0521fabc081542bd5b694af14c1fab50ceb3c36d8150ea8ed",
  "townhouse.arch": "284486151f52f7ba14a2b579789fa6a11fec013cd9c76d326f7bab9fa1021cdb",
  "transit-hall.arch": "b7f52edd310998acb44c74b318d9bc0306dc8009b6cbd4a0bfdb906cad96fca9",
  "turning-stair.arch": "8cdbca38a733f680a2ae36465eca5f873a0d45cd3fdea6ad218c75ed0343b8f2",
  "two-bed.arch": "bc1eef05ef01e23e9d61c025f568e6056da346496c6b4d1542a5292765f70cae",
  "two-storey.arch": "bd74a8d60235b27b452bc2852cb35ddfec7b8e6b0d29596ec9dbad8afc209802",
  "s1-t-junction": "c92ca231e0abfedaffbeb58696682ed9f3b92478c5895d26cf070d19790d0c86",
  "s10-angled-door": "97c5612ab4e42484512df264e0a7c4b73980aafd62ed779e529af33e4dc70356",
  "s11-mixed-thick-low": "f6f04cf1be8175cb1f0bd28b640004f6e24fd943bcdd716009f4df3974e7ad91",
  "s2-cross": "accda73ff66820e2909ab69294eae158934cc568f68bfc9a633d1e3f666a5c2b",
  "s3-y-60deg": "c7e058adca49ba52cb291446032856283fa5f4d4e605599932f24afd72a4a54e",
  "s4-mixed-height": "efd90e8fd24cbeea245bda6403208d2c1dd3e1116c9765e58036e3101cbe8c71",
  "s5-door-on-arc": "e9478a2721c0f806898ae61720773c76942f553a85876269d851ce1fa9f0d96f",
  "s6-acute-20deg": "3ae925e889eb7a5295bb0927ab5b520b8ded4bd15c5519d22e84a61b3746d797",
  "s7-collinear-diff-thickness": "231f0698ad83108fc4c32e09117cb81920228b5b3e85ea5af8f633960ddd525b",
  "s8-duplicate-overlap": "b8931bd5c0827316da6be891d72ff475104726c24e31c3e0a7a2714b68bf545d",
  "s9-sliver-parallel": "31c42b8b6641f812ceaf32a511c706b56d2447ec000338839baca6f84938c32d",
};
