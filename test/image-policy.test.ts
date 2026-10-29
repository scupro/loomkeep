import test from 'node:test';
import assert from 'node:assert/strict';
import { ALLOWED_IMAGE_HOSTS, blockedImageNotice, cspImageSources, imageSourceHost, isAllowedImageHost, isAllowedImageSrc } from '../shared/image-policy.js';

test('allowlisted hosts are matched exactly',()=>{
  assert.equal(isAllowedImageHost('upload.wikimedia.org'),true);
  assert.equal(isAllowedImageHost('Upload.WikiMedia.ORG'),true);
  assert.equal(isAllowedImageHost('evil-upload.wikimedia.org'),false);
  assert.equal(isAllowedImageHost('wikimedia.org'),false);
});

test('wildcard entries cover subdomains but not the bare domain',()=>{
  assert.equal(isAllowedImageHost('raw.githubusercontent.com'),true);
  assert.equal(isAllowedImageHost('a.githubusercontent.com'),true);
  assert.equal(isAllowedImageHost('deep.a.githubusercontent.com'),true);
  assert.equal(isAllowedImageHost('githubusercontent.com'),false);
  assert.equal(isAllowedImageHost('evilgithubusercontent.com'),false);
});

test('only https absolute URLs on allowlisted hosts may load',()=>{
  assert.equal(isAllowedImageSrc('https://upload.wikimedia.org/a.png'),true);
  assert.equal(isAllowedImageSrc('  https://upload.wikimedia.org/a.png  '),true);
  assert.equal(isAllowedImageSrc('http://upload.wikimedia.org/a.png'),false,'plain http is refused');
  assert.equal(isAllowedImageSrc('https://evil.example/a.png'),false);
  assert.equal(isAllowedImageSrc('https://upload.wikimedia.org.evil.example/a.png'),false);
  assert.equal(isAllowedImageSrc('https://evil.example\\@upload.wikimedia.org/a.png'),false);
});

test('userinfo and protocol tricks cannot smuggle a foreign host',()=>{
  assert.equal(isAllowedImageSrc('https://upload.wikimedia.org@evil.example/a.png'),false);
  assert.equal(isAllowedImageSrc('https://evil.example#@upload.wikimedia.org'),false);
  assert.equal(isAllowedImageSrc('//upload.wikimedia.org/a.png'),false,'protocol-relative URLs are refused');
  assert.equal(isAllowedImageSrc('javascript:alert(1)'),false);
  assert.equal(isAllowedImageSrc('file:///etc/passwd'),false);
});

test('same-origin relative paths and inline data images stay allowed',()=>{
  assert.equal(isAllowedImageSrc('/assets/diagram.png'),true);
  assert.equal(isAllowedImageSrc('images/diagram.png'),true);
  assert.equal(isAllowedImageSrc('#anchor'),true);
  assert.equal(isAllowedImageSrc('data:image/png;base64,iVBORw0KGgo='),true);
  assert.equal(isAllowedImageSrc('data:text/html,<script>alert(1)</script>'),false);
  assert.equal(isAllowedImageSrc(''),false);
  assert.equal(isAllowedImageSrc('   '),false);
});

test('host extraction reports the effective host',()=>{
  assert.equal(imageSourceHost('https://upload.wikimedia.org/a.png'),'upload.wikimedia.org');
  assert.equal(imageSourceHost('https://evil.example:8443/a.png'),'evil.example');
  assert.equal(imageSourceHost('/a.png'),null);
  assert.equal(imageSourceHost('data:image/png;base64,xx'),null);
  assert.equal(imageSourceHost('//evil.example/a.png'),'');
});

test('CSP sources always keep self and data, plus every allowlisted host',()=>{
  const sources=cspImageSources().split(' ');
  assert.ok(sources.includes("'self'"));
  assert.ok(sources.includes('data:'));
  for(const host of ALLOWED_IMAGE_HOSTS){
    const expected=host.startsWith('*.')
      ? 'https://*.'+host.slice(2).toLowerCase()
      : 'https://'+host.toLowerCase();
    assert.ok(sources.includes(expected),'missing '+expected);
  }
  assert.ok(!sources.includes('https:'),'no scheme-wide https source');
});

test('blocked image notices never echo credentials',()=>{
  assert.equal(blockedImageNotice('https://user:pass@evil.example/a.png'),'［已封鎖的外部圖片：evil.example］');
  assert.equal(blockedImageNotice('not a url'),'［已封鎖的外部圖片：同源位址］');
});