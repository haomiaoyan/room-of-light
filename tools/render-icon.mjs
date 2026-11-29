// 图标渲染：用 CDP 浏览器把 favicon.svg 渲染为大图预览 + 导出多尺寸 PNG + 打包 ICO
import { Browser } from 'file:///C:/Users/lenovo/.workbuddy/skills/design-taste-frontend/scripts/lib/cdp.mjs';
import fs from 'fs';

const ROOT = 'D:/ai项目（自用）/room-of-light';
const svg = fs.readFileSync(ROOT + '/favicon.svg', 'utf8');
const b64 = Buffer.from(svg).toString('base64');

// 预览页：大 / 中 / 小三档并排，直接看缩到 16px 是否还可辨
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#2a2a2a;display:flex;gap:40px;align-items:center;padding:40px;font:14px sans-serif;color:#ccc}
figure{margin:0;text-align:center} figcaption{margin-top:12px}
img{display:block;background:#0B0C10}
</style></head><body>
<figure><img id="big" src="data:image/svg+xml;base64,${b64}" width="320" height="320"><figcaption>320px</figcaption></figure>
<figure><img id="mid" src="data:image/svg+xml;base64,${b64}" width="64" height="64"><figcaption>64px</figcaption></figure>
<figure><img id="small" src="data:image/svg+xml;base64,${b64}" width="32" height="32"><figcaption>32px</figcaption></figure>
<figure><img id="tiny" src="data:image/svg+xml;base64,${b64}" width="16" height="16"><figcaption>16px</figcaption></figure>
</body></html>`;
fs.writeFileSync(ROOT + '/tools/.icon-preview.html', html);

const browser = await Browser.launch({ width: 1000, height: 460 });
const page = await browser.newPage();
const url = 'file:///' + encodeURI(ROOT.replace(/\\/g, '/')) + '/tools/.icon-preview.html';
await page.goto(url, { settleMs: 1200 });
await page.screenshot({ path: ROOT + '/tools/.icon-preview.png', quality: 92 });

// 用 canvas 导出各尺寸 PNG（dataURL → buffer）
const dataUrls = await page.eval(() => {
  const img = document.getElementById('big');
  const out = {};
  for (const size of [16, 32, 48, 180]) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    c.getContext('2d').drawImage(img, 0, 0, size, size);
    out[size] = c.toDataURL('image/png');
  }
  return out;
});

const pngs = {};
for (const size of [16, 32, 48, 180]) {
  const buf = Buffer.from(dataUrls[size].split(',')[1], 'base64');
  const name = size === 180 ? 'apple-touch-icon.png' : `favicon-${size}.png`;
  fs.writeFileSync(ROOT + '/' + name, buf);
  pngs[size] = buf;
}

// 打包 ICO（Vista+ 格式：ICONDIR + 每条目 ICONDIRENTRY + 内嵌 PNG）
function buildIco(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6 + 16 * count);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(count, 4);
  let offset = header.length;
  entries.forEach((e, i) => {
    const base = 6 + 16 * i;
    header.writeUInt8(e.size >= 256 ? 0 : e.size, base);
    header.writeUInt8(e.size >= 256 ? 0 : e.size, base + 1);
    header.writeUInt8(0, base + 2); header.writeUInt8(0, base + 3);
    header.writeUInt16LE(1, base + 4); header.writeUInt16LE(32, base + 6);
    header.writeUInt32LE(e.buf.length, base + 8);
    header.writeUInt32LE(offset, base + 12);
    offset += e.buf.length;
  });
  return Buffer.concat([header, ...entries.map(e => e.buf)]);
}
fs.writeFileSync(ROOT + '/favicon.ico', buildIco([
  { size: 16, buf: pngs[16] }, { size: 32, buf: pngs[32] }, { size: 48, buf: pngs[48] },
]));

console.log(JSON.stringify({
  exported: ['favicon.svg', 'favicon.ico', 'favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'apple-touch-icon.png'],
  sizes: Object.fromEntries(Object.entries(pngs).map(([k, v]) => [k, v.length + 'B'])),
  icoBytes: fs.statSync(ROOT + '/favicon.ico').size,
  consoleErrors: page.consoleErrors,
}, null, 2));
await browser.close();
fs.unlinkSync(ROOT + '/tools/.icon-preview.html');
