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
  // v1.5 street pack. src: 'level' = level-up reward only, 'shop' = Item Shop rotation only
  ['tags', 'Tagged up', 'common'], ['dripline', 'Paint drips', 'common'], ['camo', 'Concrete camo', 'common'], ['throwie', 'Throw-up', 'rare'],
  ['barbedl', 'Barbed wire', 'rare'], ['bandana', 'Paisley wrap', 'epic', 'shop'], ['murals', 'Sunset mural', 'epic', 'shop'], ['money', 'Hundreds', 'legendary', 'shop'],
  ['oldeng', 'Los Angeles script', 'rare', 'level', 5], ['scallops', 'Lowrider scallops', 'rare', 'level', 12], ['patterns', 'Lowrider patterns', 'epic', 'level', 25], ['cholo', 'Gold script pinstripe', 'legendary', 'level', 45],
].map(([id, name, rarity, src, lv], i) => ({ id, name, rarity, i, src, lv }));
// small stickers: 256 x 256 cells, 4 x 10 atlas. Ids stay fixed so saved decals keep working.
export const STICKERS = [
  ['s213', '213 old English', 'common'], ['star', 'Eastside 323', 'common'], ['heart', 'Hello my name is', 'common'], ['eightball', 'Smog check failed', 'common'],
  ['smile', 'No sleep', 'common'], ['cherry', 'Taco truck', 'common'], ['stayup', 'Stay up', 'common'], ['palm', 'Faded palms', 'rare'],
  ['rose', 'Tattoo rose', 'rare'], ['dice', 'Fuzzy dice', 'rare'], ['zap', 'Bail bonds 24/7', 'rare'], ['skull', 'Flash skull', 'rare'],
  ['logo', 'Cutting Up logo', 'epic'], ['fireball', 'Low and slow', 'epic'], ['crown', 'Gold crown', 'legendary'], ['holo', 'Holo angel', 'mythic'],
  ['stinc', 'Stinc Team', 'epic'], ['la', 'Los Angeles', 'common'], ['eastla', 'East LA', 'common'], ['slauson', 'Slauson Ave', 'rare'],
  ['survivor', '405 survivor', 'common'], ['swap', 'Swap meet', 'common'], ['pump', 'Three wheel motion', 'rare'], ['oso', 'OSO slap', 'rare'],
  // v1.5 street pack
  ['rollcall', 'Roll call', 'common'], ['westside', 'Westside', 'common'], ['a818', '818 Valley', 'common'], ['a310', '310 Beach cities', 'common'],
  ['barbwire', 'Barbed wire', 'common'], ['chainlink', 'Chain link', 'rare'], ['moneybag', 'Money bag', 'rare'], ['lowkey', 'Low key', 'rare'],
  ['tagwall', 'Bubble throw-up', 'epic', 'shop'], ['dollar', 'Guap stack', 'rare', 'shop'], ['paisley', 'Paisley', 'epic', 'shop'],
  ['spraycan', 'Spray can', 'common', 'level', 3], ['carclub', 'Lowlife Car Club', 'rare', 'level', 10], ['smilecry', 'Smile now cry later', 'epic', 'level', 20], ['drip', 'Fat cap drip', 'epic', 'level', 40], ['crownla', 'King of LA', 'legendary', 'level', 60],
].map(([id, name, rarity, src, lv], i) => ({ id, name, rarity, i, src, lv }));
// boost trails
export const TRAILS = [
  ['ember', 'Ember', 'common', [5, 1.6, .25]], ['toxic', 'Toxic', 'rare', [1, 5, .6]], ['neon', 'Neon pink', 'rare', [5, .6, 3.4]],
  ['ghost', 'Ghost smoke', 'epic'], ['rainbow', 'Rainbow', 'epic'], ['streaks', 'Light streaks', 'legendary'], ['storm', 'Lightning', 'legendary'], ['golddust', 'Gold dust', 'mythic'],
  ['cherry', 'Cherry', 'common', [6, .25, .35]], ['sodium', 'Sodium lamp', 'rare', [6, 2.2, .3], 'shop'],
  ['lime', 'Lime', 'rare', [2.2, 6, .4], 'level', 8], ['westcoast', 'West coast', 'epic', [3.6, .7, 6], 'level', 35], ['aurora', 'Aurora', 'legendary', [.6, 6, 4], 'level', 100],
].map(([id, name, rarity, col, src, lv]) => ({ id, name, rarity, col, src, lv }));
/** Everything that can drop from crates or sit in the regular shop (level and limited items excluded). */
export const regular = o => !o.src;
export const STICKER_ROWS = 10;
export const cellUV = (kind, i) => kind === 'livery'
  ? (c => [c % 4 / 4 + .002, 1 - (Math.floor(c / 4) + 1) / 8 + .003, (c % 4 + 1) / 4 - .002, 1 - Math.floor(c / 4) / 8 - .003])(i)
  : (c => [c % 4 / 4 + .003, 1 - (Math.floor(c / 4) + 1) / 10 + .002, (c % 4 + 1) / 4 - .003, 1 - Math.floor(c / 4) / 10 - .002])(i);
