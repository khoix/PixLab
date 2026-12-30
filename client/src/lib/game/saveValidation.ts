import type { GameState, Item, MobSubtype, PlayerStats } from './types';
import { INITIAL_STATS, MODS } from './constants';
import { normalizeMobileControlType } from './normalizeMobileControlType';
import { normalizeTouchSensitivity } from './touch/touchSensitivity';

/**
 * Saves come from outside: a code someone pasted, or whatever is in the browser's storage.
 * Everything here returns a value the game can draw, whatever it is given.
 */

/** Longest code and unpacked save that are read at all. A long run's save is a few thousand. */
export const MAX_CODE_LENGTH = 100_000;
export const MAX_SAVE_LENGTH = 1_000_000;

const MAX_NUMBER = 1e9;
const MAX_LEVEL = 9999;
const MAX_ITEMS = 1000;
const TYPES: Item['type'][] = ['weapon', 'armor', 'utility', 'consumable'];
const RARITIES: Item['rarity'][] = ['common', 'rare', 'epic', 'legendary'];
const STATS = ['damage', 'defense', 'speed', 'vision', 'heal'] as const;

/** A save code stores the compendium as one bit for each of these: only ever add to the end. */
export const COMPENDIUM_ORDER: MobSubtype[] = [
  'drone', 'sniper', 'phase', 'charger', 'turret', 'swarm', 'guardian',
  'moth', 'tracker', 'cerberus', 'boss_zeus', 'boss_hades', 'boss_ares',
];

function num(value: unknown, fallback: number, min = 0, max = MAX_NUMBER): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value.slice(0, MAX_ITEMS) : []);
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

export function cleanLevel(value: unknown): number {
  return Math.floor(num(value, 1, 1, MAX_LEVEL));
}

export function cleanStats(value: unknown): PlayerStats {
  const s = record(value);
  const stats: PlayerStats = {
    hp: num(s.hp, INITIAL_STATS.hp),
    maxHp: num(s.maxHp, INITIAL_STATS.maxHp, 1),
    coins: num(s.coins, INITIAL_STATS.coins),
    damage: num(s.damage, INITIAL_STATS.damage),
    speed: num(s.speed, INITIAL_STATS.speed, 0, 100),
    visionRadius: num(s.visionRadius, INITIAL_STATS.visionRadius, 0, MAX_NUMBER),
  };
  if (typeof s.visionDebuffEndTime === 'number') stats.visionDebuffEndTime = num(s.visionDebuffEndTime, 0, 0, Number.MAX_SAFE_INTEGER);
  if (typeof s.visionDebuffMultiplier === 'number') stats.visionDebuffMultiplier = num(s.visionDebuffMultiplier, 1, 0, 1);
  return stats;
}

export function cleanItem(value: unknown): Item | null {
  const i = record(value);
  const id = text(i.id, 200);
  const name = text(i.name, 100);
  if (!id || !name || !TYPES.includes(i.type as Item['type']) || !RARITIES.includes(i.rarity as Item['rarity'])) return null;
  const item: Item = {
    id,
    name,
    type: i.type as Item['type'],
    rarity: i.rarity as Item['rarity'],
    price: num(i.price, 0),
    description: text(i.description, 500),
  };
  if (i.stats !== null && typeof i.stats === 'object') {
    const from = record(i.stats);
    item.stats = {};
    for (const key of STATS) {
      if (typeof from[key] === 'number') item.stats[key] = num(from[key], 0, -MAX_NUMBER);
    }
  }
  return item;
}

export function cleanItems(value: unknown): Item[] {
  return list(value).map(cleanItem).filter((item): item is Item => item !== null);
}

export function cleanLoadout(value: unknown): GameState['loadout'] {
  const from = record(value);
  const slot = (type: 'weapon' | 'armor' | 'utility') => {
    const item = cleanItem(from[type]);
    return item?.type === type ? item : null;
  };
  return { weapon: slot('weapon'), armor: slot('armor'), utility: slot('utility') };
}

export function cleanMods(value: unknown): string[] {
  const chosen = list(value);
  return MODS.map((mod) => mod.id).filter((id) => chosen.includes(id));
}

export function cleanCompendium(value: unknown): MobSubtype[] {
  const seen = list(value);
  return COMPENDIUM_ORDER.filter((mob) => seen.includes(mob));
}

export function compendiumToBits(mobs: MobSubtype[]): number {
  return COMPENDIUM_ORDER.reduce((bits, mob, i) => (mobs.includes(mob) ? bits | (1 << i) : bits), 0);
}

export function compendiumFromBits(bits: unknown): MobSubtype[] {
  const n = num(bits, 0, 0, 2 ** COMPENDIUM_ORDER.length - 1);
  return COMPENDIUM_ORDER.filter((_, i) => (n & (1 << i)) !== 0);
}

export function cleanSettings(value: unknown): GameState['settings'] {
  const s = record(value);
  const quality = s.renderQuality;
  return {
    musicVolume: num(s.musicVolume, 0.5, 0, 1),
    sfxVolume: num(s.sfxVolume, 0.5, 0, 1),
    joystickPosition: s.joystickPosition === 'right' ? 'right' : 'left',
    mobileControlType: normalizeMobileControlType(typeof s.mobileControlType === 'string' ? s.mobileControlType : undefined),
    gameplayView: s.gameplayView === 'perspective' ? 'perspective' : 'top-down',
    renderQuality: quality === 'high' || quality === 'medium' || quality === 'low' ? quality : 'auto',
    controlOpacity: num(s.controlOpacity, 0.85, 0, 1),
    controlSize: num(s.controlSize, 1, 0.25, 4),
    dpadSize: num(s.dpadSize, 1, 0.25, 4),
    touchSensitivity: normalizeTouchSensitivity(typeof s.touchSensitivity === 'number' ? s.touchSensitivity : undefined),
    sectorTimerSide: s.sectorTimerSide === 'left' ? 'left' : 'right',
    hapticsEnabled: s.hapticsEnabled !== false,
    relaxedTimer: s.relaxedTimer === true,
  };
}
