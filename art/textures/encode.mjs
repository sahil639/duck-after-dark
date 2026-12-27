// Compresses the packed pictures to KTX2, which stays small on the graphics card too. node art/textures/encode.mjs <work folder> [name...]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { encodeToKTX2 } from "ktx2-encoder";
const [dir, ...only] = process.argv.slice(2);
const imageDecoder = async (b) => { const v = new DataView(b.buffer, b.byteOffset); return { width: v.getUint32(0, true), height: v.getUint32(4, true), data: b.slice(8) }; };
for (const f of readdirSync(dir).filter((n) => n.endsWith(".rgba") && (!only.length || only.includes(n.slice(0, -5))))) {
  const color = f.includes("color"), data = new Uint8Array(readFileSync(`${dir}/${f}`));
  const out = await encodeToKTX2(data, { imageDecoder, isUASTC: !color, isKTX2File: true, generateMipmap: true, needSupercompression: true, enableRDO: !color, rdoQualityLevel: f.startsWith("hatchling") ? 6 : 1.5, qualityLevel: 230, compressionLevel: 2, isPerceptual: color, isSetKTX2SRGBTransferFunc: color, isNormalMap: false });
  writeFileSync(`public/skins/${f.slice(0, -5)}.ktx2`, out);
  console.log(f, Math.round(out.length / 1024), "KB");
}
