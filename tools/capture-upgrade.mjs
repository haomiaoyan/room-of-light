// 升级样张验收：进入房间 + 抓控制台错误 + 截图
import { Browser } from 'file:///C:/Users/lenovo/.workbuddy/skills/design-taste-frontend/scripts/lib/cdp.mjs';

const browser = await Browser.launch({ width: 1440, height: 900 });
const page = await browser.newPage();
await page.goto('http://127.0.0.1:8125/', { settleMs: 1200 });

await page.eval(() => {
  document.getElementById('enterRoom').click();
});
await page.eval(() => new Promise((r) => setTimeout(r, 1800)));

const state = await page.eval(() => ({
  vestibuleGone: document.getElementById('vestibule').classList.contains('gone'),
  sceneEnterClass: document.body.classList.contains('scene-enter'),
  readout: document.getElementById('readout').textContent,
  dialTerms: document.querySelectorAll('#dialSvg [data-term]').length,
}));

await page.screenshot({ path: 'D:/ai项目（自用）/room-of-light/design-demos/upgrade/room-after.jpg', quality: 72 });
console.log(JSON.stringify({ state, consoleErrors: page.consoleErrors }, null, 2));
await browser.close();
