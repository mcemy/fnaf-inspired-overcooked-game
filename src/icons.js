import { Pix } from "./pixel.js";

// ==================== ÍCONES 10x10 ====================
// Entram no meio dos textos como se fossem letras (ver src/font.js).
// Cada letra é uma cor da paleta (src/palette.js) e "." é transparente.
const ART = {
  dough: `
    ..........
    ...PPPP...
    ..PccccPP.
    .PcccccccP
    .PccccccPP
    PccccccPPS
    PPcccPPPSS
    .SPPPPSSS.
    ..SSSSSS..
    ..........`,
  sauce: `
    ....GG....
    ..gGGGGg..
    ..ttgGtt..
    .tttttttr.
    ttwtttttrr
    ttwtttttrr
    ttttttttrr
    .ttttttrr.
    .rttttrrr.
    ...rrrr...`,
  cheese: `
    ..........
    .......yy.
    .....yyyyy
    ...yyyyyyy
    .yyyyyyyyy
    aaaaaaaaaa
    yyoyyyyyyy
    yyyyyooyyy
    yoyyyooyyy
    aaaaaaaaaa`,
  pepperoni: `
    .rr....rr.
    rttr..rttr
    tPPtrrtPPt
    PttPttPttP
    .rrtPPtrr.
    .rr.tt.rr.
    rttr..rttr
    tPPtrrtPPt
    PttPttPttP
    ....PP....`,
  mushroom: `
    ..........
    ...SSSS...
    ..SPPSSS..
    .SPPSSSST.
    .SPSSSSST.
    SSSSSSSSTT
    .ddddddddd
    ...cPPc...
    ...cPPc...
    ...cccc...`,
  corn: `
    .....yy...
    ....yayy..
    ...yyyay..
    ...ayyyyG.
    .G.yyayyG.
    .GGyayygG.
    .gGGyygGG.
    ..gGGGGg..
    ...gGGg...
    ....gg....`,
  pepper: `
    .......GG.
    ......GG..
    ....ggGg..
    ...tttgr..
    ...twttr..
    ...twttr..
    ..ttttrr..
    ..tttrr...
    .tttrr....
    trrr......`,
  fire: `
    ....t.....
    ....tt....
    ..t.too...
    ..ttooo.t.
    .ttooaott.
    .tooaaoott
    ttoaayaoot
    ttoayyyaot
    .toayccaot
    ..toaaaot.`,
  pizza: `
    ..........
    .dTTTTTTd.
    dTSSSSSSTd
    .yyyyyyyy.
    .yrryyyyy.
    ..rryyry..
    ..yyyrry..
    ...yyyy...
    ...ryyy...
    ....yy....`,
  burnt: `
    ..s....s..
    ...s..s...
    ..s....s..
    .hppppppp.
    pbbpbbpbbp
    .hhphhhph.
    ..hhhphh..
    ..phhhhp..
    ...hhph...
    ....hh....`,
  trash: `
    ...llll...
    llllllllll
    .ssssssss.
    ..........
    .lslslsls.
    .lslslsls.
    .lslslsls.
    .lslslsls.
    .lslslsls.
    ..ssssss..`,
  clock: `
    ...llll...
    .llwwwwll.
    .lwwrwwwl.
    lwwwrwwwwl
    lwwwrwwwwl
    lwwwrrrwwl
    lwwwwwwwwl
    .lwwwwwwl.
    .llwwwwll.
    ...llll...`,
  star: `
    ....yy....
    ....yy....
    ...ycyy...
    yyycyyyyyy
    .yyyyyyya.
    ..yyyyya..
    ..yyyyya..
    .yyyyyyya.
    .yya..aya.
    .a......a.`,
  trophy: `
    ..yyyyyy..
    aayyyyyyaa
    a.ycyyya.a
    a.ycyyya.a
    .aycyyyaa.
    ...yyya...
    ....ya....
    ....ya....
    ...dddd...
    ..bbbbbb..`,
  medal1: `
    BB......BB
    YBB....BBY
    .YBB..BBY.
    ...yyyy...
    ..ycyyya..
    .ycyyyyya.
    .yyyyyyya.
    .yyyyyyaa.
    ..yyyyaa..
    ...aaaa...`,
  soundOn: `
    ..........
    ....w...w.
    ...ww.w..w
    wwwww..w.w
    wwwww..w.w
    wwwww..w.w
    wwwww..w.w
    ...ww.w..w
    ....w...w.
    ..........`,
  soundOff: `
    ..........
    ....l.....
    ...ll.....
    lllll.t..t
    lllll..tt.
    lllll..tt.
    lllll.t..t
    ...ll.....
    ....l.....
    ..........`,
  door: `
    .bbbbbbbb.
    .bTTTTTTb.
    .bTddddTb.
    .bTddddTb.
    .bTTTTTTb.
    .bTTTTyTb.
    .bTddddTb.
    .bTddddTb.
    .bTTTTTTb.
    .bbbbbbbb.`,
  pause: `
    ..........
    .www..www.
    .www..www.
    .www..www.
    .www..www.
    .www..www.
    .www..www.
    .www..www.
    .www..www.
    ..........`,
  players: `
    ..SS......
    .SSSS.TT..
    .SSSSTTTT.
    ..SS.TTTT.
    ......TT..
    .YYYY.....
    YYYYYoooo.
    YYYYYooooo
    YYYYYooooo
    YYYYYooooo`,
  gear: `
    ....ll....
    .ll.ll.ll.
    .llllllll.
    ..ll..ll..
    lll....lll
    lll....lll
    ..ll..ll..
    .llllllll.
    .ll.ll.ll.
    ....ll....`,
  bolt: `
    .....yyy..
    ....yyy...
    ...yyy....
    ..yyyyyy..
    ..aayyy...
    ....yy....
    ...yy.....
    ...y......
    ..y.......
    ..........`,
  lock: `
    ...llll...
    ..ll..ll..
    ..l....l..
    ..l....l..
    .aaaaaaaa.
    .ayyyyyya.
    .ayykkyya.
    .ayykkyya.
    .ayyyyyya.
    .aaaaaaaa.`,
  box: `
    ..........
    .t......C.
    ..tt..CC..
    ...tyyC...
    vvvvvvvvvv
    vyvvvvvvyv
    vyvvyyvvyv
    vyvvyyvvyv
    vyvvvvvvyv
    vvvvvvvvvv`,
  stun: `
    ..y.......
    .yyy...C..
    ..y...CCC.
    .......C..
    ....R.....
    ...RRR....
    ....R...y.
    .C.....yyy
    CCC.....y.
    .C........`,
  boom: `
    t...tt...t
    .t.tooot..
    ..toooaot.
    .tooayaott
    ttoayyaot.
    .toayyaott
    ttooaaoot.
    .ttooootot
    ..t.tt.t..
    .t..t...t.`,
  anger: `
    ..........
    ..tt..tt..
    ..tt..tt..
    tttt..tttt
    ..........
    ..........
    tttt..tttt
    ..tt..tt..
    ..tt..tt..
    ..........`,
  check: `
    ..........
    ........GG
    .......GGG
    ......GGG.
    GG...GGG..
    GGG.GGG...
    .GGGGG....
    ..GGG.....
    ...G......
    ..........`,
  warn: `
    ....yy....
    ....yy....
    ...yyyy...
    ...ykky...
    ..yykkyy..
    ..yykkyy..
    .yyyyyyyy.
    .yyykkyyy.
    yyyyyyyyyy
    aaaaaaaaaa`,
  phone: `
    ..llllll..
    ..lkkkkl..
    ..lYYYYl..
    ..lYYYYl..
    ..lYCYYl..
    ..lCYYYl..
    ..lYYYYl..
    ..llllll..
    ..llssll..
    ..llllll..`,
  clipboard: `
    ...llll...
    .TTllllTT.
    .TwwwwwwT.
    .TwsssswT.
    .TwwwwwwT.
    .TwsssswT.
    .TwwwwwwT.
    .TwssswwT.
    .TwwwwwwT.
    .TTTTTTTT.`,
  joystick: `
    ...tttt...
    ..tPtttr..
    ..tttttr..
    ...ttrr...
    ....ss....
    ....ss....
    ....ss....
    .pppsspppp
    phhhhhhhhp
    pppppppppp`,
  moon: `
    ...ccc....
    ..cccy....
    .cccy.....
    .cccy.....
    .cccy.....
    .cccc.....
    .cccccy..c
    ..cccccccc
    ...cccccy.
    .....yy...`,
  wifi: `
    ..........
    .tttttttt.
    t........t
    ..oooooo..
    .o......o.
    ...aaaa...
    ..a....a..
    ....yy....
    ....yy....
    ..........`,
  tv: `
    ..l....l..
    ...l..l...
    dddddddddd
    dkkkkkkkdd
    dkCkkYkkyd
    dkkCYkkkdd
    dkYkkCkkyd
    dkkkkkkkdd
    dddddddddd
    .bb....bb.`,
  note: `
    ....YYYYYY
    ....YYYYYY
    ....Y....Y
    ....Y....Y
    ....Y....Y
    ....Y....Y
    .YYYY.YYYY
    YYYYYYYYYY
    YYYY.YYYY.
    .YY...YY..`,
  flagBR: `
    ..........
    gggggggggg
    gggGyyGggg
    ggyyyyyygg
    gyyyBByyyg
    gyyyBByyyg
    ggyyyyyygg
    gggGyyGggg
    gggggggggg
    ..........`,
  flagUS: `
    ..........
    BwBwBttttt
    wBwBwwwwww
    BwBwBttttt
    wBwBwwwwww
    tttttttttt
    wwwwwwwwww
    tttttttttt
    wwwwwwwwww
    ..........`,
  up: `
    ..........
    ....ww....
    ...wwww...
    ..wwwwww..
    .wwwwwwww.
    wwwwwwwwww
    ..........
    ..........
    ..........
    ..........`,
  coin: `
    ...yyyy...
    ..yyyyyya.
    .yyywwyya.
    .yywyyayyo
    .yywyyayyo
    .yywyyayyo
    .yywyyayyo
    .yyyaayyo.
    ..yyyyyo..
    ...oooo...`,
  cart: `
    tt........
    .l.yy.GG..
    .l.yytGGtt
    .lllllllll
    .lslslslsl
    .lllllllll
    ..lslslsl.
    ..lllllll.
    ..s.......
    ..ww...ww.`,
  shoe: `
    ..........
    .ttt......
    .tttt.....
    .twtttt...
    .ttwttttt.
    ttttwttttt
    rttttttttt
    wwwwwwwwww
    .ss.ss.ss.
    ..........`,
  mitt: `
    ..........
    ...tttt...
    ..tttttt..
    ..tttttt..
    t.ttwwtt..
    ttttwwtt..
    .tttttrr..
    ..ttttrr..
    ..wwwwww..
    ..wwwwww..`,
  wood: `
    ....y.....
    ...yo.y...
    ..yoo.oy..
    ..yottoy..
    ...ottoo..
    ..........
    dTTTTTTdSS
    dddddddSdS
    .bdddddSSd
    ..bbbbbbd.`,
  helmet: `
    ..........
    ...yyyy...
    ..ycyyya..
    .ycyyyyya.
    .yyyyyyya.
    .yyyyyyaa.
    yyyyyyyyaa
    aaaaaaaaaa
    ..........
    ..........`,
  lantern: `
    ...ssss...
    ..s....s..
    ..hhhhhh..
    ..lyyyyl..
    ..lycyyl..
    ..lyccyl..
    ..lyyyyl..
    ..lyyyyl..
    ..hhhhhh..
    .hhhhhhhh.`,
  coffee: `
    ..l..l....
    ...l..l...
    ..l..l....
    ..........
    wwwwwww...
    wbbbbbwww.
    wwwwwww.w.
    wwwwwwwww.
    .wwwwwl...
    ..llll....`,
  hook: `
    ....ss....
    ....ll....
    ....ll....
    ....ll....
    ....lll...
    ......ll..
    .l.....l..
    .ll....l..
    ..ll..ll..
    ...llll...`,
  heart: `
    ..........
    .rrr..rrr.
    rtttrrtttr
    rtwttttttr
    rtttttttrr
    .rttttttr.
    ..rttttr..
    ...rttr...
    ....rr....
    ..........`,
  heartEmpty: `
    ..........
    .ppp..ppp.
    puuuppuuup
    puuuuuuuup
    puuuuuuuup
    .puuuuuup.
    ..puuuup..
    ...puup...
    ....pp....
    ..........`,
  infinity: `
    ..........
    ..........
    .CC....CC.
    C..C..C..C
    C...CC...C
    C...CC...C
    C..C..C..C
    .CC....CC.
    ..........
    ..........`,
};

