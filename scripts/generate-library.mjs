#!/usr/bin/env node
/**
 * Writes original ABC encodings of public-domain Christmas melodies
 * into shared/scores. Lyrics are traditional texts.
 */
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "shared/scores/vanoce");
const sampleDir = path.join(root, "shared/scores/samples");

function abc({ id, titles, composer, meter, unit, tempo, key, music, lyrics }) {
  const titleLines = Object.entries(titles)
    .map(([lang, title], i) => (i === 0 ? `T:${title}` : `T:${title}`))
    .join("\n");
  const langMeta = Object.keys(lyrics)
    .map((lang) => `%%lyric-lang ${lang}`)
    .join("\n");
  const lyricBlocks = Object.entries(lyrics)
    .map(([lang, lines]) => {
      const body = lines.map((line) => `w: ${line}`).join("\n");
      return `%%lyric-lang ${lang}\n${body}`;
    })
    .join("\n");
  return `X:1
${titleLines}
C:${composer}
M:${meter}
L:${unit}
Q:1/4=${tempo}
K:${key}
%%score 1
${langMeta}
V:1
${music.trim()}
${lyricBlocks}
`;
}

const songs = [];

function add(song) {
  songs.push(song);
}

add({
  id: "silent-night",
  file: "silent-night.abc",
  titles: { en: "Silent Night", cs: "Tichá noc", de: "Stille Nacht" },
  composer: "Franz Xaver Gruber",
  meter: "3/4",
  unit: "1/8",
  tempo: 80,
  key: "C",
  defaultLyricLang: "en",
  music: `
G2 A G E2 | G2 A G E2 | d4 d2 | B6 | c4 c2 | G6 |
A4 A2 | c2 B A2 | G2 A G E2 | A4 A2 | c2 B A2 | G2 A G E2 |
d4 d2 | f2 d B2 | c6 | e6 | c2 G E2 | G2 F D2 | C6 | C6 |
`,
  lyrics: {
    en: [
      "Si- lent night, ho- ly night, all is calm, all is bright",
      "round yon vir- gin moth- er and child, ho- ly in- fant so ten- der and mild",
      "sleep in heav- en- ly peace, sleep in heav- en- ly peace",
    ],
    cs: [
      "Ti- chá noc, sva- tá noc, ja- ká to zář, ja- ký jas",
      "vů- kol nás dří- má svět, v Bet- lé- mě dít- ko spí",
      "spi, ne- bes- ký pa- ne náš, spi, ne- bes- ký pa- ne náš",
    ],
    de: [
      "Stil- le Nacht, hei- li- ge Nacht, al- les schläft, ein- sam wacht",
      "nur das trau- te hoch- hei- li- ge Paar, hol- der Kna- be im lock- i- gen Haar",
      "schlaf in himm- li- scher Ruh, schlaf in himm- li- scher Ruh",
    ],
  },
});

add({
  id: "ticha-noc",
  file: "silent-night.abc",
  aliasOf: "silent-night",
  titles: { cs: "Tichá noc", en: "Silent Night", de: "Stille Nacht" },
  defaultLyricLang: "cs",
});

add({
  id: "jingle-bells",
  file: "jingle-bells.abc",
  titles: { en: "Jingle Bells", cs: "Rolničky" },
  composer: "James Lord Pierpont",
  meter: "4/4",
  unit: "1/8",
  tempo: 120,
  key: "G",
  defaultLyricLang: "en",
  music: `
B2 B2 B4 | B2 B2 B4 | B2 d2 G3 A | B8 |
c2 c2 c3 c | c2 B2 B2 B B | B2 A2 A2 B2 | A4 d4 |
B2 B2 B4 | B2 B2 B4 | B2 d2 G3 A | B8 |
c2 c2 c3 c | c2 B2 B2 B2 | d2 d2 c2 A2 | G8 |
`,
  lyrics: {
    en: [
      "Jin- gle bells, jin- gle bells, jin- gle all the way",
      "oh what fun it is to ride in a one- horse o- pen sleigh",
      "jin- gle bells, jin- gle bells, jin- gle all the way",
      "oh what fun it is to ride in a one- horse o- pen sleigh",
    ],
    cs: [
      "Rol- ni- čky, rol- ni- čky, co to zvo- ní v nich",
      "mlá- dí, mlá- dí, zpí- vá v rol- ni- čkách",
      "rol- ni- čky, rol- ni- čky, co to zvo- ní v nich",
      "vá- noč- ní čas při- šel k nám zas",
    ],
  },
});

add({
  id: "deck-the-halls",
  file: "deck-the-halls.abc",
  titles: { en: "Deck the Halls" },
  composer: "Traditional Welsh",
  meter: "4/4",
  unit: "1/8",
  tempo: 112,
  key: "F",
  defaultLyricLang: "en",
  music: `
c3 B A G | F2 G A F2 | G2 A B G2 | A3 G F E | F4 F4 |
c3 B A G | F2 G A F2 | G2 c2 c2 B2 | A4 G4 | F8 |
`,
  lyrics: {
    en: [
      "Deck the halls with boughs of hol- ly, fa la la la la, la la la la",
      "tis the sea- son to be jol- ly, fa la la la la, la la la la",
    ],
  },
});

