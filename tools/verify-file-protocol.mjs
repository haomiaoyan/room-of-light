// file:// 双击实测：用设计 skill 的零依赖 CDP 驱动打开本地文件，抓控制台错误、验证渲染、截图
import { Browser } from 'file:///C:/Users/lenovo/.workbuddy/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const URL = 'file:///D:/ai%E9%A1%B9%E7%9B%AE%EF%BC%88%E8%87%AA%E7%94%A8%EF%BC%89/room-of-light/index.html';
const browser = await Browser.launch({ width: 1440, height: 900 });
const page = await browser.newPage();

await page.goto(URL, { settleMs: 2500 });

const probe = await page.eval(() => {
  const cvs = document.getElementById('stage');
  const ctx = cvs && cvs.getContext('2d');
  let painted = false;
  if (ctx && cvs.width && cvs.height) {
    const d = ctx.getImageData(Math.floor(cvs.width / 2), Math.floor(cvs.height / 2), 1, 1).data;
    painted = d[0] + d[1] + d[2] > 0;
  }
  return {
    title: document.title,
    cssLoaded: !!document.getElementById('panel') &&
      getComputedStyle(document.getElementById('panel')).position === 'fixed',
    canvasSized: !!(cvs && cvs.width > 1000 && cvs.height > 600),
    canvasPainted: painted,
    dialTerms: document.querySelectorAll('#dialSvg [data-term]').length,
    readout: document.getElementById('readout')?.textContent,
    h1Font: getComputedStyle(document.querySelector('.meta h1')).fontFamily,
    accent: getComputedStyle(document.documentElement).getPropertyValue('--gold').trim(),
  };
});

await page.screenshot({ path: 'D:/ai项目（自用）/room-of-light/.file-test.jpg', quality: 72 });
console.log(JSON.stringify({ probe, consoleErrors: page.consoleErrors }, null, 2));
await browser.close();
