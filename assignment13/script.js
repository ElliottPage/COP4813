"use strict";

const $ = (id) => document.getElementById(id);

const CONFIG = {
    lionfishTotal: 50,
    nativeTotal: 20,
    visibleTime: 1000,
    startingHearts: 3,
    maxNativesOnScreen: 1,
    badgeStreak: 50
};

const BADGE_KEY = "reefPerfectBadge";

function intervalFor(n) {
    if (n <= 8) return 1400;
    if (n <= 24) return 1300 - ((n - 8) / 16) * 250;
    if (n <= 38) return 700;
    return 450;
}

function capFor(n) {
    if (n < 25) return 1;
    if (n < 39) return 2;
    return 3;
}

const ZONES = [
    { id: "top-left", row: 1, col: 1 },
    { id: "top-center", row: 1, col: 2 },
    { id: "top-right", row: 1, col: 3 },
    { id: "mid-left", row: 2, col: 1 },
    { id: "mid-right", row: 2, col: 3 },
    {
        id: "bottom-left", row: 3, col: 1,
        icon: "images/shipwreck.png", iconClass: "icon-shipwreck"
    },
    { id: "bottom-center", row: 3, col: 2 },
    {
        id: "bottom-right", row: 3, col: 3,
        icon: "images/sponge.png", iconClass: "icon-sponge"
    }
];

const SHIPWRECK_ZONE = 5;
const SPONGE_ZONE = 7;
const CIRCUIT = [0, 1, 2, 4, 7, 6, 5, 3];

const SPECIES = [
    {
        id: "lionfish",
        name: "Lionfish",
        status: "invasive",
        images: [
            "images/lionfish1.png",
            "images/lionfish2.png",
            "images/lionfish3.png"
        ],
        facts: [
            "Lionfish are native to the Indo-Pacific but are invasive in Atlantic waters, including around Florida.",
            "They eat small native fish and crustaceans.",
            "Their spines are venomous spines that local predators did not evolve to handle."
        ],
        question: {
            text: "What makes lionfish dangerous to touch?",
            options: ["Venomous spines", "Electric shocks", "Sharp fins"],
            answer: "Venomous spines",
            explanation: "Lionfish have venomous spines that local predators did not evolve to handle."
        }
    },
    {
        id: "blue-tang",
        name: "Atlantic blue tang",
        status: "native",
        images: ["images/blue-tang.png"],
        facts: [
            "Atlantic blue tangs live on coral reefs in the western Atlantic.",
            "They graze on algae, which helps keep reefs from being overgrown.",
            "Sometimes they clean algae off larger fish and turtles."
        ],
        question: {
            text: "What helpful job does the Atlantic blue tang do on the reef?",
            options: [
                "Grazes algae off rocks, large fish, turtles",
                "Hunts lionfish",
                "Builds the coral out of rocks they find"
            ],
            answer: "Grazes algae off rocks and even off larger fish and turtles",
            explanation: "Atlantic blue tangs graze algae off rocks and even off larger fish and turtles, which helps keep the reef clean."
        }
    },
    {
        id: "queen-angelfish",
        name: "Queen angelfish",
        status: "native",
        images: ["images/queen-angelfish.png"],
        facts: [
            "Queen angelfish are native to the western Atlantic, including Florida reefs.",
            "Adults can reach about 18 inches long.",
            "Sponges make up most of their diet, so they are often found near sponges."
        ]
    },
    {
        id: "yellowtail-snapper",
        name: "Yellowtail snapper",
        status: "native",
        images: ["images/yellowtail-snapper.png"],
        facts: [
            "Yellowtail snapper are native to the western Atlantic, including Florida and the Caribbean.",
            "Their yellow tail and the yellow stripe along their body give them their name.",
            "Adults eat shrimp, crabs, worms, and small fish."
        ],
        question: {
            text: "What feature gives the yellowtail snapper its name?",
            options: [
                "A yellow tail and stripe",
                "Yellow spines",
                "A yellow crown"
            ],
            answer: "A yellow tail and stripe",
            explanation: "The yellowtail snapper is named for its yellow tail and the yellow stripe along its body."
        }
    },
    {
        id: "stoplight-parrotfish",
        name: "Stoplight parrotfish",
        status: "native",
        images: ["images/stoplight-parrotfish.png"],
        facts: [
            "Stoplight parrotfish are native to Florida and Caribbean reefs.",
            "They graze on algae growing on the reef.",
            "Their beak-like mouths give parrotfish their name and help them scrape food from reef surfaces."
        ],
        question: {
            text: "What gives the parrotfish its name?",
            options: [
                "A beak-like mouth",
                "Colorful scales",
                "A squawking call"
            ],
            answer: "A beak-like mouth",
            explanation: "Parrotfish are named for their beak-like mouths, which they use to scrape algae off the reef."
        }
    }
];

