const beeField = document.querySelector('#bee-field');
const motionToggle = document.querySelector('#motion-toggle');
const motionLabel = document.querySelector('#motion-label');
const songInput = document.querySelector('#song-input');
const selectSong = document.querySelector('#select-song');
const playButton = document.querySelector('#play-button');
const playIconUse = document.querySelector('#play-icon-use');
const audio = document.querySelector('#audio');
const trackStatus = document.querySelector('#track-status');
const progressCircle = document.querySelector('#progress-circle');
const toast = document.querySelector('#toast');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const progressLength = 182.21;
let flights = [];
let motionEnabled = !reducedMotion.matches;
let objectUrl = null;
let selectedFileName = 'Кто пчёлок уважает';
let hasSong = true;
let toastTimer = 0;
let resizeTimer = 0;

const random = (min, max) => min + Math.random() * (max - min);

function beeMarkup() {
  return `
    <svg viewBox="0 0 90 72" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path class="wing wing-left" d="M43 36C25 35 9 24 14 11C20-2 41 10 48 32Z"/>
      <path class="wing wing-right" d="M48 33C51 12 67 2 77 10C88 20 69 36 51 39Z"/>
      <path d="M21 42l-10 5 11 4" fill="var(--p-bee-dark)"/>
      <ellipse cx="45" cy="43" rx="25" ry="16" fill="var(--p-honey)" stroke="var(--p-bee-dark)" stroke-width="1.2"/>
      <path d="M30 30c-4 7-4 17 1 25l8-2c-4-7-4-15 0-25z" fill="var(--p-bee-dark)"/>
      <path d="M46 28c-4 9-4 20 0 31l9-3c-3-9-3-17 1-26z" fill="var(--p-bee-dark)"/>
      <path d="M36 57l-2 7m16-6 2 7" fill="none" stroke="var(--p-bee-dark)" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="68" cy="42" r="12" fill="var(--p-honey)" stroke="var(--p-bee-dark)" stroke-width="1.2"/>
      <path d="M69 31c0-7 3-11 7-14m-14 15c-1-6 0-10 3-14" fill="none" stroke="var(--p-bee-dark)" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="76" cy="17" r="2.2" fill="var(--p-bee-dark)"/>
      <circle cx="65" cy="18" r="2.2" fill="var(--p-bee-dark)"/>
      <circle cx="72" cy="39" r="1.8" fill="var(--p-bee-dark)"/>
      <path d="M70 46c2 2 5 2 7-1" fill="none" stroke="var(--p-bee-dark)" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`;
}

function createFlight(element, index, width, height) {
  const pointCount = 12;
  const startAngle = random(0, Math.PI * 2);
  const centerX = random(width * 0.2, width * 0.8);
  const centerY = random(height * 0.18, height * 0.82);
  const radiusX = random(width * 0.18, width * 0.48);
  const radiusY = random(height * 0.12, height * 0.34);
  const wobble = random(18, 48);
  const direction = index % 2 === 0 ? 1 : -1;
  const keyframes = [];

  for (let i = 0; i <= pointCount; i += 1) {
    const angle = startAngle + direction * (i / pointCount) * Math.PI * 2;
    const x = centerX + Math.cos(angle) * radiusX + Math.sin(angle * 2) * wobble;
    const y = centerY + Math.sin(angle) * radiusY + Math.cos(angle * 3) * wobble * 0.45;
    const derivativeX = -Math.sin(angle) * radiusX * direction + Math.cos(angle * 2) * wobble * 2 * direction;
    const facing = derivativeX >= 0 ? 1 : -1;
    const bank = Math.sin(angle) * 12;
    keyframes.push({
      transform: `translate3d(${x}px, ${y}px, 0) rotate(${bank}deg) scaleX(${facing})`,
      offset: i / pointCount
    });
  }

  const flight = element.animate(keyframes, {
    duration: random(19000, 36000),
    iterations: Infinity,
    easing: 'linear'
  });
  flight.currentTime = random(0, 25000);
  return flight;
}

