// file:// 双击实测：零依赖 CDP 驱动打开本地文件，验证「展墙→推门→房间」全流程，抓控制台错误 + 截图
import { Browser } from 'file:///C:/Users/lenovo/.workbuddy/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const ROOT = 'D:/ai项目（自用）/room-of-light';
const URL = 'file:///D:/ai%E9%A1%B9%E7%9B%AE%EF%BC%88%E8%87%AA%E7%94%A8%EF%BC%89/room-of-light/index.html';
const browser = await Browser.launch({ width: 1440, height: 900 });
const page = await browser.newPage();

await page.goto(URL, { settleMs: 2500 });

// 阶段一：展墙（启动门）——首屏应是铭牌而非房间控件
const vestibule = await page.eval(() => {
  const v = document.getElementById('vestibule');
  const s = v && getComputedStyle(v);
  return {
    exists: !!v,
    visible: !!v && s.opacity !== '0' && !v.classList.contains('gone'),
    title: v?.querySelector('h1')?.textContent,
    poem: document.getElementById('vestPoem')?.textContent,
    btn: document.getElementById('enterRoom')?.textContent,
    roomUIBlocked: document.getElementById('panel')?.inert === true,
  };
});
await page.screenshot({ path: ROOT + '/.file-test-vest.jpg', quality: 72 });

// 阶段二：点「推门入室」→ 展墙淡出、房间接管
await page.eval(() => document.getElementById('enterRoom').click());
await page.eval(() => new Promise((r) => setTimeout(r, 1800)));

const probe = await page.eval(() => {
  const cvs = document.getElementById('stage');
  const ctx = cvs && cvs.getContext('2d');
  let painted = false;
  if (ctx && cvs.width && cvs.height) {
    const d = ctx.getImageData(Math.floor(cvs.width / 2), Math.floor(cvs.height / 2), 1, 1).data;
    painted = d[0] + d[1] + d[2] > 0;
  }
  return {
    vestibuleGone: document.getElementById('vestibule').classList.contains('gone'),
    roomUIUnblocked: document.getElementById('panel')?.inert === false,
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

await page.screenshot({ path: ROOT + '/.file-test.jpg', quality: 72 });
console.log(JSON.stringify({ vestibule, probe, consoleErrors: page.consoleErrors }, null, 2));
await browser.close();
