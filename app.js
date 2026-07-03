const unlockScreen = document.querySelector("#unlockScreen");
const unlockButton = document.querySelector("#unlockButton");
const unlockProgress = document.querySelector("#unlockProgress");
const unlockProgressFill = document.querySelector("#unlockProgressFill");
const unlockStatus = document.querySelector("#unlockStatus");
const muteToggle = document.querySelector("#muteToggle");
const particleLayer = document.querySelector("#particleLayer");

let audioContext;
let isMuted = false;
let unlockCount = 0;
const unlockGoal = 5;
let happiness = 0;
let pamperComplete = false;
let pamperLogStarted = false;

// Text pools keep the interactions playful without needing any saved state.
const pamperReactions = {
  headpats: [
    "Aww, such a good boy... *pats your head softly* ✨",
    "Soft hair, sweet boy, so obedient. Absolutely adorable."
  ],
  praises: [
    "Dedek worked so hard today. I am so proud of you.",
    "Good boy. You are so precious to me."
  ],
  sweets: [
    "Aaa~ open your mouth. This is the sweetest cake for my sweetest boyfriend."
  ],
  cuddle: [
    "Come closer to me. Dedek is safe, loved, and never has to be strong alone.",
    "Cuddle check passed. A sweet boy deserves to be held gently."
  ]
};

const affirmations = [
  { type: "Little note", text: "I love the way you get shy when I praise you. It makes me want to praise you even more." },
  { type: "Tiny moment", text: "When you get clingy, my whole heart goes soft. Please never hide that side from me." },
  { type: "Soft praise", text: "Good boy. You listen so sweetly, and it makes me want to take care of you better." },
  { type: "Reminder", text: "If your mind gets noisy, come back to this: I am here, and I am not leaving over one hard day." },
  { type: "Little note", text: "I like your cute little habits more than you probably realize." },
  { type: "Tiny moment", text: "I love when you trust me enough to be soft. That trust means everything to me." },
  { type: "Soft praise", text: "You are so precious when you try your best, even when you think nobody notices. I notice." },
  { type: "Reminder", text: "You do not have to perform for me. I love the real you, not a perfect version." },
  { type: "Little note", text: "Sometimes I just think about you randomly and smile like I have a secret." },
  { type: "Tiny moment", text: "Your sleepy, tired, quiet side is still lovable. I want that version of you too." },
  { type: "Soft praise", text: "You are my pretty boy, my sweet Dedek, and yes, I will keep reminding you." },
  { type: "Reminder", text: "You can ask for attention. You can ask for reassurance. You can ask for me." },
  { type: "Little note", text: "I love how your presence makes ordinary things feel warmer." },
  { type: "Tiny moment", text: "When you let me comfort you, it feels like you are placing your heart in my hands." },
  { type: "Soft praise", text: "I am proud of you for surviving days you did not know how to explain." },
  { type: "Reminder", text: "You are not too much for me. You are exactly the kind of soft I want to hold." },
  { type: "Little note", text: "If I could, I would keep a tiny pocket version of you with me everywhere." },
  { type: "Soft praise", text: "You are loved in the details, Dedek. Not just loudly, but carefully." },
  { type: "Reminder", text: "You can be clingy. You can be needy. You can want me close. I will not make you feel bad for needing love." },
  { type: "Soft praise", text: "Thank you for surviving the days that felt too heavy to name. I am so proud that you are still here, still trying." }
];

// Tiny Web Audio helpers: all effects are synthesized, so no audio files are needed.
function getAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  return audioContext;
}

