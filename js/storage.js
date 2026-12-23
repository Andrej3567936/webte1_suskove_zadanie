// Pre každú kategóriu si pamätáme id úloh, ktoré už hráč hral,
// napr. kľúč "played_roman" má hodnotu '["roman-1","roman-2"]'.
// localStorage prežije aj zatvorenie prehliadača a vypnutie počítača (sessionStorage nie).
// Keď si hráč vymaže dáta prehliadača, zoznam sa stratí a úlohy idú odznova.

function loadPlayed(category) {
    const text = localStorage.getItem("played_" + category);
    // pri prvom spustení kľúč neexistuje a getItem vráti null, vtedy začneme prázdnym poľom
    return text ? JSON.parse(text) : [];
}

function savePlayed(category, ids) {
    // localStorage ukladá len text, preto pole premeníme cez stringify (a späť cez parse)
    localStorage.setItem("played_" + category, JSON.stringify(ids));
}