const LIONFISH = SPECIES.find((s) => s.id === "lionfish");
const ANGELFISH = SPECIES.find((s) => s.id === "queen-angelfish");
const NATIVES = SPECIES.filter((s) => s.status === "native");

const startButton = $("start-button");
const message = $("game-message");
const learnPanel = $("learn-panel");
const ocean = $("ocean");
const fishGrid = $("fish-grid");
const quizPanel = $("quiz-panel");
const results = $("results");
const nextButton = $("next-button");
const quizNext = $("quiz-next");
const streakDisplay = $("streak");
const heartsDisplay = $("hearts");
const badge = $("badge");

const zoneElements = [];
const active = new Map();
const timers = new Set();

let banner = null;
let bannerText = "";
let cardIndex = 0;

let running = false;
let perfect = false;
let score = 0;
let streak = 0;
let bestStreak = 0;
let hearts = CONFIG.startingHearts;
let lionfishSpawned = 0;
let nativesSpawned = 0;
let angelPending = false;
let nativeAt = new Set();
let nativeQueue = [];
let angelCounts = ZONES.map(() => 0);

let questions = [];
let questionIndex = 0;
let correctCount = 0;
let missed = [];

function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
    const copy = [...items];

    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
}

function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function later(fn, ms) {
    const id = setTimeout(() => {
        timers.delete(id);
        fn();
    }, ms);

    timers.add(id);
    return id;
}

function clearTimers() {
    for (const id of timers) {
        clearTimeout(id);
    }

    timers.clear();
}

function showOnly(panels) {
    for (const element of [learnPanel, ocean, quizPanel, results]) {
        element.hidden = true;
    }

    for (const element of panels) {
        element.hidden = false;
    }
}

/* Badge */

function badgeEarned() {
    try {
        return localStorage.getItem(BADGE_KEY) === "earned";
    } catch (error) {
        return false;
    }
}

function setBadgeDisplay(earned) {
    badge.classList.toggle("earned", earned);

    badge.setAttribute(
        "aria-label",
        earned
            ? "Perfect Reef Protector badge, earned"
            : "Perfect Reef Protector badge, not yet earned"
    );
}

function awardBadge() {
    try {
        localStorage.setItem(BADGE_KEY, "earned");
    } catch (error) {
        console.error(error);
    }

    setBadgeDisplay(true);
}

/* Celebration */

function launchBubbles() {
    const layer = $("bubbles");

    layer.replaceChildren();

    for (let i = 0; i < 28; i++) {
        const bubble = document.createElement("span");
        const size = 10 + Math.random() * 26;

        bubble.className = "bubble";
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;
        bubble.style.left = `${Math.random() * 96}%`;
        bubble.style.animationDelay = `${Math.random() * 1.2}s`;
        bubble.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
        bubble.style.setProperty(
            "--drift",
            `${(Math.random() - 0.5) * 60}px`
        );

        layer.appendChild(bubble);
    }

    setTimeout(() => layer.replaceChildren(), 4500);
}

function celebrate() {
    perfect = true;

    setBanner(`Perfect reef! ${CONFIG.badgeStreak} in a row!`, 3000);
    launchBubbles();
    awardBadge();
}

/* Ocean */

function createZones() {
    ZONES.forEach((zone) => {
        const element = document.createElement("div");

        element.className = "zone";
        element.style.gridRow = zone.row;
        element.style.gridColumn = zone.col;

        if (zone.icon) {
            const icon = document.createElement("img");

            icon.className = `zone-icon ${zone.iconClass}`;
            icon.src = zone.icon;
            icon.alt = "";
            icon.setAttribute("aria-hidden", "true");
            element.appendChild(icon);
        }

        fishGrid.appendChild(element);
        zoneElements.push(element);
    });

    banner = document.createElement("div");
    banner.className = "stage-banner";
    banner.style.gridRow = 2;
    banner.style.gridColumn = 2;
    fishGrid.appendChild(banner);
}

