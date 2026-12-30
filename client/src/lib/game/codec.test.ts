import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeGameState, encodeGameState } from './codec';
import { cleanItem, cleanLoadout, cleanStats } from './saveValidation';
import { INITIAL_STATS } from './constants';
import type { GameState } from './types';

const sword = { id: 'a1', name: 'Sword Lv3', type: 'weapon', rarity: 'rare', price: 0, description: '', stats: { damage: 7 } };
const state = (over: object = {}) =>
  ({
    currentLevel: 6,
    stats: { ...INITIAL_STATS, hp: 40, coins: 33 },
    inventory: [sword],
    loadout: { weapon: sword, armor: null, utility: null },
    activeMods: ['hades_subnet'],
    bossDrops: [],
    compendium: ['drone', 'boss_ares'],
    settings: { musicVolume: 0.2, sfxVolume: 0, joystickPosition: 'right', gameplayView: 'perspective', relaxedTimer: true },
    ...over,
  }) as unknown as GameState;

test('a run survives being turned into a code and back', () => {
  const back = decodeGameState(encodeGameState(state()))!;
  assert.equal(back.currentLevel, 6);
  assert.deepEqual(back.stats, { ...INITIAL_STATS, hp: 40, coins: 33 });
  assert.equal(back.inventory![0].name, 'Sword Lv3');
  assert.equal(back.loadout!.weapon!.stats!.damage, 7);
  assert.deepEqual(back.activeMods, ['hades_subnet']);
  assert.deepEqual(back.compendium, ['drone', 'boss_ares']);
  assert.equal(back.settings!.musicVolume, 0.2);
  assert.equal(back.settings!.sfxVolume, 0);
  assert.equal(back.settings!.gameplayView, 'perspective');
  assert.equal(back.settings!.relaxedTimer, true);
});

test('a code made before the compendium was in codes still loads', () => {
  // Made by the version before this one: sector 3, nothing else changed
  const back = decodeGameState('#]:*T¼ºÑ')!;
  assert.equal(back.currentLevel, 3);
  assert.deepEqual(back.stats, INITIAL_STATS);
  assert.deepEqual(back.compendium, []);
});

test('wrong types in a code are replaced, not loaded', () => {
  const back = decodeGameState(
    encodeGameState(
      state({ currentLevel: 2.5, stats: { hp: 'x', coins: { a: 1 } }, activeMods: [{ a: 1 }, 'nope'], inventory: [{ ...sword, name: { a: 1 } }, sword] }),
    ),
  )!;
  assert.equal(back.currentLevel, 2);
  assert.equal(back.stats!.hp, INITIAL_STATS.hp);
  assert.equal(back.stats!.coins, 0);
  assert.deepEqual(back.activeMods, []);
  assert.equal(back.inventory!.length, 1);
});

test('nonsense is refused', () => {
  const log = console.error;
  console.error = () => {};
  for (const code of ['', 'hello', '💥', 'A'.repeat(200_000)]) assert.equal(decodeGameState(code), null);
  console.error = log;
});

test('cleaners cope with anything', () => {
  for (const junk of [null, undefined, 1, 'x', [], {}, { stats: null }]) {
    assert.deepEqual(cleanStats(junk), INITIAL_STATS);
    assert.equal(cleanItem(junk), null);
    assert.deepEqual(cleanLoadout(junk), { weapon: null, armor: null, utility: null });
  }
  assert.equal(cleanStats({ hp: Infinity, maxHp: NaN }).hp, INITIAL_STATS.hp);
});
