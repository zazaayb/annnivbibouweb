
// ======================================
// OUR LOVE MOVIE — JAVASCRIPT
// ======================================

const $ = id => document.getElementById(id);
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const music = $("background-music");
const movie = $("love-movie");

music.volume = 0.35;

let musicWanted = true;
let musicReady = false;

function attachSource(player, onReady, onError = () => {}) {
    const source = player.querySelector("source");

    source.addEventListener("error", onError);
    player.addEventListener("error", onError);
    player.addEventListener("loadedmetadata", onReady, { once: true });

    source.src = source.dataset.src;
    player.preload = "metadata";
    player.load();
}

// ======================================
// 1. MUSIQUE
// ======================================

async function playMusic() {
    if (!musicReady || !musicWanted ||
        [...document.querySelectorAll("video")].some(video => !video.paused)) return;

    try {
        await music.play();
        $("music-button").textContent = "♫";
    } catch {
        $("music-button").textContent = "♪";
    }
}

$("music-button").addEventListener("click", () => {
    if (musicWanted) {
        musicWanted = false;
        music.pause();
        $("music-button").textContent = "♪";
    } else {
        musicWanted = true;
        playMusic();
    }
});

movie.addEventListener("play", () => music.pause());
movie.addEventListener("pause", playMusic);
movie.addEventListener("ended", playMusic);

// ======================================
// 2. EFFETS : CŒURS ET CONFETTIS
// ======================================

function celebrate(amount = 60) {
    const symbols = ["♥", "♡", "✦", "✧", "❤"];
    const colors = ["#B51F32", "#E9A4AE", "#C6A06B", "#FFFFFF"];

    for (let i = 0; i < amount; i++) {
        const particle = document.createElement("span");

        particle.className = "particle";
        particle.textContent = symbols[
            Math.floor(Math.random() * symbols.length)
        ];

        particle.style.left = Math.random() * 100 + "%";
        particle.style.color = colors[i % colors.length];
        particle.style.fontSize = 12 + Math.random() * 24 + "px";
        particle.style.setProperty(
            "--duration", 2 + Math.random() * 3 + "s"
        );
        particle.style.setProperty(
            "--drift", Math.random() * 160 - 80 + "px"
        );

        $("effects").appendChild(particle);

        setTimeout(() => particle.remove(), 5500);
    }
}

// ======================================
// 3. MOT DE PASSE DU TICKET
// ======================================

let opening = false;

$("password-form").addEventListener("submit", async event => {
    event.preventDefault();

    if (opening) return;

    const password = $("password").value.trim().toLowerCase();

    if (password !== "bibou") {
        $("password-message").textContent = "Try again, My Love ♡";

        $("ticket").classList.remove("shake");
        void $("ticket").offsetWidth;
        $("ticket").classList.add("shake");

        return;
    }

    opening = true;

    $("password-message").textContent =
        "That's My Man. Welcome to our movie.";

    $("password-form").querySelector("button").disabled = true;

    playMusic();

    await wait(1300);

    $("ticket-screen").hidden = true;
    $("intro-screen").hidden = false;


    await wait(500);

    $("intro-screen").classList.add("curtains-open");

    await wait(2000);

    for (let number = 3; number >= 1; number--) {
        $("countdown").textContent = number;
        await wait(1000);
    }

    $("countdown").textContent = "";
    $("birthday-intro").hidden = false;

    celebrate(100);
});

$("start-story").addEventListener("click", () => {
    $("intro-screen").hidden = true;
    $("main-content").hidden = false;
    if (musicReady) $("music-button").hidden = false;
    window.scrollTo(0, 0);
});

// ======================================
// 4. GÂTEAU INTERACTIF
// ======================================

let candlesLit = false;
let microphoneStream = null;
let audioContext = null;
let microphoneFrame = null;