function setBanner(text, temporaryMs) {
    banner.textContent = text;

    if (temporaryMs) {
        later(() => {
            banner.textContent = bannerText;
        }, temporaryMs);
    } else {
        bannerText = text;
    }
}

function updateHud() {
    streakDisplay.textContent = `Streak: ${streak}`;
    heartsDisplay.replaceChildren();

    for (let i = 0; i < CONFIG.startingHearts; i++) {
        const heart = document.createElement("span");
        const isFull = i < hearts;

        heart.className = `heart ${isFull ? "full" : "empty"}`;
        heart.textContent = isFull ? "\u2665" : "\u2661";
        heart.setAttribute("aria-hidden", "true");
        heartsDisplay.appendChild(heart);
    }

    heartsDisplay.setAttribute(
        "aria-label",
        `${hearts} of ${CONFIG.startingHearts} hearts remaining`
    );
}

function freeZones() {
    return ZONES.map((_, index) => index).filter((index) => !active.has(index));
}

function countActive(type) {
    let count = 0;

    for (const fish of active.values()) {
        if (fish.type === type) count++;
    }

    return count;
}

function clearFish() {
    for (const fish of active.values()) {
        fish.button.remove();
    }

    active.clear();
}

function removeFish(zone) {
    const fish = active.get(zone);

    if (!fish) return;

    clearTimeout(fish.timer);
    timers.delete(fish.timer);
    fish.button.remove();
    active.delete(zone);
}

function addFish(zone, fish) {
    const button = document.createElement("button");
    const image = document.createElement("img");

    button.type = "button";
    button.className = "fish-target";
    button.setAttribute("aria-label", fish.species.name);

    image.src = fish.src;
    image.alt = "";
    image.draggable = false;

    button.appendChild(image);
    zoneElements[zone].appendChild(button);

    const timer = later(() => expireFish(zone), CONFIG.visibleTime);

    active.set(zone, { ...fish, button, timer });

    button.addEventListener("click", () => handleClick(zone));
}

function spawnLionfish() {
    if (!running) return;

    const n = lionfishSpawned + 1;

    if (countActive("lionfish") >= capFor(n)) {
        later(spawnLionfish, 100);
        return;
    }

    const free = freeZones().filter(
        (zone) => !(angelPending && zone === SPONGE_ZONE)
    );

    if (free.length === 0) {
        later(spawnLionfish, 100);
        return;
    }

    let zone = n <= CIRCUIT.length ? CIRCUIT[n - 1] : randomItem(free);

    if (!free.includes(zone)) {
        zone = randomItem(free);
    }

    lionfishSpawned++;

    addFish(zone, {
        type: "lionfish",
        species: LIONFISH,
        src: randomItem(LIONFISH.images)
    });

    const gap = intervalFor(n);

    if (nativeAt.has(n)) {
        later(spawnNative, gap / 2);
    }

    if (lionfishSpawned < CONFIG.lionfishTotal) {
        later(spawnLionfish, gap);
    }
}

function spawnNative() {
    if (!running || nativeQueue.length === 0) return;

    if (countActive("native") >= CONFIG.maxNativesOnScreen) {
        later(spawnNative, 100);
        return;
    }

    const species = nativeQueue[0];
    const free = freeZones();
    let zone;

    if (species.id === ANGELFISH.id) {
        if (!free.includes(SPONGE_ZONE)) {
            angelPending = true;
            later(spawnNative, 100);
            return;
        }

        zone = SPONGE_ZONE;
        angelPending = false;
    } else {
        const options = free.filter((index) => index !== SPONGE_ZONE);

        if (options.length === 0) {
            later(spawnNative, 100);
            return;
        }

        zone = randomItem(options);
    }

    nativeQueue.shift();
    nativesSpawned++;

    if (species.id === ANGELFISH.id) {
        angelCounts[zone]++;
    }

    addFish(zone, {
        type: "native",
        species,
        src: randomItem(species.images)
    });
}

