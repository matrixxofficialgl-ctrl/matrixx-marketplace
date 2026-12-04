import { readFile, writeFile, readdir } from "node:fs/promises";

/**
 * Decodes the base64 image assets into their binary .jpg form.
 * The repository stores images as .jpg.b64 so the source tree stays
 * text-safe for every git and CI path; this step restores the binaries
 * before a Pages build.
 */
const dir = new URL("../assets/img/", import.meta.url);
const entries = await readdir(dir);
const names = entries
  .filter((f) => f.endsWith(".jpg.b64"))
  .map((f) => f.replace(/\.b64$/, ""));

for (const name of names) {
  const b64 = await readFile(new URL(name + ".jpg.b64", dir), "utf8");
  await writeFile(new URL(name + ".jpg", dir), Buffer.from(b64.replace(/\s+/g, ""), "base64"));
}
console.log("decoded " + names.length + " images");
