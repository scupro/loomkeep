/**
 * 圖片來源允許清單（唯一的政策來源）。
 *
 * 兩個地方都讀這份清單，必須保持一致：
 *   1. `web/src/markdown-preview.tsx`：預覽時把不在清單內的外部圖片改寫為文字提示。
 *   2. `scripts/build-headers.ts`：建置時把清單寫進 `_headers` 的 CSP `img-src`。
 *
 * CSP 才是真正的攔截層。Tiptap 視覺化編輯器會直接把 Markdown 裡的圖片交給瀏覽器，
 * 只有 CSP 能阻止它發出請求；預覽端改寫只是避免出現破圖。
 *
 * 規則：
 *   - 只允許 https，且 host 必須完全相符。
 *   - `*.example.com` 這種寫法比對子網域（含多層），但不含 `example.com` 本身。
 *   - 相對路徑（同源）永遠允許。
 *   - `data:image/...` 永遠允許（不產生網路請求）。
 *
 * 修改後必須重新建置並部署，CSP 才會更新。
 */
export const ALLOWED_IMAGE_HOSTS: readonly string[] = [
  'upload.wikimedia.org',
  'raw.githubusercontent.com',
  'user-images.githubusercontent.com',
  'camo.githubusercontent.com',
  '*.githubusercontent.com',
];

function normalizeHost(value: string): string {
  return value.trim().toLowerCase().replace(/^\*?\.+/, '').replace(/\.+$/, '');
}

const exactHosts = ALLOWED_IMAGE_HOSTS
  .filter(host => !host.trim().startsWith('*.'))
  .map(normalizeHost);

const wildcardHosts = ALLOWED_IMAGE_HOSTS
  .filter(host => host.trim().startsWith('*.'))
  .map(normalizeHost);

/** 判斷主機名稱是否在允許清單內（不含埠號）。 */
export function isAllowedImageHost(host: string): boolean {
  const value = normalizeHost(host);
  if (!value) return false;
  if (exactHosts.includes(value)) return true;
  return wildcardHosts.some(suffix => value.endsWith('.' + suffix));
}

/**
 * 取出圖片位址的主機名稱。
 * 相對路徑與 `data:` 回傳 `null`；無法解析時回傳空字串。
 */
export function imageSourceHost(src: string): string | null {
  const value = src.trim();
  if (!value) return '';
  if (/^data:image\//i.test(value)) return null;
  if (value.startsWith('//')) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.hostname.toLowerCase();
  } catch {
    return '';
  }
}

/** 判斷圖片位址是否允許顯示。 */
export function isAllowedImageSrc(src: string): boolean {
  const value = src.trim();
  if (!value) return false;
  if (/^data:image\//i.test(value)) return true;
  // 協定相對位址（//host/path）一律拒絕：來源不明確，且容易繞過檢查。
  if (value.startsWith('//')) return false;
  // 相對路徑／片段：同源，交給 CSP 的 'self'。
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) return true;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  return isAllowedImageHost(url.hostname);
}

/** 產生 CSP `img-src` 的來源清單（含同源與 data:）。 */
export function cspImageSources(): string {
  const hosts = ALLOWED_IMAGE_HOSTS
    .map(host => (host.trim().startsWith('*.') ? '*.' + normalizeHost(host) : normalizeHost(host)))
    .filter(Boolean)
    .map(host => 'https://' + host);
  return ["'self'", 'data:', ...hosts].join(' ');
}

/** 被封鎖圖片的提示文字。 */
export function blockedImageNotice(src: string): string {
  const host = imageSourceHost(src);
  return '［已封鎖的外部圖片：' + (host === null ? '同源位址' : host || '未知來源') + '］';
}