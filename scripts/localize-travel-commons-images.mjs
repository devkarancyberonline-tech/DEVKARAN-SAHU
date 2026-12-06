import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const htmlPath = "tour-travels.html";
const assetsDir = "images/travel-commons";
const images = [
  ["https://pbs.twimg.com/media/G3yYO4yWMAA4kck.jpg", "csc-safar-partner-logo.webp", 90],
  ["https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/The_Flute_Player-Krishna.jpg/960px-The_Flute_Player-Krishna.jpg", "krishna-flute.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/Mahakaleshwar_Temple%2C_Ujjain.jpg/960px-Mahakaleshwar_Temple%2C_Ujjain.jpg", "mahakaleshwar-ujjain.webp"],
  ["https://upload.wikimedia.org/wikipedia/commons/thumb/d/d9/Omkareshwar_Temple_06.jpg/960px-Omkareshwar_Temple_06.jpg", "omkareshwar-temple.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Maa_Chamunda_Mata_Temple%2C_Tekri_Dewas.jpg/500px-Maa_Chamunda_Mata_Temple%2C_Tekri_Dewas.jpg", "maa-chamunda-dewas.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Maheshwar_Ghat.jpg/960px-Maheshwar_Ghat.jpg", "maheshwar-ghat.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Jahaj_mahal%2C_Mandu.jpg/960px-Jahaj_mahal%2C_Mandu.jpg", "jahaj-mahal-mandu.webp"],
  ["https://upload.wikimedia.org/wikipedia/commons/thumb/7/70/Khajrana_Ganesh_temple.jpg/960px-Khajrana_Ganesh_temple.jpg", "khajrana-ganesh.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Upper_Lake_Bhopal.jpg/960px-Upper_Lake_Bhopal.jpg", "upper-lake-bhopal.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Jaipur_-_Hawa_Mahal.jpg/960px-Jaipur_-_Hawa_Mahal.jpg", "hawa-mahal-jaipur.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Sri_Sai_Baba_Temple_%2C_Shirdi.jpg/960px-Sri_Sai_Baba_Temple_%2C_Shirdi.jpg", "sai-baba-shirdi.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Car_Rental_%26_Taxi_Hire.jpg/960px-Car_Rental_%26_Taxi_Hire.jpg", "car-rental-taxi.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Udaipur_-_City_Palace.jpg/960px-Udaipur_-_City_Palace.jpg", "udaipur-city-palace.webp"],
  ["https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Indian_Highway.jpg/960px-Indian_Highway.jpg", "indian-highway.webp"]
];

await fs.mkdir(assetsDir, { recursive: true });
let html = await fs.readFile(htmlPath, "utf8");
let downloaded = 0;

for (const [url, filename, quality = 84] of images) {
  const outputPath = path.join(assetsDir, filename);
  if (!html.includes(url)) {
    if (html.includes(outputPath)) continue;
    throw new Error(`Source URL not found in ${htmlPath}: ${url}`);
  }
  let response;
  for (let attempt = 1; attempt <= 6; attempt++) {
    response = await fetch(url, { headers: { "User-Agent": "DevkaranCyberOnline/1.0 (website image localization)" } });
    if (response.ok) break;
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === 6) {
      throw new Error(`Image download failed (${response.status}): ${url}`);
    }
    const delay = Math.min(30000, 5000 * attempt);
    console.log(`Temporary Wikimedia response ${response.status}; retrying in ${delay}ms (attempt ${attempt}/6)`);
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  const type = response.headers.get("content-type") || "";
  if (!type.startsWith("image/")) throw new Error(`Unexpected content type ${type}: ${url}`);
  const input = Buffer.from(await response.arrayBuffer());
  if (input.length < 1000) throw new Error(`Downloaded image is unexpectedly small: ${url}`);
  await sharp(input).rotate().webp({ quality, effort: 5 }).toFile(outputPath);
  html = html.replaceAll(url, outputPath);
  downloaded++;
  await new Promise(resolve => setTimeout(resolve, 1800));
}
await fs.writeFile(htmlPath, html);
console.log(JSON.stringify({ downloaded, assetsDir, attributionLinksPreserved: true }, null, 2));
