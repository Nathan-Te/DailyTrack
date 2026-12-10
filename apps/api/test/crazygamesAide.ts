// Lots CG0 et PCG1 : des jetons signés comme ceux de CrazyGames (RS256), par une paire de clés de test. Partagé par les tests du mode CrazyGames.

export const b64url = (data: Uint8Array | string): string => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export async function paire(kid: string) {
  const kp = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid, use: "sig", alg: "RS256" };
  return { kid, privee: kp.privateKey, jwk };
}
export type Paire = Awaited<ReturnType<typeof paire>>;

export async function signer(p: Paire, charge: Record<string, unknown>, entete: Record<string, unknown> = {}): Promise<string> {
  const tete = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: p.kid, ...entete }));
  const corps = b64url(JSON.stringify(charge));
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", p.privee, new TextEncoder().encode(`${tete}.${corps}`)));
  return `${tete}.${corps}.${b64url(sig)}`;
}

export const auth = (t: string) => ({ headers: { Authorization: `Bearer ${t}` } });
