/**
 * **Gross internal area** (GIA) — the floor enclosed by the exterior walls' inner faces
 * (`describe().totals.gross_internal_area_m2`, plan-soundness PS4.4).
 *
 * A room is drawn on wall CENTRELINES, so `totals.floor_area_m2` runs to the middle of the
 * exterior wall, half a wall thickness past the floor a client walks on. A brief's "about
 * 70 m²" means that finished floor, so the brief binds to this figure instead of the
 * centreline sum. The figure counts the partitions inside the shell (they stand on floor the
 * shell encloses) and excludes the shell itself. It reads no room, so it is the same whatever
 * the rooms are or whether they tile, except to ask what an exterior wall divides (below).
 *
 * ## The rule
 *
 * The storey's walls of category `exterior` (authored, or the ring `walls from rooms` derives)
 * are joined exactly as the drawing joins them, before any opening is cut (`joinWallSet`, the
 * one wall joinery), so a door in the shell leaves it closed. The joined outline's loops never
 * cross, so they nest: an outer loop is a face of wall material seen from outside, a hole is a
 * region the walls enclose. Each building is an outermost loop:
 *
 *   - with no hole, it encloses nothing (a garden wall, an open run) and adds nothing;
 *   - with exactly one hole, its GIA is that hole's area, less every loop standing inside the
 *     hole: a courtyard ring (its outer face bounds the floor; the courtyard is not floor) or
 *     a free-standing run of exterior wall (its body stands on no floor);
 *   - with two or more holes, an exterior wall divides the enclosure. When indoor rooms cover at
 *     least half of every hole's floor, the plan states that each side is building: the outer ring
 *     is the shell (`src/analyze/shell-ring.ts`), and an exterior wall joined inside it counts as a
 *     partition does. A wall between two dwellings is counted too, since nothing says it is one.
 *     When a hole has no such rooms, or rooms open to the sky, which side is the building is a
 *     reading the plan does not state: refused (`exterior-ring-subdivided`);
 *   - anything enclosed inside a courtyard ring (a pavilion in the court) is refused
 *     (`nested-exterior-rings`).
 *
 * **A small gap in the shell.** The drawing stops a free wall end flush at its end point, so two ends
 * that nearly meet leave the ring open. When joining the walls with their free ends square-capped
 * (half a thickness past the end point, `joinWallSetAcrossGaps`) closes a building that the flush
 * join leaves open, the storey is read from that join: the gap is measured as if it were closed.
 * Otherwise the flush join is the reading, so a free-standing run keeps its drawn length and a wing
 * wall that stops just short of the far side does not divide the floor. A gap wider than the caps
 * is an open shell.
 *
 * A storey with no building at all is `no-closed-exterior-ring` (walls-first plans whose shell
 * is an unjoined run, room-only sketches, open sites). The figure is never guessed (ADR 0005).
 *
 * ## Exact, bounded
 *
 * Every area is a loop's closed-form signed area (`loopArea`: a shoelace plus each arc's
 * circular segment), never a tessellation and never a bounding box. The work is counted and
 * capped BEFORE it runs, with the same counts the walled-face rules charge
 * (`src/analyze/wall-faces.ts`): the segments and segment contacts before the joinery, then the
 * containment tests (loops × outline edges); on a divided shell also the rooms' floor on each side and
 * the stretches of wall against the outline. Past a cap the figure is refused
 * (`too-much-work`), never approximated; a sum that comes out negative or not finite (a sign that a
 * configuration defeated the joinery) is `inconsistent`.
 *
 * **Where it runs.** `describe()` (its storey summary; `validateIntent` reads it there), and
 * `lint()` through {@link exteriorRuns}, the same tree read for what the figure does not add
 * (`src/analyze/open-shell.ts`). It is never computed inside `compile()`: the accessible-SVG caption (`compile(…, { accessible:
 * true })` → `captionForPlan`, `src/describe/caption.ts`) reads only the plan name, the rooms, the
 * centreline total and the entrances, and that module does not import this one. So `compile()`'s step and drawing budgets need no charge
 * for it (`test/brief-bound-caption.test.ts` counts zero calls there). Measured on the 300-ring
 * stress plan (300 free-standing closed exterior rings): this rule ~36 ms of a ~48 ms
 * `describe()`; `compile(…, { accessible: true })` ~39 ms against ~35 ms without the caption.
 *
 * `inconsistent` is a guard, not a reachable outcome from source: the joinery's loops never
 * cross, so every loop standing in a hole is smaller than it and the sum is non-negative, and
 * every coordinate is finite within `MODEL_RANGE_MM`. On a divided shell it also stands guard over the
 * ring: every building still closes, round no less floor than its sides hold. It stays so that no future joinery
 * change can print a negative or non-finite figure.
 *
 * Pure, synchronous, deterministic: the joinery's own order, then loops by size.
 */

