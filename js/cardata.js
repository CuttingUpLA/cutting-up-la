// The garage: shape, handling, sound and price of each car, plus the civilian traffic shapes.
// Shapes are original low-detail approximations in metres. Performance is tuned for the game, not a datasheet.
// Side profile points are [distance forward from centre, height].

const R = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const BLK = 0x070707;

export const CARS = [
  {
    id: 'ls400', name: '1990 Lexus LS400', short: 'LS400', year: 1990, price: 0, tag: 'Starter. Soft, quiet, unkillable.',
    colors: [0x1d2420, 0x8d8f8a, 0x0b0c0e, 0x5c1015, 0xb7ad96],
    phys: { top: 152, accel: 5.6, brake: 12.5, grip: 6.4, turn: 2.5, lat: 11.5, mass: 1.72, roll: 1.5, boost: 1.0 },
    gears: 4, redline: 6000, engine: { cyl: 8, f1: 92, f2: 210, dec: 80, uneven: .1, drive: 1.1, tone: 900, gain: .85, idle: 650 },
    shape: {
      L: 5.0, W: 1.82, H: 1.41, wb: 2.815, fo: .9, wr: .325, belt: .95, rocker: .2, edge: .05, tumble: .035, kf: .13, kr: .1, cf: .4, cr: .35, pe: 3,
      top: [[-2.5, .985], [-1.9, 1.005], [-1.4, 1.0], [0, .97], [.95, .955], [1.7, .89], [2.5, .765]],
      ws: 1.02, rf: .28, rr: -.82, rg: -1.52, cp: [-1.12, -.92], wsC: .15, rgC: .22, gwt: .7, roofR: .07,
      bumpF: [.52, .07], bumpR: [.55, .07], rakeF: -.12, rakeR: .06, bowF: .1, crown: .03,
      doors: [[.82, .03], [-.12, 0], [-.98, -.06]], handles: [.06, -.8], handleMat: 'paint', pillars: [[-.16, -.06, 'trim', -.02]], trim: 'chrome',
      bands: [[.27, .47, 'trim', 0x4a4c4b], [.47, .49, 'chrome']],
      front: [
        { k: 'trim', q: R(-.35, .35, .575, .715), mid: 1, frame: [-.35, .35, .575, .715, .022], slats: [-.35, .35, .58, .71, 5, 'h'] },
        { k: 'lens', q: R(.41, .8, .58, .715), nx: 4 }, { k: 'head', q: R(.46, .6, .6, .695), e: .014 }, { k: 'head', q: R(.63, .76, .6, .695), e: .014 },
        { k: 'amber', q: R(.81, .885, .58, .715), nx: 4 },
        { k: 'trim', q: R(-.87, .87, .44, .475), mid: 1, nx: 14 }, { k: 'trim', q: R(-.48, .48, .27, .37), mid: 1 }, { k: 'lens', q: R(.56, .74, .28, .36) },
      ],
      rear: [
        { k: 'tail', q: R(.4, .84, .77, .91), nx: 8 }, { k: 'redlens', q: R(.4, .84, .7, .765), nx: 8 }, { k: 'amber', q: R(.62, .84, .705, .76), e: .012 }, { k: 'reverse', q: R(.4, .5, .705, .76), e: .012 },
        { k: 'chrome', q: R(-.38, .38, .895, .915), mid: 1 }, { k: 'trim', q: R(-.87, .87, .46, .495), mid: 1, nx: 14 },
      ], plateR: .78, exhaust: [[.52, .035]],
      rim: .205, rimColor: 0xb4b7ba, spokes: { n: 10, w: .052, hub: .07 }, tw: .21,
    },
  },
  {
    id: 'e30', name: 'BMW E30', short: 'E30', year: 1989, price: 75000, tag: 'Light, boxy, always willing to rotate.',
    colors: [0x8e1216, 0xd8d6cc, 0x10151f, 0x2b3d2c, 0xc49a28],
    phys: { top: 144, accel: 6.2, brake: 12.6, grip: 5.6, turn: 3.7, lat: 13.4, mass: 1.17, roll: 1.25, boost: .95 },
    gears: 5, redline: 6600, engine: { cyl: 6, f1: 150, f2: 390, dec: 105, uneven: .06, drive: 1.7, tone: 1500, gain: .85, idle: 800 },
    shape: {
      L: 4.33, W: 1.645, H: 1.38, wb: 2.57, fo: .76, wr: .3, belt: .915, rocker: .2, edge: .035, tumble: .02, tuck: .03, kf: .06, kr: .05, cf: .25, cr: .25, pe: 3, flare: .018,
      top: [[-2.165, .935], [-1.3, .955], [0, .93], [.85, .915], [1.5, .87], [2.165, .78]],
      ws: .86, rf: .28, rr: -.72, rg: -1.22, cp: [-.98, -.78], gwt: .73, gwb: .94, wsC: .08, rgC: .08, roofR: .055,
      bumpF: [.48, .11], bumpR: [.5, .11], rakeF: .16, rakeR: -.02, bowF: .05, bowR: .03, crown: .025, noseR: .02,
      doors: [[.74, .02], [-.42, -.02]], handles: [-.28], handleMat: 'trim', pillars: [[-.46, -.37, 'trim', 0]], trim: 'trim',
      bands: [[.5, .535, 'trim', BLK]],
      front: [
        { k: 'trim', q: R(-.77, .77, .56, .735), mid: 1, nx: 12 },
        { k: 'lens', c: [.62, .648, .078], e: .014 }, { k: 'head', c: [.62, .648, .055], e: .02 }, { k: 'lens', c: [.44, .648, .07], e: .014 }, { k: 'head', c: [.44, .648, .046], e: .02 },
        { k: 'trim', q: R(.02, .105, .575, .72), e: .014, frame: [.02, .105, .575, .72, .013], slats: [.02, .105, .58, .715, 4, 'v', 'trim'], sc: 0x222222 },
        { k: 'trim', q: R(-.8, .8, .41, .44), mid: 1, nx: 12 }, { k: 'amber', q: R(.46, .68, .36, .4) }, { k: 'trim', q: R(-.4, .4, .25, .33), mid: 1 },
      ],
      rear: [
        { k: 'tail', q: R(.44, .74, .68, .81), nx: 4 }, { k: 'amber', q: R(.6, .74, .745, .81), e: .014 }, { k: 'reverse', q: R(.38, .44, .68, .81) }, { k: 'redlens', q: R(.44, .74, .63, .675) },
        { k: 'trim', q: R(-.8, .8, .43, .46), mid: 1, nx: 12 },
      ], plateR: .74, exhaust: [[.46, .028]],
      rim: .19, rimColor: 0xa9abad, spokes: { n: 12, w: .02, mesh: 1, hub: .055 }, tw: .2, lip: .035,
    },
  },
  {
    id: 'e36', name: 'BMW E36', short: 'E36', year: 1996, price: 150000, tag: 'Balanced. The one you learn lines in.',
    colors: [0x243a6b, 0x15171a, 0xb9bbbd, 0x6d1a1a, 0x35553f],
    phys: { top: 152, accel: 6.9, brake: 13.2, grip: 6.4, turn: 3.5, lat: 13.6, mass: 1.35, roll: 1.1, boost: 1 },
    gears: 5, redline: 6700, engine: { cyl: 6, f1: 165, f2: 430, dec: 112, uneven: .05, drive: 1.9, tone: 1700, gain: .85, idle: 780 },
    shape: {
      L: 4.43, W: 1.70, H: 1.385, wb: 2.7, fo: .76, wr: .31, belt: .915, rocker: .19, edge: .05, tumble: .03, kf: .12, kr: .08, cf: .35, cr: .3, flare: .015,
      top: [[-2.215, .97], [-1.4, .985], [0, .94], [.98, .925], [1.6, .86], [2.215, .735]],
      ws: 1.04, rf: .32, rr: -.78, rg: -1.38, cp: [-1.12, -.86], gwt: .7, wsC: .14, rgC: .16, roofR: .065,
      bumpF: [.49, .06], bumpR: [.52, .06], rakeF: .02, rakeR: .02, bowF: .08, crown: .03,
      doors: [[.8, .02], [-.1, 0], [-.92, -.05]], handles: [.07, -.74], handleMat: 'trim', pillars: [[-.14, -.05, 'trim', 0]], trim: 'trim',
      bands: [[.46, .52, 'trim', BLK, 1]],
      front: [
        { k: 'lens', q: [[.2, .56], [.79, .56], [.8, .69], [.2, .7]], nx: 8 }, { k: 'head', c: [.64, .628, .052], e: .016 }, { k: 'head', c: [.42, .63, .046], e: .016 },
        { k: 'amber', q: [[.795, .56], [.85, .56], [.85, .69], [.8, .69]] },
        { k: 'trim', q: R(.025, .165, .575, .705), frame: [.025, .165, .575, .705, .014], slats: [.025, .165, .58, .7, 6, 'v', 'trim'], sc: 0x222222 },
        { k: 'trim', q: R(-.44, .44, .25, .35), mid: 1 }, { k: 'lens', q: R(.52, .72, .26, .35) }, { k: 'trim', q: R(-.8, .8, .42, .45), mid: 1, nx: 12 },
      ],
      rear: [
        { k: 'tail', q: [[.36, .69], [.8, .69], [.79, .77], [.36, .77]], nx: 6 }, { k: 'amber', q: R(.52, .79, .775, .85), nx: 6 }, { k: 'reverse', q: R(.36, .5, .775, .85) },
        { k: 'trim', q: R(-.8, .8, .44, .47), mid: 1, nx: 12 },
      ], plateR: .76, exhaust: [[.5, .032]],
      rim: .205, rimColor: 0xb2b4b6, spokes: { n: 5, w: .045, twin: .13, hub: .06 }, tw: .215,
    },
  },
  {
    id: 'g35', name: 'Infiniti G35 Coupe', short: 'G35 COUPE', year: 2005, price: 250000, tag: 'Loud, wide, loves a handbrake.',
    colors: [0x6f7478, 0x0c0d0f, 0xd6d6d2, 0x7c1015, 0x23355c],
    phys: { top: 157, accel: 7.6, brake: 13.4, grip: 5.7, turn: 3.2, lat: 13.4, mass: 1.57, roll: 1.0, boost: 1.05 },
    gears: 6, redline: 6800, engine: { cyl: 6, f1: 128, f2: 340, dec: 78, uneven: .34, drive: 2.5, tone: 1500, gain: 1, idle: 720 },
    shape: {
      L: 4.63, W: 1.815, H: 1.39, wb: 2.85, fo: .8, wr: .335, belt: .935, rocker: .19, edge: .1, tumble: .05, kf: .2, kr: .14, cf: .55, cr: .45, pe: 2.4, flare: .022, hips: 1.3,
      top: [[-2.315, .96], [-1.7, .985], [-.8, .975], [.3, .95], [1.05, .93], [1.7, .85], [2.315, .68]],
      ws: 1.1, rf: .28, rr: -.62, rg: -1.72, cp: [-1.02, -.5], cpPow: .7, gwt: .66, wsC: .2, rgC: .3, roofR: .09,
      bumpF: [.46, .03], bumpR: [.5, .04], rakeF: -.22, rakeR: .1, bowF: .16, crown: .035, hood: .012,
      doors: [[.84, .03], [-.5, -.04]], handles: [-.36], handleMat: 'chrome', trim: 'trim', pillars: [],
      front: [
        { k: 'trim', q: [[-.3, .55], [.3, .55], [.35, .655], [-.35, .655]], mid: 1, slats: [-.31, .31, .56, .65, 4, 'h'] },
        { k: 'lens', q: [[.47, .52], [.75, .56], [.85, .72], [.6, .69]], nx: 6 }, { k: 'head', c: [.68, .625, .045], e: .016 }, { k: 'head', c: [.58, .585, .032], e: .016 }, { k: 'amber', q: [[.77, .57], [.82, .6], [.86, .71], [.82, .69]] },
        { k: 'trim', q: [[-.5, .24], [.5, .24], [.42, .38], [-.42, .38]], mid: 1 }, { k: 'lens', c: [.66, .31, .045] },
      ],
      rear: [
        { k: 'redlens', q: [[.42, .74], [.8, .68], [.8, .87], [.5, .87]], nx: 6 }, { k: 'tail', c: [.71, .785, .058], e: .014 }, { k: 'tail', c: [.585, .805, .046], e: .014 },
        { k: 'chrome', q: R(-.3, .3, .85, .865), mid: 1 }, { k: 'trim', q: R(-.62, .62, .25, .33), mid: 1 },
      ], plateR: .6, exhaust: [[.56, .05]],
      rim: .24, rimColor: 0x9ea1a5, spokes: { n: 5, w: .085, hub: .06 }, tw: .24, lip: .03,
    },
  },
  {
    id: 'e38', name: 'BMW E38 7 Series', short: 'E38 7 SERIES', year: 2000, price: 400000, tag: 'Long, low, heavy. Moves like money.',
    colors: [0x0a0b0d, 0x3b4046, 0x142038, 0x4a3b2c, 0xa5a8aa],
    phys: { top: 160, accel: 7.1, brake: 13.6, grip: 7.2, turn: 2.75, lat: 12.8, mass: 1.95, roll: 1.2, boost: 1.1 },
    gears: 5, redline: 6100, engine: { cyl: 8, f1: 100, f2: 250, dec: 84, uneven: .16, drive: 1.8, tone: 1050, gain: .95, idle: 620 },
    shape: {
      L: 4.98, W: 1.862, H: 1.415, wb: 2.93, fo: .84, wr: .34, belt: .945, rocker: .19, edge: .055, tumble: .035, kf: .13, kr: .1, cf: .42, cr: .36, flare: .01,
      top: [[-2.49, .955], [-1.7, .99], [-.6, .965], [.5, .945], [1.1, .93], [1.8, .86], [2.49, .715]],
      ws: 1.16, rf: .4, rr: -.8, rg: -1.56, cp: [-1.22, -.9], gwt: .7, wsC: .16, rgC: .2, roofR: .075,
      bumpF: [.5, .06], bumpR: [.52, .06], rakeF: -.05, rakeR: .05, bowF: .1, crown: .03,
      doors: [[.94, .02], [-.02, 0], [-.98, -.05]], handles: [.16, -.8], handleMat: 'paint', pillars: [[-.07, .02, 'trim', 0]], trim: 'chrome',
      bands: [[.46, .51, 'paint'], [.51, .518, 'chrome', undefined, 1]],
      front: [
        { k: 'lens', q: [[.27, .575], [.8, .58], [.83, .68], [.27, .685]], nx: 8 }, { k: 'head', c: [.67, .632, .044], e: .016 }, { k: 'head', c: [.47, .632, .042], e: .016 }, { k: 'amber', q: [[.81, .58], [.89, .585], [.89, .67], [.84, .68]] },
        { k: 'trim', q: R(.03, .235, .57, .685), frame: [.03, .235, .57, .685, .018], slats: [.03, .235, .575, .68, 7, 'v', 'chrome'] },
        { k: 'trim', q: R(-.86, .86, .43, .46), mid: 1, nx: 12 }, { k: 'trim', q: R(-.46, .46, .26, .36), mid: 1 }, { k: 'lens', q: R(.54, .74, .27, .35) },
      ],
      rear: [
        { k: 'tail', q: [[.4, .7], [.86, .7], [.86, .775], [.4, .775]], nx: 6 }, { k: 'redlens', q: [[.56, .78], [.86, .78], [.85, .88], [.6, .88]], nx: 6 }, { k: 'amber', q: R(.7, .85, .79, .865), e: .013 }, { k: 'chrome', q: R(-.4, .4, .865, .885), mid: 1 },
        { k: 'trim', q: R(-.86, .86, .45, .48), mid: 1, nx: 12 },
      ], plateR: .77, exhaust: [[.54, .042]],
      rim: .245, rimColor: 0xb8babc, spokes: { n: 10, w: .018, mesh: 1, hub: .06 }, tw: .25,
    },
  },
  {
    id: 'g37', name: 'Infiniti G37', short: 'G37', year: 2011, price: 650000, tag: 'Revs past seven and wants more.',
    colors: [0x1a2340, 0x5b0d14, 0x0b0c0e, 0xc9cacb, 0x44484c],
    phys: { top: 163, accel: 8.3, brake: 14, grip: 6.5, turn: 3.3, lat: 14.2, mass: 1.63, roll: .9, boost: 1.1 },
    gears: 7, redline: 7500, engine: { cyl: 6, f1: 140, f2: 420, dec: 88, uneven: .28, drive: 2.6, tone: 1900, gain: 1, idle: 700 },
    shape: {
      L: 4.65, W: 1.823, H: 1.39, wb: 2.85, fo: .82, wr: .345, belt: .95, rocker: .19, edge: .11, tumble: .06, kf: .24, kr: .16, cf: .65, cr: .5, pe: 2.2, flare: .03, hips: 1.4, crease: .72,
      top: [[-2.325, .965], [-1.8, 1.0], [-.9, .985], [.2, .955], [1.05, .95], [1.6, .9], [2.0, .81], [2.325, .66]],
      ws: 1.14, rf: .26, rr: -.6, rg: -1.7, cp: [-1.1, -.46], cpPow: .65, gwt: .65, wsC: .24, rgC: .3, roofR: .1,
      bumpF: [.44, .03], bumpR: [.5, .05], rakeF: -.26, rakeR: .12, bowF: .2, crown: .04, hood: .02,
      doors: [[.86, .04], [-.52, -.04]], handles: [-.38], handleMat: 'chrome', trim: 'chrome', pillars: [],
      front: [
        { k: 'trim', q: [[-.27, .5], [.27, .5], [.36, .635], [-.36, .635]], mid: 1, slats: [-.3, .3, .51, .63, 4, 'h'] }, { k: 'chrome', q: [[-.37, .635], [.37, .635], [.35, .655], [-.35, .655]], mid: 1, e: .014 },
        { k: 'lens', q: [[.46, .55], [.72, .56], [.89, .74], [.7, .72]], nx: 8 }, { k: 'head', c: [.665, .625, .044], e: .016 }, { k: 'amber', q: [[.75, .62], [.8, .66], [.88, .735], [.82, .72]], e: .013 },
        { k: 'trim', q: [[-.4, .22], [.4, .22], [.34, .37], [-.34, .37]], mid: 1 }, { k: 'trim', q: [[.5, .24], [.76, .27], [.74, .38], [.56, .35]] }, { k: 'lens', c: [.64, .31, .035], e: .014 },
      ],
      rear: [
        { k: 'redlens', q: [[.46, .76], [.82, .7], [.84, .86], [.56, .88]], nx: 6 }, { k: 'tail', q: [[.5, .775], [.82, .72], [.83, .79], [.54, .825]], nx: 6, e: .014 },
        { k: 'chrome', q: R(-.32, .32, .845, .865), mid: 1 }, { k: 'trim', q: R(-.6, .6, .24, .34), mid: 1 },
      ], plateR: .68, exhaust: [[.55, .05]],
      rim: .25, rimColor: 0x8f9296, spokes: { n: 7, w: .05, hub: .06 }, tw: .25, caliper: 0x7a1010, lip: .03,
    },
  },
  {
    id: 'is350', name: '2025 Lexus IS 350', short: 'IS 350', year: 2025, price: 1000000, tag: 'Sharp edges, sharper steering.',
    colors: [0xd9dcde, 0x99181b, 0x101214, 0x27496d, 0x7d8388],
    phys: { top: 166, accel: 8.7, brake: 15, grip: 7.6, turn: 3.5, lat: 14.8, mass: 1.7, roll: .75, boost: 1.1 },
    gears: 8, redline: 6800, engine: { cyl: 6, f1: 155, f2: 460, dec: 98, uneven: .12, drive: 2.1, tone: 2000, gain: .9, idle: 700 },
    shape: {
      L: 4.71, W: 1.84, H: 1.425, wb: 2.8, fo: .88, wr: .345, belt: .975, rocker: .19, edge: .08, tumble: .06, kf: .24, kr: .18, cf: .6, cr: .45, pe: 2.2, flare: .035, hips: 1.4, crease: .68,
      top: [[-2.355, 1.02], [-1.8, 1.045], [-.9, 1.01], [.2, .975], [1.08, .965], [1.7, .89], [2.1, .8], [2.355, .7]],
      ws: 1.18, rf: .34, rr: -.74, rg: -1.66, cp: [-1.18, -.78], gwt: .66, wsC: .2, rgC: .24, roofR: .09,
      bumpF: [.3, .03], bumpR: [.5, .05], rakeF: -.2, rakeR: .14, bowF: .2, crown: .035, hood: .025,
      doors: [[.88, .04], [-.04, 0], [-.96, -.06]], handles: [.14, -.76], handleMat: 'paint', pillars: [[-.1, -.01, 'trim', 0]], trim: 'trim',
      front: [
        { k: 'trim', q: [[-.2, .48], [.2, .48], [.34, .68], [-.34, .68]], mid: 1, slats: [-.24, .24, .49, .67, 6, 'h', 'rim'], sc: 0x3c3f42 }, { k: 'trim', q: [[-.46, .21], [.46, .21], [.2, .48], [-.2, .48]], mid: 1, slats: [-.19, .19, .23, .47, 7, 'h', 'rim'], sc: 0x3c3f42 },
        { k: 'lens', q: [[.42, .615], [.7, .6], [.9, .74], [.5, .69]], nx: 8 }, { k: 'head', q: [[.5, .635], [.66, .63], [.7, .665], [.53, .67]], e: .016 }, { k: 'drl', q: [[.44, .585], [.7, .572], [.9, .7], [.72, .59]], e: .016, nx: 8 },
        { k: 'trim', q: [[.56, .24], [.82, .28], [.78, .46], [.66, .4]] },
      ],
      rear: [
        { k: 'tail', q: R(-.7, .7, .845, .875), mid: 1, nx: 16, e: .014 }, { k: 'redlens', q: [[.5, .79], [.84, .7], [.86, .88], [.5, .88]], nx: 8 }, { k: 'tail', q: [[.6, .765], [.84, .7], [.85, .735], [.62, .8]], nx: 6, e: .014 },
        { k: 'trim', q: [[-.66, .23], [.66, .23], [.6, .38], [-.6, .38]], mid: 1 }, { k: 'trim', q: R(.7, .78, .34, .56) },
      ], plateR: .66, exhaust: [[.56, .05]],
      rim: .26, rimColor: 0x3a3c40, spokes: { n: 10, w: .03, twin: .05, hub: .06 }, tw: .25, caliper: 0x1b1b1b, lip: .04,
    },
  },
  {
    id: 'q50', name: 'Infiniti Q50 Red Sport', short: 'Q50 RED SPORT', year: 2018, price: 1600000, tag: 'Twin turbo shove. Hold on.',
    colors: [0x7e0c12, 0x0d0e10, 0xcfd1d3, 0x1a2d52, 0x55595e],
    phys: { top: 173, accel: 10.4, brake: 15, grip: 6.8, turn: 3.15, lat: 14.4, mass: 1.82, roll: .8, boost: 1.25 },
    gears: 7, redline: 7000, engine: { cyl: 6, f1: 118, f2: 360, dec: 82, uneven: .22, drive: 2.3, tone: 1600, gain: 1, idle: 680, turbo: 1 },
    shape: {
      L: 4.8, W: 1.82, H: 1.44, wb: 2.85, fo: .86, wr: .345, belt: .965, rocker: .19, edge: .1, tumble: .06, kf: .22, kr: .16, cf: .6, cr: .45, pe: 2.3, flare: .028, hips: 1.3, crease: .7,
      top: [[-2.4, 1.0], [-1.8, 1.03], [-.9, 1.0], [.2, .97], [1.1, .965], [1.7, .91], [2.1, .83], [2.4, .715]],
      ws: 1.2, rf: .34, rr: -.8, rg: -1.7, cp: [-1.24, -.78], cpPow: .8, gwt: .66, wsC: .2, rgC: .26, roofR: .09,
      bumpF: [.42, .04], bumpR: [.5, .05], rakeF: -.16, rakeR: .12, bowF: .18, crown: .04, hood: .025,
      doors: [[.9, .04], [-.04, 0], [-.98, -.06]], handles: [.14, -.78], handleMat: 'chrome', pillars: [[-.1, -.01, 'trim', 0]], trim: 'chrome',
      front: [
        { k: 'trim', q: [[-.3, .45], [.3, .45], [.4, .655], [-.4, .655]], mid: 1, slats: [-.34, .34, .46, .64, 6, 'h', 'rim'], sc: 0x33363a }, { k: 'chrome', q: [[-.42, .655], [.42, .655], [.36, .685], [-.36, .685]], mid: 1, e: .014 }, { k: 'chrome', q: [[.3, .45], [.325, .45], [.425, .655], [.4, .655]], e: .014 },
        { k: 'lens', q: [[.47, .6], [.74, .6], [.88, .73], [.5, .68]], nx: 8 }, { k: 'head', c: [.63, .638, .032], e: .016 }, { k: 'drl', q: [[.47, .592], [.75, .59], [.87, .705], [.74, .608]], e: .016, nx: 8 },
        { k: 'trim', q: [[-.46, .22], [.46, .22], [.4, .35], [-.4, .35]], mid: 1 }, { k: 'trim', q: [[.56, .24], [.82, .28], [.8, .42], [.6, .36]] },
      ],
      rear: [
        { k: 'redlens', q: [[.42, .8], [.83, .72], [.85, .87], [.46, .89]], nx: 8 }, { k: 'tail', q: [[.45, .825], [.83, .755], [.84, .795], [.46, .86]], nx: 8, e: .014 },
        { k: 'chrome', q: R(-.38, .38, .855, .872), mid: 1 }, { k: 'trim', q: [[-.64, .23], [.64, .23], [.6, .37], [-.6, .37]], mid: 1 },
      ], plateR: .68, exhaust: [[.56, .055]],
      rim: .26, rimColor: 0x2e3033, spokes: { n: 5, w: .04, twin: .16, hub: .06 }, tw: .25, caliper: 0xa01014, lip: .035,
    },
  },
  {
    id: 'm3', name: 'BMW M3 (E46)', short: 'M3', year: 2004, price: 2500000, tag: 'Eight grand, six cylinders, no excuses.',
    colors: [0x1d5fae, 0xc9a322, 0xb5b8ba, 0x0c0d0f, 0x8c1216],
    phys: { top: 172, accel: 9.8, brake: 16, grip: 7.4, turn: 4.1, lat: 16.2, mass: 1.5, roll: .65, boost: 1.15 },
    gears: 6, redline: 8000, engine: { cyl: 6, f1: 190, f2: 560, dec: 120, uneven: .1, drive: 3.0, tone: 2500, gain: 1, idle: 880 },
    shape: {
      L: 4.49, W: 1.78, H: 1.37, wb: 2.73, fo: .78, wr: .335, belt: .925, rocker: .17, edge: .07, tumble: .04, kf: .16, kr: .1, cf: .45, cr: .35, flare: .045, hips: 1.3,
      top: [[-2.245, .955], [-1.5, .98], [-.6, .955], [.4, .93], [1.02, .92], [1.65, .86], [2.245, .715]],
      ws: 1.08, rf: .28, rr: -.64, rg: -1.44, cp: [-1.06, -.66], gwt: .68, wsC: .16, rgC: .2, roofR: .07,
      bumpF: [.48, .05], bumpR: [.5, .06], rakeF: -.02, rakeR: .04, bowF: .13, crown: .035, hood: .03,
      doors: [[.82, .02], [-.46, -.02]], handles: [-.32], handleMat: 'paint', trim: 'trim', pillars: [[-.5, -.42, 'trim', 0]],
      front: [
        { k: 'lens', q: [[.26, .555], [.74, .555], [.84, .7], [.3, .69]], nx: 8 }, { k: 'head', c: [.63, .625, .05], e: .016 }, { k: 'head', c: [.44, .622, .044], e: .016 }, { k: 'amber', q: [[.77, .57], [.82, .6], [.87, .695], [.84, .7]] },
        { k: 'trim', q: R(.03, .2, .565, .69), frame: [.03, .2, .565, .69, .015, 'trim'], slats: [.03, .2, .57, .685, 6, 'v', 'rim'], sc: 0x33363a },
        { k: 'trim', q: [[-.36, .21], [.36, .21], [.4, .4], [-.4, .4]], mid: 1 }, { k: 'trim', q: [[.44, .22], [.76, .25], [.74, .4], [.46, .4]] }, { k: 'lens', c: [.66, .33, .042], e: .014 },
      ],
      rear: [
        { k: 'tail', q: [[.42, .68], [.8, .68], [.81, .76], [.4, .76]], nx: 6 }, { k: 'redlens', q: [[.4, .765], [.81, .765], [.79, .86], [.42, .86]], nx: 6 }, { k: 'amber', q: [[.58, .775], [.8, .775], [.78, .85], [.58, .85]], e: .013 },
        { k: 'trim', q: R(-.6, .6, .22, .33), mid: 1 },
      ], plateR: .77, exhaust: [[.5, .04], [.39, .04]],
      rim: .25, rimColor: 0x9c9fa3, spokes: { n: 5, w: .042, twin: .17, hub: .06 }, tw: .26, lip: .028, caliper: 0x202020,
      extra: [],
    },
  },
  {
    id: 's680', name: '2027 Mercedes-Maybach S 680 4MATIC', short: 'MAYBACH S 680', year: 2027, price: 5000000, tag: 'Twelve cylinders of not your problem.',
    colors: [0x0b0c0f, 0x3a1014, 0x1c2433, 0x5d5346, 0x84888c],
    phys: { top: 180, accel: 10.9, brake: 15.5, grip: 8.6, turn: 2.8, lat: 14, mass: 2.35, roll: 1.1, boost: 1.35 },
    gears: 9, redline: 5900, engine: { cyl: 12, f1: 84, f2: 230, dec: 95, uneven: .04, drive: 1.3, tone: 950, gain: .9, idle: 550, turbo: .6 },
    shape: {
      L: 5.47, W: 1.92, H: 1.51, wb: 3.396, fo: .87, wr: .375, belt: 1.02, rocker: .21, edge: .09, tumble: .05, kf: .2, kr: .18, cf: .55, cr: .55, pe: 2.4, crease: .82, paint2: 0xa79f90,
      top: [[-2.735, .97], [-2.1, 1.05], [-1.2, 1.055], [0, 1.03], [1.22, 1.03], [1.9, .98], [2.4, .91], [2.735, .83]],
      ws: 1.34, rf: .5, rr: -1.12, rg: -2.02, cp: [-1.62, -1.2], gwt: .7, wsC: .18, rgC: .26, roofR: .1,
      bumpF: [.36, .04], bumpR: [.52, .05], rakeF: -.06, rakeR: .16, bowF: .14, crown: .045, hood: .012,
      doors: [[1.06, .03], [.06, 0], [-1.34, -.08]], handles: [.26, -.98], handleMat: 'chrome', pillars: [[-.02, .1, 'chrome', 0]], trim: 'chrome', mirrorMat: 'chrome',
      bands: [[.3, .318, 'chrome', undefined, 1]],
      front: [
        { k: 'trim', q: [[-.36, .46], [.36, .46], [.42, .77], [-.42, .77]], mid: 1, slats: [-.37, .37, .47, .76, 17, 'v'] }, { k: 'chrome', q: [[-.44, .77], [.44, .77], [.4, .8], [-.4, .8]], mid: 1, e: .016 }, { k: 'chrome', q: R(-.38, .38, .435, .46), mid: 1, e: .016 }, { k: 'chrome', q: [[.36, .46], [.385, .46], [.445, .77], [.42, .77]], e: .016 },
        { k: 'lens', q: [[.52, .64], [.82, .66], [.86, .77], [.54, .78]], nx: 8 }, { k: 'head', q: [[.58, .68], [.72, .685], [.73, .725], [.58, .725]], e: .016 }, { k: 'drl', q: [[.54, .762], [.86, .752], [.86, .772], [.54, .782]], e: .016, nx: 8 },
        { k: 'trim', q: R(-.5, .5, .25, .37), mid: 1, slats: [-.5, .5, .26, .36, 3, 'h'] }, { k: 'trim', q: R(.58, .84, .27, .38), slats: [.58, .84, .28, .37, 3, 'h'] },
      ],
      rear: [
        { k: 'tail', q: [[.4, .79], [.84, .74], [.86, .85], [.42, .86]], nx: 8 }, { k: 'chrome', q: R(-.42, .42, .87, .89), mid: 1 }, { k: 'chrome', q: R(-.74, .74, .34, .355), mid: 1, nx: 12 }, { k: 'trim', q: R(-.7, .7, .24, .33), mid: 1 },
      ], plateR: .66, exhaust: [[.62, .05], [.5, .05]],
      rim: .275, rimColor: 0xc9ccd0, spokes: { n: 20, w: .016, dish: 1, hub: .07 }, tw: .255,
    },
  },
  {
    id: 'furai', name: 'Mazda Furai Concept', short: 'FURAI', year: 2008, ex: 'mythic', price: 0, ability: 'warp', tag: 'Three-rotor race car for the street. Press the ability key to bend time.',
    colors: [0x111427, 0x0b0b0d, 0xf0efea, 0x8a0e14, 0x1a3c8a],
    phys: { top: 240, accel: 15.6, brake: 19.5, grip: 10, turn: 4.5, lat: 19.5, mass: 1.25, roll: .45, boost: 1.45 },
    gears: 6, redline: 9500, engine: { cyl: 6, f1: 260, f2: 760, dec: 140, uneven: 0, drive: 3.4, tone: 3400, gain: .95, idle: 1100 },
    shape: {
      L: 4.6, W: 2.04, H: 1.06, wb: 2.78, fo: 1.02, wr: .34, belt: .7, rocker: .12, edge: .12, tumble: .12, tuck: .1, kf: .34, kr: .07, cf: 1.05, cr: .3, pe: 2, flare: .12, flareF: .9, hips: 1.6, crease: .48, archH: .85,
      top: [[-2.3, .8], [-1.9, .86], [-1.2, .84], [-.4, .78], [.4, .7], [1.2, .75], [1.7, .6], [2.3, .32]],
      ws: .7, rf: .1, rr: -.55, rg: -1.25, cp: [-.85, -.55], cpPow: .7, gwt: .4, gwb: .62, cabTaper: .3, wsC: .06, rgC: .3, roofR: .12,
      bumpF: [.2, 0], bumpR: [.3, 0], rakeF: -.04, rakeR: .02, bowF: .26, bowR: .02, crown: -.15, noseR: .05,
      doors: [[.75, .08], [-.45, -.06]], handles: [], trim: 'trim', pillars: [], mirrorMat: 'trim',
      front: [
        { k: 'noseart', q: R(-1, 1, .14, .32), mid: 1, nx: 20, e: .018 },
      ],
      rear: [
        { k: 'trim', q: R(-.96, .96, .16, .74), mid: 1, slats: [-.94, .94, .17, .73, 22, 'v', 'trim'], sc: 0x0d0d0f, nx: 18 },
        { k: 'trim', q: R(-.16, .16, .36, .6), mid: 1, color: 0x2a2b2e, e: .03 },
        { k: 'tailart', q: R(-.98, .98, .12, .78), mid: 1, nx: 24, e: .022 },
      ],
      plateR: .28, exhaust: [[.1, .05]],
      rim: .27, rimColor: 0x1b1c1f, spokes: { n: 6, w: .05, twin: .05 }, tw: .3, caliper: 0xd83a10, lip: .0,
      extra: [
        { k: 'trim', y: 1.26, f: -2.02, w: 2.14, h: .05, d: .5, color: 0x0a0a0b }, { k: 'trim', y: 1.31, f: -2.18, w: 2.14, h: .03, d: .16, color: 0x0a0a0b },
        { k: 'trim', x: 1.07, y: .9, f: -2.0, w: .035, h: .48, d: .72, color: 0x0a0a0b }, { k: 'trim', x: -1.07, y: .9, f: -2.0, w: .035, h: .48, d: .72, color: 0x0a0a0b },
        { k: 'trim', x: .17, y: .62, f: -2.05, w: .03, h: .66, d: .1, color: 0x151517, o: { rx: .12 } }, { k: 'trim', x: -.17, y: .62, f: -2.05, w: .03, h: .66, d: .1, color: 0x151517, o: { rx: .12 } },
        { k: 'trim', y: .8, f: -1.45, w: .025, h: .22, d: 1.1, color: 0x111427 },
      ],
    },
  },
  // ---- exclusive cars: original designs, only from Pink Slip crates ---------------------------------
  {
    id: 'crenshaw', name: "Crenshaw '64 Lowrider", short: "CRENSHAW '64", year: 1964, ex: 'rare', price: 0, hop: true, tag: 'Gold wires, candy paint, hydraulics. Sunday on the boulevard.',
    colors: [0x5b0f63, 0x0e6b5c, 0xa01818, 0xc99a16, 0x0c0d10],
    phys: { top: 174, accel: 9.8, brake: 13.5, grip: 6.8, turn: 2.8, lat: 13.5, mass: 1.95, roll: 1.4, boost: 1.35 },
    gears: 4, redline: 5600, engine: { cyl: 8, f1: 78, f2: 200, dec: 60, uneven: .45, drive: 2.2, tone: 900, gain: 1.15, idle: 520 },
    shape: {
      L: 5.4, W: 1.98, H: 1.36, wb: 3.05, fo: 1.0, wr: .31, belt: .93, rocker: .17, edge: .025, tumble: .01, tuck: .02, kf: .03, kr: .03, cf: .2, cr: .2, pe: 3, crease: .8,
      top: [[-2.7, .93], [-2.0, .95], [-.8, .95], [.6, .93], [1.6, .92], [2.7, .88]],
      ws: .8, rf: .2, rr: -.85, rg: -1.5, cp: [-1.2, -.9], gwt: .74, gwb: .94, wsC: .12, rgC: .22, roofR: .05, cabTaper: .05,
      bumpF: [.42, .08], bumpR: [.46, .08], rakeF: .02, rakeR: -.02, bowF: .03, bowR: .03, crown: .02,
      doors: [[.72, .01], [-.75, -.01]], handles: [-.55], handleMat: 'chrome', trim: 'chrome', pillars: [], mirrorMat: 'chrome',
      bands: [[.6, .62, 'chrome'], [.45, .47, 'chrome']],
      front: [
        { k: 'trim', q: R(-.5, .5, .56, .74), mid: 1, frame: [-.5, .5, .56, .74, .02], slats: [-.5, .5, .57, .73, 9, 'h'] },
        { k: 'lens', c: [.64, .65, .068], e: .014 }, { k: 'head', c: [.64, .65, .05], e: .02 }, { k: 'lens', c: [.82, .65, .064], e: .014 }, { k: 'head', c: [.82, .65, .046], e: .02 },
        { k: 'chrome', q: R(-.98, .98, .36, .5), mid: 1, nx: 16 }, { k: 'amber', q: R(.6, .8, .26, .33) },
      ],
      rear: [
        { k: 'tail', c: [.74, .68, .07], e: .014 }, { k: 'tail', c: [.56, .68, .066], e: .014 }, { k: 'chrome', q: R(-.98, .98, .36, .5), mid: 1, nx: 16 }, { k: 'chrome', q: R(-.3, .3, .8, .82), mid: 1 },
      ], plateR: .62, exhaust: [[.6, .03]],
      rim: .26, rimColor: 0xd9b44a, spokes: { n: 24, w: .008, mesh: 1, hub: .07 }, tw: .18,
    },
  },
  {
    id: 'sleeper', name: 'Silver Lake Sleeper', short: 'SILVER LAKE SLEEPER', year: 1987, ex: 'rare', price: 0, tag: 'Wood panels outside. Something very wrong under the hood.',
    colors: [0x6e7a6e, 0xa89a7a, 0x2b3d5c, 0x5a1a14, 0xd8d4c8],
    phys: { top: 178, accel: 11, brake: 14, grip: 7.2, turn: 3.0, lat: 14.5, mass: 1.8, roll: 1.1, boost: 1.3 },
    gears: 4, redline: 6800, engine: { cyl: 8, f1: 95, f2: 260, dec: 70, uneven: .4, drive: 3.0, tone: 1300, gain: 1.15, idle: 600, turbo: 1.2 },
    shape: {
      L: 4.95, W: 1.82, H: 1.47, wb: 2.85, fo: .95, wr: .32, belt: .95, rocker: .2, edge: .04, tumble: .02, kf: .06, kr: .04, cf: .3, cr: .2, pe: 3, paint2: 0x5e3a1e,
      top: [[-2.475, 1.0], [-1.5, 1.0], [0, .98], [1.0, .96], [1.8, .92], [2.475, .8]],
      ws: 1.05, rf: .3, rr: -2.0, rg: -2.4, cp: [-1.98, -1.92], gwt: .76, gwb: .95, cabTaper: .03, wsC: .1, rgC: .06, roofR: .05,
      bumpF: [.45, .1], bumpR: [.45, .1], rakeF: .05, bowF: .05, crown: .02,
      doors: [[.85, .02], [-.15, 0], [-1.05, -.02]], handles: [.1, -.9], handleMat: 'chrome', trim: 'chrome', pillars: [[-.15, -.05, 'trim'], [-1.15, -1.05, 'trim']],
      bands: [[.52, .54, 'chrome']],
      front: [
        { k: 'trim', q: R(-.4, .4, .56, .72), mid: 1, frame: [-.4, .4, .56, .72, .02], slats: [-.4, .4, .57, .71, 6, 'h'] },
        { k: 'lens', q: R(.46, .86, .57, .71), nx: 4 }, { k: 'head', q: R(.5, .82, .6, .68), e: .016 }, { k: 'chrome', q: R(-.88, .88, .36, .46), mid: 1, nx: 12 },
      ],
      rear: [{ k: 'tail', q: R(.58, .88, .6, .86), nx: 4 }, { k: 'chrome', q: R(-.88, .88, .36, .46), mid: 1, nx: 12 }],
      plateR: .66, exhaust: [[.55, .03]],
      rim: .2, rimColor: 0xb4b7ba, spokes: { n: 6, w: .03, dish: 1 }, tw: .22,
    },
  },
  {
    id: 'sixth', name: 'Sixth Street Widebody', short: 'SIXTH ST WIDEBODY', year: 1995, ex: 'epic', price: 0, tag: 'Bolt-on fenders, a wing you can eat off, 600 horses.',
    colors: [0xe4e2dc, 0xd8c21a, 0x1a1c20, 0x2a6bd8, 0x7a0f2a],
    phys: { top: 194, accel: 12, brake: 16.5, grip: 8.2, turn: 4.2, lat: 17.5, mass: 1.35, roll: .55, boost: 1.3 },
    gears: 6, redline: 8500, engine: { cyl: 6, f1: 170, f2: 520, dec: 110, uneven: .1, drive: 3.2, tone: 2600, gain: 1, idle: 950, turbo: 1 },
    shape: {
      L: 4.45, W: 1.98, H: 1.3, wb: 2.6, fo: .8, wr: .33, belt: .9, rocker: .17, edge: .05, tumble: .03, tuck: .04, kf: .08, kr: .06, cf: .3, cr: .28, pe: 3, flare: .1, hips: 1.2,
      top: [[-2.225, .92], [-1.4, .94], [0, .92], [.9, .9], [1.6, .85], [2.225, .74]],
      ws: .92, rf: .22, rr: -.72, rg: -1.28, cp: [-1.0, -.76], gwt: .7, gwb: .86, wsC: .1, rgC: .14, roofR: .06,
      bumpF: [.42, .06], bumpR: [.46, .06], rakeF: .04, bowF: .06, crown: .03, hood: .03,
      doors: [[.76, .02], [-.48, -.02]], handles: [-.32], handleMat: 'trim', pillars: [[-.52, -.44, 'trim', 0]], trim: 'trim',
      front: [
        { k: 'lens', q: R(.5, .88, .56, .68), nx: 4 }, { k: 'head', q: R(.54, .84, .585, .655), e: .016 }, { k: 'trim', q: R(-.42, .42, .56, .68), mid: 1, slats: [-.42, .42, .57, .67, 4, 'h', 'trim'], sc: 0x222222 },
        { k: 'trim', q: R(-.62, .62, .2, .42), mid: 1, slats: [-.6, .6, .22, .4, 5, 'h', 'rim'], sc: 0x2a2a2a }, { k: 'amber', q: R(.66, .88, .44, .5) },
      ],
      rear: [{ k: 'tail', q: R(.4, .92, .62, .76), nx: 8 }, { k: 'redlens', q: R(-.4, .4, .64, .74), mid: 1 }, { k: 'trim', q: R(-.72, .72, .2, .34), mid: 1, slats: [-.7, .7, .21, .33, 6, 'v', 'rim'] }],
      plateR: .5, exhaust: [[.62, .055]],
      rim: .25, rimColor: 0xc9a23a, spokes: { n: 6, w: .05 }, tw: .3, lip: .05,
      extra: [{ k: 'trim', y: 1.07, f: -1.98, w: 1.78, h: .035, d: .34, color: 0x0b0b0b }, { k: 'trim', x: .52, y: .9, f: -1.98, w: .04, h: .18, d: .16, color: 0x0b0b0b }, { k: 'trim', x: -.52, y: .9, f: -1.98, w: .04, h: .18, d: .16, color: 0x0b0b0b }, { k: 'trim', x: .89, y: 1.0, f: -1.98, w: .02, h: .14, d: .36, color: 0x0b0b0b }, { k: 'trim', x: -.89, y: 1.0, f: -1.98, w: .02, h: .14, d: .36, color: 0x0b0b0b }],
    },
  },
  {
    id: 'mulholland', name: 'Mulholland GT', short: 'MULHOLLAND GT', year: 2025, ex: 'legendary', price: 0, tag: 'Front-engine V8 grand tourer. Built for canyon roads at 3 a.m.',
    colors: [0x0f3b2a, 0x0b0c0e, 0x8a0e14, 0xc9c6bf, 0x1d2c4a],
    phys: { top: 208, accel: 12.8, brake: 17, grip: 8.6, turn: 3.5, lat: 16.8, mass: 1.6, roll: .65, boost: 1.35 },
    gears: 8, redline: 7600, engine: { cyl: 8, f1: 120, f2: 330, dec: 95, uneven: .28, drive: 2.8, tone: 1900, gain: 1.05, idle: 750 },
    shape: {
      L: 4.72, W: 1.96, H: 1.26, wb: 2.82, fo: .86, wr: .35, belt: .86, rocker: .18, edge: .05, tumble: .04, kf: .16, kr: .16, cf: .6, cr: .55, pe: 2.6, flare: .04, flareF: 0, hips: 1.6, crease: .66,
      top: [[-2.36, .88], [-1.9, .92], [-1.1, .93], [-.3, .9], [.5, .86], [1.3, .845], [1.95, .82], [2.2, .74], [2.36, .62]],
      ws: .55, rf: -.15, rr: -.75, rg: -1.9, cp: [-1.2, -.75], cpPow: .6, gwt: .6, gwb: .86, wsC: .22, rgC: .36, roofR: .11, cabTaper: .12,
      bumpF: [.36, .02], bumpR: [.46, .04], rakeF: -.18, rakeR: .14, bowF: .08, crown: .008, noseR: .04,
      doors: [[.5, .06], [-.9, -.06]], handles: [], trim: 'chrome', pillars: [],
      front: [
        { k: 'trim', q: [[-.36, .24], [.36, .24], [.42, .48], [-.42, .48]], mid: 1, slats: [-.38, .38, .26, .46, 7, 'h', 'chrome'] },
        { k: 'lens', q: [[.5, .46], [.84, .5], [.92, .6], [.56, .58]], nx: 8 }, { k: 'head', c: [.7, .53, .04], e: .016 }, { k: 'head', c: [.6, .515, .035], e: .016 }, { k: 'drl', q: [[.5, .445], [.84, .48], [.86, .495], [.5, .46]], e: .016, nx: 8 },
        { k: 'trim', q: R(.55, .86, .2, .34) },
      ],
      rear: [{ k: 'tail', c: [.72, .68, .06], e: .014 }, { k: 'tail', c: [.56, .69, .055], e: .014 }, { k: 'redlens', q: R(-.4, .4, .66, .7), mid: 1 }, { k: 'trim', q: R(-.7, .7, .2, .34), mid: 1 }],
      plateR: .5, exhaust: [[.6, .05], [.48, .05]],
      rim: .27, rimColor: 0xb8bcc0, spokes: { n: 10, w: .022, mesh: 1 }, tw: .28, caliper: 0x1a1a1a, lip: .04,
    },
  },
  {
    id: 'angels', name: 'Angels Flight', short: 'ANGELS FLIGHT', year: 2027, ex: 'mythic', price: 0, tag: 'Mid-engine twin-turbo V12. The freeway was never this short.',
    colors: [0xe8e6e0, 0x0a0a0c, 0xb0121c, 0x1b4fd8, 0xd9a020],
    phys: { top: 232, accel: 15, brake: 19, grip: 9.6, turn: 4.3, lat: 19, mass: 1.4, roll: .5, boost: 1.45 },
    gears: 7, redline: 8800, engine: { cyl: 12, f1: 220, f2: 640, dec: 130, uneven: .04, drive: 3.2, tone: 3000, gain: 1, idle: 1000, turbo: .8 },
    shape: {
      L: 4.65, W: 2.02, H: 1.13, wb: 2.72, fo: 1.08, wr: .345, belt: .8, rocker: .16, edge: .11, tumble: .1, tuck: .08, kf: .26, kr: .14, cf: 1.0, cr: .5, pe: 2.2, flare: .06, flareF: .1, hips: 1.7, crease: .55,
      top: [[-2.325, .86], [-1.9, .9], [-1.0, .93], [-.2, .9], [.7, .86], [1.25, .82], [1.7, .74], [2.05, .6], [2.325, .45]], archH: .8,
      ws: .95, rf: .1, rr: -.55, rg: -1.55, cp: [-1.0, -.55], cpPow: .7, gwt: .52, gwb: .82, cabTaper: .25, wsC: .1, rgC: .35, roofR: .12,
      bumpF: [.3, 0], bumpR: [.42, .04], rakeF: -.05, rakeR: .2, bowF: .16, crown: .07, noseR: .06, tumble: .06,
      doors: [[.9, .08], [-.55, -.06]], handles: [], trim: 'trim', pillars: [],
      front: [
        { k: 'trim', q: R(-.42, .42, .16, .27), mid: 1, slats: [-.4, .4, .17, .26, 3, 'h', 'rim'], sc: 0x222222 },
        { k: 'lens', q: [[.48, .3], [.9, .3], [.95, .37], [.53, .38]], nx: 8 }, { k: 'drl', q: [[.5, .365], [.93, .355], [.95, .375], [.52, .385]], e: .016, nx: 8 }, { k: 'head', q: R(.6, .82, .315, .35), e: .016 },
        { k: 'trim', q: R(.62, .95, .15, .26) },
      ],
      rear: [{ k: 'tail', q: R(-.92, .92, .74, .775), mid: 1, nx: 20, e: .014 }, { k: 'trim', q: R(-.9, .9, .34, .7), mid: 1, slats: [-.88, .88, .36, .68, 6, 'h', 'trim'], sc: 0x0a0a0a }, { k: 'trim', q: R(-.8, .8, .12, .3), mid: 1, slats: [-.78, .78, .13, .29, 7, 'v', 'rim'] }],
      exhaust: [[.14, .06]],
      rim: .27, rimColor: 0x1c1d20, spokes: { n: 10, w: .026, twin: .06 }, tw: .29, caliper: 0xd4a017, lip: .09,
    },
  },
];
// Level-up cars (v1.5): variants built on existing bodies, unlocked only by reaching a player level.
{
  const base = id => CARS.find(c => c.id === id);
  const cr = base('crenshaw'), sl = base('sleeper'), an = base('angels');
  CARS.push(
    { ...cr, id: 'whittier', name: "Whittier '79 Cruiser", short: "WHITTIER '79", year: 1979, ex: 'epic', level: 15, tag: 'Square body, swivel seats, switches in the glovebox. Level 15 reward.',
      colors: [0x6a1420, 0x14243f, 0xd8cfb8, 0x2b2f1e, 0x0c0d10],
      phys: { ...cr.phys, top: 180, accel: 10.4, grip: 7, lat: 14 },
      shape: { ...cr.shape, L: 5.2, H: 1.4, wb: 2.95, belt: .95, top: [[-2.6, .95], [-1.9, .97], [-.7, .96], [.5, .94], [1.5, .9], [2.6, .86]], ws: .9, rr: -1.1, rg: -1.65, cp: [-1.3, -1.05], roofR: .03, rimColor: 0xe8eaee, paint2: 0xe8dcc0 } },
    { ...sl, id: 'inglewood', name: "Inglewood '87 Turbo Coupe", short: "INGLEWOOD '87", year: 1987, ex: 'legendary', level: 30, tag: 'All black everything. Turbo V6 that eats V8s for lunch. Level 30 reward.',
      colors: [0x0b0b0d, 0x1a1a1e, 0x3a0d12, 0x6e7078, 0xd8d4c8],
      phys: { top: 194, accel: 13.4, brake: 15.5, grip: 7.8, turn: 3.2, lat: 15.5, mass: 1.6, roll: .9, boost: 1.4 },
      engine: { cyl: 6, f1: 105, f2: 300, dec: 80, uneven: .22, drive: 3.0, tone: 1700, gain: 1.15, idle: 700, turbo: 1.8 },
      shape: { ...sl.shape, L: 4.85, H: 1.38, paint2: undefined, top: [[-2.425, .98], [-1.5, .99], [0, .97], [1.0, .95], [1.8, .9], [2.425, .78]], rr: -1.55, rg: -2.15, cp: [-1.6, -1.45], doors: [[.9, .02], [-.45, -.01]], handles: [.15], pillars: [], bands: [], rimColor: 0x111113, tw: .22 } },
    { ...an, id: 'hills', name: 'Hollywood Hills Hyper', short: 'HILLS HYPER', year: 2028, ex: 'mythic', level: 50, tag: 'Long-tail one-off, hand-built in a canyon garage. Level 50 reward.',
      colors: [0x0d5c5a, 0xe9e7e2, 0x101012, 0xd8541a, 0x3a1a6a],
      phys: { ...an.phys, top: 236, accel: 15.4, grip: 9.8, turn: 4.4 },
      engine: { ...an.engine, cyl: 10, f1: 200, f2: 560, uneven: .1, tone: 2600 },
      shape: { ...an.shape, L: 5.15, W: 2.06, H: 1.04, wb: 2.9, fo: 1.05, belt: .6, edge: .05, tumble: .04, kf: .16, kr: .02, cf: .6, cr: .12, pe: 2.6, flare: .02, flareF: 0, hips: 1.1, crease: .5, // flat hood: no bulges over the front wheels
        top: [[-2.575, .74], [-2.2, .78], [-1.5, .8], [-.7, .77], [0, .7], [.7, .64], [1.4, .625], [2.05, .61], [2.4, .56], [2.575, .46]], // flat hood level with the beltline // nose low, long tail that stays high and ends in a flat Kamm cut
        ws: 1.05, rf: .45, rr: -.35, rg: -1.55, cp: [-.75, -.45], cpPow: .6, gwt: .38, gwb: .6, cabTaper: .12, wsC: .14, rgC: .2, roofR: .1, // cab pushed forward, teardrop canopy
        bumpF: [.24, 0], bumpR: [.5, 0], rakeF: -.04, rakeR: 0, bowF: .1, bowR: .0, crown: .006, noseR: .04,
        doors: [[1.0, .1], [-.3, -.08]],
        front: [
          { k: 'drl', q: [[-.6, .4], [.6, .4], [.6, .425], [-.6, .425]], mid: 1, nx: 24, e: .016 }, // full-width light bar
          { k: 'trim', q: R(-.55, .55, .12, .3), mid: 1, slats: [-.53, .53, .13, .29, 4, 'h', 'trim'], sc: 0x0a0a0a },
        ],
        rear: [
          { k: 'tail', c: [.78, .64, .065], e: .014 }, { k: 'tail', c: [.56, .64, .065], e: .014 }, // quad round tail lights
          { k: 'trim', q: R(-.92, .92, .1, .42), mid: 1, slats: [-.9, .9, .12, .4, 7, 'v', 'trim'], sc: 0x0a0a0a }, // big diffuser
        ], exhaust: [[.12, .055]],
        rim: .27, rimColor: 0xd8541a, spokes: { n: 7, w: .04 }, tw: .3, caliper: 0xd8541a, lip: .08,
        extra: [
          { k: 'paint', y: .78, f: -1.7, w: .02, h: .14, d: 1.1, o: { rx: -.08 } }, // shark fin down the spine
          { k: 'trim', x: .38, y: .78, f: -2.32, w: .03, h: .5, d: .16, color: 0x101012 }, { k: 'trim', x: -.38, y: .78, f: -2.32, w: .03, h: .5, d: .16, color: 0x101012 }, // swan-neck wing stands
          { k: 'trim', y: 1.27, f: -2.36, w: 1.9, h: .045, d: .42, color: 0x101012 }, { k: 'trim', x: .95, y: 1.18, f: -2.36, w: .03, h: .16, d: .46, color: 0x101012 }, { k: 'trim', x: -.95, y: 1.18, f: -2.36, w: .03, h: .16, d: .46, color: 0x101012 },
        ] } },
  );
}

