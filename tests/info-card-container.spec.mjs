import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

// Search's own info cards: each card takes messages only from its own frame (two
// cards of one app share an origin) and the providing app's origin, opens a
// youeye:open URL only on that origin, and its frame may not navigate the top window.
const root = join(import.meta.dirname, '..');
const path = 'src/components/info-card-container.tsx';
const source = readFileSync(join(root, path), 'utf8');

function load() {
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mocks = {
    react: { useEffect() {}, useState: (v) => [v, () => {}], useRef: () => ({ current: null }), useCallback: (f) => f },
    'react/jsx-runtime': { jsx: () => null, jsxs: () => null, Fragment: 'fragment' },
    'next-intl': { useTranslations: () => (key) => key },
  };
  const loaded = { exports: {} };
  new Function('exports', 'require', 'module', code)(loaded.exports, (name) => {
    if (name in mocks) return mocks[name];
    throw new Error(`Unexpected dependency: ${name}`);
  }, loaded);
  return loaded.exports;
}
const { readInfoCardMessage } = load();

const origin = 'https://notes.example.test';
const frame = { name: 'this card' };
const otherFrame = { name: 'another card of the same app' };
const message = (data, extra = {}) => readInfoCardMessage({ data, origin, source: frame, ...extra }, frame, origin);

test('ready and resize come only from the card\'s own frame and the app\'s origin', () => {
  assert.deepEqual(message({ type: 'youeye:ready' }), { kind: 'ready' });
  assert.deepEqual(message({ type: 'youeye:resize', height: 320 }), { kind: 'resize', height: 320 });
  assert.equal(message({ type: 'youeye:resize', height: 320 }, { source: otherFrame }), null, 'another card of the same app');
  assert.equal(message({ type: 'youeye:resize', height: 320 }, { origin: 'https://wiki.example.test' }), null);
  assert.equal(message({ type: 'youeye:resize', height: 0 }), null);
  assert.equal(message({ type: 'youeye:resize', height: '320' }), null);
  assert.equal(readInfoCardMessage({ data: { type: 'youeye:ready' }, origin, source: null }, null, origin), null,
    'no frame yet');
});

test('youeye:open is followed only for a URL on the providing app\'s origin', () => {
  assert.deepEqual(message({ type: 'youeye:open', url: 'https://notes.example.test/notes/42' }),
    { kind: 'open', url: 'https://notes.example.test/notes/42' });
  for (const url of ['https://evil.example/', 'https://wiki.example.test/', 'http://notes.example.test/',
    'javascript:alert(1)', '/notes/42', 'not a url', 42, undefined]) {
    assert.equal(message({ type: 'youeye:open', url }), null, String(url));
  }
  assert.equal(message({ type: 'youeye:open', url: 'https://notes.example.test/' }, { source: otherFrame }), null,
    'a message from another frame');
  assert.equal(readInfoCardMessage({ data: { type: 'youeye:open', url: 'https://notes.example.test/' }, origin, source: frame },
    frame, ''), null, 'no known origin: nothing opens');
  assert.equal(readInfoCardMessage({ data: { type: 'youeye:open', url: 'javascript:alert(1)' }, origin: 'null', source: frame },
    frame, 'null'), null, 'an opaque origin never opens a script URL');
  assert.equal(message(null), null);
  assert.equal(message('youeye:open'), null);
});

test('the page uses the check with the card\'s frame and opens with location.assign', () => {
  assert.match(source, /readInfoCardMessage\(e, iframeRef\.current\?\.contentWindow, expected\)/);
  assert.match(source, /window\.location\.assign\(message\.url\)/);
});

test('card frames may open popups but not navigate the top window', () => {
  const sandboxes = [...source.matchAll(/sandbox="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(sandboxes, ['allow-scripts allow-same-origin allow-popups']);
  assert.doesNotMatch(source, /allow-top-navigation/);
});