const drawn = Object.fromEntries(
  Object.entries(ART).map(([name, art]) => [name, Pix.from(art)]),
);

const flipY = (p) => {
  const out = new Pix(p.width, p.height);
  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) out.px(x, y, p.get(x, p.height - 1 - y));
  }
  return out;
};
const turned = (p) => {
  const out = new Pix(p.width, p.height);
  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) out.px(y, x, p.get(x, y));
  }
  return out;
};

// ---------- Botões de controle ----------
const PAD_SIGNS = {
  padA: ["g", ".##.|#..#|####|#..#|#..#"],
  padB: ["r", "###.|#..#|###.|#..#|###."],
  padX: ["B", "#..#|#..#|.##.|#..#|#..#"],
  padY: ["d", "#..#|#..#|.###|...#|.##."],
  padCross: ["B", "#..#|####|.##.|####|#..#"],
  padCircle: ["r", ".##.|#..#|#..#|#..#|.##."],
  padSquare: ["v", "####|#..#|#..#|#..#|####"],
  padTriangle: ["g", ".##.|.##.|#..#|#..#|####"],
};
const padButton = ([color, sign]) => {
  const p = new Pix(10, 10).ell(0, 0, 9, 9, color);
  sign.split("|").forEach((row, y) => [...row].forEach((c, x) => c === "#" && p.px(x + 3, y + 3, "w")));
  return p;
};
const padButtons = Object.fromEntries(
  Object.entries(PAD_SIGNS).map(([name, sign]) => [name, padButton(sign)]),
);

