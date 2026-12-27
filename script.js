(() => {
  "use strict";

  const scenes = Array.from(document.querySelectorAll(".scene"));
  const progressTrack = document.getElementById("progress-track");
  const stopNames = ["Market", "Valley & library", "Mandir", "Tram"];
  let currentScene = 0;
  let audioContext = null;
  let ambientTimer = null;
  let soundOn = false;
  let bellRung = false;
  let diyaCount = 0;
  let tramArrived = false;
  const collected = new Set();

  const items = [
    { name: "Silver jhumkas", category: "A little sparkle", icon: "ear", note: "A little sparkle for the one who lights up every room." },
    { name: "Bohemian crystal pendant", category: "Mountain magic", icon: "gem", note: "This caught the light just like your smile does." },
    { name: "Vintage hairpin", category: "A timeless treasure", icon: "sparkles", note: "A tiny treasure for my favourite person." },
    { name: "Crochet tulips", category: "Made by hand", icon: "flower-2", note: "Flowers that last, for someone who makes every day bloom." },
    { name: "Pearl-handle crochet pouch", category: "Soft & lovely", icon: "handbag", note: "A soft little something, picked with you in mind." },
    { name: "Cozy crochet scarf", category: "Warm as a hug", icon: "scarf", note: "For keeping you warm—though I’d rather lend you my jacket." }
  ];

  function renderProgress() {
    progressTrack.replaceChildren();
    stopNames.forEach((name, index) => {
      const stop = document.createElement("span");
      stop.className = "progress-stop";
      const sceneForStop = [1, 2, 4, 5][index];
      const stopIsCurrent = currentScene === sceneForStop || (index === 1 && currentScene === 3);
      if (stopIsCurrent) stop.classList.add("is-current");
      if (currentScene > sceneForStop || currentScene === 6) stop.classList.add("is-done");
      stop.setAttribute("aria-label", `${name}${stopIsCurrent ? ", current stop" : ""}`);
      stop.innerHTML = '<span class="stop-dot"></span><span class="stop-label"></span>';
      stop.querySelector(".stop-label").textContent = name;
      progressTrack.append(stop);
    });
    const stopNumber = currentScene === 0 ? 0 : currentScene === 1 ? 1 : currentScene <= 3 ? 2 : currentScene === 4 ? 3 : 4;
    progressTrack.setAttribute("aria-label", `${currentScene === 0 ? "Welcome" : currentScene === 6 ? "Date complete" : `Stop ${stopNumber} of 4`}`);
  }

  function showScene(index) {
    if (!Number.isInteger(index) || index < 0 || index >= scenes.length) return;
    currentScene = index;
    scenes.forEach((scene, i) => {
      const isActive = i === index;
      scene.hidden = !isActive;
      scene.classList.toggle("active", isActive);
      if (isActive) scene.scrollTop = 0;
    });
    renderProgress();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderItems() {
    const holder = document.getElementById("market-items");
    items.forEach((item, index) => {
      const button = document.createElement("button");
      button.className = "market-item";
      button.type = "button";
      button.dataset.itemIndex = String(index);
      button.setAttribute("aria-pressed", "false");
      const art = document.createElement("span");
      art.className = "item-art";
      if (item.icon === "scarf") {
        art.innerHTML = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7c0 7 3 10 9 10h4v7h-5c-4 0-6-2-7-5"/><path d="M8 5v4m0 12v5m14-14v4m0 8v3"/></svg>';
      } else {
        art.innerHTML = `<i data-lucide="${item.icon}" aria-hidden="true"></i>`;
      }
      const title = document.createElement("strong");
      title.textContent = item.name;
      const category = document.createElement("small");
      category.textContent = item.category;
      const mark = document.createElement("span");
      mark.className = "collect-mark";
      mark.textContent = "＋ COLLECT";
      button.append(art, title, category, mark);
      button.addEventListener("click", () => collectItem(index, button));
      holder.append(button);
    });
    if (window.lucide) window.lucide.createIcons();
  }

  function collectItem(index, button) {
    const item = items[index];
    const isCollected = collected.has(index);
    if (isCollected) {
      collected.delete(index);
      button.classList.remove("is-collected");
      button.setAttribute("aria-pressed", "false");
      button.querySelector(".collect-mark").textContent = "＋ COLLECT";
    } else {
      collected.add(index);
      button.classList.add("is-collected");
      button.setAttribute("aria-pressed", "true");
      button.querySelector(".collect-mark").textContent = "✓ COLLECTED";
    }
    document.getElementById("market-comment").textContent = isCollected
      ? "A treasure returned to the stall. Pick another if you like."
      : item.note;
    document.getElementById("basket-badge").textContent = String(collected.size);
    document.getElementById("basket-count").textContent = collected.size
      ? `${collected.size} ${collected.size === 1 ? "treasure" : "treasures"} in your basket`
      : "Your basket is waiting";
    const basket = document.getElementById("basket-items");
    basket.replaceChildren();
    collected.forEach((itemIndex) => {
      const chip = document.createElement("span");
      chip.className = "basket-chip";
      chip.textContent = items[itemIndex].name;
      basket.append(chip);
    });
  }

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => showScene(Number(button.dataset.go)));
  });

  document.querySelectorAll(".hotspot").forEach((button) => {
    button.addEventListener("click", () => {
      document.getElementById("hotspot-note").textContent = button.dataset.note;
      button.classList.add("visited");
    });
  });

  const letterDialog = document.getElementById("letter-dialog");
  const storyBook = document.getElementById("story-book");
  const closeLetter = document.getElementById("close-letter");
  storyBook.addEventListener("click", () => {
    letterDialog.hidden = false;
    closeLetter.focus();
  });
  closeLetter.addEventListener("click", () => {
    letterDialog.hidden = true;
    storyBook.focus();
  });
  letterDialog.addEventListener("click", (event) => {
    if (event.target === letterDialog) {
      letterDialog.hidden = true;
      storyBook.focus();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !letterDialog.hidden) {
      letterDialog.hidden = true;
      storyBook.focus();
    }
  });

  function playTone(frequency, duration, type, volume) {
    if (!audioContext || !soundOn) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume || 0.035, audioContext.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration + 0.03);
  }

  function playChime() {
    playTone(659.25, 1.2, "sine", 0.025);
    window.setTimeout(() => playTone(783.99, 1.4, "sine", 0.018), 130);
  }

  const soundToggle = document.getElementById("sound-toggle");
  soundToggle.addEventListener("click", async () => {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        soundToggle.setAttribute("aria-label", "Ambient audio is not supported by this browser");
        return;
      }
      audioContext = new AudioContextClass();
    }
    if (soundOn) {
      soundOn = false;
      window.clearInterval(ambientTimer);
      ambientTimer = null;
      await audioContext.suspend();
    } else {
      await audioContext.resume();
      soundOn = true;
      playChime();
      ambientTimer = window.setInterval(() => {
        if (soundOn) playTone([261.63, 329.63, 392][Math.floor(Math.random() * 3)], 2.6, "sine", 0.008);
      }, 3200);
    }
    soundToggle.setAttribute("aria-pressed", String(soundOn));
    soundToggle.setAttribute("aria-label", soundOn ? "Turn off ambient sound" : "Turn on ambient sound");
    soundToggle.querySelector("svg")?.remove();
    soundToggle.insertAdjacentHTML("afterbegin", soundOn
      ? '<i data-lucide="volume-2" aria-hidden="true"></i>'
      : '<i data-lucide="volume-x" aria-hidden="true"></i>');
    soundToggle.querySelector(".sound-label").textContent = soundOn ? "Sound on" : "Sound off";
    if (window.lucide) window.lucide.createIcons();
  });

  document.getElementById("temple-bell").addEventListener("click", (event) => {
    bellRung = true;
    event.currentTarget.classList.remove("rung");
    void event.currentTarget.offsetWidth;
    event.currentTarget.classList.add("rung");
    playTone(523.25, 1.4, "triangle", 0.045);
    document.getElementById("temple-hint").textContent = diyaCount ? "A wish, carried softly into the mountains." : "Now light a diya for our wish.";
    updateBlessing();
  });

  document.querySelectorAll(".diya").forEach((diya) => {
    diya.addEventListener("click", () => {
      if (!diya.classList.contains("lit")) {
        diya.classList.add("lit");
        diyaCount += 1;
        playTone(783.99, 0.8, "sine", 0.022);
      }
      document.getElementById("temple-hint").textContent = bellRung
        ? "A wish, carried softly into the mountains."
        : "Beautiful. Ring the bell to complete your wish.";
      updateBlessing();
    });
  });

  function updateBlessing() {
    if (!bellRung || diyaCount < 1) return;
    document.getElementById("blessing").hidden = false;
    document.getElementById("temple-hint").textContent = "May this little light stay with us.";
  }

  const peakButton = document.getElementById("peak-button");
  peakButton.addEventListener("click", () => {
    if (tramArrived) return;
    tramArrived = true;
    peakButton.disabled = true;
    peakButton.innerHTML = 'Enjoying the ride <i data-lucide="sparkles" aria-hidden="true"></i>';
    document.getElementById("tram-car").classList.add("moving");
    if (window.lucide) window.lucide.createIcons();
    window.setTimeout(() => {
      document.getElementById("peak-message").hidden = false;
      document.getElementById("ring-box").hidden = false;
      peakButton.hidden = true;
      document.getElementById("tram-footer").textContent = "There’s something I’ve been wanting to ask…";
      playChime();
    }, 4300);
  });

  document.getElementById("ring-box").addEventListener("click", (event) => {
    event.currentTarget.classList.add("open");
    window.setTimeout(() => {
      document.getElementById("proposal").hidden = false;
    }, 500);
  });

  document.getElementById("yes-button").addEventListener("click", () => {
    const burst = document.getElementById("heart-burst");
    burst.replaceChildren();
    for (let i = 0; i < 38; i += 1) {
      const heart = document.createElement("span");
      heart.textContent = ["♡", "✦", "❄", "♥"][i % 4];
      heart.style.left = `${Math.random() * 100}%`;
      heart.style.setProperty("--duration", `${2.3 + Math.random() * 2.2}s`);
      heart.style.setProperty("--size", `${12 + Math.random() * 17}px`);
      heart.style.setProperty("--drift", `${Math.random() * 130 - 65}px`);
      heart.style.setProperty("--spin", `${Math.random() * 90 - 45}deg`);
      heart.style.animationDelay = `${Math.random() * 0.8}s`;
      burst.append(heart);
    }
    playChime();
    window.setTimeout(() => showScene(6), 1300);
  });

  document.getElementById("restart-button").addEventListener("click", () => {
    collected.clear();
    renderItems();
    document.getElementById("basket-badge").textContent = "0";
    document.getElementById("basket-count").textContent = "Your basket is waiting";
    document.getElementById("basket-items").replaceChildren();
    document.getElementById("market-comment").textContent = "Choose a treasure and I’ll tell you why it made me think of you.";
    bellRung = false;
    diyaCount = 0;
    tramArrived = false;
    document.getElementById("temple-bell").classList.remove("rung");
    document.querySelectorAll(".diya").forEach((diya) => diya.classList.remove("lit"));
    document.getElementById("blessing").hidden = true;
    document.getElementById("temple-hint").textContent = "Ring the bell, then light a diya.";
    document.getElementById("tram-car").classList.remove("moving");
    document.getElementById("peak-message").hidden = true;
    document.getElementById("ring-box").hidden = true;
    document.getElementById("ring-box").classList.remove("open");
    document.getElementById("proposal").hidden = true;
    document.getElementById("heart-burst").replaceChildren();
    peakButton.hidden = false;
    peakButton.disabled = false;
    peakButton.innerHTML = 'Arrive at the peak <i data-lucide="arrow-up-right" aria-hidden="true"></i>';
    document.getElementById("tram-footer").textContent = "The view is almost as lovely as you.";
    if (window.lucide) window.lucide.createIcons();
    showScene(0);
  });

  function startSnow() {
    const canvas = document.getElementById("snow");
    const context = canvas.getContext("2d");
    if (!context) return;
    let width = 0;
    let height = 0;
    const flakes = [];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const desired = Math.min(100, Math.round(width * height / 12500));
      while (flakes.length < desired) {
        flakes.push({ x: Math.random() * width, y: Math.random() * height, radius: .6 + Math.random() * 1.8, speed: .3 + Math.random() * .75, drift: (Math.random() - .5) * .45, opacity: .28 + Math.random() * .55 });
      }
      flakes.length = desired;
    }

    function draw() {
      context.clearRect(0, 0, width, height);
      flakes.forEach((flake) => {
        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(246, 249, 250, ${flake.opacity})`;
        context.fill();
        if (!reducedMotion) {
          flake.y += flake.speed;
          flake.x += flake.drift + Math.sin(flake.y * .012) * .18;
          if (flake.y > height + 4) { flake.y = -4; flake.x = Math.random() * width; }
          if (flake.x > width + 4) flake.x = -4;
          if (flake.x < -4) flake.x = width + 4;
        }
      });
      window.requestAnimationFrame(draw);
    }

    window.addEventListener("resize", resize, { passive: true });
    resize();
    draw();
  }

  renderItems();
  renderProgress();
  if (window.lucide) window.lucide.createIcons();
  startSnow();
})();