add({
  id: "we-wish-you",
  file: "we-wish-you.abc",
  titles: { en: "We Wish You a Merry Christmas" },
  composer: "Traditional English",
  meter: "3/4",
  unit: "1/8",
  tempo: 108,
  key: "G",
  defaultLyricLang: "en",
  music: `
D2 | G2 G A G F | E2 E2 E2 | A2 A B A G | F2 D2 D2 |
B2 B c B A | G2 E2 D2 | D2 E2 A2 | F2 G4 | G2 G2 G2 | G6 |
`,
  lyrics: {
    en: [
      "We wish you a mer- ry Christ- mas, we wish you a mer- ry Christ- mas,",
      "we wish you a mer- ry Christ- mas and a hap- py New Year",
    ],
  },
});

add({
  id: "adeste-fideles",
  file: "adeste-fideles.abc",
  titles: { en: "O Come, All Ye Faithful", la: "Adeste Fideles", cs: "Pojďme všichni spolu" },
  composer: "John Francis Wade",
  meter: "4/4",
  unit: "1/4",
  tempo: 100,
  key: "G",
  defaultLyricLang: "en",
  music: `
G,2 | C2 C G, C D | G,2 G, D2 | E D C D | E2 D C2 |
C2 C2 | G2 G F E | D2 E F E | D2 C G,2 | C2 C2 |
`,
  lyrics: {
    en: [
      "O come, all ye faith- ful, joy- ful and tri- um- phant,",
      "O come ye, O come ye to Beth- le- hem",
    ],
    la: [
      "A- des- te fi- de- les, lae- ti tri- um- phan- tes,",
      "ve- ni- te, ve- ni- te in Beth- le- hem",
    ],
    cs: [
      "Pur- pu- ra, pur- pu- ra, ví- tej nám krá- li,",
      "poď- me, poď- me k Bet- lé- mu",
    ],
  },
});

add({
  id: "joy-to-the-world",
  file: "joy-to-the-world.abc",
  titles: { en: "Joy to the World" },
  composer: "Lowell Mason after Handel",
  meter: "2/4",
  unit: "1/8",
  tempo: 96,
  key: "D",
  defaultLyricLang: "en",
  music: `
d3 c | B2 A G | F2 E2 | D3 A | B3 B | c3 c | d4 |
d2 d2 | c B A2 | A2 G2 | G2 F2 | E2 A2 | A2 G2 | F2 E2 | D4 |
`,
  lyrics: {
    en: [
      "Joy to the world, the Lord is come, let earth re- ceive her King",
      "let eve- ry heart pre- pare him room",
    ],
  },
});

add({
  id: "hark-the-herald",
  file: "hark-the-herald.abc",
  titles: { en: "Hark! The Herald Angels Sing" },
  composer: "Felix Mendelssohn",
  meter: "4/4",
  unit: "1/4",
  tempo: 108,
  key: "F",
  defaultLyricLang: "en",
  music: `
C2 | F2 F2 | F2 E2 | D2 D2 | C2 F2 | F2 F2 | G2 G2 | F4 |
A2 A2 | A2 G2 | F2 F2 | E2 A2 | A2 A2 | B2 B2 | A4 |
`,
  lyrics: {
    en: [
      "Hark the her- ald an- gels sing, glo- ry to the new- born King",
      "peace on earth and mer- cy mild, God and sin- ners re- con- ciled",
    ],
  },
});

add({
  id: "o-little-town",
  file: "o-little-town.abc",
  titles: { en: "O Little Town of Bethlehem" },
  composer: "Lewis Redner",
  meter: "4/4",
  unit: "1/4",
  tempo: 92,
  key: "F",
  defaultLyricLang: "en",
  music: `
C2 | F2 F2 | F G A2 | G2 F2 | C2 F2 | F2 E2 | D4 | C2 C2 |
F2 F2 | A2 A2 | G2 F2 | E2 D2 | C4 | F2 F2 | G2 A2 | F4 |
`,
  lyrics: {
    en: [
      "O lit- tle town of Beth- le- hem, how still we see thee lie",
      "a- bove thy deep and dream- less sleep the si- lent stars go by",
    ],
  },
});

add({
  id: "the-first-noel",
  file: "the-first-noel.abc",
  titles: { en: "The First Noel" },
  composer: "Traditional English",
  meter: "3/4",
  unit: "1/4",
  tempo: 100,
  key: "D",
  defaultLyricLang: "en",
  music: `
A,2 | D2 D2 | D E F G | A2 A2 | A B A G | F2 E2 | D2 D2 |
F2 F2 | G2 A2 | B2 A2 | G2 F2 | E2 D2 | D4 | D4 |
`,
  lyrics: {
    en: [
      "The first No- el the an- gel did say, was to cer- tain poor shep- herds",
      "in fields as they lay, No- el, No- el, No- el, No- el",
    ],
  },
});