$("light-candles").addEventListener("click", async () => {
    $("light-candles").disabled = true;

    const flames = document.querySelectorAll(".flame");

    for (const flame of flames) {
        flame.classList.add("lit");
        await wait(400);
    }

    candlesLit = true;

    $("cake-message").textContent = "Make a wish, my love…";

    for (let number = 3; number >= 1; number--) {
        $("cake-message").textContent =
            "Make a wish… " + number;
        await wait(1000);
    }

    $("cake-message").textContent =
        "Now blow your candles! ♡";

    $("microphone-button").hidden = false;
    $("blow-button").hidden = false;
});

function stopMicrophone() {
    if (microphoneFrame) {
        cancelAnimationFrame(microphoneFrame);
        microphoneFrame = null;
    }

    if (microphoneStream) {
        microphoneStream.getTracks().forEach(track => track.stop());
        microphoneStream = null;
    }

    if (audioContext) {
        audioContext.close().catch(() => {});
        audioContext = null;
    }
}

function blowCandles() {
    if (!candlesLit) return;

    candlesLit = false;
    stopMicrophone();

    document.querySelectorAll(".flame").forEach(flame => {
        flame.classList.remove("lit");
    });

    $("microphone-button").hidden = true;
    $("blow-button").hidden = true;

    $("cake-message").textContent =
        "Happy birthday, my handsome Bibou! ❤️";

    $("birthday-boy").hidden = false;
    const photo = $("birthday-photo");
    if (!photo.hasAttribute("src")) {
        photo.addEventListener("load", () => { $("birthday-portrait").hidden = false; });
        photo.src = photo.dataset.src;
    }

    celebrate(100);
}

$("blow-button").addEventListener("click", blowCandles);

$("microphone-button").addEventListener("click", async () => {
    if (!candlesLit) return;

    if (!navigator.mediaDevices?.getUserMedia) {
        $("cake-message").textContent =
            "Microphone unavailable. Use the blow button ♡";
        return;
    }

    $("microphone-button").disabled = true;

    try {
        microphoneStream = await navigator.mediaDevices.getUserMedia({
            audio: true
        });

        if (!candlesLit) {
            stopMicrophone();
            return;
        }

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        audioContext = new AudioContextClass();
        await audioContext.resume();

        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 1024;

        const source =
            audioContext.createMediaStreamSource(microphoneStream);

        source.connect(analyser);

        const samples = new Uint8Array(analyser.fftSize);

        $("cake-message").textContent =
            "Blow gently into your microphone!";

        let loudFrames = 0;

        function detectBlow() {
            if (!candlesLit) return;

            analyser.getByteTimeDomainData(samples);

            let sum = 0;

            for (const sample of samples) {
                const value = (sample - 128) / 128;
                sum += value * value;
            }

            const volume = Math.sqrt(sum / samples.length);

            loudFrames = volume > 0.09 ? loudFrames + 1 : 0;

            if (loudFrames >= 8) {
                blowCandles();
                return;
            }

            microphoneFrame = requestAnimationFrame(detectBlow);
        }

        detectBlow();

    } catch {
        stopMicrophone();

        $("cake-message").textContent =
            "Use the blow button instead, My Love ♡";

        $("microphone-button").disabled = false;
    }
});

// ======================================
// 5. LES SIX CHAPITRES
// ======================================

const chapters = [
    {
        title: "The Way You Look at Me",
        message: "My favorite view will always be you.",
        cover: "chapter1.jpg",
        media: [
            "chapter1.jpg", "chapter1-2.jpg", "chapter1-3.jpg",
            "chapter1-4.jpg"
        ]
    },
    {
        title: "Two Idiots in Love",
        message: "We're not normal. And that's my favorite thing about us.",
        cover: "chapter2.jpg",
        media: [
            "chapter2.jpg", "chapter2-2.jpg", "chapter2-3.jpg",
            "chapter2-4.jpg", "chapter2-5.jpg"
        ]
    },
    {
        title: "Our Greatest Adventures",
        message: "Anywhere with you feels like somewhere special.",
        cover: "chapter3.jpg",
        media: [
            "chapter3.jpg", "chapter3-2.jpg", "chapter3-3.jpg",
            "chapter3-4.jpg", "chapter3-5.jpg"
        ]
    },
    {
        title: "Just You and Me",
        message: "In a world full of people, there is you.",
        cover: "chapter4.jpg",
        media: [
            "chapter4.jpg", "chapter4-2.jpg", "chapter4-3.jpg",
            "chapter4-4.jpg", "chapter4-5.jpg"
        ]
    },
    {
        title: "Moments That Mean Everything",
        message: "The ordinary moments with you become my favorite memories.",
        cover: "chapter5.jpg",
        media: [
            "chapter5.jpg", "chapter5-2.jpg", "chapter5-3.jpg",
            "chapter5-4.jpg", "chapter5-5.jpg", "chapter5-6.jpg",
            "chapter5-7.jpg"
        ]
    },
    {
        title: "In Every Lifetime",
        message: "In every lifetime, you're mine. And in this one, I'm so glad I found you.",
        cover: "chapter6.jpg",
        media: [
            "chapter6.jpg", "chapter6-2.jpg", "chapter6-3.jpg",
            "chapter6-4.jpg", "chapter6-5.jpg"
        ]
    }
];

