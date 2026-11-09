const { spawnSync } = require('child_process');
const path = require('path');
const saveDir = path.join(__dirname, 'downloads');

const lpx = `https://kelee.one/Tool/Loon/Lpx/Google.lpx
https://kelee.one/Tool/Loon/Lpx/BlockAdvertisers.lpx
https://kelee.one/Tool/Loon/Lpx/Amap_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/QQMusic_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/Weixin_Official_Accounts_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/JD_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/Taobao_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/PinDuoDuo_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/Bilibili_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/YouTube_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/XiaojukejiCharge_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/DiDi_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/FleaMarket_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/RedPaper_remove_ads.lpx
https://kelee.one/Tool/Loon/Lpx/Remove_ads_by_keli.lpx`.split('\n').filter(Boolean)

for (const url of lpx) {
  const result = spawnSync(process.execPath, [path.join(__dirname, 'index.js'), url, '', saveDir], {
    cwd: __dirname,
    stdio: 'inherit',
  });

  if (result.error || result.status !== 0) {
    console.error(`下载失败: ${url}`, result.error || `退出码: ${result.status}`);
    process.exitCode = 1;
  }
}