export const carById = id => CARS.find(c => c.id === id) || CARS[0];

// ---- civilian traffic ------------------------------------------------------
const plainFront = (w, y0, y1) => [
  { k: 'trim', q: R(-.36, .36, y0, y1), mid: 1 }, { k: 'head', q: R(w * .52, w * .86, y0 + .01, y1), nx: 4 }, { k: 'trim', q: R(-w * .6, w * .6, .28, .4), mid: 1 },
];
const plainRear = (w, y0, y1) => [{ k: 'tail', q: R(w * .55, w * .92, y0, y1), nx: 4 }, { k: 'trim', q: R(-w * .9, w * .9, .4, .44), mid: 1 }];

export const TRAFFIC = {
  sedan: {
    L: 4.75, W: 1.82, H: 1.45, wb: 2.78, fo: .92, wr: .325, belt: .96, edge: .09, kf: .2, kr: .14, flare: .01,
    top: [[-2.375, 1.0], [-1.6, 1.02], [0, .97], [1.1, .96], [1.8, .88], [2.375, .72]],
    ws: 1.18, rf: .34, rr: -.78, rg: -1.6, cp: [-1.2, -.85], doors: [[.85], [-.06], [-.95]], pillars: [[-.1, 0, 'trim']], trim: 'trim',
    front: plainFront(.91, .58, .7), rear: plainRear(.91, .74, .88), plateR: .7, rim: .21, spokes: { n: 7, w: .05 }, tw: .2, rakeF: -.15,
  },
  oldsedan: {
    L: 5.2, W: 1.95, H: 1.44, wb: 2.9, fo: .95, wr: .34, belt: .97, edge: .04, kf: .06, kr: .05, tumble: .02,
    top: [[-2.6, .98], [-1.5, 1.0], [0, .98], [1.0, .96], [1.8, .92], [2.6, .82]],
    ws: 1.05, rf: .34, rr: -.85, rg: -1.45, cp: [-1.2, -.9], gwt: .74, doors: [[.85], [-.1], [-1.0]], pillars: [[-.15, -.05, 'trim']], trim: 'chrome',
    front: plainFront(.97, .6, .74), rear: plainRear(.97, .72, .86), plateR: .64, rim: .2, spokes: { n: 12, w: .06 }, tw: .2, bumpF: [.5, .1], bumpR: [.5, .1], bands: [[.5, .54, 'trim', 0x0a0a0a]],
  },
  hatch: {
    L: 4.0, W: 1.73, H: 1.5, wb: 2.5, fo: .8, wr: .305, belt: .97, edge: .1, kf: .24, kr: .12, cf: .5,
    top: [[-2.0, 1.0], [-1.0, 1.0], [0, .98], [1.0, .96], [1.6, .86], [2.0, .72]],
    ws: 1.16, rf: .34, rr: -1.4, rg: -1.94, cp: [-1.5, -1.25], doors: [[.85], [-.1], [-1.05]], pillars: [[-.15, -.05, 'trim'], [-1.0, -.92, 'trim']], trim: 'trim',
    front: plainFront(.86, .6, .74), rear: plainRear(.86, .78, .97), plateR: .62, rim: .19, spokes: { n: 8, w: .05 }, tw: .19, rakeF: -.2,
  },
  suv: {
    L: 4.85, W: 1.94, H: 1.8, wb: 2.85, fo: .92, wr: .37, belt: 1.15, rocker: .27, edge: .09, kf: .16, kr: .1,
    top: [[-2.425, 1.16], [-1.0, 1.18], [0, 1.16], [1.05, 1.13], [1.8, 1.08], [2.425, .93]],
    ws: 1.2, rf: .5, rr: -1.95, rg: -2.36, cp: [-1.95, -1.75], gwt: .74, doors: [[.9], [0], [-1.0]], pillars: [[-.05, .05, 'trim'], [-1.1, -1.0, 'trim']], trim: 'trim',
    front: plainFront(.97, .74, .92), rear: plainRear(.97, .88, 1.1), plateR: .8, rim: .25, spokes: { n: 6, w: .07 }, tw: .24, bands: [[.3, .44, 'trim', 0x111111]],
  },
  van: {
    L: 5.3, W: 2.0, H: 2.1, wb: 3.2, fo: .9, wr: .35, belt: 1.2, rocker: .26, edge: .07, kf: .16, kr: .05,
    top: [[-2.65, 1.22], [0, 1.22], [1.5, 1.16], [2.0, 1.08], [2.65, .92]],
    ws: 2.0, rf: 1.15, rr: -2.5, rg: -2.62, cp: [.35, .35], gwt: .84, gwb: .97, cabTaper: .02, doors: [[1.5], [.4], [-.9]], trim: null,
    front: plainFront(1.0, .72, .88), rear: plainRear(1.0, .95, 1.2), plateR: .8, rim: .2, spokes: { n: 10, w: .06 }, tw: .22,
  },
  pickup: {
    L: 5.7, W: 2.0, H: 1.85, wb: 3.55, fo: .95, wr: .39, belt: 1.2, rocker: .32, edge: .06, kf: .1, kr: .03,
    top: [[-2.85, 1.18], [-.5, 1.18], [.4, 1.18], [1.35, 1.16], [2.1, 1.12], [2.85, 1.0]],
    ws: 1.5, rf: .85, rr: -.4, rg: -.62, cp: [-.42, -.36], gwt: .78, doors: [[1.15], [.35], [-.5]], pillars: [[.3, .4, 'trim']], trim: 'trim',
    front: plainFront(1.0, .74, .98), rear: plainRear(1.0, .82, 1.1), plateR: .62, rim: .23, spokes: { n: 6, w: .08 }, tw: .26,
    extra: [{ k: 'trim', y: 1.17, f: -1.75, w: 1.6, h: .035, d: 1.95, color: 0x050505 }],
  },
};
TRAFFIC.taxi = { ...TRAFFIC.oldsedan, extra: [{ k: 'cab', y: 1.44, f: -.2, w: .5, h: .14, d: .16 }] };