add({
  id: "away-in-a-manger",
  file: "away-in-a-manger.abc",
  titles: { en: "Away in a Manger" },
  composer: "William J. Kirkpatrick",
  meter: "3/4",
  unit: "1/4",
  tempo: 96,
  key: "F",
  defaultLyricLang: "en",
  music: `
C2 | F2 F2 | F2 A2 | G2 F2 | C2 F2 | F2 E2 | D4 | C2 C2 |
F2 F2 | A2 A2 | G2 F2 | E2 D2 | C4 | F2 F2 | G2 A2 | F4 |
`,
  lyrics: {
    en: [
      "A- way in a man- ger, no crib for a bed,",
      "the lit- tle Lord Je- sus laid down his sweet head",
    ],
  },
});

add({
  id: "angels-we-have-heard",
  file: "angels-we-have-heard.abc",
  titles: { en: "Angels We Have Heard on High", la: "Gloria" },
  composer: "Traditional French",
  meter: "4/4",
  unit: "1/4",
  tempo: 108,
  key: "F",
  defaultLyricLang: "en",
  music: `
C2 | F2 F2 | F2 E2 | D2 C2 | F4 | A2 A2 | G2 F2 | G4 |
c2 c2 | B2 A2 | G2 F2 | E2 D2 | C4 | F2 G2 | A2 G2 | F4 |
`,
  lyrics: {
    en: [
      "An- gels we have heard on high, sweet- ly sing- ing o'er the plains",
      "and the moun- tains in re- ply, ech- o- ing their joy- ous strains",
      "Glo- ri- a, in ex- cel- sis De- o",
    ],
    la: [
      "An- ge- li quos au- di- mus, dul- ci vo- ce ca- nunt",
      "Glo- ri- a, in ex- cel- sis De- o",
    ],
  },
});

add({
  id: "what-child-is-this",
  file: "what-child-is-this.abc",
  titles: { en: "What Child Is This" },
  composer: "Traditional English (Greensleeves)",
  meter: "6/8",
  unit: "1/8",
  tempo: 92,
  key: "Emin",
  defaultLyricLang: "en",
  music: `
E2 | G4 A2 | B2 c B | A4 F2 | D2 E F | G4 E2 | E2 ^D E | B,4 E2 |
G4 A2 | B2 c B | A4 F2 | D2 E F | G2 F E | ^D4 E2 | E6 |
`,
  lyrics: {
    en: [
      "What child is this, who laid to rest, on Ma- ry's lap is sleep- ing",
      "whom an- gels greet with an- thems sweet, while shep- herds watch are keep- ing",
    ],
  },
});

add({
  id: "god-rest-ye",
  file: "god-rest-ye.abc",
  titles: { en: "God Rest Ye Merry, Gentlemen" },
  composer: "Traditional English",
  meter: "4/4",
  unit: "1/8",
  tempo: 108,
  key: "Emin",
  defaultLyricLang: "en",
  music: `
E2 E2 E2 D2 | C2 B,2 A,4 | B,2 C2 D2 E2 | E4 E4 |
G2 G2 F2 E2 | D2 C2 B,4 | C2 D2 E2 F2 | E8 |
`,
  lyrics: {
    en: [
      "God rest ye mer- ry, gen- tle- men, let noth- ing you dis- may",
      "re- mem- ber Christ our Sa- viour was born on Christ- mas Day",
    ],
  },
});

add({
  id: "it-came-upon",
  file: "it-came-upon.abc",
  titles: { en: "It Came Upon the Midnight Clear" },
  composer: "Richard Storrs Willis",
  meter: "4/4",
  unit: "1/4",
  tempo: 96,
  key: "G",
  defaultLyricLang: "en",
  music: `
D2 | G2 G2 | A2 B2 | G2 G2 | E2 D2 | G2 G2 | A2 B2 | A4 |
D2 D2 | G2 G2 | A2 B2 | c2 B2 | A2 G2 | G4 | G4 |
`,
  lyrics: {
    en: [
      "It came up- on the mid- night clear, that glo- rious song of old",
      "from an- gels bend- ing near the earth to touch their harps of gold",
    ],
  },
});

add({
  id: "we-three-kings",
  file: "we-three-kings.abc",
  titles: { en: "We Three Kings" },
  composer: "John Henry Hopkins Jr.",
  meter: "3/8",
  unit: "1/8",
  tempo: 100,
  key: "Emin",
  defaultLyricLang: "en",
  music: `
E2 E | G2 G | F E D | E3 | E2 E | G2 G | F E D | E3 |
B2 B | A G F | E3 | E2 E | G2 G | F E D | E3 |
`,
  lyrics: {
    en: [
      "We three kings of O- ri- ent are, bear- ing gifts we tra- verse a- far",
      "field and foun- tain, moor and moun- tain, fol- low- ing yon- der star",
    ],
  },
});

add({
  id: "o-christmas-tree",
  file: "o-christmas-tree.abc",
  titles: { en: "O Christmas Tree", de: "O Tannenbaum", cs: "Ó, jedličko" },
  composer: "Traditional German",
  meter: "3/4",
  unit: "1/4",
  tempo: 100,
  key: "F",
  defaultLyricLang: "en",
  music: `
C2 | F2 F2 | F2 G2 | A2 A2 | A2 G2 | A2 B2 | c4 | c2 A2 |
B2 B2 | B2 A2 | G2 G2 | F4 | C2 F2 | F2 F2 | G2 A2 | F4 |
`,
  lyrics: {
    en: [
      "O Christ- mas tree, O Christ- mas tree, thy leaves are so un- chang- ing",
      "O Christ- mas tree, O Christ- mas tree, thy leaves are so un- chang- ing",
    ],
    de: [
      "O Tan- nen- baum, o Tan- nen- baum, wie treu sind dei- ne Blät- ter",
      "O Tan- nen- baum, o Tan- nen- baum, wie treu sind dei- ne Blät- ter",
    ],
    cs: [
      "Ó jed- li- čko, ó jed- li- čko, jak věr- né tvé jsou list- í",
      "Ó jed- li- čko, ó jed- li- čko, jak věr- né tvé jsou list- í",
    ],
  },
});

