// Catalog of global cosmetics. Owned once, fitted to any car in the garage. Rarity decides price and crate odds.
export const RARITY = {
  common: { name: 'Common', color: '#b9ad96', price: 30000, refund: 15000 },
  rare: { name: 'Rare', color: '#3fbcff', price: 80000, refund: 40000 },
  epic: { name: 'Epic', color: '#b76bff', price: 200000, refund: 100000 },
  legendary: { name: 'Legendary', color: '#ff9a2a', price: 0, refund: 250000 },
  mythic: { name: 'Mythic', color: '#ff2a4a', price: 0, refund: 600000 },
};
export const RARITIES = Object.keys(RARITY);
// side graphics: 512 x 128 cells, 4 x 8 atlas
export const LIVERIES = [
  ['stripes', 'Twin stripes', 'common'], ['checker', 'Checkered', 'common'], ['number', 'Race number 213', 'common'], ['fade', 'Sunset fade', 'rare'],
  ['splatter', 'Splatter', 'rare'], ['bolt', 'Lightning bolt', 'rare'], ['pinstripe', 'Pinstripes', 'rare'], ['tiger', 'Tiger stripes', 'epic'],
  ['flames', 'Hot rod flames', 'epic'], ['piece', 'Eastside piece', 'epic'], ['circuit', 'Neon circuit', 'legendary'], ['goldleaf', 'Gold leaf', 'mythic'],
].map(([id, name, rarity], i) => ({ id, name, rarity, i }));
// small stickers: 256 x 256 cells, 4 x 6 atlas. Ids stay fixed so saved decals keep working.
export const STICKERS = [
  ['s213', '213 old English', 'common'], ['star', 'Eastside 323', 'common'], ['heart', 'Hello my name is', 'common'], ['eightball', 'Smog check failed', 'common'],
  ['smile', 'No sleep', 'common'], ['cherry', 'Taco truck', 'common'], ['stayup', 'Stay up', 'common'], ['palm', 'Faded palms', 'rare'],
  ['rose', 'Tattoo rose', 'rare'], ['dice', 'Fuzzy dice', 'rare'], ['zap', 'Bail bonds 24/7', 'rare'], ['skull', 'Flash skull', 'rare'],
  ['logo', 'Cutting Up logo', 'epic'], ['fireball', 'Low and slow', 'epic'], ['crown', 'Gold crown', 'legendary'], ['holo', 'Holo angel', 'mythic'],
  ['stinc', 'Stinc Team', 'epic'], ['la', 'Los Angeles', 'common'], ['eastla', 'East LA', 'common'], ['slauson', 'Slauson Ave', 'rare'],
  ['survivor', '405 survivor', 'common'], ['swap', 'Swap meet', 'common'], ['pump', 'Three wheel motion', 'rare'], ['oso', 'OSO slap', 'rare'],
].map(([id, name, rarity], i) => ({ id, name, rarity, i }));
// boost trails
export const TRAILS = [
  ['ember', 'Ember', 'common', [5, 1.6, .25]], ['toxic', 'Toxic', 'rare', [1, 5, .6]], ['neon', 'Neon pink', 'rare', [5, .6, 3.4]],
  ['ghost', 'Ghost smoke', 'epic'], ['rainbow', 'Rainbow', 'epic'], ['streaks', 'Light streaks', 'legendary'], ['storm', 'Lightning', 'legendary'], ['golddust', 'Gold dust', 'mythic'],
].map(([id, name, rarity, col]) => ({ id, name, rarity, col }));
export const cellUV = (kind, i) => kind === 'livery'
  ? (c => [c % 4 / 4 + .002, 1 - (Math.floor(c / 4) + 1) / 8 + .003, (c % 4 + 1) / 4 - .002, 1 - Math.floor(c / 4) / 8 - .003])(i)
  : (c => [c % 4 / 4 + .003, 1 - (Math.floor(c / 4) + 1) / 6 + .003, (c % 4 + 1) / 4 - .003, 1 - Math.floor(c / 4) / 6 - .003])(i);