import type { Point } from "../ast.js";
import { segmentsOfWall } from "../geometry.js";
import { arcPointAt } from "../geometry/arc.js";
import { type EdgeLoop, edgeMid, loopArea, loopBBox, loopWinding } from "../geometry/band.js";
import type { GridBox } from "../geometry/grid-index.js";
import type { RRoom, RWall } from "../ir.js";
import { type JoinedWallSet, joinWallSet, joinWallSetAcrossGaps } from "../wall-lowering.js";
import {
  boxesMeet,
  curvesOfLoop,
  MAX_NET_CURVES,
  MAX_NET_PROBE_WORK,
  netAreaPairWork,
  netAreaProbeWork,
  pieceCount,
  regionBoundary,
  roomRegion,
  splitCurves,
} from "./net-area.js";
import { isOpenAir } from "./rooms.js";
import { outerWalls } from "./shell-ring.js";
import { MAX_FACE_WALL_SEGMENTS, MAX_WALL_CONTACTS, wallContacts } from "./wall-faces.js";

/** Why a storey has no gross internal area (see the module header). */
export type GrossAreaReason =
  | "no-closed-exterior-ring"
  | "exterior-ring-subdivided"
  | "nested-exterior-rings"
  | "too-much-work"
  | "inconsistent";

/** Every {@link GrossAreaReason}, in a fixed order (for docs and tests). */
export const GROSS_AREA_REASONS: readonly GrossAreaReason[] = [
  "no-closed-exterior-ring",
  "exterior-ring-subdivided",
  "nested-exterior-rings",
  "too-much-work",
  "inconsistent",
];

/** A storey's gross internal area in mm² and how many buildings it sums, or why there is none. */
export type GrossArea = { ok: true; mm2: number; buildings: number } | { ok: false; reason: GrossAreaReason };

/**
 * The most containment tests (outline loops × outline edges) one storey's figure may cost. The
 * exterior walls of a shipped storey join into a handful of loops; this is far above any.
 */
export const MAX_GROSS_AREA_TESTS = 4_000_000;

const segmentCount = (walls: readonly RWall[]): number =>
  walls.reduce((n, w) => n + (w.closed && w.points.length > 2 ? w.points.length : Math.max(0, w.points.length - 1)), 0);

/** The storey's exterior walls joined into nesting loops: one reading, two readers. */
interface ExteriorTree {
  shell: RWall[];
  /** The join the outline was read from: the drawing's, or the one across small gaps. */
  join: (walls: readonly RWall[]) => JoinedWallSet | null;
  outline: EdgeLoop[];
  /** Each loop's signed area: positive for an outer loop, negative for a hole. */
  signed: number[];
  boxes: GridBox[];
  /** Each loop's parent in {@link outline}, `-1` for an outermost loop. */
  parent: number[];
  children: number[][];
  /** The edges of {@link outline}, the count the containment tests are charged by. */
  edges: number;
}

/**
 * One storey's tree, kept for the two readers of one `ir.walls`: `describe()` asks for the figure and
 * for what it leaves out, and the joinery need not run twice. That array is never written after resolve.
 */
