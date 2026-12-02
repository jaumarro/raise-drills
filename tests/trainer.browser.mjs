import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const bundle = JSON.parse(await read('layouts/raise2-stock.json'));
const source = [
  `const LEGENDS=${await read('reference/bazecor/languages.json')};`,
  `const markup=${await read('src/trainer/markup.json')};`,
  (await read('src/trainer/persistence.mjs')).replaceAll('export ', ''),
  (await read('src/core/domain/layout.mjs')).replaceAll('export ', ''),
  (await read('src/core/domain/history.mjs')).replaceAll('export ', ''),
  (await read('src/prose.js')).replace('export const', 'const'),
  (await read('src/trainer/platform.mjs')).replaceAll('export ', ''),
  (await read('src/trainer/syntax.mjs')).replaceAll('export ', ''),
  (await read('src/trainer/guided.mjs')).replaceAll('export ', ''),
  (await read('src/trainer/engine.js')).replace(/^import .*;$/gm, '').replace('export function mountTrainer', 'function mountTrainer'),
].join('\n');
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://trainer.test/**', route => route.fulfill({ contentType: 'text/html', body: '<button id="outside">Outside</button><main class="trainer" id="root"></main><main class="trainer" id="preview"></main>' }));
  await page.goto('https://trainer.test/');
  await page.addStyleTag({ content: await read('src/trainer/trainer.css') });
  await page.addScriptTag({ content: source });
  await page.evaluate(data => { window.data = data; Math.random = () => 0; window.dispose = mountTrainer(document.querySelector('#root'), data); }, bundle);
  const stage = page.locator('#root [data-trainer-id="stage"]');
  await page.locator('#root [data-layer="1"]').click();
  assert.match(await page.locator('#root [data-trainer-id="board"]').innerText(), /KP 7/);
  await page.locator('#root [data-layer="2"]').click();
  assert.match(await page.locator('#root [data-trainer-id="board"]').innerText(), /F12/);
  await stage.focus();
  await page.keyboard.press('Tab');
  assert.equal(await stage.evaluate(el => el === document.activeElement), false);
  await page.keyboard.press('1');
  assert.equal(await page.evaluate(() => localStorage.getItem('raise.stats.v1')), null);
  assert.equal(await page.evaluate(() => localStorage.getItem('raise.history.v1')), null);
  await stage.focus();
  assert.match(await stage.innerText(), /step 1 of 3/i);
  await page.evaluate(() => { const el = document.querySelector('#root [data-trainer-id="stage"]'); el.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit2',key:'2',bubbles:true,cancelable:true})); el.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ',key:'q',bubbles:true,cancelable:true})); });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('raise.stats.v1')).keys['KeyQ|'].seen), 2);
  await page.waitForFunction(() => /step 2 of 3/i.test(document.querySelector('#root [data-trainer-id="stage"]').innerText));
  const today = () => page.evaluate(() => { const { days } = JSON.parse(localStorage.getItem('raise.history.v1')); return days[periodStart(new Date(), 'day')]; });
  const keysDay = await today();
  assert.equal(keysDay.drills.keys.done, 1);
  assert.equal(keysDay.drills.keys.errors, 1);
  assert.deepEqual(keysDay.keys['L1\tq'], { key: 'q', layer: 'L1', presses: 2, errors: 1 });
  assert.deepEqual(keysDay.mastery, { new: 93, learning: 1, mastered: 0 });
  await page.evaluate(() => { dispose(); window.dispose=mountTrainer(document.querySelector('#root'),data,'code'); });
  await page.evaluate(() => { const el=document.querySelector('#root [data-trainer-id="stage"]'); const text=el.querySelector('.code').textContent; for(const key of text) el.dispatchEvent(new KeyboardEvent('keydown',{code:key==='\n'?'Enter':'KeyX',key,bubbles:true,cancelable:true})); });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('raise.stats.v1')).code['ts:0'].seen), 1);
  await page.evaluate(() => { dispose(); window.dispose=mountTrainer(document.querySelector('#root'),data,'chords'); const el=document.querySelector('#root [data-trainer-id="stage"]'); for(let i=0;i<3;i++) el.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyA',key:'A',metaKey:true,shiftKey:true,bubbles:true,cancelable:true})); });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('raise.stats.v1')).chords['editor:Find action'].seen), 1);
  await page.evaluate(() => { dispose(); window.dispose=mountTrainer(document.querySelector('#root'),data,'nav'); const el=document.querySelector('#root [data-trainer-id="stage"]'); for(let i=0;i<8;i++) el.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight',key:'ArrowRight',bubbles:true,cancelable:true})); });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('raise.stats.v1')).nav['ts:0'].seen), 1);
  const drills = (await today()).drills;
  assert.deepEqual([drills.code.done, drills.code.errors, drills.chords.done, drills.navigate.done], [1, 0, 1, 1]);
  assert.equal(drills.nav, undefined);
  await page.evaluate(() => { dispose(); document.querySelector('#outside').focus(); window.dispose=mountTrainer(document.querySelector('#preview'),data,'keys',true); });
  assert.equal(await page.locator('#outside').evaluate(el => el === document.activeElement), true);
  const snapshot = await page.locator('#preview [data-trainer-id="board"]').innerHTML();
  await page.keyboard.press('a');
  assert.equal(await page.locator('#preview [data-trainer-id="board"]').innerHTML(), snapshot);
  await page.evaluate(() => { dispose(); localStorage.removeItem('raise.stats.v1'); localStorage.removeItem('raise.history.v1'); window.dispose=mountTrainer(document.querySelector('#preview'),data,'keys',true,true); });
  const lit = () => page.locator('#preview [data-trainer-id="board"] .key.down').count();
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyA');
  assert.ok(await lit() >= 2);
  assert.match(await page.locator('#preview [data-trainer-id="liveMods"]').innerText(), /⇧/);
  await page.waitForTimeout(200);
  await page.keyboard.up('KeyA');
  await page.keyboard.up('Shift');
  assert.equal(await lit(), 0);
  await page.keyboard.down('Numpad7');
  assert.match(await page.locator('#preview [data-trainer-id="board"]').innerText(), /KP 7/);
  assert.notEqual(await page.locator('#preview [data-trainer-id="liveLayer"]').innerText(), '');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await lit(), 0);
  await page.keyboard.up('Numpad7');
  assert.equal(await page.evaluate(() => localStorage.getItem('raise.stats.v1')), null);
  assert.equal(await page.evaluate(() => localStorage.getItem('raise.history.v1')), null);
  await page.evaluate(() => { dispose(); localStorage.setItem('raise.prefs.v1',JSON.stringify({learned:null,thumbMap:{'left-top-outer':999},langs:42})); localStorage.setItem('raise.stats.v1',JSON.stringify({keys:{'Digit1|':{box:'<img>',seen:'evil'}}})); localStorage.setItem('raise.history.v1','{not json'); data.neuron.layers[0].name='<img src=x onerror="window.injected=true">'; window.dispose=mountTrainer(document.querySelector('#root'),data); window.disposePreview=mountTrainer(document.querySelector('#preview'),data,'keys',true); });
  assert.equal(await page.locator('.trainer img').count(), 0);
  assert.equal(await page.locator('.trainer [id]').count(), 0);
  await page.evaluate(() => { dispose(); disposePreview(); window.dispatchEvent(new Event('resize')); window.dispatchEvent(new Event('blur')); });
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#root').innerHTML(), '');
  assert.equal(await page.locator('#preview').innerHTML(), '');
  assert.deepEqual(errors, []);
  console.log('Trainer browser checks passed: 94 outputs, layers, all modes, practice history, focus, no double scoring, preview, live preview, corrupt storage, safe strings, cleanup.');
} finally { await browser.close(); }