add({
  id: "twelve-days",
  file: "twelve-days.abc",
  titles: { en: "The Twelve Days of Christmas" },
  composer: "Traditional English",
  meter: "4/4",
  unit: "1/4",
  tempo: 112,
  key: "F",
  defaultLyricLang: "en",
  music: `
C2 | F2 F2 | F2 E2 | D2 C2 | F4 | A2 A2 | G2 F2 | G4 |
c2 B2 | A2 G2 | F2 E2 | D2 C2 | F4 | F4 |
`,
  lyrics: {
    en: [
      "On the first day of Christ- mas my true love sent to me",
      "a par- tridge in a pear tree",
    ],
  },
});

add({
  id: "good-king-wenceslas",
  file: "good-king-wenceslas.abc",
  titles: { en: "Good King Wenceslas", cs: "Svatý Václave" },
  composer: "Traditional, melody from Piae Cantiones",
  meter: "4/4",
  unit: "1/4",
  tempo: 104,
  key: "G",
  defaultLyricLang: "en",
  music: `
G2 G2 | G2 A2 | G2 G2 | D4 | G2 G2 | G2 A2 | G4 | G4 |
B2 B2 | A2 G2 | A2 B2 | G4 | D2 E2 | D2 C2 | G,4 | G,4 |
`,
  lyrics: {
    en: [
      "Good King Wen- ces- las looked out, on the Feast of Ste- phen",
      "when the snow lay round a- bout, deep and crisp and e- ven",
    ],
    cs: [
      "Sva- tý Vá- cla- ve, vé- vo- do čes- ké ze- mě,",
      "kní- že náš, pros za nás Bo- ha, sva- té- ho Du- cha",
    ],
  },
});

add({
  id: "o-holy-night",
  file: "o-holy-night.abc",
  titles: { en: "O Holy Night", fr: "Cantique de Noël" },
  composer: "Adolphe Adam",
  meter: "4/4",
  unit: "1/8",
  tempo: 72,
  key: "C",
  defaultLyricLang: "en",
  music: `
G2 G2 G3 A | G2 E2 C4 | G2 G2 G3 A | G2 E2 C4 |
c2 c2 B3 A | G4 E4 | A2 A2 G3 F | E8 |
`,
  lyrics: {
    en: [
      "O ho- ly night, the stars are bright- ly shin- ing",
      "it is the night of the dear Sa- viour's birth",
    ],
    fr: [
      "Mi- nuit, chré- tiens, c'est l'heu- re so- len- nel- le",
      "où l'Hom- me Dieu des- cen- dit jus- qu'à nous",
    ],
  },
});

add({
  id: "holly-and-ivy",
  file: "holly-and-ivy.abc",
  titles: { en: "The Holly and the Ivy" },
  composer: "Traditional English",
  meter: "3/4",
  unit: "1/4",
  tempo: 100,
  key: "G",
  defaultLyricLang: "en",
  music: `
D2 | G2 G2 | A2 B2 | G2 G2 | E2 D2 | G2 A2 | B2 A2 | G4 |
D2 G2 | G2 A2 | B2 G2 | E2 D2 | G2 A2 | B2 A2 | G4 |
`,
  lyrics: {
    en: [
      "The hol- ly and the i- vy, when they are both full grown",
      "of all the trees that are in the wood, the hol- ly bears the crown",
    ],
  },
});

add({
  id: "ding-dong-merrily",
  file: "ding-dong-merrily.abc",
  titles: { en: "Ding Dong Merrily on High" },
  composer: "16th-century French melody",
  meter: "4/4",
  unit: "1/4",
  tempo: 116,
  key: "G",
  defaultLyricLang: "en",
  music: `
G2 A2 | B2 G2 | A2 B2 | c4 | B2 A2 | G2 A2 | G4 |
d2 d2 | c2 B2 | A2 G2 | A4 | G2 A2 | B2 G2 | G4 |
`,
  lyrics: {
    en: [
      "Ding dong mer- ri- ly on high, in heav'n the bells are ring- ing",
      "ding dong, ver- i- ly the sky is riv'n with an- gel sing- ing",
    ],
  },
});

add({
  id: "once-in-royal",
  file: "once-in-royal.abc",
  titles: { en: "Once in Royal David's City" },
  composer: "Henry Gauntlett",
  meter: "4/4",
  unit: "1/4",
  tempo: 92,
  key: "F",
  defaultLyricLang: "en",
  music: `
C2 | F2 F2 | F2 E2 | D2 C2 | F4 | A2 G2 | F2 E2 | D4 |
C2 F2 | F2 F2 | G2 A2 | G2 F2 | E2 D2 | C4 | F4 |
`,
  lyrics: {
    en: [
      "Once in roy- al Da- vid's ci- ty stood a low- ly cat- tle shed",
      "where a moth- er laid her ba- by in a man- ger for his bed",
    ],
  },
});

