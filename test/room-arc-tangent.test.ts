import { describe as suite, expect, it } from "vitest";
import { compile, describe } from "../src/index.js";

/** A room with a straight wall standing into it, which a curve carries on from smoothly: the outline goes
 * round the curve to (0,2000), and back up along the wall, on the curve's own tangent there. */
const plan = (points: string) => `plan "p" { units mm
  room id=r polygon ${points} }`;
const codes = (src: string) => compile(src).diagnostics.map((d) => d.code);
const mm = (v: number) => Math.round(v * 1000) / 1000;

suite("a room outline where a curve leaves a straight edge along its tangent", () => {
  it("is not taken to cross itself when the curve's end is rounded to the micron", () => {
    for (const r of [600, 1287.5, 3000]) {
      for (const turn of [1, -1]) {
        for (let i = 1; i <= 40; i++) {
          const x = mm(-r - (r * i) / 45);
          const y = mm(2000 + Math.sqrt(r * r - (x + r) ** 2));
          const [ax, right, way] = [turn * x, turn * 3000, turn === 1 ? "ccw" : "cw"];
          const src = plan(
            `(${right},8000) (${right},-600) (${ax},-600) (${ax},${y}) arc (0,2000) radius ${r} ${way} (0,8000)`,
          );
          expect(codes(src), src).not.toContain("E_ROOM_POLY_SELF_INTERSECT");
          // The rectangle, less what is left of the straight edge and what is over the curve.
          const under = (w: number) => (w * Math.sqrt(r * r - w * w) + r * r * Math.asin(w / r)) / 2;
          const floor = (3000 - x) * 8600 - (-x * 6000 - (under(-r - x) + under(r)));
          expect(Math.abs(describe(src).rooms[0]!.area_m2 - floor / 1e6), src).toBeLessThan(0.02);
        }
      }
    }
  });

  it("still crosses itself when the straight edge cuts through the curve", () => {
    // The edge leans 10 mm, then 200 mm, into the curve, and comes out of it well along.
    for (const lean of [10, 200])
      expect(
        codes(
          plan(
            `(3000,8000) (3000,-600) (-1465,-600) (-1465,3286.623) arc (0,2000) radius 1287.5 ccw (${-lean},2600) (-10,8000)`,
          ),
        ),
        `${lean}`,
      ).toContain("E_ROOM_POLY_SELF_INTERSECT");
  });
});
