import { blockedImageNotice, isAllowedImageSrc } from '../../shared/image-policy';

export type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

/**
 * 把不在允許清單內的外部圖片換成文字提示。
 * 真正的網路攔截由 CSP `img-src` 負責；這裡只是避免預覽出現破圖。
 */
export function rehypeImagePolicy() {
  const walk = (node: HastNode): void => {
    if (!node.children) return;
    node.children = node.children.map(child => {
      if (child.type === 'element' && child.tagName === 'img') {
        const src = typeof child.properties?.src === 'string' ? child.properties.src : '';
        if (!isAllowedImageSrc(src)) {
          return { type: 'text', value: blockedImageNotice(src) } as HastNode;
        }
      }
      walk(child);
      return child;
    });
  };
  return (tree: HastNode): void => walk(tree);
}