import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cspImageSources } from '../shared/image-policy';

const file = 'dist/web/_headers';
const placeholder = '__IMAGE_SRC__';

if (!existsSync(file)) {
  console.error('找不到 dist/web/_headers；請先執行 vite build。');
  process.exit(1);
}

const text = readFileSync(file, 'utf8');
if (!text.includes(placeholder)) {
  console.error('_headers 缺少 ' + placeholder + ' 佔位符，無法寫入圖片來源清單。');
  process.exit(1);
}

const sources = cspImageSources();
writeFileSync(file, text.replaceAll(placeholder, sources));
console.log('CSP img-src 已寫入：' + sources);