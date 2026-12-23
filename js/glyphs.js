// Z akých zápaliek sa skladá ktorý znak.
// Jedna zápalka = [x, y, uhol]: posun jej stredu od stredu znaku a otočenie v stupňoch
// (0 = vodorovná, 90 = zvislá). Zápalka má dĺžku 100, y rastie smerom dole.

// Segmenty číslice ako na digitálnych hodinách, každá číslica je len ich výber
const TOP = [0, -100, 0];
const TOP_LEFT = [-50, -50, 90];
const TOP_RIGHT = [50, -50, 90];
const MIDDLE = [0, 0, 0];
const BOTTOM_LEFT = [-50, 50, 90];
const BOTTOM_RIGHT = [50, 50, 90];
const BOTTOM = [0, 100, 0];

const GLYPHS = {
    "0": { width: 140, matches: [TOP, TOP_LEFT, TOP_RIGHT, BOTTOM_LEFT, BOTTOM_RIGHT, BOTTOM] },
    "1": { width: 140, matches: [TOP_RIGHT, BOTTOM_RIGHT] },
    "2": { width: 140, matches: [TOP, TOP_RIGHT, MIDDLE, BOTTOM_LEFT, BOTTOM] },
    "3": { width: 140, matches: [TOP, TOP_RIGHT, MIDDLE, BOTTOM_RIGHT, BOTTOM] },
    "4": { width: 140, matches: [TOP_LEFT, TOP_RIGHT, MIDDLE, BOTTOM_RIGHT] },
    "5": { width: 140, matches: [TOP, TOP_LEFT, MIDDLE, BOTTOM_RIGHT, BOTTOM] },
    "6": { width: 140, matches: [TOP, TOP_LEFT, MIDDLE, BOTTOM_LEFT, BOTTOM_RIGHT, BOTTOM] },
    "7": { width: 140, matches: [TOP, TOP_RIGHT, BOTTOM_RIGHT] },
    "8": { width: 140, matches: [TOP, TOP_LEFT, TOP_RIGHT, MIDDLE, BOTTOM_LEFT, BOTTOM_RIGHT, BOTTOM] },
    "9": { width: 140, matches: [TOP, TOP_LEFT, TOP_RIGHT, MIDDLE, BOTTOM_RIGHT, BOTTOM] },

    "+": { width: 140, matches: [[0, 0, 0], [0, 0, 90]] }, // dve zápalky cez seba: rovnaký stred, iný uhol
    "-": { width: 140, matches: [[0, 0, 0]] },
    "=": { width: 140, matches: [[0, -20, 0], [0, 20, 0]] },

    "I": { width: 50, matches: [[0, 0, 90]] },
    "V": { width: 120, matches: [[-25, 0, 60], [25, 0, 120]] },
    "X": { width: 90, matches: [[0, 0, 60], [0, 0, 120]] },
    " ": { width: 50, matches: [] } // voľné miesto široké ako I
};

// Zápis z JSON premení na pole zápaliek { x, y, angle }.
//
// Rovnica je v JSON obyčajný text ("6-4=9"), poskladá sa zo znakov v GLYPHS.
// Logická úloha má rovno súradnice ([[0, 0, 90], ...]), lebo jej tvar nie je zo znakov.
//
// Medzera je voľné miesto pre jedno I. Začiatok a riešenie musia mať znaky zarovnané na
// rovnakých miestach, preto sa " VI+I=V " rieši ako "IV +I=V " (I sa presunulo dopredu).
function toMatches(source) {
    if (Array.isArray(source)) {
        // ([x, y, angle]) je destructuring: trojicu z poľa rovno rozdelí do troch premenných
        return source.map(function ([x, y, angle]) {
            return { x: x, y: y, angle: angle };
        });
    }

    const result = [];
    let left = 0; // kde začína aktuálny znak

    for (const char of source) {
        const glyph = GLYPHS[char];
        const center = left + glyph.width / 2;

        for (const [x, y, angle] of glyph.matches) {
            result.push({ x: center + x, y: y, angle: angle });
        }
        left += glyph.width; // ďalší znak začne tam, kde tento skončil
    }
    return result;
}
