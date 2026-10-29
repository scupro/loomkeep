// 確保 Vectorize 索引存在。Cloudflare 面板沒有建立索引的入口，所以部署前用 REST API 補上。
// 只讀環境變數，不讀檔案中的任何憑證；token 由 CI secret 注入。
import { readFileSync } from 'node:fs';

const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
const token = process.env.CLOUDFLARE_API_TOKEN?.trim();

if (!account || !token) {
  console.error('缺少 CLOUDFLARE_ACCOUNT_ID 或 CLOUDFLARE_API_TOKEN。');
  process.exit(1);
}

const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
const index = config.vectorize?.[0]?.index_name;
if (!index) {
  console.error('wrangler.jsonc 沒有 vectorize 綁定。');
  process.exit(1);
}

// 維度必須與嵌入模型一致（@cf/baai/bge-m3 = 1024），建立後不可變更。
const dimensions = Number(process.env.LOOMKEEP_VECTOR_DIMENSIONS ?? 1024);
const base = `https://api.cloudflare.com/client/v4/accounts/${account}/vectorize/v2/indexes`;
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

const found = await fetch(`${base}/${index}`, { headers });
if (found.ok) {
  console.log(`Vectorize 索引 ${index} 已存在。`);
  process.exit(0);
}
if (found.status !== 404) {
  console.error(`查詢索引失敗（HTTP ${found.status}）：${await found.text()}`);
  process.exit(1);
}

const created = await fetch(base, {
  method: 'POST',
  headers,
  body: JSON.stringify({ name: index, config: { dimensions, metric: 'cosine' } }),
});
const body = await created.json().catch(() => ({}));
if (!created.ok || !body.success) {
  console.error(`建立索引失敗（HTTP ${created.status}）：${JSON.stringify(body.errors ?? body)}`);
  process.exit(1);
}
console.log(`已建立 Vectorize 索引 ${index}（dimensions=${dimensions}, metric=cosine）。`);