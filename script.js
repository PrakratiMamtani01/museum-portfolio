const gallery = document.getElementById("gallery");
const panels = document.querySelectorAll(".panel");
const sculptures = document.querySelectorAll(".sculpture-anchor");
const messageOrbs = document.querySelectorAll(".message-orb");
const soundToggle = document.getElementById("soundToggle");
const soundIcon = document.getElementById("soundIcon");

let targetScroll = 0;
let currentScroll = 0;

const smoothness = 0.08;
const wheelSpeed = 1.2;

let touchStartX = 0;
let touchStartY = 0;

function getMaxScroll() {
    return gallery.scrollWidth - gallery.clientWidth;
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(value, max));
}

/* SOUND */
let soundEnabled = false; // Default OFF because browsers usually block autoplay before an interaction.
let currentlyPlayingSound = null;
function pauseCurrentSound(reset = true) {
    if (!currentlyPlayingSound) return;

    currentlyPlayingSound.pause();

    if (reset) {
        currentlyPlayingSound.currentTime = 0;
    }
}

function playSoundForPanel(panel) {
    if (!soundEnabled) {
        pauseCurrentSound(true);
        currentlyPlayingSound = null;
        return;
    }

    if (!panel) return;

    const soundId = panel.dataset.sound;
    const sound = document.getElementById(soundId);

    if (!sound) {
        pauseCurrentSound(true);
        currentlyPlayingSound = null;
        return;
    }

    if (currentlyPlayingSound && currentlyPlayingSound !== sound) {
        pauseCurrentSound(true);
    }

    currentlyPlayingSound = sound;
    currentlyPlayingSound.loop = true;

    if (currentlyPlayingSound.paused) {
        currentlyPlayingSound.play().catch(() => {
        });
    }
}

function updateSoundButton() {
    if (!soundToggle) return;

    soundToggle.classList.toggle("active", soundEnabled);
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundToggle.setAttribute(
        "aria-label",
        soundEnabled ? "Turn artwork sound off" : "Turn artwork sound on"
    );
    soundToggle.setAttribute("title", soundEnabled ? "Sound on" : "Sound off");

    if (soundIcon) {
        soundIcon.textContent = soundEnabled ? "♪" : "🔇";
    }
}

function toggleSoundButtonAnimation() {
    if (!soundToggle) return;

    soundToggle.classList.remove("clicked");
    void soundToggle.offsetWidth;
    soundToggle.classList.add("clicked");
}

if (soundToggle) {
    updateSoundButton();

    soundToggle.addEventListener("click", function (event) {
        event.stopPropagation();

        soundEnabled = !soundEnabled;
        updateSoundButton();
        toggleSoundButtonAnimation();

        if (!soundEnabled) {
            pauseCurrentSound(true);
            currentlyPlayingSound = null;
            return;
        }

        const activeIndex = clamp(
            Math.round(currentScroll / gallery.clientWidth),
            0,
            panels.length - 1
        );

        playSoundForPanel(panels[activeIndex]);
    });
}

/* HORIZONTAL WHEEL SCROLL */
gallery.addEventListener(
    "wheel",
    function (event) {
        event.preventDefault();

        const scrollAmount =
            Math.abs(event.deltaY) > Math.abs(event.deltaX)
                ? event.deltaY
                : event.deltaX;

        targetScroll += scrollAmount * wheelSpeed;
        targetScroll = clamp(targetScroll, 0, getMaxScroll());
    },
    { passive: false }
);

/* ACTIVE PANEL EFFECT */
function updateActivePanel() {
    const activeIndex = clamp(
        Math.round(currentScroll / gallery.clientWidth),
        0,
        panels.length - 1
    );

    panels.forEach((panel, index) => {
        panel.classList.toggle("active", index === activeIndex);
    });

    playSoundForPanel(panels[activeIndex]);
}

/* PARALLAX FOR SCULPTURES */
function updateSculptures() {
    sculptures.forEach((sculpture) => {
        const depth = parseFloat(sculpture.dataset.depth || 0);
        const base = parseFloat(sculpture.dataset.base || 0);

        const basePosition = gallery.clientWidth * base;
        const distanceFromBase = currentScroll - basePosition;
        const parallaxX = distanceFromBase * depth;

        sculpture.style.setProperty("--parallax-x", `${parallaxX}px`);
    });
}

/* MAIN LOOP */
function smoothScroll() {
    currentScroll += (targetScroll - currentScroll) * smoothness;

    gallery.scrollLeft = currentScroll;

    updateActivePanel();
    updateSculptures();

    requestAnimationFrame(smoothScroll);
}

smoothScroll();

/* RESIZE */
window.addEventListener("resize", () => {
    targetScroll = clamp(targetScroll, 0, getMaxScroll());
    currentScroll = clamp(currentScroll, 0, getMaxScroll());
});

sculptures.forEach((sculpture) => {
    sculpture.addEventListener("click", function (event) {
        event.stopPropagation();

        const sculptureImage = this.querySelector(".floating-sculpture");
        const originalSrc = sculptureImage.dataset.original;
        const dialogueSrc = sculptureImage.dataset.dialogue;

        const isRevealed = this.classList.toggle("revealed");

        sculpture.classList.remove("clicked");
        void sculpture.offsetWidth;
        sculpture.classList.add("clicked");

        sculpture.classList.toggle("active", isRevealed);

        if (isRevealed) {
            sculptureImage.src = dialogueSrc;
        } else {
            sculptureImage.src = originalSrc;
        }
    });
});

gallery.addEventListener("touchstart", function (event) {
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
}, { passive: true });

gallery.addEventListener("touchmove", function (event) {
    const touchX = event.touches[0].clientX;
    const touchY = event.touches[0].clientY;

    const deltaX = touchStartX - touchX;
    const deltaY = touchStartY - touchY;

    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        event.preventDefault();

        targetScroll += deltaX * 1.4;
        targetScroll = clamp(targetScroll, 0, getMaxScroll());

        touchStartX = touchX;
        touchStartY = touchY;
    }
}, { passive: false });