const TREES = new WeakMap<readonly RWall[], ExteriorTree | "too-much-work" | null>();

/** {@link buildExteriorTree}, once per storey's walls. */
function exteriorTree(walls: readonly RWall[]): ExteriorTree | "too-much-work" | null {
  if (!TREES.has(walls)) TREES.set(walls, buildExteriorTree(walls));
  return TREES.get(walls) ?? null;
}

/** The exterior outline as a tree (see the module header): `null` when the storey has no exterior
 *  band at all, `"too-much-work"` past a cap. */
function buildExteriorTree(walls: readonly RWall[]): ExteriorTree | "too-much-work" | null {
  const shell = walls.filter((w) => w.category === "exterior" && w.thickness > 0);
  if (shell.length === 0) return null;
  // Charged before the joinery, with the walled-face rules' own counts.
  if (segmentCount(shell) > MAX_FACE_WALL_SEGMENTS) return "too-much-work";
  if (wallContacts(shell, MAX_WALL_CONTACTS) > MAX_WALL_CONTACTS) return "too-much-work";
  // The band before any opening is cut: a door in the shell leaves the enclosure closed.
  const solid = (set: readonly RWall[]): RWall[] => set.map((w) => ({ ...w, openings: [] }));
  const flush = treeOf(shell, (set) => joinWallSet(solid(set), []));
  // Closed walls alone have no free end to carry across a gap.
  if (flush === null || flush === "too-much-work" || shell.every((w) => w.closed)) return flush;
  const across = treeOf(shell, (set) => joinWallSetAcrossGaps(solid(set)));
  if (across === null || across === "too-much-work") return flush;
  return closedBuildings(across) > closedBuildings(flush) ? across : flush;
}

/** How many outermost loops enclose anything. */
const closedBuildings = ({ parent, children }: ExteriorTree): number =>
  parent.filter((p, i) => p === -1 && children[i]!.length > 0).length;

/** One join's outline, nested into a tree. */
function treeOf(shell: RWall[], join: ExteriorTree["join"]): ExteriorTree | "too-much-work" | null {
  const joined = join(shell);
  if (!joined) return null;
  const outline = joined.result.outline.filter((l) => l.length > 0);
  const edges = outline.reduce((n, l) => n + l.length, 0);
  // Charged before the containment pass: each loop is tested against every larger loop.
  if (outline.length * edges > MAX_GROSS_AREA_TESTS) return "too-much-work";

  const signed = outline.map(loopArea);
  const boxes = outline.map(loopBBox);
  // Smallest first, so the first larger loop that winds round a point is its parent.
  const rank = outline.map((_, i) => i).sort((a, b) => Math.abs(signed[a]!) - Math.abs(signed[b]!) || a - b);
  const rankOf = new Array<number>(outline.length);
  rank.forEach((i, r) => {
    rankOf[i] = r;
  });
  // A loop's parent: the smallest other loop around the middle of its first edge. The loops
  // never cross, so every point of a loop has the same parent.
  const parent = outline.map((l, i) => {
    const p = edgeMid(l[0]!);
    for (let r = rankOf[i]! + 1; r < rank.length; r++) {
      const j = rank[r]!;
      const b = boxes[j]!;
      if (p.x < b.minX || p.x > b.maxX || p.y < b.minY || p.y > b.maxY) continue;
      if (loopWinding(outline[j]!, p) !== 0) return j;
    }
    return -1;
  });
  const children = outline.map(() => [] as number[]);
  parent.forEach((pj, i) => {
    if (pj >= 0) children[pj]!.push(i);
  });
  return { shell, join, outline, signed, boxes, parent, children, edges };
}

/** Outer faces of closed buildings, including the faces looking into a courtyard.
 * A detached run encloses nothing. A pavilion nested in a court is a building again. */
