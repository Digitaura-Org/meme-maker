/**
 * Copies every template picture into public/templates/ and points the template
 * list at the copy, so the generator no longer loads them from imgflip.
 *
 *   node scripts/fetch-templates.mjs
 *
 * Only run it if you have the right to host these pictures. Templates that are
 * already local are skipped. Commit public/templates/ and shared/templates.json after.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const listFile = path.join(root, "shared/templates.json");
const outDir = path.join(root, "public/templates");
const data = JSON.parse(await fs.readFile(listFile, "utf8"));

await fs.mkdir(outDir, { recursive: true });
for (const template of data.templates) {
  if (template.image.startsWith("/")) continue;
  const ext = path.extname(new URL(template.source).pathname) || ".jpg";
  const name = `${template.id}${ext}`;
  const response = await fetch(template.source);
  if (!response.ok) {
    console.error(`Skipped ${template.id}: ${response.status}`);
    continue;
  }
  await fs.writeFile(path.join(outDir, name), Buffer.from(await response.arrayBuffer()));
  template.image = `/templates/${name}`;
  console.log(`Saved ${template.id}`);
}
await fs.writeFile(listFile, `${JSON.stringify(data, null, 2)}\n`);