add({
  id: "go-tell-it",
  file: "go-tell-it.abc",
  titles: { en: "Go, Tell It on the Mountain" },
  composer: "African-American spiritual",
  meter: "4/4",
  unit: "1/4",
  tempo: 108,
  key: "G",
  defaultLyricLang: "en",
  music: `
D2 | G2 G2 | G2 A2 | B2 G2 | E2 D2 | G2 G2 | A2 B2 | G4 |
D2 D2 | G2 G2 | B2 B2 | A2 G2 | E2 D2 | G2 A2 | G4 |
`,
  lyrics: {
    en: [
      "Go tell it on the moun- tain, o- ver the hills and eve- ry- where",
      "go tell it on the moun- tain that Je- sus Christ is born",
    ],
  },
});

add({
  id: "up-on-the-housetop",
  file: "up-on-the-housetop.abc",
  titles: { en: "Up on the Housetop" },
  composer: "Benjamin Hanby",
  meter: "2/4",
  unit: "1/8",
  tempo: 116,
  key: "G",
  defaultLyricLang: "en",
  music: `
G2 G2 | G2 D2 | E2 E2 | D4 | G2 G2 | A2 A2 | G4 |
B2 B2 | A2 A2 | G2 G2 | D4 | G2 G2 | A2 F2 | G4 |
`,
  lyrics: {
    en: [
      "Up on the house- top re- in- deer pause, out jumps good old San- ta Claus",
      "down through the chim- ney with lots of toys, all for the lit- tle ones Christ- mas joys",
    ],
  },
});

// Czech carols
add({
  id: "narodil-se-kristus-pan",
  file: "narodil-se-kristus-pan.abc",
  titles: { cs: "Narodil se Kristus Pán" },
  composer: "Traditional Czech, Adam Michna",
  meter: "4/4",
  unit: "1/4",
  tempo: 100,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 | G2 G2 | A2 B2 | G2 G2 | D4 | G2 A2 | B2 c2 | B2 A2 | G4 |
D2 G2 | G2 A2 | B2 G2 | E2 D2 | G2 A2 | B2 A2 | G4 |
`,
  lyrics: {
    cs: [
      "Na- ro- dil se Kris- tus Pán, ve- sel- me se,",
      "z rů- že kví- tek vy- kvet nám, ra- duj- me se",
    ],
  },
});

add({
  id: "nesem-vam-noviny",
  file: "nesem-vam-noviny.abc",
  titles: { cs: "Nesem vám noviny" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 108,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 G2 | G2 A2 | B2 G2 | D4 | G2 A2 | B2 c2 | B4 |
A2 G2 | G2 F2 | E2 D2 | G4 | A2 B2 | A2 G2 | G4 |
`,
  lyrics: {
    cs: [
      "Ne- sem vám no- vi- ny, po- slou- chej- te,",
      "z bet- lém- ské kra- ji- ny, po- zor dej- te",
    ],
  },
});

