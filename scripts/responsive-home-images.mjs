import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const responsiveDir = "responsive";
await fs.mkdir(responsiveDir, { recursive: true });

const targets = [
  { source: "online-services-banner.webp", prefix: "online-services-banner", selector: 'id="home-banner"', sizes: "(max-width: 600px) calc(100vw - 24px), (max-width: 1200px) calc(100vw - 40px), 1155px" },
  { source: "slides/slide-01.webp", prefix: "slide-01", selector: 'src="slides/slide-01.webp"', sizes: "(max-width: 760px) calc(100vw - 40px), 1155px" }
];

let html = await fs.readFile("index.html", "utf8");

for (const item of targets) {
  const metadata = await sharp(item.source).metadata();
  if (!metadata.width || !metadata.height) throw new Error(`Could not read dimensions for ${item.source}`);

  const widths = [480, 800, 1200].filter((width) => width < metadata.width);
  if (!widths.includes(metadata.width)) widths.push(metadata.width);
  widths.sort((a, b) => a - b);

  const sources = [];
  for (const width of widths) {
    const output = path.join(responsiveDir, `${item.prefix}-${width}.webp`);
    await sharp(item.source)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80, effort: 6, smartSubsample: true })
      .toFile(output);
    sources.push(`${output} ${width}w`);
  }

  const srcset = sources.join(", ");
  const pattern = item.selector.startsWith("id=")
    ? /<img\b(?=[^>]*\bid=["']home-banner["'])[^>]*>/i
    : /<img\b(?=[^>]*\bsrc=["']slides\/slide-01\.webp["'])[^>]*>/i;

  const match = html.match(pattern);
  if (!match) throw new Error(`Could not find image tag for ${item.source}`);

  let tag = match[0]
    .replace(/\s+(?:width|height|srcset|sizes)=["'][^"']*["']/gi, "");
  tag = tag.replace(/\s*\/?>$/, (ending) =>
    ` width="${metadata.width}" height="${metadata.height}" srcset="${srcset}" sizes="${item.sizes}"${ending}`
  );
  html = html.replace(match[0], tag);
}

await fs.writeFile("index.html", html);
console.log("Added intrinsic dimensions and responsive srcsets for the homepage banner and first slideshow image.");
