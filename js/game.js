// Hracia plocha: kreslenie zápaliek, ťahanie, otáčanie, kontrola riešenia
//
// Zápalka je objekt { x, y, angle, element }: stred, uhol a jej SVG prvok na stránke.
// Pravda je vždy v objekte, obrázok sa podľa neho len prekreslí (drawMatch).
// Riešenie preto kontrolujeme z čísel a nemusíme nič zisťovať z obrázka.

const SVG_NS = "http://www.w3.org/2000/svg";
const SNAP_DISTANCE = 35;  // z akej diaľky sa zápalka prichytí na miesto
const ROTATE_STEP = 30;    // o koľko stupňov otočí jedno ťuknutie
const TAP_TOLERANCE = 5;   // pohyb do 5 px je ešte ťuknutie, nie ťahanie

const board = document.getElementById("board");

let puzzle = null;    // práve hraná úloha
let matches = [];     // zápalky na ploche: { x, y, angle, element }
let places = [];      // miesta, na ktoré sa zápalka prichytí
let locked = false;   // po vyriešení sa už nedá hýbať
let drag = null;      // údaje o práve prebiehajúcom ťahaní

// ===== KRESLENIE =====

// SVG prvky patria do iného menného priestoru než HTML. createElement("rect") by vytvoril
// neznámy HTML prvok a nič by sa nezobrazilo, preto createElementNS.
function createSvg(name, attributes) {
    const element = document.createElementNS(SVG_NS, name);
    for (const key in attributes) {
        element.setAttribute(key, attributes[key]);
    }
    return element;
}

// Zápalka je skupina <g>: neviditeľná plocha na chytenie, drievko a zaoblená hlavička.
// Kreslí sa okolo bodu 0,0 a na miesto ju posunie až transform v drawMatch.
function createMatch(position) {
    const element = createSvg("g", { class: "match" });
    element.append(
        createSvg("rect", { class: "match-touch", x: -50, y: -18, width: 100, height: 36 }),
        createSvg("rect", { class: "match-stick", x: -44, y: -4, width: 90, height: 8, rx: 2 }),
        createSvg("ellipse", { class: "match-head", cx: -40, cy: 0, rx: 9, ry: 7 })
    );

    const match = { x: position.x, y: position.y, angle: position.angle, element: element };
    // funkcia si pamätá svoju premennú match (closure), preto vie, ktorú zápalku sme chytili
    element.addEventListener("pointerdown", function (event) {
        startDrag(event, match);
    });

    drawMatch(match);
    board.append(element);
    return match;
}

// Najprv posun, potom otočenie okolo vlastného stredu. V opačnom poradí by zápalka
// obiehala okolo začiatku súradníc.
function drawMatch(match) {
    match.element.style.transform =
        "translate(" + match.x + "px, " + match.y + "px) rotate(" + match.angle + "deg)";
}

// viewBox je vnútorný súradnicový systém SVG: zápalka má vždy dĺžku 100 jednotiek a prehliadač
// celý výrez roztiahne na šírku stránky. Tak je vyriešená responzivita grafiky.
// Výrez počítame podľa krajných miest úlohy, okolo necháme voľné miesto.
function setViewBox() {
    const xs = places.map(function (place) { return place.x; });
    const ys = places.map(function (place) { return place.y; });
    // ... rozloží pole na samostatné argumenty, Math.min pole nevie spracovať
    const left = Math.min(...xs) - 80;
    const top = Math.min(...ys) - 120;
    const width = Math.max(...xs) + 80 - left;
    const height = Math.max(...ys) + 120 - top;
    board.setAttribute("viewBox", [left, top, width, height].join(" "));
}

// ===== STAV ÚLOHY =====

function startPuzzle(newPuzzle) {
    puzzle = newPuzzle;
    places = [puzzle.start, ...puzzle.solutions].flat(); // flat spojí polia zápaliek do jedného
    setViewBox();
    resetPuzzle();
}

function resetPuzzle() {
    locked = false;
    drag = null;
    board.replaceChildren(); // bez argumentov plochu vyprázdni

    if (puzzle.coin) {
        board.append(createSvg("circle", { class: "coin", cx: puzzle.coin[0], cy: puzzle.coin[1], r: 18 }));
    }
    // createMatch robí nové objekty, takže puzzle.start ostane nezmenený a reset vždy funguje
    matches = puzzle.start.map(createMatch);
}

// Uhol porovnávame modulo 180: zápalka otočená hlavičkou naopak leží na tom istom mieste
function sameAngle(a, b) {
    return a.angle % 180 === b.angle % 180;
}

function samePlace(a, b) {
    return a.x === b.x && a.y === b.y && sameAngle(a, b);
}