add({
  id: "pujdem-spolu-do-betlema",
  file: "pujdem-spolu-do-betlema.abc",
  titles: { cs: "Půjdem spolu do Betléma" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 112,
  key: "F",
  defaultLyricLang: "cs",
  music: `
C2 F2 | F2 G2 | A2 F2 | C4 | F2 G2 | A2 B2 | A4 |
G2 F2 | F2 E2 | D2 C2 | F4 | G2 A2 | G2 F2 | F4 |
`,
  lyrics: {
    cs: [
      "Půj- dem spo- lu do Bet- lé- ma, du- jaj, du- jaj, du- jaj dá",
      "Je- žíš- ku, paná- čku, já tě bu- du ko- lé- bat",
    ],
  },
});

add({
  id: "stedry-vecer-nastal",
  file: "stedry-vecer-nastal.abc",
  titles: { cs: "Štědrý večer nastal" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 96,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 | G2 G2 | A2 B2 | G4 | D2 D2 | G2 A2 | B4 | G2 G2 |
A2 B2 | c2 B2 | A2 G2 | D4 | G2 A2 | B2 A2 | G4 |
`,
  lyrics: {
    cs: [
      "Štěd- rý ve- čer na- stal, ko- le- da, ko- le- da,",
      "pan- tá- ta šel ven, ko- le- da, ko- le- da",
    ],
  },
});

add({
  id: "vesele-vanocni-hody",
  file: "vesele-vanocni-hody.abc",
  titles: { cs: "Veselé vánoční hody" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 112,
  key: "C",
  defaultLyricLang: "cs",
  music: `
G2 c2 | c2 d2 | e2 c2 | G4 | c2 d2 | e2 f2 | e4 |
d2 c2 | c2 B2 | A2 G2 | c4 | d2 e2 | d2 c2 | c4 |
`,
  lyrics: {
    cs: [
      "Ve- se- lé vá- noč- ní ho- dy, zpí- vej- me, přá- te- lé,",
      "ko- le- dy o Bo- žím na- ro- ze- ní",
    ],
  },
});

add({
  id: "jak-jsi-krasne-nevinatko",
  file: "jak-jsi-krasne-nevinatko.abc",
  titles: { cs: "Jak jsi krásné, neviňátko" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 88,
  key: "F",
  defaultLyricLang: "cs",
  music: `
C2 | F2 F2 | G2 A2 | F4 | C2 C2 | F2 G2 | A4 | F2 F2 |
A2 A2 | G2 F2 | E2 D2 | C4 | F2 G2 | A2 G2 | F4 |
`,
  lyrics: {
    cs: [
      "Jak jsi krás- né, ne- vi- ňát- ko, v pro- střed jes- lí jes- li- ček",
      "před te- bou, pa- ne, kle- kám, a- bych tě po- lí- bil",
    ],
  },
});

add({
  id: "chtic-aby-spal",
  file: "chtic-aby-spal.abc",
  titles: { cs: "Chtíc, aby spal" },
  composer: "Adam Václav Michna z Otradovic",
  meter: "3/4",
  unit: "1/4",
  tempo: 80,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 | G2 G2 | A2 B2 | G4 | E2 E2 | D2 C2 | D4 | G2 G2 |
B2 B2 | A2 G2 | F2 E2 | D4 | G2 A2 | B2 A2 | G4 |
`,
  lyrics: {
    cs: [
      "Chtíc, a- by spal, tak zpí- va- la sy- ná- čko- vi",
      "Ma- ti- čka, jež pon- co- va- la v jes- li- čkách dě- ťá- tko",
    ],
  },
});

add({
  id: "slyste-slyste-pastuskove",
  file: "slyste-slyste-pastuskove.abc",
  titles: { cs: "Slyšte, slyšte, pastuškové" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 108,
  key: "D",
  defaultLyricLang: "cs",
  music: `
A,2 D2 | D2 E2 | F2 D2 | A,4 | D2 E2 | F2 G2 | F4 |
E2 D2 | D2 C2 | B,2 A,2 | D4 | E2 F2 | E2 D2 | D4 |
`,
  lyrics: {
    cs: [
      "Slyš- te, slyš- te, pas- tuš- ko- vé, ja- ké zpě- vy lí- bez- né",
      "an- dě- lé nám zvěs- tu- jí, že se Kris- tus na- ro- dil",
    ],
  },
});

add({
  id: "dej-buh-stesti",
  file: "dej-buh-stesti.abc",
  titles: { cs: "Dej Bůh štěstí" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 100,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 | G2 G2 | A2 B2 | G4 | D2 G2 | A2 B2 | A4 | G2 G2 |
B2 B2 | A2 G2 | E2 D2 | G4 | A2 B2 | A2 G2 | G4 |
`,
  lyrics: {
    cs: [
      "Dej Bůh štěs- tí to- mu do- mu, my zpí- vá- me vám",
      "ko- le- du, ko- le- du, Štěd- ré- ho ve- če- ra",
    ],
  },
});

add({
  id: "pasli-ovce-valasi",
  file: "pasli-ovce-valasi.abc",
  titles: { cs: "Pásli ovce Valaši" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 116,
  key: "G",
  defaultLyricLang: "cs",
  music: `
G2 G2 | A2 B2 | G2 G2 | D4 | G2 A2 | B2 c2 | B4 |
A2 G2 | G2 F2 | E2 D2 | G4 | B2 A2 | G2 F2 | G4 |
`,
  lyrics: {
    cs: [
      "Pás- li ov- ce Va- la- ši při Bet- lém- ském sa- la- ši",
      "haj- dom haj- dom tyd- li- dom, při Bet- lém- ském sa- la- ši",
    ],
  },
});

add({
  id: "purpura",
  file: "adeste-fideles.abc",
  aliasOf: "adeste-fideles",
  titles: { cs: "Pojďme všichni spolu (Adeste fideles)", en: "O Come, All Ye Faithful", la: "Adeste Fideles" },
  defaultLyricLang: "cs",
});

add({
  id: "den-preslavny",
  file: "den-preslavny.abc",
  titles: { cs: "Den přeslavný jest k nám přišel" },
  composer: "Traditional Czech",
  meter: "4/4",
  unit: "1/4",
  tempo: 96,
  key: "F",
  defaultLyricLang: "cs",
  music: `
C2 | F2 F2 | G2 A2 | F2 F2 | C4 | F2 G2 | A2 B2 | A2 G2 | F4 |
C2 F2 | F2 G2 | A2 F2 | D2 C2 | F2 G2 | A2 G2 | F4 |
`,
  lyrics: {
    cs: [
      "Den pře- slav- ný jest k nám při- šel, v němž má bý- ti kaž- dý ve- sel",
      "ra- duj- me se, ve- sel- me se, Kris- tus Pán se na- ro- dil",
    ],
  },
});

add({
  id: "co-to-znamena",
  file: "co-to-znamena.abc",
  titles: { cs: "Co to znamená" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 108,
  key: "C",
  defaultLyricLang: "cs",
  music: `
G2 c2 | c2 d2 | e2 c2 | G4 | c2 d2 | e2 f2 | e4 |
d2 c2 | B2 A2 | G4 | c2 d2 | c2 B2 | c4 |
`,
  lyrics: {
    cs: [
      "Co to zna- me- ná, co se to dě- je,",
      "v Bet- lé- mě se zpí- vá, an- dě- lé se smě- jí",
    ],
  },
});

add({
  id: "byla-cesta",
  file: "byla-cesta.abc",
  titles: { cs: "Byla cesta, byla ušlapaná" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 112,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 G2 | G2 A2 | B2 G2 | D4 | G2 A2 | B2 c2 | B4 |
A2 B2 | A2 G2 | E2 D2 | G4 | A2 G2 | F2 E2 | D4 |
`,
  lyrics: {
    cs: [
      "By- la ces- ta, by- la uš- la- pa- ná,",
      "kdo ju uš- la- pal, Ma- řka for- ma- no- vá",
    ],
  },
});

add({
  id: "sem-sem-pastyrove",
  file: "sem-sem-pastyrove.abc",
  titles: { cs: "Sem, sem, pastýřové" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 100,
  key: "F",
  defaultLyricLang: "cs",
  music: `
C2 | F2 F2 | G2 A2 | F4 | C2 F2 | G2 A2 | G4 | F2 F2 |
A2 A2 | G2 F2 | E2 D2 | C4 | F2 G2 | A2 G2 | F4 |
`,
  lyrics: {
    cs: [
      "Sem, sem, pas- tý- řo- vé, poď- te sem,",
      "poď- te k jes- li- čkám, k Je- žíš- ko- vi",
    ],
  },
});

add({
  id: "vzhuru-bratri-mili",
  file: "vzhuru-bratri-mili.abc",
  titles: { cs: "Vzhůru, bratři milí" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 112,
  key: "D",
  defaultLyricLang: "cs",
  music: `
A,2 D2 | D2 E2 | F2 D2 | A,4 | D2 E2 | F2 G2 | F4 |
E2 F2 | E2 D2 | B,2 A,2 | D4 | E2 F2 | E2 D2 | D4 |
`,
  lyrics: {
    cs: [
      "Vzhů- ru, bra- tři mi- lí, vzhů- ru k Bet- lé- mu,",
      "poď- me k Je- žíš- ko- vi, k Spa- si- te- li své- mu",
    ],
  },
});

add({
  id: "zvestujem-vam-radost",
  file: "zvestujem-vam-radost.abc",
  titles: { cs: "Zvěstujem vám radost" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 100,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 | G2 G2 | A2 B2 | G4 | D2 D2 | G2 A2 | B4 | G2 G2 |
B2 c2 | B2 A2 | G2 F2 | E2 D2 | G2 A2 | B2 A2 | G4 |
`,
  lyrics: {
    cs: [
      "Zvěs- tu- jem vám ra- dost pře- ve- li- kou,",
      "na- ro- dil se Kris- tus Pán v měs- tě Bet- lé- mě",
    ],
  },
});

add({
  id: "my-tri-kralove",
  file: "my-tri-kralove.abc",
  titles: { cs: "My tři králové" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 100,
  key: "Emin",
  defaultLyricLang: "cs",
  music: `
E2 | E2 E2 | G2 G2 | F2 E2 | D4 | E2 E2 | G2 G2 | F2 E2 | D4 |
B2 B2 | A2 G2 | F4 | E2 E2 | G2 G2 | F2 E2 | E4 |
`,
  lyrics: {
    cs: [
      "My tři krá- lo- vé j- de- me k vám, štěs- tí, zdra- ví vin- šu- jem vám",
      "štěs- tí, zdra- ví, dlou- há lé- ta, my tři krá- lo- vé j- de- me k vám",
    ],
  },
});

add({
  id: "pochvalen-bud",
  file: "pochvalen-bud.abc",
  titles: { cs: "Pochválen buď Ježíš Kristus" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 96,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 | G2 G2 | A2 B2 | G4 | D2 G2 | A2 B2 | A4 | G2 G2 |
B2 B2 | A2 G2 | E2 D2 | G4 | A2 B2 | A2 G2 | G4 |
`,
  lyrics: {
    cs: [
      "Po- chvá- len buď Je- žíš Kris- tus, až na vě- ky vě- ků, a- men",
      "po- chvá- len buď Je- žíš Kris- tus, náš mi- lý Spa- si- tel",
    ],
  },
});

add({
  id: "v-jeslich-dite-spinka",
  file: "v-jeslich-dite-spinka.abc",
  titles: { cs: "V jeslích dítě spinká" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 84,
  key: "F",
  defaultLyricLang: "cs",
  music: `
C2 | F2 F2 | G2 A2 | F4 | C2 C2 | F2 G2 | A4 | F2 F2 |
A2 G2 | F2 E2 | D2 C2 | F4 | G2 A2 | G2 F2 | F4 |
`,
  lyrics: {
    cs: [
      "V jes- lích dí- tě spin- ká, Ma- ti- čka ho hý- čká,",
      "spi, Je- žíš- ku, spi, za- vři o- čič- ka",
    ],
  },
});

add({
  id: "ja-bych-rad-k-betlemu",
  file: "ja-bych-rad-k-betlemu.abc",
  titles: { cs: "Já bych rád k Betlému" },
  composer: "Traditional Czech",
  meter: "2/4",
  unit: "1/8",
  tempo: 112,
  key: "C",
  defaultLyricLang: "cs",
  music: `
G2 c2 | c2 d2 | e2 c2 | G4 | c2 d2 | e2 f2 | e4 |
d2 e2 | d2 c2 | A2 G2 | c4 | d2 c2 | B2 A2 | G4 |
`,
  lyrics: {
    cs: [
      "Já bych rád k Bet- lé- mu, k Je- žíš- ko- vi ma- lé- mu,",
      "já bych rád k Bet- lé- mu šel",
    ],
  },
});

add({
  id: "hajej-nynej",
  file: "hajej-nynej.abc",
  titles: { cs: "Hajej, nynej, Ježíšku" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 76,
  key: "F",
  defaultLyricLang: "cs",
  music: `
C2 | F2 F2 | G2 A2 | F4 | C2 F2 | E2 D2 | C4 | F2 F2 |
A2 A2 | G2 F2 | E2 D2 | C4 | F2 G2 | A2 G2 | F4 |
`,
  lyrics: {
    cs: [
      "Ha- jej, ny- nej, Je- žíš- ku, ha- jej, ny- nej, ma- li- čký,",
      "spi, dě- ťá- tko, spi, za- vři o- čič- ka",
    ],
  },
});

add({
  id: "stesti-zdravi",
  file: "stesti-zdravi.abc",
  titles: { cs: "Štěstí, zdraví, pokoj svatý" },
  composer: "Traditional Czech",
  meter: "3/4",
  unit: "1/4",
  tempo: 100,
  key: "G",
  defaultLyricLang: "cs",
  music: `
D2 | G2 G2 | A2 B2 | G4 | D2 D2 | G2 A2 | B4 | G2 G2 |
B2 A2 | G2 F2 | E2 D2 | G4 | A2 B2 | A2 G2 | G4 |
`,
  lyrics: {
    cs: [
      "Štěs- tí, zdra- ví, po- koj sva- tý vin- šu- je- me vám,",
      "nej- prv pá- nu hos- po- dá- ři, pak va- šim dít- kám",
    ],
  },
});

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(sampleDir, { recursive: true });

const written = new Set();
const catalogSongs = [];

for (const song of songs) {
  if (!song.aliasOf) {
    const text = abc(song);
    fs.writeFileSync(path.join(outDir, song.file), text);
    written.add(song.file);
  }
  const lyricLangs = song.lyrics
    ? Object.keys(song.lyrics)
    : Object.keys(songs.find((s) => s.id === song.aliasOf).lyrics);
  const source = song.aliasOf ? songs.find((s) => s.id === song.aliasOf) : song;
  catalogSongs.push({
    id: song.id,
    title: Object.values(song.titles)[0],
    titles: song.titles,
    file: song.file,
    defaultLyricLang: song.defaultLyricLang,
    lyricLangs,
    soundingKey: source.key,
    bpm: source.tempo,
    list: "vanoce",
  });
}

const catalog = {
  lists: [
    {
      id: "vanoce",
      title: "Vánoce",
      songs: catalogSongs,
    },
  ],
};
fs.writeFileSync(path.join(outDir, "catalog.json"), JSON.stringify(catalog, null, 2) + "\n");

const sample = `X:1
T:Tichá noc
T:Silent Night
C:Franz Xaver Gruber
M:3/4
L:1/8
Q:1/4=80
K:D
%%score 1
%%clarinet written
%%lyric-lang cs
%%lyric-lang en
%%lyric-lang de
V:1
A2 B A F2 | A2 B A F2 | e4 e2 | c6 | d4 d2 | A6 |
B4 B2 | d2 c B2 | A2 B A F2 | B4 B2 | d2 c B2 | A2 B A F2 |
e4 e2 | g2 e c2 | d6 | f6 | d2 A F2 | A2 G E2 | D6 | D6 |
%%lyric-lang cs
w: Ti- chá noc, sva- tá noc, ja- ká to zář, ja- ký jas
w: vů- kol nás dří- má svět, v Bet- lé- mě dít- ko spí
w: spi, ne- bes- ký pa- ne náš, spi, ne- bes- ký pa- ne náš
%%lyric-lang en
w: Si- lent night, ho- ly night, all is calm, all is bright
w: round yon vir- gin moth- er and child, ho- ly in- fant so ten- der and mild
w: sleep in heav- en- ly peace, sleep in heav- en- ly peace
%%lyric-lang de
w: Stil- le Nacht, hei- li- ge Nacht, al- les schläft, ein- sam wacht
w: nur das trau- te hoch- hei- li- ge Paar, hol- der Kna- be im lock- i- gen Haar
w: schlaf in himm- li- scher Ruh, schlaf in himm- li- scher Ruh
`;
fs.writeFileSync(path.join(sampleDir, "ticha-noc-b-clarinet.abc"), sample);

console.log(`Wrote ${written.size} ABC files and ${catalogSongs.length} catalog entries`);

// Apply the reviewed MIDI editions last, including the catalog badges.
execFileSync("python3", ["-B", path.join(root, "scripts/build-midi-library.py")], { stdio: "inherit" });