function setupBees() {
  flights.forEach((flight) => flight.cancel());
  flights = [];
  beeField.replaceChildren();

  const width = window.innerWidth;
  const height = window.innerHeight;
  const count = width < 700 ? 7 : 12;

  for (let i = 0; i < count; i += 1) {
    const bee = document.createElement('div');
    bee.className = 'bee';
    bee.style.width = `${random(28, 46)}px`;
    bee.style.opacity = random(0.76, 0.98).toFixed(2);
    bee.innerHTML = beeMarkup();
    beeField.appendChild(bee);

    if (motionEnabled) {
      flights.push(createFlight(bee, i, width, height));
    } else {
      bee.style.transform = `translate3d(${random(20, Math.max(30, width - 70))}px, ${random(30, Math.max(40, height - 80))}px, 0)`;
    }
  }
}

function syncMotionControl() {
  motionToggle.setAttribute('aria-pressed', String(!motionEnabled));
  motionLabel.textContent = motionEnabled ? 'Пчёлки летают' : 'Пчёлки остановлены';
  document.body.classList.toggle('bees-paused', !motionEnabled);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3600);
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function setPlayState(isPlaying) {
  playIconUse.setAttribute('href', isPlaying ? '#icon-pause' : '#icon-play');
  playButton.setAttribute('aria-label', isPlaying ? 'Поставить песню на паузу' : 'Включить песню');
}

async function playSong() {
  if (!hasSong) {
    songInput.click();
    return;
  }

  try {
    await audio.play();
  } catch (error) {
    setPlayState(false);
    trackStatus.textContent = 'Нажмите кнопку воспроизведения, чтобы включить песню';
    if (error.name === 'NotAllowedError') {
      showToast('Браузер разрешит звук после нажатия кнопки.');
    } else if (error.name !== 'AbortError') {
      showToast('Не удалось запустить MP3. Попробуйте пересохранить файл.');
    }
  }
}

function chooseSong() {
  songInput.click();
}

selectSong.addEventListener('click', chooseSong);
playButton.addEventListener('click', () => {
  if (!hasSong || audio.paused) {
    playSong();
  } else {
    audio.pause();
  }
});

songInput.addEventListener('change', async () => {
  const file = songInput.files?.[0];
  if (!file) return;

  const looksLikeMp3 = /\.mp3$/i.test(file.name) || ['audio/mpeg', 'audio/mp3'].includes(file.type);
  if (!looksLikeMp3) {
    songInput.value = '';
    showToast('Нужен файл в формате MP3.');
    return;
  }

  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(file);
  selectedFileName = file.name;
  hasSong = true;
  audio.src = objectUrl;
  audio.load();
  trackStatus.textContent = `Загружаем · ${selectedFileName}`;
  selectSong.querySelector('span').textContent = 'Сменить MP3';
  await playSong();
});

audio.addEventListener('loadedmetadata', () => {
  const duration = formatTime(audio.duration);
  trackStatus.textContent = `${selectedFileName}${duration ? ` · ${duration}` : ''}`;
});

audio.addEventListener('play', () => {
  setPlayState(true);
  trackStatus.textContent = `Играет · ${selectedFileName}`;
  flights.forEach((flight) => flight.updatePlaybackRate(1.1));
});

audio.addEventListener('pause', () => {
  setPlayState(false);
  if (hasSong) trackStatus.textContent = `Пауза · ${selectedFileName}`;
  flights.forEach((flight) => flight.updatePlaybackRate(1));
});

audio.addEventListener('timeupdate', () => {
  const progress = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.currentTime / audio.duration : 0;
  progressCircle.style.strokeDashoffset = String(progressLength * (1 - progress));
});

audio.addEventListener('error', () => {
  if (!hasSong) return;
  hasSong = false;
  setPlayState(false);
  trackStatus.textContent = 'Не удалось прочесть MP3. Выберите другой файл';
  showToast('Файл повреждён или сохранён не в формате MP3.');
});

motionToggle.addEventListener('click', () => {
  motionEnabled = !motionEnabled;
  syncMotionControl();
  if (motionEnabled) {
    setupBees();
  } else {
    flights.forEach((flight) => flight.pause());
  }
});

document.addEventListener('visibilitychange', () => {
  if (!motionEnabled) return;
  flights.forEach((flight) => {
    if (document.hidden) flight.pause();
    else flight.play();
  });
});

window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(setupBees, 250);
});

reducedMotion.addEventListener('change', (event) => {
  if (!event.matches) return;
  motionEnabled = false;
  syncMotionControl();
  setupBees();
});

window.addEventListener('beforeunload', () => {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
});

syncMotionControl();
setupBees();
playSong();
