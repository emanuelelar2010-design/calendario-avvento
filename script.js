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
let openedDays = [];
try {
  openedDays = JSON.parse(localStorage.getItem("openedAdventDays") || "[]");
} catch (e) {
  openedDays = [];
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 2600);
}

function extractDriveFileId(input) {
  if (!input) return "";
  const trimmed = String(input).trim();
  const match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  const idParam = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParam) return idParam[1];
  return trimmed;
}

function extractYouTubeId(input) {
  if (!input) return "";
  const trimmed = String(input).trim();
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (shortMatch) return shortMatch[1];
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (watchMatch) return watchMatch[1];
  const embedMatch = trimmed.match(/\/(?:embed|shorts)\/([a-zA-Z0-9_-]{6,})/);
  if (embedMatch) return embedMatch[1];
  return trimmed;
}

function getDayContent(dayNum) {
  const daysObj = (typeof ADVENT_DAYS === "object" && ADVENT_DAYS !== null) ? ADVENT_DAYS : {};
  const custom = daysObj[dayNum] || {};
  return {
    day: dayNum,
    title: custom.title || `Giorno ${dayNum}`,
    letter: custom.letter || "Lettera in preparazione...",
    coupon: custom.coupon || "",
    photos: Array.isArray(custom.photos) ? custom.photos : [],
    drivePhotos: Array.isArray(custom.drivePhotos) ? custom.drivePhotos : [],
    driveVideo: custom.driveVideo || "",
    youtubeVideo: custom.youtubeVideo || "",
    videoPath: `media/${dayNum}.mp4`,
    photoPath: `media/${dayNum}.jpg`
  };
}

function renderCalendar() {
  if (!grid) return;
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
  if (data.coupon && String(data.coupon).trim() !== "") {
    document.getElementById("modal-coupon").textContent = data.coupon;
    couponWrapper.style.display = "block";
  } else {
    couponWrapper.style.display = "none";
  }

  const mediaContainer = document.getElementById("modal-media");
  mediaContainer.innerHTML = "";

  // 1. Video da Google Drive
  const driveId = extractDriveFileId(data.driveVideo);
  if (driveId) {
    const iframeEl = document.createElement("iframe");
    iframeEl.src = `https://drive.google.com/file/d/${driveId}/preview`;
    iframeEl.allow = "autoplay; fullscreen";
    iframeEl.allowFullscreen = true;
    iframeEl.style.width = "100%";
    iframeEl.style.aspectRatio = "16 / 9";
    iframeEl.style.border = "0";
    iframeEl.style.borderRadius = "12px";
    mediaContainer.appendChild(iframeEl);
  }

  // 2. Canzone / video da YouTube
  const ytId = extractYouTubeId(data.youtubeVideo);
  if (ytId) {
    const ytIframe = document.createElement("iframe");
    ytIframe.src = `https://www.youtube.com/embed/${ytId}`;
    ytIframe.title = `Canzone del giorno ${data.day}`;
    ytIframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    ytIframe.allowFullscreen = true;
    ytIframe.style.width = "100%";
    ytIframe.style.aspectRatio = "16 / 9";
    ytIframe.style.border = "0";
    ytIframe.style.borderRadius = "12px";
    mediaContainer.appendChild(ytIframe);
  }

  // 3. Video locale in cartella media/N.mp4
  const videoEl = document.createElement("video");
  videoEl.controls = true;
  videoEl.playsInline = true;
  videoEl.preload = "metadata";
  videoEl.src = data.videoPath;
  videoEl.onerror = () => videoEl.remove();
  mediaContainer.appendChild(videoEl);

  // 4. Lista foto locali in data.photos oppure media/N.jpg
  const photoList = data.photos.length > 0 ? data.photos : [data.photoPath];
  photoList.forEach((src, index) => {
    if (!src || String(src).trim() === "") return;
    const imgEl = document.createElement("img");
    imgEl.alt = `Ricordo ${index + 1} del ${data.day} dicembre`;
    imgEl.src = String(src).trim();
    imgEl.onerror = () => imgEl.remove();
    mediaContainer.appendChild(imgEl);
  });

  // 5. Foto da Google Drive in data.drivePhotos
  data.drivePhotos.forEach((link, index) => {
    const drivePhotoId = extractDriveFileId(link);
    if (!drivePhotoId) return;
    const driveImgEl = document.createElement("img");
    driveImgEl.alt = `Foto Drive ${index + 1} del ${data.day} dicembre`;
    driveImgEl.src = `https://drive.google.com/thumbnail?id=${drivePhotoId}&sz=w1600`;
    driveImgEl.onerror = () => driveImgEl.remove();
    mediaContainer.appendChild(driveImgEl);
  });

  if (!openedDays.includes(data.day)) {
    openedDays.push(data.day);
    try {
      localStorage.setItem("openedAdventDays", JSON.stringify(openedDays));
    } catch (e) {}
    cardElement.classList.add("opened");
  }

  modal.classList.remove("hidden");
}

function closeModal() {
  const activeVideo = modal.querySelector("video");
  if (activeVideo) activeVideo.pause();

  const iframes = modal.querySelectorAll("iframe");
  iframes.forEach((frame) => {
    const currentSrc = frame.src;
    frame.src = "";
    frame.src = currentSrc;
  });

  modal.classList.add("hidden");
}

if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
if (modalBackdrop) modalBackdrop.addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

renderCalendar();