function createImage(path, alt) {
    const image = document.createElement("img");
    image.hidden = true;
    image.alt = alt;
    image.addEventListener("load", () => { image.hidden = false; });
    image.src = path;
    return image;
}

function showChapterMedia(chapter, gallery) {
    const pending = document.createElement("p");
    pending.className = "media-note";
    pending.textContent = "The photos and videos for this chapter are coming soon.";
    gallery.append(pending);

    const revealMedia = element => {
        element.hidden = false;
        pending.hidden = true;
    };

    chapter.media.forEach(filename => {
        if (/\.(mp4|webm)$/i.test(filename)) {
            const video = document.createElement("video");
            video.controls = true;
            video.playsInline = true;
            video.preload = "metadata";
            video.hidden = true;
            video.addEventListener("loadedmetadata", () => revealMedia(video));
            video.addEventListener("play", () => {
                music.pause();
                gallery.querySelectorAll("video").forEach(other => {
                    if (other !== video) other.pause();
                });
            });
            video.addEventListener("pause", playMusic);
            video.addEventListener("ended", playMusic);
            video.src = "assets/videos/" + filename;
            gallery.append(video);
        } else {
            const image = createImage("assets/photos/" + filename, chapter.title);
            image.addEventListener("load", () => revealMedia(image));
            gallery.append(image);
        }
    });
}

chapters.forEach((chapter, index) => {
    const poster = document.createElement("button");
    poster.className = "poster";

    poster.appendChild(
        createImage("assets/photos/" + chapter.cover, chapter.title)
    );

    const overlay = document.createElement("div");
    overlay.className = "poster-overlay";

    const number = document.createElement("small");
    number.textContent = "CHAPTER " + String(index + 1).padStart(2, "0");

    const title = document.createElement("h3");
    title.textContent = chapter.title;

    const caption = document.createElement("span");
    caption.textContent = "Open chapter";

    overlay.append(number, title, caption);
    poster.appendChild(overlay);

    poster.addEventListener("click", () => openChapter(index));

    $("poster-grid").appendChild(poster);
});

let currentChapter = 0;

function openChapter(index) {
    currentChapter = index;

    const chapter = chapters[index];

    $("chapter-number").textContent =
        "CHAPTER " + String(index + 1).padStart(2, "0");

    $("chapter-title").textContent = chapter.title;
    $("chapter-message").textContent = chapter.message;

    const gallery = $("chapter-gallery");
    gallery.querySelectorAll("video").forEach(video => video.pause());
    gallery.replaceChildren();
    showChapterMedia(chapter, gallery);

    $("next-chapter").textContent =
        index === chapters.length - 1
            ? "To be continued… ♡"
            : "Next Chapter";

    if (!$("chapter-dialog").open) {
        $("chapter-dialog").showModal();
    }

    $("chapter-dialog").scrollTop = 0;
}

$("next-chapter").addEventListener("click", () => {
    if (currentChapter < chapters.length - 1) {
        openChapter(currentChapter + 1);
    } else {
        $("chapter-dialog").close();
    }
});

$("close-chapter").addEventListener("click", () => {
    $("chapter-dialog").close();
});