export function buildingOutlines(walls: readonly RWall[]): EdgeLoop[] | "too-much-work" {
  const tree = exteriorTree(walls);
  if (tree === "too-much-work") return tree;
  if (!tree) return [];
  const { outline, parent, children } = tree;
  const buildings = outline.flatMap((_, i) => (parent[i] === -1 ? [i] : []));
  const loops: EdgeLoop[] = [];
  for (const building of buildings) {
    if (!children[building]!.length) continue;
    loops.push(outline[building]!);
    for (const floor of children[building]!)
      for (const island of children[floor]!)
        for (const court of children[island]!) {
          loops.push(outline[court]!);
          for (const nested of children[court]!) buildings.push(nested);
        }
  }
  return loops;
}

/** The holes of an outermost loop: the floors that building encloses, one unless something divides it. */
const floorsOf = ({ signed, parent, children }: ExteriorTree, building: number): number[] =>
  parent[building] === -1 && signed[building]! > 0 ? children[building]!.filter((c) => signed[c]! < 0) : [];

/** A floor's area: its hole, less every loop standing inside it. */
const floorArea = ({ signed, children }: ExteriorTree, floor: number): number =>
  children[floor]!.reduce((area, c) => area - Math.abs(signed[c]!), Math.abs(signed[floor]!));

/** Every floor of the tree summed. */
function sumOfFloors(tree: ExteriorTree): GrossArea {
  const floors = tree.outline.flatMap((_, i) => floorsOf(tree, i));
  if (floors.length === 0) return { ok: false, reason: "no-closed-exterior-ring" };
  // A courtyard ring's own holes (the court) must hold nothing: a pavilion in the court
  // is a second building whose floor this rule does not read.
  if (
    floors.some((f) => tree.children[f]!.some((c) => tree.children[c]!.some((court) => tree.children[court]!.length)))
  )
    return { ok: false, reason: "nested-exterior-rings" };
  const mm2 = floors.reduce((sum, f) => sum + floorArea(tree, f), 0);
  // A sign that a configuration defeated the joinery; never printed as a figure.
  if (!Number.isFinite(mm2) || mm2 < 0) return { ok: false, reason: "inconsistent" };
  return { ok: true, mm2, buildings: floors.length };
}

/** Do indoor rooms cover at least half of every one of these floors? Charged before it is measured. */
function roomsStandOn(
  tree: ExteriorTree,
  floors: readonly number[],
  rooms: readonly RRoom[],
): boolean | "too-much-work" {
  const { outline, children, boxes } = tree;
  const indoor = rooms.filter((r) => !isOpenAir(r)).map(roomRegion);
  let work = 0;
  for (const f of floors) {
    const here = indoor.filter((r) => r.gross > 0 && boxesMeet(r.box, boxes[f]!, 0));
    if (here.length === 0) return false;
    const walls = [f, ...children[f]!].map((i) => outline[i]!);
    const curves = [...walls.flatMap(curvesOfLoop), ...here.flatMap((r) => r.curves)];
    work += netAreaPairWork(curves.length);
    if (curves.length > MAX_NET_CURVES || work > MAX_NET_PROBE_WORK) return "too-much-work";
    const splits = splitCurves(curves);
    const probe = walls.reduce((n, l) => n + l.length, 0);
    const inside = here.reduce((n, r) => n + r.insideCost, 0);
    work += netAreaProbeWork(pieceCount(splits), probe, inside);
    if (work > MAX_NET_PROBE_WORK) return "too-much-work";
    const [hole, ...standing] = walls;
    const covered = regionBoundary(
      curves,
      (p) =>
        loopWinding(hole!, p) !== 0 && standing.every((l) => loopWinding(l, p) === 0) && here.some((r) => r.inside(p)),
      { x: boxes[f]!.minX, y: boxes[f]!.minY },
      undefined,
      splits,
    );
    // A figure that is not a number covers nothing.
    if (!(2 * covered >= floorArea(tree, f))) return false;
  }
  return true;
}

/**
 * The gross internal area of one storey's walls (see the module header). `rooms` are read only when
 * an exterior wall divides a shell; without them such a shell is refused.
 */
