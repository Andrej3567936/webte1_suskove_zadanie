// Načítanie úloh, výber kategórie a tlačidlá
//
// Priebeh: loadPuzzles() stiahne úlohy a vytvorí kategórie -> klik na kategóriu -> nextPuzzle()
// -> pickPuzzle() vyberie úlohu -> startPuzzle() z game.js ju nakreslí.

const message = document.getElementById("message");
const winner = document.getElementById("winner");
const categoryButtons = document.getElementById("categories");

// Hlášky postavičky na úvodnej obrazovke
const LINES = [
    "Ideš si precvičiť myseľ, fešák?",
    "Medzi nami to nejako iskrí. Cítiš to?",
    "Pozor na mňa, som ľahko zápalná.",
    "Múdri chalani sú moja slabosť. Ukáž, čo vieš.",
    "Jeden správny ťah a zahorím."
];

let puzzles = [];
let currentCategory = null;

// Náhodná hláška pri každom načítaní stránky. Poslednú si pamätáme v localStorage
// a z výberu ju vynecháme, aby sa po obnovení vždy zmenila.
function showRandomLine() {
    const others = LINES.filter(function (line) {
        return line !== localStorage.getItem("last_line");
    });
    const line = others[Math.floor(Math.random() * others.length)];
    localStorage.setItem("last_line", line);
    document.getElementById("bubble").textContent = line;
}

// success = false je predvolená hodnota, použije sa, keď druhý argument nezadáme
function showMessage(text, success = false) {
    message.textContent = text;
    // toggle s druhým argumentom: true triedu pridá, false odoberie
    message.classList.toggle("success", success);
    winner.classList.toggle("d-none", !success);
}

// Všetky úlohy, riešenia, nápovedy aj kategórie sú v data/puzzles.json. Nová úloha = nový objekt
// s vlastným id v poli "puzzles", v kóde sa nemení nič.
// fetch nefunguje po dvojkliku na index.html (file://), treba server, napr. Live Server.
async function loadPuzzles() {
    try {
        const response = await fetch("data/puzzles.json");
        // fetch pri 404 nevyhodí chybu (tá príde len pri výpadku siete), stav kontrolujeme sami
        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }
        const data = await response.json();

        // Textové zápisy hneď premeníme na súradnice zápaliek.
        // ...item skopíruje všetky vlastnosti úlohy, start a solutions potom prepíšeme.
        puzzles = data.puzzles.map(function (item) {
            return {
                ...item,
                start: toMatches(item.start),
                solutions: item.solutions.map(toMatches)
            };
        });
        data.categories.forEach(addCategoryButton);
    } catch (error) {
        showMessage("Úlohy sa nepodarilo načítať (" + error.message + ").");
    }
}

function addCategoryButton(category) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category";

    const icon = document.createElement("span");
    icon.className = "category-icon";
    icon.textContent = category.icon; // textContent vloží len text, nikdy nie HTML
    button.append(icon, category.name);

    button.addEventListener("click", function () {
        // ?. nespadne, keď ešte žiadna kategória nie je vybratá
        categoryButtons.querySelector(".active")?.classList.remove("active");
        button.classList.add("active");
        currentCategory = category.id;
        nextPuzzle();
    });
    categoryButtons.append(button);
}

// Náhodná úloha z kategórie, ktorú hráč ešte nehral. Keď odohral všetky, začína sa odznova.
function pickPuzzle(category) {
    const all = puzzles.filter(function (item) {
        return item.category === category;
    });
    let played = loadPlayed(category);
    let remaining = all.filter(function (item) {
        return !played.includes(item.id);
    });

    if (remaining.length === 0) { // všetky odohrané, začneme nové kolo
        const last = played.at(-1); // posledný prvok, aby tá istá úloha neprišla dvakrát po sebe
        remaining = all.filter(function (item) {
            return item.id !== last;
        });
        played = [];
    }

    // Math.random() je od 0 do 1 (bez 1), po vynásobení a zaokrúhlení nadol dá platný index
    const picked = remaining[Math.floor(Math.random() * remaining.length)];
    // Úloha sa zapíše už pri zobrazení, nie po vyriešení. Podľa zadania totiž pri prerušení
    // na 3. úlohe z 5 zostávajú 2, takže aj tá rozohraná sa počíta ako odohraná.
    savePlayed(category, [...played, picked.id]);
    return picked;
}

function nextPuzzle() {
    const picked = pickPuzzle(currentCategory);
    document.body.classList.add("playing"); // CSS podľa tejto triedy zmenší úvod
    document.getElementById("game").classList.remove("d-none");
    document.getElementById("task").textContent = picked.task;
    showMessage("Veľa šťastia!");
    startPuzzle(picked);
}

document.getElementById("btn-hint").addEventListener("click", function () {
    showMessage("Nápoveda: " + puzzle.hint);
});

document.getElementById("btn-solution").addEventListener("click", function () {
    showSolution();
    showMessage("Toto je jedno zo správnych riešení.");
});

document.getElementById("btn-reset").addEventListener("click", function () {
    resetPuzzle();
    showMessage("Úloha je v pôvodnom stave.");
});

document.getElementById("btn-next").addEventListener("click", nextPuzzle);

board.addEventListener("solved", function () {
    showMessage("Správne, úloha je vyriešená!", true);
});

showRandomLine();
loadPuzzles();