$("chapter-dialog").addEventListener("close", () => {
    $("chapter-gallery").querySelectorAll("video").forEach(video => {
        video.pause();
    });

    playMusic();
});

// ======================================
// 6. LETTRE D'AMOUR
// ======================================

$("letter-form").addEventListener("submit", async event => {
    event.preventDefault();

    const password =
        $("letter-password").value.trim().toLowerCase();

    if (password !== "mafemmezaza") {
        $("letter-message").textContent =
            "Wrong answer, Bibou. Think again ♡";
        return;
    }

    $("letter-form").hidden = true;
    $("envelope").classList.add("open");

    await wait(900);

    $("love-letter").hidden = false;

    celebrate(35);

    $("love-letter").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// ======================================
// 7. ROUE DE L'AMOUR
// ======================================

const rewards = [
    { label: "Câlin", message: "Tu gagnes un câlin de 10 minutes ❤️" },
    { label: "Massage", message: "Tu me dois un massage de 30 minutes 😌" },
    { label: "Love day", message: "Une journée entière en amoureux ♡" },
    { label: "Repas", message: "Ton repas préféré préparé par ta Zaza." },
    { label: "Peace", message: "Une journée sans que je t'embête 😂" },
    { label: "Bisous", message: "Des bisous illimités 💋" },
    { label: "Movie", message: "Une soirée film de ton choix 🎬" }
];

const canvas = $("love-wheel");
const ctx = canvas.getContext("2d");

const center = 300;
const radius = 300;
const segment = 2 * Math.PI / rewards.length;

rewards.forEach((reward, index) => {
    const start = -Math.PI / 2 + index * segment;
    const end = start + segment;

    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, start, end);
    ctx.closePath();

    ctx.fillStyle = index % 2 === 0 ? "#B51F32" : "#F4E6E0";
    ctx.fill();

    ctx.strokeStyle = "#C6A06B";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(start + segment / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 26px Arial";
    ctx.fillStyle = index % 2 === 0 ? "#FFFFFF" : "#B51F32";
    ctx.fillText(reward.label, 195, 0);
    ctx.restore();
});

function todayKey() {
    const now = new Date();

    return [
        now.getFullYear(),
        now.getMonth() + 1,
        now.getDate()
    ].join("-");
}

let wheelState = {
    date: todayKey(),
    count: 0
};

try {
    const saved = JSON.parse(
        localStorage.getItem("our-love-wheel")
    );

    if (saved?.date === todayKey()) {
        wheelState = saved;
    }
} catch {
    // La roue reste utilisable si le stockage est indisponible.
}

let rotation = 0;
let spinning = false;

function updateSpins() {
    if (wheelState.date !== todayKey()) {
        wheelState = { date: todayKey(), count: 0 };
    }

    const remaining = Math.max(0, 3 - wheelState.count);

    $("spins-left").textContent =
        remaining + " / 3 spins remaining today";

    $("spin-button").disabled = remaining === 0 || spinning;
}

updateSpins();

$("spin-button").addEventListener("click", async () => {
    updateSpins();

    if (spinning || wheelState.count >= 3) return;

    spinning = true;
    wheelState.count++;

    try {
        localStorage.setItem(
            "our-love-wheel",
            JSON.stringify(wheelState)
        );
    } catch {
        // Limite conservée en mémoire pour cette session.
    }

    updateSpins();

    $("wheel-result").textContent = "";

    const winner = Math.floor(Math.random() * rewards.length);
    const degrees = 360 / rewards.length;

    const target =
        (360 - (winner + 0.5) * degrees) % 360;

    const current = rotation % 360;
    const difference = (target - current + 360) % 360;

    rotation += 1800 + difference;

    canvas.style.transform = `rotate(${rotation}deg)`;

    await wait(4600);

    $("wheel-result").textContent = rewards[winner].message;

    celebrate(50);

    spinning = false;
    updateSpins();
});

// ======================================
// 8. OUR DREAM LIFE
// ======================================

const dreams = [
    {
        title: "The Day We Say I Do",
        file: "wedding.jpg",
        caption: "The beginning of our forever."
    },
    {
        title: "Our Forever Home",
        file: "house.jpg",
        caption: "A home filled with love."
    },
    {
        title: "Our Beautiful Big Family",
        file: "family-leopard.jpg",
        caption: "Our six greatest blessings."
    },
    {
        title: "Our Secret Paradise",
        file: "secret-room.jpg",
        caption: "Our own private paradise."
    },
    {
        title: "Exploring the World",
        file: "romantic-yacht.jpg",
        caption: "Making memories all around the world."
    },
    {
        title: "Growing Old Together",
        file: "forever-old.jpg",
        caption: "90 years old, still in love… but only one of us is aging."
    }
];

dreams.forEach(dream => {
    const card = document.createElement("article");
    card.className = "dream-card";

    const button = document.createElement("button");

    const path = "assets/dreams/" + dream.file;

    const photo = createImage(path, dream.title);
    const pending = document.createElement("div");
    pending.className = "dream-placeholder";
    pending.textContent = "Photo coming soon";
    button.hidden = true;
    button.setAttribute("aria-label", "Enlarge " + dream.title);
    photo.addEventListener("load", () => {
        button.hidden = false;
        pending.hidden = true;
    });
    button.append(photo);

    button.addEventListener("click", () => {
        $("large-image").src = path;
        $("large-image").alt = dream.title;
        $("image-dialog").showModal();
    });

    const title = document.createElement("h3");
    title.textContent = dream.title;

    const caption = document.createElement("p");
    caption.textContent = dream.caption;

    card.append(pending, button, title, caption);
    $("dream-grid").appendChild(card);
});

$("close-image").addEventListener("click", () => {
    $("image-dialog").close();
});

// ======================================
// 9. REJOUER L'HISTOIRE
// ======================================

$("replay-button").addEventListener("click", () => {
    stopMicrophone();
    window.location.reload();
});

window.addEventListener("pagehide", stopMicrophone);

const beirutDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Beirut", day: "numeric", month: "numeric", year: "numeric"
});