export const ICON_ART = {
  ...drawn,
  starEmpty: drawn.star.recolor({ "*": "p" }),
  medal2: drawn.medal1.recolor({ y: "l", a: "s", c: "w", B: "i", Y: "r" }),
  medal3: drawn.medal1.recolor({ y: "T", a: "d", c: "S", B: "F", Y: "g" }),
  down: flipY(drawn.up),
  left: turned(drawn.up),
  right: turned(flipY(drawn.up)),
  // Start (três riscos), Select (duas janelas) e direcional
  padStart: new Pix(10, 10).rect(0, 1, 9, 8, "h", 1).rect(2, 3, 7, 3, "w").rect(2, 5, 7, 5, "w").rect(2, 7, 7, 7, "w"),
  padSelect: new Pix(10, 10).rect(0, 1, 9, 8, "h", 1).frame(2, 3, 5, 5, "w").frame(4, 5, 7, 7, "w"),
  padDpad: new Pix(10, 10).rect(3, 0, 6, 9, "l").rect(0, 3, 9, 6, "l").rect(4, 4, 5, 5, "s"),
  ...padButtons,
};

// Cada ícone vira um caractere da área de uso privado do Unicode
const FIRST = 0xe000;
export const ICON = Object.fromEntries(
  Object.keys(ICON_ART).map((name, i) => [name, String.fromCharCode(FIRST + i)]),
);
export const isIcon = (ch) => ch >= "\uE000" && ch <= "\uF8FF";
