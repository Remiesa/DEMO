/* ── Smooth Scroll (JS-driven, overrides CSS) ── */
document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        if (href === "#") {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: "smooth" });
            }
        }
    });
});

/* ── NAV SCROLL ── */
const nav = document.getElementById("mainNav");
window.addEventListener(
    "scroll",
    () => {
        nav.classList.toggle("scrolled", window.scrollY > 40);
    },
    { passive: true },
);

/* ── MOBILE MENU ── */
const hamburger = document.getElementById("hamburger");
const mobileMenu = document.getElementById("mobileMenu");

function openMobileMenu() {
    hamburger.classList.add("open");
    mobileMenu.classList.add("open");
    hamburger.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
}
function closeMobileMenu() {
    hamburger.classList.remove("open");
    mobileMenu.classList.remove("open");
    hamburger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
}
hamburger.addEventListener("click", () => {
    mobileMenu.classList.contains("open")
        ? closeMobileMenu()
        : openMobileMenu();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMobileMenu();
});
// Close menu when a link is clicked — smooth scroll handled by global handler above
mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMobileMenu());
});

/* ── SCROLL REVEAL ── */
const revealEls = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                revealObserver.unobserve(entry.target);
            }
        });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
);
revealEls.forEach((el) => revealObserver.observe(el));

/* ── STAT COUNTERS ── */
function animateCounter(el) {
    const target = parseFloat(el.dataset.target);
    const decimal = el.dataset.decimal;
    const duration = 1800;
    const start = performance.now();
    function step(now) {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        const val = eased * target;
        el.textContent = decimal ? val.toFixed(1) : Math.floor(val);
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = decimal ? target.toFixed(1) : target;
    }
    requestAnimationFrame(step);
}
const statObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target
                    .querySelectorAll(".stat-num")
                    .forEach(animateCounter);
                statObserver.unobserve(entry.target);
            }
        });
    },
    { threshold: 0.4 },
);
document
    .querySelectorAll(".stats-grid")
    .forEach((el) => statObserver.observe(el));

/* ── 3D CAROUSEL (no zoom, no loop, no autoplay) ── */
const cards = Array.from(document.querySelectorAll(".phone-card"));
const totalCards = cards.length;
let isAnimating = false;

// Bigger center card size
const layout = { pw: 300, g1: 300, g2: 520, gh: 700, sh: 420 };

let currentCenter = 4; // default to 2026

// Per-position config: [translateX multiplier, rotateY, scale, opacity]
const posConfig = {
    center: [0, 0, 1, 1],
    left1: [-1, 28, 0.82, 1],
    right1: [1, -28, 0.82, 1],
    left2: [-1, 45, 0.64, 0.55],
    right2: [1, -45, 0.64, 0.55],
    "hidden-left": [-1, 60, 0.48, 0],
    "hidden-right": [1, -60, 0.48, 0],
};
const posGap = {
    center: 0,
    left1: "g1",
    right1: "g1",
    left2: "g2",
    right2: "g2",
    "hidden-left": "gh",
    "hidden-right": "gh",
};

function applyCardStyles() {
    cards.forEach((card) => {
        const pos = card.dataset.pos;
        const cfg = posConfig[pos];
        if (!cfg) return;
        const gapKey = posGap[pos];
        const tx = cfg[0] * (gapKey ? layout[gapKey] : 0);
        const shell = card.querySelector(".phone-shell");

        card.style.width = layout.pw + "px";
        card.style.transform = `translateX(${tx}px) rotateY(${cfg[1]}deg) scale(${cfg[2]})`;
        card.style.opacity = cfg[3];
        if (shell) {
            shell.style.width = layout.pw + "px";
            if (pos === "center") {
                shell.style.boxShadow =
                    "0 0 0 1px rgba(150,175,170,0.6), 0 40px 80px rgba(13,30,28,0.22), 0 0 48px rgba(26,122,110,0.12), inset 0 1px 0 rgba(255,255,255,0.6)";
            } else {
                shell.style.boxShadow = "";
            }
        }
    });
    carouselStageEl.style.height = layout.sh + "px";
}

// No wraparound: offsets simply clamp based on real index distance
function getPositionForOffset(cardIndex, centerIndex) {
    const offset = cardIndex - centerIndex;
    const posMap = {
        "-2": "left2",
        "-1": "left1",
        0: "center",
        1: "right1",
        2: "right2",
    };
    return (
        posMap[String(offset)] || (offset < 0 ? "hidden-left" : "hidden-right")
    );
}

function updatePositions() {
    cards.forEach((card, i) => {
        card.dataset.pos = getPositionForOffset(i, currentCenter);
    });
    document.querySelectorAll(".carousel-dot").forEach((dot, i) => {
        dot.classList.toggle("active", i === currentCenter);
    });
    applyCardStyles();
    updateNavButtons();
}

function updateNavButtons() {
    document.getElementById("carouselPrev").disabled = currentCenter === 0;
    document.getElementById("carouselNext").disabled =
        currentCenter === totalCards - 1;
}

function goTo(index) {
    if (isAnimating) return;
    // Clamp instead of wrapping
    const clamped = Math.max(0, Math.min(totalCards - 1, index));
    if (clamped === currentCenter) return;
    isAnimating = true;
    currentCenter = clamped;
    updatePositions();
    setTimeout(() => {
        isAnimating = false;
    }, 700);
}

function next() {
    goTo(currentCenter + 1);
}
function prev() {
    goTo(currentCenter - 1);
}

// Build dots
const dotsContainer = document.getElementById("carouselDots");
cards.forEach((_, i) => {
    const dot = document.createElement("div");
    dot.className = "carousel-dot" + (i === currentCenter ? " active" : "");
    dot.addEventListener("click", () => goTo(i));
    dotsContainer.appendChild(dot);
});

document.getElementById("carouselNext").addEventListener("click", next);
document.getElementById("carouselPrev").addEventListener("click", prev);

cards.forEach((card, i) => {
    card.addEventListener("click", () => {
        if (card.dataset.pos !== "center") {
            goTo(i);
        }
    });
});

const stage = document.getElementById("carouselStage");

let touchStartX = 0;
stage.addEventListener(
    "touchstart",
    (e) => {
        touchStartX = e.touches[0].clientX;
    },
    { passive: true },
);
stage.addEventListener("touchend", (e) => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
        diff > 0 ? next() : prev();
    }
});

const carouselStageEl = document.getElementById("carouselStage");

// Init
updatePositions();

/* ── FAQ ACCORDION ── */
const faqItems = document.querySelectorAll(".faq-item");
let allOpen = false;

faqItems.forEach((item) => {
    const question = item.querySelector(".faq-question");
    question.addEventListener("click", () => toggleFaq(item));
    question.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleFaq(item);
        }
    });
});

function toggleFaq(item) {
    const isOpen = item.classList.contains("open");
    item.classList.toggle("open", !isOpen);
    item.querySelector(".faq-question").setAttribute("aria-expanded", !isOpen);
}

const faqToggleAllBtn = document.getElementById("faqToggleAll");
const faqToggleIcon = document.getElementById("faqToggleIcon");
faqToggleAllBtn.addEventListener("click", () => {
    allOpen = !allOpen;
    faqItems.forEach((item) => {
        item.classList.toggle("open", allOpen);
        item.querySelector(".faq-question").setAttribute(
            "aria-expanded",
            String(allOpen),
        );
    });
    faqToggleIcon.textContent = allOpen ? "−" : "+";
    faqToggleAllBtn.lastChild.textContent = allOpen
        ? " Collapse all"
        : " Expand all";
});
