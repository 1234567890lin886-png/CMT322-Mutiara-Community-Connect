import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const assets = new URL('../public/', import.meta.url);
const read = name => readFileSync(new URL(name, assets), 'utf8');
const landing = read('landing.js');

function storage() {
  const data = new Map();
  return {getItem: key => data.get(key), setItem: (key,value) => data.set(key,value)};
}

// Test the entry decision without a rendering engine. Canvas is optional.
function visit(path, window) {
  const events = {};
  const redirects = [];
  const location = new URL(path, 'http://localhost:3229/');
  location.replace = href => redirects.push(href);
  const document = {
    documentElement: {},
    addEventListener: (name,fn) => { events[name] = fn; },
    querySelectorAll: () => [],
    querySelector: () => ({querySelector: () => ({getContext: () => null})})
  };
  window.addEventListener = document.addEventListener;
  runInNewContext(landing, {document,window,location,URL,URLSearchParams});
  events.DOMContentLoaded?.();
  return {redirects,events};
}

test('show one intro per browser, allow replay, then return to the overview', () => {
  const browser = {localStorage: storage(), sessionStorage: storage()};
  const first = visit('/?lang=zh',browser);
  assert.deepEqual(first.redirects,[]);
  const otherTab = {localStorage:browser.localStorage, sessionStorage:storage()};
  assert.deepEqual(visit('/',otherTab).redirects,['http://localhost:3229/portal.html']);
  assert.deepEqual(visit('/index.html?intro=1&lang=en',otherTab).redirects,[]);
  assert.deepEqual(visit('/index.html?lang=ms',browser).redirects,['http://localhost:3229/portal.html?lang=ms']);
  first.events.pageshow({persisted:true});
  assert.deepEqual(first.redirects,['http://localhost:3229/portal.html?lang=zh']);
});

test('restricted storage still allows entry, with session fallback when available', () => {
  const browser = {get localStorage(){throw Error('blocked');}, sessionStorage:storage()};
  assert.deepEqual(visit('/',browser).redirects,[]);
  assert.deepEqual(visit('/?lang=invalid&intro=0',browser).redirects,['http://localhost:3229/portal.html']);
  delete browser.sessionStorage;
  assert.deepEqual(visit('/',browser).redirects,[]);
});

test('brand and footer links bypass the intro, with an explicit replay link on the overview', () => {
  for (const name of readdirSync(assets).filter(file => file.endsWith('.html'))) {
    const html = read(name);
    assert.match(html, /class="brand" href="portal\.html"/, name);
    assert.doesNotMatch(html, /href="index\.html"/, name);
    if (html.includes('class="footer-brand"')) assert.match(html, /class="footer-brand" href="portal\.html"/, name);
  }
  assert.match(read('portal.html'), /class="replay-intro" href="index\.html\?intro=1"/);
});
