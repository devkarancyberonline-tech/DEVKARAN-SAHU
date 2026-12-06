import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const entries = await fs.readdir(".", { withFileTypes: true });
const htmlFiles = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".html")).map((entry) => entry.name);
let updated = 0;
let skipped = 0;

for (const file of htmlFiles) {
  let html = await fs.readFile(file, "utf8");
  const tags = [...html.matchAll(/<img\b[^>]*>/gi)];
  for (const match of tags) {
    const tag = match[0];
    const srcMatch = tag.match(/\bsrc=["']([^"']+)["']/i);
    if (!srcMatch || /^https?:|^data:|^\/\//i.test(srcMatch[1])) { skipped++; continue; }
    const cleanSrc = decodeURIComponent(srcMatch[1].split(/[?#]/)[0]);
    const imagePath = path.normalize(cleanSrc.replace(/^\//, ""));
    if (imagePath.startsWith("..") || !(await fs.stat(imagePath).catch(() => null))) { skipped++; continue; }
    if (/\bwidth=["']\d+["']/i.test(tag) && /\bheight=["']\d+["']/i.test(tag)) continue;
    try {
      const meta = await sharp(imagePath).metadata();
      if (!meta.width || !meta.height) { skipped++; continue; }
      let replacement = tag;
      if (!/\bwidth=["']\d+["']/i.test(replacement)) replacement = replacement.replace(/\s*\/?>$/, (ending) => " width=\"" + meta.width + "\"" + ending);
      if (!/\bheight=["']\d+["']/i.test(replacement)) replacement = replacement.replace(/\s*\/?>$/, (ending) => " height=\"" + meta.height + "\"" + ending);
      html = html.replace(tag, replacement);
      updated++;
    } catch { skipped++; }
  }
  await fs.writeFile(file, html);
}
console.log(JSON.stringify({ htmlFiles: htmlFiles.length, imagesUpdated: updated, imagesSkipped: skipped }, null, 2));