function handleClick(zone) {
    if (!running || !active.has(zone)) return;

    const fish = active.get(zone);

    removeFish(zone);

    if (fish.type === "lionfish") {
        score++;
        streak++;
        bestStreak = Math.max(bestStreak, streak);

        if (streak >= CONFIG.badgeStreak && !perfect) {
            celebrate();
        }
    } else {
        streak = 0;
        hearts--;
        setBanner(`That was a ${fish.species.name}, a native fish!`, 1500);
    }

    updateHud();

    if (hearts <= 0) {
        loseGame();
        return;
    }

    checkDone();
}

function expireFish(zone) {
    const fish = active.get(zone);

    if (!fish) return;

    removeFish(zone);

    if (fish.type === "lionfish") {
        streak = 0;
        updateHud();
    }

    checkDone();
}

function checkDone() {
    if (
        running &&
        lionfishSpawned >= CONFIG.lionfishTotal &&
        nativesSpawned >= CONFIG.nativeTotal &&
        active.size === 0
    ) {
        endStage();
    }
}

/* Species cards */

function showCard() {
    const species = SPECIES[cardIndex];
    const isLast = cardIndex === SPECIES.length - 1;

    $("species-progress").textContent =
        `Species ${cardIndex + 1} of ${SPECIES.length}`;

    const images = $("species-images");

    images.replaceChildren();

    species.images.forEach((src, index) => {
        const image = document.createElement("img");

        image.src = src;
        image.alt = species.images.length > 1
            ? `${species.name}, picture ${index + 1}`
            : species.name;

        images.appendChild(image);
    });

    $("species-card-body").classList.toggle("multi", species.images.length > 1);

    $("species-name").textContent = species.name;

    const status = $("species-status");

    status.textContent = capitalize(species.status);
    status.className = `status-badge ${species.status}`;

    const facts = $("species-facts");

    facts.replaceChildren();

    for (const fact of species.facts) {
        const item = document.createElement("li");

        item.textContent = fact;
        facts.appendChild(item);
    }

    $("find-instruction").textContent = isLast
        ? "Ready? Click only the lionfish. Clicking a native fish costs reef health, and losing all three hearts ends the game."
        : "";

    nextButton.textContent = isLast ? "Start the Stage" : "Next Species";

    showOnly([learnPanel]);
}

/* Stage */

function startStage() {
    clearTimers();
    clearFish();

    running = false;
    perfect = false;
    score = 0;
    streak = 0;
    bestStreak = 0;
    hearts = CONFIG.startingHearts;
    lionfishSpawned = 0;
    nativesSpawned = 0;
    angelPending = false;
    angelCounts = ZONES.map(() => 0);

    $("bubbles").replaceChildren();

    nativeQueue = [];

    const perSpecies = CONFIG.nativeTotal / NATIVES.length;

    for (const species of NATIVES) {
        for (let i = 0; i < perSpecies; i++) {
            nativeQueue.push(species);
        }
    }

    nativeQueue = shuffle(nativeQueue);

    const candidates = [];

    for (let n = CIRCUIT.length + 1; n < CONFIG.lionfishTotal; n++) {
        candidates.push(n);
    }

    nativeAt = new Set(
        shuffle(candidates).slice(0, CONFIG.nativeTotal)
    );

    updateHud();
    showOnly([ocean]);
    setBanner("Get ready!");

    later(() => {
        running = true;
        setBanner("Click the lionfish!");
        spawnLionfish();
    }, 1500);
}

function loseGame() {
    running = false;
    clearTimers();
    clearFish();
    showResults(true);
}

function endStage() {
    running = false;
    clearTimers();

    if (!perfect) {
        setBanner("Stage complete!");
    }

    later(startQuiz, perfect ? 3200 : 1200);
}

/* Quiz */

function angelfishQuestion() {
    const sponge = angelCounts[SPONGE_ZONE];
    const wreck = angelCounts[SHIPWRECK_ZONE];
    const open = angelCounts.reduce((a, b) => a + b, 0) - sponge - wreck;

    let answer = "The sponge";
    let best = sponge;

    if (wreck > best) {
        answer = "The shipwreck";
        best = wreck;
    }

    if (open > best) {
        answer = "The open ocean";
    }

    return {
        species: ANGELFISH,
        text: "Where did the queen angelfish appear the most?",
        options: shuffle(["The shipwreck", "The sponge", "The open ocean"]),
        answer,
        explanation:
            `The queen angelfish appeared most often at ${answer.toLowerCase()}. ` +
            "In the wild, queen angelfish are often found near sponges, which make up most of their diet."
    };
}

