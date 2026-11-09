const { spawnSync } = require('child_process');
const path = require('path');

const REQUEST_TIMEOUT_MS = 30000;
const REQUEST_INTERVAL_MS = [1000, 5000]; // 随机延迟范围，单位毫秒，包含上下限
const listUrl = 'https://hub.kelee.one/list.json';
const saveDir = path.join(__dirname, 'downloads');
const timeoutItems = [];
const failedItems = [];

function recordFailure(name, url, reason, isTimeout = false) {
  const items = isTimeout ? timeoutItems : failedItems;
  items.push({ name, url, reason });
  console.error(`${isTimeout ? '请求超时' : '请求失败'}: ${name} (${url}) — ${reason}`);
}

function printFailures() {
  if (timeoutItems.length || failedItems.length) process.exitCode = 1;
  for (const [label, items] of [['超时列表', timeoutItems], ['失败列表', failedItems]]) {
    console.log(`\n${label}（${items.length} 项）`);
    for (const item of items) {
      console.log(`- ${item.name}: ${item.url}\n  原因: ${item.reason}`);
    }
  }
}

async function downloadItem(name, url, isRetry = false) {
  const [minDelay, maxDelay] = REQUEST_INTERVAL_MS;
  const delay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
  await new Promise((resolve) => setTimeout(resolve, delay));
  console.log(`${isRetry ? '补偿下载' : '正在下载'}: ${name}`);
  const result = spawnSync(process.execPath, [path.join(__dirname, 'index.js'), url, '', saveDir], {
    cwd: __dirname,
    stdio: 'inherit',
    timeout: REQUEST_TIMEOUT_MS,
    killSignal: 'SIGKILL',
  });

  if (result.error || result.status !== 0) {
    const isTimeout = result.error?.code === 'ETIMEDOUT';
    const reason = isTimeout
      ? `超过 ${REQUEST_TIMEOUT_MS}ms`
      : result.error?.message || `退出码: ${result.status}，信号: ${result.signal || '无'}`;
    recordFailure(name, url, reason, isTimeout);
  }
}

async function main() {
  const response = await fetch(listUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      'Referer': 'https://hub.kelee.one/',
      'Sec-CH-UA': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      'Sec-CH-UA-Mobile': '?0',
      'Sec-CH-UA-Platform': '"macOS"',
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'same-origin',
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`获取列表失败: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  if (!Array.isArray(data.lists) || data.lists.length === 0) {
    throw new Error('接口未返回有效的 lists 列表');
  }

  const downloaded = new Set();
  for (const item of data.lists) {
    let url;
    try {
      const importUrl = new URL(item.url);
      url = new URL(importUrl.protocol === 'loon:'
        ? importUrl.searchParams.get('plugin')
        : importUrl.href);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        throw new Error('下载地址必须使用 HTTP 或 HTTPS');
      }
    } catch (err) {
      recordFailure(item?.name || '未知配置', item?.url || '无下载地址', err.message);
      continue;
    }

    if (downloaded.has(url.href)) continue;
    downloaded.add(url.href);

    await downloadItem(item.name || url.href, url.href);
  }

  // 仅补偿首轮超时项一次，重新记录补偿后仍失败的项。
  const retryItems = timeoutItems.splice(0);
  if (retryItems.length) {
    console.log(`\n\n开始重试 ${retryItems.length} 个失败项`);
    for (const item of retryItems) {
      await downloadItem(item.name, item.url, true);
    }
  }
}

main().catch((err) => {
  const isTimeout = err.name === 'TimeoutError'
    || err.code === 'ETIMEDOUT'
    || ['ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'].includes(err.cause?.code);
  recordFailure('配置列表', listUrl, err.message, isTimeout);
}).finally(printFailures);
