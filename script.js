const WORD_LENGTH = 7;
const MAX_GUESSES = 10;

let wordList = [];
let secretWord = "";
let currentRow = 0;
let currentTile = 0;
let isGameOver = false;
let boardState = [];

const startBtn = document.getElementById("start-btn");
const gameArea = document.getElementById("game-area");
const board = document.getElementById("board");
const message = document.getElementById("message");
const keyboard = document.getElementById("keyboard");

const keyboardLayout = [
    ["ENTER", "BACKSPACE"],
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "Å"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ö", "Ä"],
    ["Z", "X", "C", "V", "B", "N", "M"]
];

startBtn.disabled = true;
startBtn.textContent = "Laddar ordlista...";

fetch("ordlista.txt")
    .then(response => {
        if (!response.ok) {
            throw new Error("Kunde inte hitta ordlista.txt");
        }
        return response.text();
    })
    .then(text => {
        const regex = new RegExp(`^[A-ZÅÄÖ]{${WORD_LENGTH}}$`);
        wordList = text
            .split(/\r?\n/)
            .map(line => line.split("/")[0].trim().toUpperCase())
            .filter(word => regex.test(word));

        if (wordList.length === 0) {
            message.textContent = `Inga ${WORD_LENGTH}-bokstavsord hittades i ordlistan!`;
            return;
        }

        startBtn.disabled = false;
        startBtn.textContent = "Starta nytt spel";
    })
    .catch(error => {
        message.textContent = "Kunde inte ladda ordlistan! Kontrollera att ordlista.txt finns.";
        console.error(error);
    });

startBtn.addEventListener("click", initGame);

function initGame() {
    secretWord = wordList[Math.floor(Math.random() * wordList.length)];
    currentRow = 0;
    currentTile = 0;
    isGameOver = false;
    message.textContent = "";
    board.innerHTML = "";
    keyboard.innerHTML = "";

    boardState = Array(MAX_GUESSES).fill().map(() => Array(WORD_LENGTH).fill(""));

    // Rita ut spelplanen (10 rader x 7 kolumner)
    for (let r = 0; r < MAX_GUESSES; r++) {
        const rowDiv = document.createElement("div");
        rowDiv.classList.add("row");
        for (let c = 0; c < WORD_LENGTH; c++) {
            const tile = document.createElement("div");
            tile.classList.add("tile");
            tile.id = `tile-${r}-${c}`;
            rowDiv.appendChild(tile);
        }
        board.appendChild(rowDiv);
    }

    // Rita ut skärmtangentbordet
    keyboardLayout.forEach(row => {
        const rowDiv = document.createElement("div");
        rowDiv.classList.add("keyboard-row");

        row.forEach(keyVal => {
            const keyBtn = document.createElement("button");
            keyBtn.classList.add("key");
            keyBtn.dataset.key = keyVal;

            if (keyVal === "ENTER" || keyVal === "BACKSPACE") {
                keyBtn.classList.add("wide");
                keyBtn.textContent = keyVal === "BACKSPACE" ? "⌫" : "ENTER";
            } else {
                keyBtn.textContent = keyVal;
            }

            keyBtn.addEventListener("click", () => handleInput(keyVal));
            rowDiv.appendChild(keyBtn);
        });

        keyboard.appendChild(rowDiv);
    });

    gameArea.classList.remove("hidden");
    startBtn.textContent = "Starta om";
    startBtn.blur();
}

function handleInput(key) {
    if (isGameOver || gameArea.classList.contains("hidden")) return;

    if (key === "BACKSPACE") {
        deleteLetter();
    } else if (key === "ENTER") {
        checkGuess();
    } else if (/^[A-ZÅÄÖ]$/.test(key)) {
        addLetter(key);
    }
}

document.addEventListener("keydown", (e) => {
    handleInput(e.key.toUpperCase());
});

function addLetter(letter) {
    if (currentTile < WORD_LENGTH && currentRow < MAX_GUESSES) {
        const tile = document.getElementById(`tile-${currentRow}-${currentTile}`);
        tile.textContent = letter;
        boardState[currentRow][currentTile] = letter;
        currentTile++;
    }
}

function deleteLetter() {
    if (currentTile > 0) {
        currentTile--;
        const tile = document.getElementById(`tile-${currentRow}-${currentTile}`);
        tile.textContent = "";
        boardState[currentRow][currentTile] = "";
    }
}

function checkGuess() {
    if (currentTile < WORD_LENGTH) {
        showMessage(`Ordet måste ha ${WORD_LENGTH} bokstäver!`);
        return;
    }

    const guess = boardState[currentRow].join("");

    if (!wordList.includes(guess)) {
        showMessage("Ordet finns inte i ordlistan!");
        return;
    }

    let secretArray = secretWord.split("");
    let guessArray = guess.split("");
    let tileColors = Array(WORD_LENGTH).fill("absent");

    // Steg 1: Gröna träffar
    for (let i = 0; i < WORD_LENGTH; i++) {
        if (guessArray[i] === secretArray[i]) {
            tileColors[i] = "correct";
            secretArray[i] = null;
            guessArray[i] = null;
        }
    }

    // Steg 2: Orangea träffar
    for (let i = 0; i < WORD_LENGTH; i++) {
        if (guessArray[i] !== null && secretArray.includes(guessArray[i])) {
            tileColors[i] = "present";
            secretArray[secretArray.indexOf(guessArray[i])] = null;
        }
    }

    // Applicera färger på rutor och tangentbord
    for (let i = 0; i < WORD_LENGTH; i++) {
        const tile = document.getElementById(`tile-${currentRow}-${i}`);
        const letter = guess[i];
        const status = tileColors[i];

        if (status !== "absent") {
            tile.classList.add(status);
        }
        updateKeyboardColor(letter, status);
    }

    const saolUrl = `https://svenska.se/saol/?q=${secretWord.toLowerCase()}&exactMatch=true`;

    if (guess === secretWord) {
        message.innerHTML = `Grattis! Du gissade rätt! — <a href="${saolUrl}" target="_blank" style="color: #538d4e;">Slå upp i SAOL</a>`;
        isGameOver = true;
        return;
    }

    currentRow++;
    currentTile = 0;

    if (currentRow === MAX_GUESSES) {
        message.innerHTML = `Spelet är slut! Ordet var: <strong>${secretWord}</strong> — <a href="${saolUrl}" target="_blank" style="color: #538d4e;">Slå upp i SAOL</a>`;
        isGameOver = true;
    }
}

function updateKeyboardColor(letter, newStatus) {
    const keyBtn = document.querySelector(`.key[data-key="${letter}"]`);
    if (!keyBtn) return;

    if (keyBtn.classList.contains("correct")) return;
    if (keyBtn.classList.contains("present") && newStatus === "absent") return;

    keyBtn.classList.remove("present", "absent");
    keyBtn.classList.add(newStatus);
}

function showMessage(msg) {
    message.textContent = msg;
    if (!isGameOver) {
        setTimeout(() => {
            if (!isGameOver) message.textContent = "";
        }, 2000);
    }
}
