import test from 'node:test';
import assert from 'node:assert/strict';
import { rehypeImagePolicy, type HastNode } from '../web/src/rehype-image-policy.js';

function tree(): HastNode {
  return {
    type: 'root',
    children: [
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [
          { type: 'element', tagName: 'img', properties: { src: 'https://evil.example/track.gif', alt: 'x' }, children: [] },
          { type: 'element', tagName: 'img', properties: { src: 'https://upload.wikimedia.org/ok.png' }, children: [] },
          {
            type: 'element',
            tagName: 'div',
            properties: {},
            children: [{ type: 'element', tagName: 'img', properties: { src: 'https://upload.wikimedia.org@evil.example/nested.png' }, children: [] }],
          },
        ],
      },
    ],
  };
}

test('preview rewrites blocked remote images to plain text',()=>{
  const root = tree();
  rehypeImagePolicy()(root);
  const paragraph = root.children![0]!;
  const first = paragraph.children![0]!;
  assert.equal(first.type, 'text');
  assert.equal(first.value, '［已封鎖的外部圖片：evil.example］');
  const second = paragraph.children![1]!;
  assert.equal(second.tagName, 'img');
  assert.equal(second.properties?.src, 'https://upload.wikimedia.org/ok.png');
});

test('nested blocked images are rewritten too',()=>{
  const root = tree();
  rehypeImagePolicy()(root);
  const nested = root.children![0]!.children![2]!;
  assert.equal(nested.children![0]!.type, 'text');
  assert.match(String(nested.children![0]!.value), /evil\.example/);
});