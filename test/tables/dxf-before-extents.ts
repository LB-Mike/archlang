/**
 * The DXF digest each row of `test/woflv-table-byte-identity.test.ts` held before card RM9.536 (no line across
 * a doorway, the extents and the opening view). `test/dxf-pin-projection.test.ts` undoes that change on
 * today's file and gets every one of them back.
 */
export const DXF_BEFORE_RM9_536: ReadonlyArray<readonly [row: string, digest: string]> = [
  ["examples/accessible.arch", "a4129468e4aef62a1a4661fcd6c35e2993a3aa5274ae51542538c2087a3ca10e"],
  ["examples/aquarium.arch", "0efd9eda22480e1746e8cea4e4858cb40b3e68a326537288ebdaabcf5ce66a93"], // RM9.520: two openings on arcs move 21 mm onto them (was d8653a51)
  ["examples/attached.arch", "856a7a69e036bed60e0297f2e48bdb53a8a2bf27a6a790a2fe80d05aafa35324"],
  ["examples/bungalow.arch", "d203d5cb6c1c0b2bddf1553c4ae435a3e73614c9e35561a7156d631ef9248e0b"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was f79a98bc)
  ["examples/classroom-block.arch", "7715883100a23d3b7f1acd415aa79d7f01d740485569c813f079cf50389f73c2"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was f15d5ccb). RM9.510: a free wall end stops on its last point (was 605d276f). RM9.542: its first pupil pan stands 25 mm along its wall (was 3f4240d6)
  ["examples/clinic.arch", "30c85ba2e62e5c7c4be900711b2b7cecbfcbfa626ac797beb97e4562e77c5f33"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was bb0307e8)
  ["examples/corner-cafe.arch", "ae390c072d7f1547da0243c47edb70bea1399fafcc4864270c45eda6b550d87d"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was 8714677b)
  // RM9.347: courtyard-family bedroom window moved along the wall (was 23d176ce).
  ["examples/courtyard-family.arch", "0daaad5d42f6e10848aa38581815d2a27995063c5a8dfb5c79129629959146ca"],
  ["examples/courtyard-house.arch", "eb5946f4355c130b7d87b263f10a30d8aaf35ac05d1287fe454b60b28ac23339"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was d2b9ae69)
  ["examples/furnished-flat.arch", "ccdebc3ed03f83d03b18bedd40cf10de7e2d2d5125d405d5011558eee70a5863"],
  ["examples/gallery-l.arch", "733ec50ecd116daf3f26609d5dbb5407da286355f9a3de812183f55632df6700"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was 26e63719)
  ["examples/garden-house.arch", "983c190e11dc8d67adaecc0d843e4b27596dce4d8ecd4d5b5660778ee9600e5a"], // RM1.5b: -12395.01675 prints -12395.0168, away from zero (was ad9ad0a7)
  ["examples/garden-loft.arch", "3741f49d78dc032ec352fce41c717a437285d6810a25eb738361493c207f2b41"],
  ["examples/hexagon-pavilion.arch", "0a46c758359ad9971c7416eb58eb6e67c783459614a3f727e0d8cd979c636c64"], // RM9.510: a free wall end stops on its last point (was 62e33d1d).
  ["examples/hillside-villa.arch", "76c4b016a44e3a5365ff3822aeea33cd965faed07a3f8533a1e2d09e3434f6ed"], // RM9.520: window_10 moves 28.3 mm onto its arc (was e738f4c9)
  ["examples/imports.arch", "e37d05c493d28710f71d5ceda0f3ff0415555c310f495461398e787eb081de96"],
  ["examples/knob-flat.arch", "6e320719267586822f1f25c414dd4a6bc0a129703c918a688554deba990571f2"],
  ["examples/laneway-house.arch", "2b51d13399f270e7ba92c963c907f9fb72c4acb767d16f5e9d894e78bb45a4d6"],
  ["examples/library.arch", "85ab7bee2c015bce3ad85fb61cc6740e1a8c386ffbe08dd8ccfd0cdbcabaca08"],
  ["examples/materials.arch", "5f522da05dbf9ed5ba9bb6d5ccc9b0a953880d1003db246268aefda1fb58a12c"],
  ["examples/museum-wing.arch", "dc8550796e69dd64a2cd2b5e1e5f55cbeeca435c80d9a507e83b621cc233acde"],
  ["examples/museum-wings.arch", "1d234ef929a145a4bf2321ccbcc11f26b0ce59c28312184e32e8c910a55077da"],
  ["examples/museum.arch", "cd1321f04fa57052ab3c505ae53c893b5b2e79d3aac9c36efb10e8eebc6e5f14"],
  ["examples/one-room.arch", "a266f59d6733dd89f53beda1304ccf619da0c32db784d9af307d3eb2cc65b9b1"],
  ["examples/parametric.arch", "b85b038419632e5c9b125542bdda486b1cda0eb18ecb3a146fe044dc788896bc"],
  ["examples/practice-office.arch", "4deaeff1bd39f789fc44473f73c23d796df9d4b97d32ecc8e302a871c9c9af57"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was d3314251)
  ["examples/relational.arch", "bd380d0bfd98f5699861effed7caadd9bbcfb4f28f182af2c10fd9688be0f20b"],
  ["examples/remodel.arch", "9bc9c03d142820cb74d51aab7df91333005facfe3520b3277acc535f8a8704a5"],
  ["examples/sheet-notes.arch", "ea1cf9b28a14e93c2d8307ca725d97664c49c1c623b58b9691214ca2f6cd9f6a"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was 4369e301)
  ["examples/studio.arch", "d65e6bc45cdef1ce8f6f17407a679bfa57ae1f09db33f934348e61a81c2157e9"],
  ["examples/terrace-row.arch", "1beaa0371ac33df7edd07f40b8e3b739dab7bc8515c768405b5baaacf759930f"],
  ["examples/themed.arch", "9e4d8403096d85c2409837c8390efadf5cdd5fffacc7014aba7a588acaba91cd"],
  ["examples/tiny-house.arch", "5bcc005520f83275eab67ecd74cc8507f6fc1a50a1f6f3ec6b855aa77bc8b72e"],
  ["examples/townhouse.arch", "a5bbeeebd1d3ccff5c01e9a18db1832716aaf6b68df75fadcb7b87f269527e07"],
  ["examples/transit-hall.arch", "f9348ac08b7e7c97975ffe804e2ee1bbedda72f8dbf379d362b2c4d61e1d0eb0"],
  ["examples/turning-stair.arch", "680f5ac41ef40354276a0a285ce6fa2b42a97e5c2fc8be8043f67d3689ceb4b1"],
  ["examples/two-bed.arch", "22963798c6c6ac22c27ac563dbfd0c258212687435c7a5115f7b7dff8da15f3c"],
  ["examples/two-storey.arch", "5812f588cbcfa1a3ddfd03966676db6d4aa2304df32a0f1f13dc4f466fb10907"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was fddd7b21)
  ["test/fixtures/roof-planes/entry-canopy.arch", "eaf6a4909aa8e586bccec1b00822824caa586f47827388c8f1d73438b8a5409f"],
  ["test/fixtures/roof-planes/gable-room.arch", "b8acfde6ae92e98418b13029501ec095a5266180a1a65144e3f45a6a8e5fa411"],
  [
    "test/fixtures/roof-planes/measured-living-room.arch",
    "dad4a40be2e3344f6d6ec3b43d2e5a33a9be9558f849ce49e0c9bb1628aba4d3",
  ],
  ["inline:gable-ceiling", "1b6f4727a16bb71dfc19229d6340e98475d698a271ed7d9528caab4929fd7d7c"],
  ["inline:gable-ceiling-flat", "1b6f4727a16bb71dfc19229d6340e98475d698a271ed7d9528caab4929fd7d7c"],
  ["inline:mono-ceiling-flat", "5b59f182bde7c6118b0bc83b6ff1961fb21209d425b3c23ea059f85c3d52c256"],
  ["inline:constructed-section-degrees", "193af53032c5f63a97e12689fc8eeadfc0461f240ec899298bc0fb120033455c"],
  ["inline:polygon-rise", "2d2b98dd692ad7fcb92b21c3e5ed298fdd9b773b7885858c5a965ad10988a868"],
  ["inline:refused-kneewall", "066fc24ccedae4f7faff925aa42f7087821fb58a4ce5ebfe21a99debfc403d51"],
  ["inline:refused-collar", "066fc24ccedae4f7faff925aa42f7087821fb58a4ce5ebfe21a99debfc403d51"],
  ["inline:slope-as-names", "9af2a948242e0bd83af747d7653c187d51c26c193603a3f74517ecdac084de77"],
  ["inline:slope-reassigned-after-roof", "61247eaba5e09ba964be0d866fdbd6cbe24ea563bb85681c2f4e552948c983ec"],
  ["inline:slope-called-after-roof", "abc4a0ba4b329a33024466082e5708bfeee2d63e76292e8ca33b077d5dce803b"],
  ["inline:slope-after-flat", "b578cdb1fc15fedd9b679fed997781bb2a4ae4516b68b1e5d16f2765ff107faa"],
  ["inline:malformed-after-ceiling", "b578cdb1fc15fedd9b679fed997781bb2a4ae4516b68b1e5d16f2765ff107faa"],
  ["inline:placed-gable-turned", "0db77e98c6f4c0d986dae286476314ab584c880490e0e50393863099f00d611f"],
  ["inline:collar-edge-snap", "0d7493886e6db279ad7196bf890bc121c11d73b6edba9f312a41b6ec7f976430"],
  ["inline:attic-before", "193af53032c5f63a97e12689fc8eeadfc0461f240ec899298bc0fb120033455c"],
  ["inline:attic-flat-2000", "193af53032c5f63a97e12689fc8eeadfc0461f240ec899298bc0fb120033455c"],
  ["inline:attic-partition-void", "c14ce5b2cb4f93436d6a591422e8d1b92b40c6721dcd1de4a6038ccf44077680"], // RM9.510: a free wall end stops on its last point (was 99393791).
  ["inline:attic-partly-covered", "2cb9b7c577b7a60f60532a2430e3a2dbb307b6da33276c50a21b25f5e087c96b"],
  ["inline:woflv-no-use", "a1aae37002393e6c59787599b3b73fb01d5c55d180ae239735488da938c6e530"],
  ["inline:woflv-storage", "b8acfde6ae92e98418b13029501ec095a5266180a1a65144e3f45a6a8e5fa411"],
  ["inline:woflv-terrace", "edf2016367e3f877f9ab67aefdb010e80b6ed3b3a5588036e8ba4306531d807f"],
  ["inline:woflv-stair", "af67df8b1f16fab1f41d922eef50210cda5ebe566a4e64c4d2dc7ececb98e8f4"],
  ["inline:woflv-column", "73c8af95dc8891d75f67d16090712f9fc43416fa320b1161a8f6b1f0805ada81"],
  ["inline:woflv-fireplace", "075467e8a5a3ad08a3e2b8a4e27ea230ff32567289d4353e1804a253da519c77"],
  ["inline:woflv-raised", "b8acfde6ae92e98418b13029501ec095a5266180a1a65144e3f45a6a8e5fa411"],
  ["inline:woflv-attic-before", "563998d948324da789a1058ac12e38c5de6bbbdc6e482ec0821813df9a1e17ca"],
  ["inline:woflv-attic-after", "563998d948324da789a1058ac12e38c5de6bbbdc6e482ec0821813df9a1e17ca"],
  ["inline:woflv-partition", "ee251def41f41a3c6cdd510bd708c997d235605d2abe3886b71020b3d4b311ef"],
  ["inline:woflv-partly-covered", "e753dc6bc77c7ae8a50fff76739c161d84b0e1803f289daaa9caf338107e38b0"],
  ["inline:woflv-round-room", "be5b59d99755a5094d1a91b8b7d74c8884aba907b5ba289124ba371364c182ae"],
  ["inline:woflv-overlap", "6e77116963385321178f4d5dea96f20d1bf2c36d47a7efc2297784b40ac17694"],
  ["inline:woflv-lift", "2dfbcaa1c1f42dc582d40261db9551a2b7b7ad1ced6a3fa098d8e4ef3dcf6864"],
  ["inline:woflv-escalator", "9f70f19cf4cd3600b891e988916240449a0fa38ebd0081837820b1c669b1fa0a"],
  ["inline:woflv-sliver", "06772c60208996c53e08fb57d5adce5aba00fcadb93e7707af6b5334f6fc5213"],
  ["inline:woflv-l-stair", "1af62f10d7529199dc3090905943b5b4e6c7a0debd3ead7862c2d622e7c0c4e2"],
  ["inline:woflv-column-in-wall", "3a58978ff1b1e9b6a2f5ebff5ebc2fcce5530c1a26ff8970d963623f25fce6a5"],
  ["inline:woflv-column-in-partition", "032eca920a5db7a746a56e94972a2336e997bc538a6e1f303115e267a934b31b"],
  ["inline:woflv-stair-in-partition", "408050173a8a9cd4d4e3fe863d5f4afc43477abcdcf3ffe2ffd6f33c207ce552"],
  ["inline:woflv-column-on-floor", "06cb9c665e5a37d70164695bcf5747ebcca136edee348235d01c014fccd4708f"],
  ["inline:woflv-pile-400", "306de29a3df16315aaffd501c6f27e0faa5702c7f9becf851cdd5e69f7a930ef"],
  ["inline:woflv-pile-720", "090c967ddbda16b783e5fbac41f95da6eee3cde626a4e55eb30fd5c34ee6b195"],
  ["inline:woflv-turning-stair-roof", "136e18ea2f0e097899f0ba42e13be68c0482d1a9426de51097a9e75069f4cbf7"], // RM9.621: the wall-thickness figures leave the floor for one line of words (was 680f5ac4)
];