function buildQuestions() {
    return SPECIES.map((species) => {
        if (species.id === ANGELFISH.id) {
            return angelfishQuestion();
        }

        return {
            species,
            text: species.question.text,
            options: shuffle(species.question.options),
            answer: species.question.answer,
            explanation: species.question.explanation
        };
    });
}

function startQuiz() {
    questions = buildQuestions();
    questionIndex = 0;
    correctCount = 0;
    missed = [];

    showOnly([quizPanel]);
    showQuestion();
}

function showQuestion() {
    const question = questions[questionIndex];

    $("quiz-progress").textContent =
        `Question ${questionIndex + 1} of ${questions.length}`;

    const image = $("quiz-image");

    image.src = randomItem(question.species.images);
    image.alt = question.species.name;

    const heading = $("quiz-question");

    heading.textContent = question.text;

    $("quiz-feedback").textContent = "";
    quizNext.hidden = true;

    const options = $("quiz-options");

    options.replaceChildren();

    for (const option of question.options) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "quiz-option";
        button.textContent = option;

        button.addEventListener("click", () => {
            answerQuestion(button, option, question);
        });

        options.appendChild(button);
    }

    heading.focus();
}

function answerQuestion(button, option, question) {
    const isCorrect = option === question.answer;

    for (const choice of $("quiz-options").children) {
        choice.disabled = true;

        if (choice.textContent === question.answer) {
            choice.classList.add("correct");
        }
    }

    if (isCorrect) {
        correctCount++;
        $("quiz-feedback").textContent = "Correct!";
    } else {
        button.classList.add("incorrect");
        missed.push(question);
        $("quiz-feedback").textContent = `Not quite. ${question.explanation}`;
    }

    const isLast = questionIndex === questions.length - 1;

    quizNext.textContent = isLast ? "See Results" : "Next Question";
    quizNext.hidden = false;
    quizNext.focus();
}

function showResults(lost) {
    showOnly([results]);

    $("final-score").textContent =
        `Lionfish caught: ${score} / ${CONFIG.lionfishTotal}`;

    const summary = $("result-summary");

    if (lost) {
        summary.textContent =
            "The reef was overrun because too many native fish were clicked. " +
            `Best streak: ${bestStreak}. Play again and leave the native fish alone.`;
    } else {
        summary.textContent =
            `Quiz score: ${correctCount} / ${questions.length}. ` +
            `Best streak: ${bestStreak}.`;
    }

    const list = $("missed-list");

    list.replaceChildren();

    if (!lost) {
        for (const question of missed) {
            const item = document.createElement("li");

            item.textContent = `${question.text} ${question.explanation}`;
            list.appendChild(item);
        }
    }

    startButton.textContent = "Play Again";
    startButton.disabled = false;

    results.focus();
}

/* Setup */

function startGame() {
    clearTimers();
    clearFish();

    cardIndex = 0;
    startButton.disabled = true;
    showCard();
}

function preloadImage(src) {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = resolve;
        image.onerror = () => reject(new Error(`Could not load ${src}`));
        image.src = src;
    });
}

async function prepareGame() {
    createZones();
    updateHud();
    setBadgeDisplay(badgeEarned());

    const sources = [
        ...SPECIES.flatMap((species) => species.images),
        ...ZONES.filter((zone) => zone.icon).map((zone) => zone.icon)
    ];

    try {
        await Promise.all(sources.map(preloadImage));

        message.textContent = "";
        startButton.disabled = false;
    } catch (error) {
        message.textContent =
            "An image could not be loaded. Check the filenames in the images folder.";

        console.error(error);
    }
}

startButton.addEventListener("click", startGame);

nextButton.addEventListener("click", () => {
    if (cardIndex === SPECIES.length - 1) {
        startStage();
    } else {
        cardIndex++;
        showCard();
    }
});

quizNext.addEventListener("click", () => {
    if (questionIndex === questions.length - 1) {
        showResults(false);
    } else {
        questionIndex++;
        showQuestion();
    }
});

prepareGame();