// Lot TCG11c : la personnalisation est greffée dans le nuanceur de la caisse. Une ancre absente ne lève rien (`replace` à vide) : la voiture reste nue, sans erreur. C'est arrivé avec
// des commentaires repères, retirés par le resserrage à la construction sur la CI et en ligne, gardés sous Windows. Ici : chaque ancre, dans le nuanceur composé, brut et resserré.
import { MeshPhysicalMaterial, MeshStandardMaterial, ShaderLib } from "three";
import { describe, expect, it } from "vitest";
import { resserrerGlsl } from "../outils/glsl";
import { creerLivree } from "../src/voiture/nuanceurLivree";
import { GREFFES } from "../src/voiture/persoNuanceur";
import { finiParSommet } from "../src/voiture/pieces";
import { PLAN_CIVILE } from "../src/voiture/modeleCivile";

function fragment(materiau: MeshStandardMaterial): string {
  const s = { uniforms: {}, vertexShader: ShaderLib.physical.vertexShader, fragmentShader: ShaderLib.physical.fragmentShader };
  const mat = finiParSommet(materiau, { livree: creerLivree(PLAN_CIVILE.cadre), nuit: { value: 0 } }, "essai");
  mat.onBeforeCompile(s as never, null as never);
  return s.fragmentShader;
}

describe("lot TCG11c : la greffe de la personnalisation dans le nuanceur", () => {
  for (const [nom, materiau] of [["P1", () => new MeshStandardMaterial()], ["deux couches", () => new MeshPhysicalMaterial()]] as const) {
    it(`chaque ancre est présente une seule fois (${nom}), nuanceur brut et resserré`, () => {
      const brut = fragment(materiau());
      for (const [forme, texte] of [["brut", brut], ["resserré", resserrerGlsl(brut)]] as const)
        for (const [ancre] of GREFFES) expect(texte.split(ancre).length - 1, `${forme} : « ${ancre} »`).toBe(1);
    });
  }

  it("un fichier en CRLF se resserre comme en LF", () => {
    expect(resserrerGlsl("\r\n  a; // x\r\n  // y\r\n  b;\r\n")).toBe(resserrerGlsl("\n  a; // x\n  // y\n  b;\n"));
  });
});
