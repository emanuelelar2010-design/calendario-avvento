const grid = document.getElementById("calendar-grid");
const modal = document.getElementById("day-modal");
const modalBackdrop = document.getElementById("modal-backdrop");
const closeModalBtn = document.getElementById("close-modal");
const toast = document.getElementById("toast");

// Aggiungi ?preview=1 all'URL per testare tutte le caselle
const urlParams = new URLSearchParams(window.location.search);
const isPreviewMode = urlParams.get("preview") === "1";

function getUnlockedMaxDay() {
  if (isPreviewMode) return 25;

  const now = new Date();
  const month = now.getMonth(); // Dicembre = 11
  const date = now.getDate();

  if (month === 11) {
    return Math.min(date, 25);
  }
  return 0;
}

const maxUnlockedDay = getUnlockedMaxDay();
const openedDays = JSON.parse(localStorage.getItem("openedAdventDays") || "[]");

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 2600);
}

function getDayContent(dayNum) {
  const custom = ADVENT_DAYS[dayNum] || {};
  return {
    day: dayNum,
    title: custom.title || `Giorno ${dayNum}`,
    letter: custom.letter || "Lettera in preparazione...",
    coupon: custom.coupon || "",
    videoPath: `media/${dayNum}.mp4`,
    photoPath: `media/${dayNum}.jpg`
  };
}

function renderCalendar() {
  grid.innerHTML = "";

  for (let dayNum = 1; dayNum <= 25; dayNum++) {
    const dayData = getDayContent(dayNum);
    const card = document.createElement("div");
    card.classList.add("day-card");

    if (dayNum === 24) {
      card.classList.add("day-24");
    } else if (dayNum % 2 !== 0) {
      card.classList.add("odd");
    } else {
      card.classList.add("even");
    }

    if (dayNum === 25) {
      card.classList.add("day-25");
    }

    const isUnlocked = dayNum <= maxUnlockedDay;
    if (!isUnlocked) {
      card.classList.add("locked");
    }
    if (openedDays.includes(dayNum)) {
      card.classList.add("opened");
    }

    card.innerHTML = `
      <span class="day-number">${dayNum}</span>
      <span class="day-status">${isUnlocked ? "Apri" : "🔒 " + dayNum + " Dic"}</span>
    `;

    card.addEventListener("click", () => {
      if (!isUnlocked) {
        showToast(`Questa casella si apre il ${dayNum} dicembre 🎄`);
        return;
      }
      openDayModal(dayData, card);
    });

    grid.appendChild(card);
  }
}

function openDayModal(data, cardElement) {
  document.getElementById("modal-day-badge").textContent = `${data.day} Dicembre`;
  document.getElementById("modal-title").textContent = data.title;
  document.getElementById("modal-letter").textContent = data.letter;

  const couponWrapper = document.getElementById("modal-coupon-wrapper");
  if (data.coupon && data.coupon.trim() !== "") {
    document.getElementById("modal-coupon").textContent = data.coupon;
    couponWrapper.style.display = "block";
  } else {
    couponWrapper.style.display = "none";
  }

  const mediaContainer = document.getElementById("modal-media");
  mediaContainer.innerHTML = "";

  // Carica media/N.mp4 solo se esiste nel repository
  const videoEl = document.createElement("video");
  videoEl.controls = true;
  videoEl.playsInline = true;
  videoEl.preload = "metadata";
  videoEl.src = data.videoPath;
  videoEl.onerror = () => videoEl.remove();
  mediaContainer.appendChild(videoEl);

  // Carica media/N.jpg solo se esiste nel repository
  const imgEl = document.createElement("img");
  imgEl.alt = `Ricordo del ${data.day} dicembre`;
  imgEl.src = data.photoPath;
  imgEl.onerror = () => imgEl.remove();
  mediaContainer.appendChild(imgEl);

  if (!openedDays.includes(data.day)) {
    openedDays.push(data.day);
    localStorage.setItem("openedAdventDays", JSON.stringify(openedDays));
    cardElement.classList.add("opened");
  }

  modal.classList.remove("hidden");
}

function closeModal() {
  const activeVideo = modal.querySelector("video");
  if (activeVideo) activeVideo.pause();
  modal.classList.add("hidden");
}

closeModalBtn.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

renderCalendar();