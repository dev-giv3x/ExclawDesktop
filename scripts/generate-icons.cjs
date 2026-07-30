const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, '..', 'src-tauri', 'icons');
fs.mkdirSync(out, { recursive: true });

function svg(size) {
  const s = size / 512;
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="g" x1="65" y1="38" x2="444" y2="470" gradientUnits="userSpaceOnUse">
        <stop stop-color="#8B83F6"/><stop offset="1" stop-color="#5B57D6"/>
      </linearGradient>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#292563" flood-opacity=".28"/>
      </filter>
    </defs>
    <rect x="38" y="38" width="436" height="436" rx="112" fill="url(#g)" filter="url(#shadow)"/>
    <path d="M139 144c-10 3-17 12-17 23l2 171c0 13 10 22 23 21l161-2c12 0 22-10 21-23l-2-168c0-13-9-21-22-21l-166-1Z" fill="none" stroke="#fff" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="m270 211 69 66-68 70-69-68 68-68Z" fill="none" stroke="#fff" stroke-width="22" stroke-linejoin="round" opacity=".97"/>
    <path d="M334 128c17-4 35-3 52 1M360 105l25 24-25 27" fill="none" stroke="#fff" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="160" cy="192" r="11" fill="#fff"/>
  </svg>`;
}

async function run() {
  const sizes = [[32,'32x32.png'],[128,'128x128.png'],[256,'128x128@2x.png'],[256,'icon.png']];
  for (const [size,name] of sizes) await sharp(Buffer.from(svg(size))).png().toFile(path.join(out,name));
  // Tauri generates a standards-compliant ICO from the 256px RGBA source.
  console.log('Generated PNG icon assets in', out);
}
run().catch(e => { console.error(e); process.exit(1); });