function playTone({ frequency, duration, type = "sine", gain = 0.06, delay = 0 }) {
  if (isMuted) return;

  const context = getAudioContext();
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const volume = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function playSound(name) {
  if (name === "pop") {
    playTone({ frequency: 520, duration: 0.09, type: "triangle", gain: 0.05 });
    playTone({ frequency: 760, duration: 0.08, type: "sine", gain: 0.035, delay: 0.035 });
  }

  if (name === "sparkle") {
    [880, 1175, 1568, 2093].forEach((frequency, index) => {
      playTone({
        frequency,
        duration: 0.12,
        type: "sine",
        gain: 0.045,
        delay: index * 0.055
      });
    });
  }

  if (name === "success") {
    [523, 659, 784, 1046].forEach((frequency, index) => {
      playTone({
        frequency,
        duration: 0.16,
        type: "triangle",
        gain: 0.055,
        delay: index * 0.08
      });
    });
  }
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

// Creates short-lived floating emojis/stars at the tap position.
function burstParticles(x, y, amount = 12) {
  const symbols = ["🥺", "✨", "🎂", "🧸", "💌", "⭐"];

  for (let i = 0; i < amount; i += 1) {
    const particle = document.createElement("span");
    particle.className = "float-particle";
    particle.textContent = randomItem(symbols);
    particle.style.setProperty("--x", `${x}px`);
    particle.style.setProperty("--y", `${y}px`);
    particle.style.setProperty("--dx", `${Math.random() * 120 - 60}px`);
    particle.style.setProperty("--rise", `${90 + Math.random() * 70}px`);
    particle.style.setProperty("--rot", `${Math.random() * 120 - 60}deg`);
    particle.style.setProperty("--size", `${16 + Math.random() * 13}px`);
    particleLayer.appendChild(particle);
    particle.addEventListener("animationend", () => particle.remove());
  }
}

// Celebration burst for completed games after the homepage is unlocked.
function confetti() {
  const colors = ["#ff7fa4", "#75c0e0", "#ffd1dc", "#ffffff", "#b8e6d6"];

  for (let i = 0; i < 70; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.setProperty("--x", `${Math.random() * 100}vw`);
    piece.style.setProperty("--color", randomItem(colors));
    piece.style.setProperty("--dur", `${1.7 + Math.random() * 1.4}s`);
    piece.style.setProperty("--drift", `${Math.random() * 120 - 60}px`);
    particleLayer.appendChild(piece);
    piece.addEventListener("animationend", () => piece.remove());
  }
}

function updateMeter() {
  const meterFill = document.querySelector("#meterFill");
  const meterText = document.querySelector("#meterText");
  meterFill.style.width = `${happiness}%`;
  meterText.textContent = `${happiness}%`;
}

const pamperLogList = document.querySelector("#pamperLogList");
const pamperModal = document.querySelector("#pamperModal");
const pamperModalClose = document.querySelector("#pamperModalClose");

function addPamperLog(actionLabel, message) {
  if (!pamperLogList) return;

  if (!pamperLogStarted) {
    pamperLogList.replaceChildren();
    pamperLogStarted = true;
  }

  const item = document.createElement("p");
  item.textContent = `${actionLabel}: ${message}`;
  pamperLogList.appendChild(item);
  pamperLogList.scrollTop = pamperLogList.scrollHeight;
}

function openPamperModal() {
  if (!pamperModal) return;
  pamperModal.hidden = false;
  document.body.classList.add("lightbox-open");
}

function closePamperModal() {
  if (!pamperModal) return;
  pamperModal.hidden = true;
  document.body.classList.remove("lightbox-open");
}

function finishPamperGame() {
  if (pamperComplete) return;

  pamperComplete = true;
  playSound("success");
  confetti();
  openPamperModal();
}

if (pamperModalClose) {
  pamperModalClose.addEventListener("click", closePamperModal);
}

if (pamperModal) {
  pamperModal.addEventListener("click", (event) => {
    if (event.target === pamperModal) closePamperModal();
  });
}

function updateUnlockGate() {
  unlockProgress.textContent = `${unlockCount}/${unlockGoal} emojis`;
  unlockProgressFill.style.width = `${(unlockCount / unlockGoal) * 100}%`;

  if (unlockCount === unlockGoal) {
    unlockButton.classList.remove("is-locked");
    unlockButton.setAttribute("aria-disabled", "false");
    unlockButton.textContent = "Yes, Dedek wants to enter.. 🥺";
    unlockStatus.textContent = "Good boy. The door is open for Dedek ✨";
    playSound("success");
  }
}

document.querySelectorAll(".heart-target").forEach((heart) => {
  heart.addEventListener("click", () => {
    if (heart.classList.contains("caught")) return;

    heart.classList.add("caught");
    unlockCount += 1;
    playSound("pop");
    updateUnlockGate();
  });
});

unlockButton.addEventListener("click", () => {
  if (unlockCount < unlockGoal) {
    unlockStatus.textContent = "Not yet, Dedek. The emojis are not complete.";
    playSound("pop");
    return;
  }

  playSound("sparkle");
  unlockScreen.classList.add("hidden");
  document.body.classList.remove("gate-open");
});

muteToggle.addEventListener("click", () => {
  isMuted = !isMuted;
  muteToggle.textContent = isMuted ? "🔇" : "🔊";
  muteToggle.setAttribute("aria-label", isMuted ? "Unmute sound" : "Mute sound");
  if (!isMuted) playSound("pop");
});

document.querySelector("#letterToggle").addEventListener("click", (event) => {
  const letterCard = document.querySelector("#letterCard");
  letterCard.classList.toggle("open");
  event.currentTarget.textContent = letterCard.classList.contains("open")
    ? "You can read this while you sit on my lap, baby."
    : "Open it slowly, my love 💌";
  playSound("pop");
});

document.querySelectorAll(".pamper-button").forEach((button) => {
  button.addEventListener("click", (event) => {
    const action = event.currentTarget.dataset.action;
    const reaction = document.querySelector("#pamperReaction");
    const rect = event.currentTarget.getBoundingClientRect();
    const actionLabel = event.currentTarget.textContent.trim().replace(/\s+/g, " ");

    if (happiness < 100) {
      happiness = Math.min(100, happiness + 25);
      updateMeter();
    }

    const message = randomItem(pamperReactions[action]);
    reaction.textContent = message;
    addPamperLog(actionLabel, message);
    playSound(happiness === 100 ? "success" : "pop");
    burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 14);

    if (happiness === 100) {
      finishPamperGame();
    }
  });
});

document.querySelectorAll(".coupon").forEach((coupon) => {
  coupon.addEventListener("click", (event) => {
    coupon.classList.toggle("revealed");
    coupon.setAttribute("aria-pressed", String(coupon.classList.contains("revealed")));
    playSound(coupon.dataset.type === "zonk" ? "pop" : "sparkle");
    const rect = event.currentTarget.getBoundingClientRect();
    burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);
  });
});

