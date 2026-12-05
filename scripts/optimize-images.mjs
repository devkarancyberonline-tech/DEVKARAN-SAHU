import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const roots = [".", "slides"];
const maxSide = 1600;
let converted = 0;
let optimized = 0;
let saved = 0;

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === ".github") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(full));
    else if (/\.(png|jpe?g|webp)$/i.test(entry.name)) files.push(full);
  }
  return files;
}

for (const root of roots) {
  let files;
  try { files = await walk(root); } catch { continue; }
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const original = await fs.stat(file);
    const isLogo = path.basename(file).toLowerCase().startsWith("dco-logo");
    const isSlide = /slide-\d+\.webp$/i.test(file);
    const quality = isLogo ? 90 : isSlide ? 81 : 84;
    const resizeSide = isLogo ? 1000 : maxSide;
    const target = ext === ".webp" ? file : file.slice(0, -ext.length) + ".webp";
    const temp = target + ".optimized.webp";

    await sharp(file)
      .rotate()
      .resize({ width: resizeSide, height: resizeSide, fit: "inside", withoutEnlargement: true })
      .webp({ quality, effort: 6, smartSubsample: true })
      .toFile(temp);

    const result = await fs.stat(temp);
    if (ext !== ".webp" || result.size < original.size) {
      await fs.rename(temp, target);
      if (ext !== ".webp") {
        await fs.unlink(file);
        converted++;
      } else {
        optimized++;
      }
      saved += Math.max(0, original.size - result.size);
    } else {
      await fs.unlink(temp);
    }
  }
}

console.log(JSON.stringify({ converted, optimized, estimatedBytesSaved: saved }, null, 2));