// some = platí aspoň pre jeden prvok, every = platí pre všetky.
// Vyriešené: aspoň pri jednom riešení leží na každom jeho mieste nejaká zápalka.
// Začiatok aj riešenie majú rovnaký počet zápaliek, takže žiadna nemôže zostať navyše.
// Počet ťahov nestrážime, hráč môže skúšať. Uznáme len riešenia zapísané v JSON
// a tie sa dajú dosiahnuť počtom presunov zo zadania.
function isSolved() {
    return puzzle.solutions.some(function (solution) {
        return solution.every(function (place) {
            return matches.some(function (match) {
                return samePlace(match, place);
            });
        });
    });
}

// Zápalky, ktoré už ležia správne, ostanú. Ostatné presunieme na zvyšné voľné miesta.
function showSolution() {
    const solution = puzzle.solutions[0];

    const freePlaces = solution.filter(function (place) {
        return !matches.some(function (match) { return samePlace(match, place); });
    });
    const wrongMatches = matches.filter(function (match) {
        return !solution.some(function (place) { return samePlace(match, place); });
    });

    wrongMatches.forEach(function (match, index) {
        Object.assign(match, freePlaces[index]); // prepíše x, y a angle
        drawMatch(match);
    });
    locked = true;
}

// ===== ŤAHANIE A OTÁČANIE =====

// Používame Pointer Events, nie HTML5 Drag and Drop (draggable, dragstart): to je určené pre HTML
// prvky, nie pre časti SVG, a na dotyku nefunguje spoľahlivo. Pointer Events majú jeden kód
// pre myš, prst aj pero. Priebeh: pointerdown (chytím) -> pointermove (ťahám) -> pointerup (pustím).

// Myš dáva pixely obrazovky, zápalky majú súradnice SVG. getScreenCTM() je matica SVG -> obrazovka,
// inverse() ju obráti na obrazovka -> SVG. Funguje to preto pri každej veľkosti okna.
function toBoardPoint(event) {
    const point = new DOMPoint(event.clientX, event.clientY);
    return point.matrixTransform(board.getScreenCTM().inverse());
}

function startDrag(event, match) {
    if (locked || drag) { // drag: druhý prst počas ťahania ignorujeme
        return;
    }
    const point = toBoardPoint(event);
    drag = {
        match: match,
        pointerId: event.pointerId, // každý prst má svoje id
        offsetX: match.x - point.x, // kde presne sme zápalku chytili, aby neposkočila stredom pod prst
        offsetY: match.y - point.y,
        startX: event.clientX,
        startY: event.clientY,
        moved: false
    };
    // Navrchu je prvok, ktorý je v SVG posledný. append existujúci prvok presunie, neskopíruje.
    board.append(match.element);
    match.element.classList.add("dragging");
    board.setPointerCapture(event.pointerId); // udalosti dostaneme, aj keď prst opustí plochu
}

board.addEventListener("pointermove", function (event) {
    if (!drag || event.pointerId !== drag.pointerId) {
        return;
    }
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > TAP_TOLERANCE) {
        drag.moved = true;
    }
    if (drag.moved) {
        const point = toBoardPoint(event);
        const area = board.viewBox.baseVal;
        // Math.min a Math.max udržia stred zápalky vo vnútri plochy
        drag.match.x = Math.min(Math.max(point.x + drag.offsetX, area.x), area.x + area.width);
        drag.match.y = Math.min(Math.max(point.y + drag.offsetY, area.y), area.y + area.height);
        drawMatch(drag.match);
    }
});

function endDrag(event) {
    if (!drag || event.pointerId !== drag.pointerId) {
        return;
    }
    const match = drag.match;
    if (!drag.moved && event.type === "pointerup") { // prst sa nepohol = ťuknutie
        match.angle += ROTATE_STEP;
    }
    match.element.classList.remove("dragging");
    drag = null;

    snap(match);
    drawMatch(match);

    if (isSolved()) {
        locked = true;
        // Vlastná udalosť: plocha len oznámi výhru, správu ukáže app.js
        board.dispatchEvent(new Event("solved"));
    }
}

board.addEventListener("pointerup", endDrag);
board.addEventListener("pointercancel", endDrag); // napr. keď systém ťahanie preruší

// Prichytí zápalku na najbližšie voľné miesto s rovnakým uhlom, ak je dosť blízko.
// Zle otočená sa neprichytí, preto ju hráč musí najprv otočiť.
// Vďaka prichyteniu sedia súradnice presne a samePlace ich môže porovnať cez ===.
function snap(match) {
    let nearest = null;
    let nearestDistance = SNAP_DISTANCE;

    for (const place of places) {
        const distance = Math.hypot(place.x - match.x, place.y - match.y); // Pytagorova veta
        const occupied = matches.some(function (other) {
            return other !== match && samePlace(other, place);
        });
        if (distance < nearestDistance && sameAngle(match, place) && !occupied) {
            nearest = place;
            nearestDistance = distance;
        }
    }

    if (nearest) {
        match.x = nearest.x;
        match.y = nearest.y;
    }
}