const wishTrack = document.querySelector("#wishTrack");
const wishCards = Array.from(document.querySelectorAll(".wish-card"));
const wishDots = document.querySelector("#wishDots");
const wishPrev = document.querySelector("#wishPrev");
const wishNext = document.querySelector("#wishNext");
let activeWishIndex = 0;

function scrollToWish(index) {
  if (!wishTrack || wishCards.length === 0) return;

  activeWishIndex = Math.max(0, Math.min(index, wishCards.length - 1));
  wishCards[activeWishIndex].scrollIntoView({
    behavior: "smooth",
    block: "nearest",
    inline: "center"
  });
  updateWishDots();
}

function updateWishDots() {
  if (!wishDots) return;

  wishDots.querySelectorAll(".wish-dot").forEach((dot, index) => {
    dot.classList.toggle("active", index === activeWishIndex);
  });
}

function syncWishIndexFromScroll() {
  if (!wishTrack || wishCards.length === 0) return;

  const trackCenter = wishTrack.scrollLeft + wishTrack.clientWidth / 2;
  let closestIndex = 0;
  let closestDistance = Number.POSITIVE_INFINITY;

  wishCards.forEach((card, index) => {
    const cardCenter = card.offsetLeft + card.offsetWidth / 2;
    const distance = Math.abs(trackCenter - cardCenter);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  activeWishIndex = closestIndex;
  updateWishDots();
}

if (wishTrack && wishDots) {
  wishCards.forEach((_, index) => {
    const dot = document.createElement("span");
    dot.className = "wish-dot";
    if (index === 0) dot.classList.add("active");
    wishDots.appendChild(dot);
  });

  wishPrev.addEventListener("click", () => scrollToWish(activeWishIndex - 1));
  wishNext.addEventListener("click", () => scrollToWish(activeWishIndex + 1));
  wishTrack.addEventListener("scroll", () => window.requestAnimationFrame(syncWishIndexFromScroll));
}

const affirmationDeck = document.querySelector("#affirmationDeck");
const affirmationButton = document.querySelector("#affirmationButton");
const affirmationCount = document.querySelector("#affirmationCount");
let affirmationIndex = 0;
const seenAffirmations = new Set([0]);

function updateAffirmationCount() {
  if (!affirmationCount) return;
  affirmationCount.textContent = `Seen ${seenAffirmations.size}/${affirmations.length}`;
  if (affirmationButton && seenAffirmations.size === affirmations.length) {
    affirmationButton.textContent = "All notes read - surprise me again";
  }
}

function markAffirmationSeen(index) {
  seenAffirmations.add(index);
  updateAffirmationCount();
}

function scrollToAffirmation(index) {
  if (!affirmationDeck) return;

  const cards = Array.from(affirmationDeck.querySelectorAll(".affirmation-slide"));
  if (cards.length === 0) return;

  affirmationIndex = Math.max(0, Math.min(index, cards.length - 1));
  markAffirmationSeen(affirmationIndex);
  cards[affirmationIndex].scrollIntoView({
    behavior: "smooth",
    block: "nearest",
    inline: "center"
  });
}

function syncAffirmationIndexFromScroll() {
  if (!affirmationDeck) return;

  const cards = Array.from(affirmationDeck.querySelectorAll(".affirmation-slide"));
  const deckCenter = affirmationDeck.scrollLeft + affirmationDeck.clientWidth / 2;
  let closestIndex = 0;
  let closestDistance = Number.POSITIVE_INFINITY;

  cards.forEach((card, index) => {
    const cardCenter = card.offsetLeft + card.offsetWidth / 2;
    const distance = Math.abs(deckCenter - cardCenter);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  affirmationIndex = closestIndex;
  markAffirmationSeen(affirmationIndex);
}

if (affirmationDeck) {
  affirmations.forEach((affirmation) => {
    const card = document.createElement("article");
    card.className = "affirmation-slide";
    card.innerHTML = `
      <span class="affirmation-type">${affirmation.type}</span>
      <p>${affirmation.text}</p>
    `;
    affirmationDeck.appendChild(card);
  });

  updateAffirmationCount();
  affirmationDeck.addEventListener("scroll", () => {
    window.requestAnimationFrame(syncAffirmationIndexFromScroll);
  });
}

if (affirmationButton) {
  affirmationButton.addEventListener("click", (event) => {
    const unreadIndexes = affirmations
      .map((_, index) => index)
      .filter((index) => !seenAffirmations.has(index));
    const source = unreadIndexes.length > 0
      ? unreadIndexes
      : affirmations.map((_, index) => index).filter((index) => index !== affirmationIndex);
    let nextIndex = source[Math.floor(Math.random() * source.length)];

    if (typeof nextIndex !== "number") {
      nextIndex = affirmationIndex;
    }

    scrollToAffirmation(nextIndex);
    playSound("pop");
    const rect = event.currentTarget.getBoundingClientRect();
    burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);
  });
}

const todoItems = Array.from(document.querySelectorAll(".todo-item input"));
const todoCount = document.querySelector("#todoCount");
let todoCelebrated = false;

function updateTodoCount() {
  if (!todoCount || todoItems.length === 0) return;

  const completed = todoItems.filter((item) => item.checked).length;
  todoCount.textContent = `${completed}/${todoItems.length}`;

  if (completed === todoItems.length && !todoCelebrated) {
    todoCelebrated = true;
    playSound("success");
    confetti();
  }
}

todoItems.forEach((item) => {
  item.addEventListener("change", () => {
    playSound(item.checked ? "pop" : "sparkle");
    updateTodoCount();
  });
});

const cuddleButton = document.querySelector("#cuddleButton");
const cuddleMessage = document.querySelector("#cuddleMessage");
const closingReveal = document.querySelector("#closingReveal");
const closingPromises = document.querySelectorAll(".closing-promise");
const closingMessages = {
  choose: "I choose you on your soft days, clingy days, quiet days, and every version of you in between.",
  proud: "I am proud of you for trying, growing, surviving hard moments, and still staying so sweet.",
  safe: "You are safe with me. You can rest your heart here without pretending to be okay."
};
const cuddleMessages = [
  "Virtual hug redeemed. Dedek is being held very gently now.",
  "Hug redeemed with forehead kisses and slow back rubs.",
  "Come here, birthday boy. Your hug is ready and it is extra warm.",
  "Virtual hug locked in. No overthinking allowed for the next few minutes.",
  "Dedek is officially wrapped in love. Redeem another whenever you need."
];
let cuddleIndex = 0;

closingPromises.forEach((button) => {
  button.addEventListener("click", (event) => {
    const key = event.currentTarget.dataset.closing;
    closingPromises.forEach((promiseButton) => promiseButton.classList.remove("active"));
    event.currentTarget.classList.add("active");
    if (closingReveal) {
      closingReveal.textContent = closingMessages[key];
    }
    playSound("pop");
    const rect = event.currentTarget.getBoundingClientRect();
    burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);
  });
});

if (cuddleButton && cuddleMessage) {
  cuddleButton.addEventListener("click", (event) => {
    cuddleMessage.textContent = cuddleMessages[cuddleIndex];
    cuddleIndex = (cuddleIndex + 1) % cuddleMessages.length;
    cuddleButton.textContent = "Redeem another virtual hug";
    playSound("success");
    const rect = event.currentTarget.getBoundingClientRect();
    burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
  });
}

const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightboxImage");
const lightboxCaption = document.querySelector("#lightboxCaption");
const lightboxClose = document.querySelector("#lightboxClose");

document.querySelectorAll(".polaroid").forEach((frame) => {
  frame.addEventListener("click", () => {
    const image = frame.querySelector("img");
    const note = frame.dataset.note || image.alt;
    lightboxImage.src = image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = note;
    lightbox.classList.add("open");
    document.body.classList.add("lightbox-open");
    playSound("pop");
  });
});

function closeLightbox() {
  lightbox.classList.remove("open");
  document.body.classList.remove("lightbox-open");
  lightboxImage.src = "";
  lightboxCaption.textContent = "";
}

lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && pamperModal && !pamperModal.hidden) {
    closePamperModal();
    return;
  }

  if (event.key === "Escape" && lightbox.classList.contains("open")) {
    closeLightbox();
  }
});

document.addEventListener("click", (event) => {
  if (document.body.classList.contains("gate-open")) return;

  const touchTarget = event.target.closest("button, .polaroid");
  if (!touchTarget) return;

  const rect = touchTarget.getBoundingClientRect();
  burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 5);
});

updateMeter();