export function grossInternalArea(walls: readonly RWall[], rooms: readonly RRoom[] = []): GrossArea {
  const tree = exteriorTree(walls);
  if (tree === null) return { ok: false, reason: "no-closed-exterior-ring" };
  if (tree === "too-much-work") return { ok: false, reason: "too-much-work" };
  const divided = tree.outline.map((_, i) => floorsOf(tree, i)).filter((floors) => floors.length > 1);
  if (divided.length === 0) return sumOfFloors(tree);

  const stated = roomsStandOn(tree, divided.flat(), rooms);
  if (stated === "too-much-work") return { ok: false, reason: stated };
  if (!stated) return { ok: false, reason: "exterior-ring-subdivided" };
  const parts = sumOfFloors(tree);
  if (!parts.ok) return parts;
  const shell = outerWalls(tree.shell, tree.outline, new Set(divided.flat()), MAX_GROSS_AREA_TESTS);
  const ring = shell && treeOf(shell, tree.join);
  if (shell === null || ring === "too-much-work") return { ok: false, reason: "too-much-work" };
  // Only walls inside the ring went: every building still closes, and round no less floor. If not, a
  // stretch of the shell was misread and there is no figure to give.
  if (!ring || closedBuildings(ring) !== closedBuildings(tree)) return { ok: false, reason: "inconsistent" };
  const whole = sumOfFloors(ring);
  return whole.ok && whole.mm2 < parts.mm2 - 1 ? { ok: false, reason: "inconsistent" } : whole;
}

/** A point on a wall's centreline, inside its band and clear of its ends. */
function wallBodyPoint(w: RWall): Point | null {
  const s = segmentsOfWall(w).find((x) => x.a.x !== x.b.x || x.a.y !== x.b.y || x.arc);
  if (!s) return null;
  return s.arc ? arcPointAt(s.arc, 0.5) : { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
}

/** The storey's exterior walls by the building they form, and the closed rings among them. */
export interface ExteriorRuns {
  /** One entry per outermost loop, as the walls that form it, in wall order. A wall standing free
   *  inside a ring reads as that loop's too: the room it stands on is what sets it apart. */
  runs: Array<{ walls: RWall[]; closes: boolean }>;
  /** Does any ring close on the storey? */
  rings: boolean;
}

/**
 * The exterior walls on {@link grossInternalArea}'s own reading: each outermost loop as the walls
 * that form it, and whether it holds a hole, so whether any of it adds to the figure. A storey of
 * closed walls alone has no end to read, and gets nothing. `"too-much-work"` past a cap, charged
 * before the work. `src/analyze/open-shell.ts` judges which walls of these are a shell left open.
 */
export function exteriorRuns(walls: readonly RWall[]): ExteriorRuns | "too-much-work" {
  const tree = exteriorTree(walls);
  const none: ExteriorRuns = { runs: [], rings: false };
  if (tree === null) return none;
  if (tree === "too-much-work") return tree;
  const { shell, outline, signed, boxes, parent, children, edges } = tree;
  const outer = outline.flatMap((_, i) => (parent[i] === -1 && signed[i]! > 0 ? [i] : []));
  if (outer.length === 0 || shell.every((w) => w.closed)) return none;
  // Charged before the walk: a wall is tested against each loop until one holds it.
  if (shell.length * edges > MAX_GROSS_AREA_TESTS) return "too-much-work";
  const runs = new Map<number, RWall[]>(outer.map((i) => [i, []]));
  for (const w of shell) {
    const p = wallBodyPoint(w);
    if (!p) continue;
    for (const i of outer) {
      const b = boxes[i]!;
      if (p.x < b.minX || p.x > b.maxX || p.y < b.minY || p.y > b.maxY) continue;
      if (loopWinding(outline[i]!, p) === 0) continue;
      runs.get(i)!.push(w);
      break;
    }
  }
  return {
    runs: outer
      .filter((i) => runs.get(i)!.length > 0)
      .map((i) => ({ walls: runs.get(i)!, closes: children[i]!.some((c) => signed[c]! < 0) })),
    rings: signed.some((a) => a < 0),
  };
}
