import { describe, expect, it } from "vitest";
import { expressionDe } from "../src/blocs/expression";
import { disposerYeuxJouet, endormie } from "../src/jouets";

// Lot DA7 — une pièce qui ne rentre plus : endormie et triste, reconnaissable sans la couleur (la forme des yeux et de la bouche).
describe("la pose endormie", () => {
  it("yeux mi-clos, sans sourcils, bouche triste ; le reste de la pose ne bouge pas", () => {
    const p = disposerYeuxJouet(0.5, -0.5, 1, expressionDe({ niveau: 3, genre: "normal", regard: { x: 1, y: 0 }, clignement: 1, t: 0 }), "oh", 0);
    const d = endormie(p);
    expect(d.yeux.map((o) => [o.miclos, o.ferme, o.sourcil.visible])).toEqual([[true, false, false], [true, false, false]]);
    expect(d.bouche).toEqual({ ...p.bouche, genre: "inquiet" });
    expect(d.yeux.map((o) => [o.x, o.y])).toEqual(p.yeux.map((o) => [o.x, o.y]));
  });
});
