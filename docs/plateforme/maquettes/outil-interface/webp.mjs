// Réduit une capture avant de l'embarquer dans une maquette : WebP, ordinateur en 1152 px de large, téléphone en 1266 px (le Chromium de Playwright fait la conversion).
export async function enWebp(navigateur, jpeg, largeurMax) {
  const page = (enWebp.page ??= await navigateur.newPage());
  const b64 = await page.evaluate(
    async ([source, max]) => {
      const image = await createImageBitmap(await (await fetch(source)).blob());
      const k = Math.min(1, max / image.width);
      const toile = new OffscreenCanvas(Math.round(image.width * k), Math.round(image.height * k));
      toile.getContext("2d").drawImage(image, 0, 0, toile.width, toile.height);
      const octets = new Uint8Array(await (await toile.convertToBlob({ type: "image/webp", quality: 0.66 })).arrayBuffer());
      let s = "";
      for (let i = 0; i < octets.length; i += 32768) s += String.fromCharCode(...octets.subarray(i, i + 32768));
      return btoa(s);
    },
    [`data:image/jpeg;base64,${jpeg.toString("base64")}`, largeurMax],
  );
  return Buffer.from(b64, "base64");
}
