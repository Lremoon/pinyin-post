// Extract the same viewports that the offline SVG cards show. This runs only
// after a source atlas changes. No image processing is needed on the device.
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");

async function packageAtlas({source, output, tiles}) {
  const atlas = sharp(source);
  const {width, height} = await atlas.metadata();
  for (const [name, left, top, w, h] of tiles) {
    if (left < 0 || top < 0 || left + w > width || top + h > height) {
      throw new Error("Invalid viewport for " + name);
    }
    await atlas.clone().extract({left, top, width:w, height:h})
      .webp({quality:84, effort:5})
      .toFile(path.join(output, name + ".webp"));
  }
}

async function main() {
  const tasks = JSON.parse(fs.readFileSync(0, "utf8"));
  await Promise.all(tasks.map(packageAtlas));
}

main().catch(error => {console.error(error); process.exitCode = 1;});
