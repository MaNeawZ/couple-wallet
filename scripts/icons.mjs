import sharp from "sharp";
import { mkdir } from "node:fs/promises";
await mkdir("public/icons", { recursive: true });
const svg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="110" fill="#267b67"/><rect x="110" y="170" width="292" height="208" rx="39" fill="#e7f2eb"/><path d="M125 202V170c0-24 18-36 39-39l173-23v63" fill="none" stroke="#e7f2eb" stroke-width="22" stroke-linecap="round"/><path d="M235 214c-35-36-86 17-48 53l48 43 48-43c38-36-13-89-48-53z" fill="#dfaf98"/><rect x="332" y="242" width="82" height="70" rx="18" fill="#1c6150"/><circle cx="359" cy="277" r="8" fill="#e7f2eb"/></svg>`,
);
for (const [file, size] of [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["maskable-512.png", 512],
  ["apple-touch-icon.png", 180],
])
  await sharp(svg).resize(size, size).png().toFile(`public/icons/${file}`);
