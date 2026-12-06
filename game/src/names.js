// Names for the Corvid Expanse: stars get two-part survey names, worlds take their star's name and
// a moon-letter, and derelicts are named for the old courier lines that once crossed the sector.

const STAR_HEADS = ['Ossa', 'Vey', 'Quill', 'Marrow', 'Ilsk', 'Sable', 'Thren', 'Corra', 'Wick', 'Hale', 'Nyx', 'Brin', 'Orrel', 'Tasch'];
const STAR_TAILS = ['mere', 'fold', 'ward', 'hollin', 'ock', 'yr', 'awn', 'eth', 'lune', 'ark', 'issa', 'or'];
const WORLD_SUFFIX = ['I', 'II', 'III', 'IV'];
const WORLD_KINDS = [
  { id: 'ember', label: 'ember world', colors: ['#3b0d06', '#a8351a', '#ffb15c'] },
  { id: 'tide', label: 'tide world', colors: ['#061f3b', '#1f6fa8', '#9fe3ff'] },
  { id: 'moss', label: 'moss world', colors: ['#0c2410', '#3f8a3a', '#d6f29a'] },
  { id: 'glass', label: 'glass giant', colors: ['#1b1238', '#6a4fbf', '#f0d8ff'] },
  { id: 'dust', label: 'dust world', colors: ['#2a1a0c', '#9a7448', '#f2dcb0'] },
  { id: 'rime', label: 'rime world', colors: ['#152331', '#8fb0c8', '#ffffff'] },
];
const DERELICT_LINES = ['Kestrel Post', 'Low Lantern', 'Saint Odd', 'Marrowline', 'Paper Heron', 'Ninefold', 'Third Oar'];
const COMET_NAMES = ['Wisp', 'Tallow', 'Feather', 'Brine', 'Pale Rook', 'Seedling'];
const ANOMALY_NAMES = ['the Hum', 'the Lattice', 'the Knot', 'the Bellows', 'the Hollow Bell', 'the Reed'];

export function starName(rng) {
  return `${rng.pick(STAR_HEADS)}${rng.pick(STAR_TAILS)}`;
}

export function worldName(star, index) {
  return `${star} ${WORLD_SUFFIX[index] ?? index + 1}`;
}

export function worldKind(rng) {
  return rng.pick(WORLD_KINDS);
}

export function derelictName(rng, used) {
  const free = DERELICT_LINES.filter((n) => !used.has(n));
  const name = free.length ? rng.pick(free) : `${rng.pick(DERELICT_LINES)} ${rng.int(2, 9)}`;
  used.add(name);
  return `wreck of the ${name}`;
}

export function cometName(rng, used) {
  const free = COMET_NAMES.filter((n) => !used.has(n));
  const name = free.length ? rng.pick(free) : `Ice ${rng.int(10, 99)}`;
  used.add(name);
  return `comet ${name}`;
}

export function anomalyName(rng, used) {
  const free = ANOMALY_NAMES.filter((n) => !used.has(n));
  const name = free.length ? rng.pick(free) : `the Murmur ${rng.int(2, 9)}`;
  used.add(name);
  return name;
}