function refreshBirthdayHero() {
    const birthday = beirutDate.format(new Date()) === "30/11/2026";
    $("birthday-hero").hidden = !birthday;
    $("everyday-hero").hidden = birthday;
}

refreshBirthdayHero();
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshBirthdayHero();
});
window.setInterval(refreshBirthdayHero, 60000);

const openWhenMessages = [
    ["When you wish I were there", "Close your eyes, Bibou. Imagine my hand finding yours and me asking for five more minutes together."],
    ["When you've had a long day", "You can put the whole day down for a minute, My Love. I'd pull you close and listen to whatever you wanted to tell me."],
    ["When you need to hear it", "I love you, My Man. I love being the person who gets to call you Bibou."],
    ["When you can't sleep", "Think of a quiet morning together, with nowhere we have to be. I'll make room for you under the blanket."]
];

const reasons = [
    ["The way you look at me", "You look at me and I forget what I was about to say."],
    ["The things we laugh about", "A look across the room is enough for us to start laughing."],
    ["The ordinary days", "Even when we have no plans, I always want a little more time with you."],
    ["The future we talk about", "I can picture the big days with you and the quiet mornings in between."]
];

function addNotes(container, entries) {
    entries.forEach(([title, message]) => {
        const note = document.createElement("details");
        const summary = document.createElement("summary");
        const text = document.createElement("p");
        const hint = document.createElement("span");
        hint.className = "note-hint";
        hint.textContent = "Read ’em";
        summary.append(title, hint);
        text.textContent = message;
        note.append(summary, text);
        container.append(note);
    });
}

addNotes($("open-when"), openWhenMessages);
addNotes($("love-reasons"), reasons);

attachSource(music, () => {
    musicReady = true;
    if (!$("main-content").hidden) $("music-button").hidden = false;
    if (opening) playMusic();
});
attachSource(movie, () => {
    movie.hidden = false;
    $("movie-unavailable").hidden = true;
}, () => {
    movie.hidden = true;
    $("movie-unavailable").hidden = false;
});
