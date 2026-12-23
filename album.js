const $ = selector => document.querySelector(selector);
const stage = $('#album');
const spread = document.querySelectorAll('.spread section');
const pages = [
  [{ p: [1], v: 1 }, { p: [2, 3], v: 2 }],
  [{ p: [4], v: 3, c: 'dù seo thì anh vẫn yêuuu em' }, { p: [5], v: 4 }],
  [{ p: [6, 7], v: 5 }, { p: [8, 9], v: 6 }],
  [{ p: [10, 11], v: 7 }, { p: [12], v: 8 }],
  [{ p: [13, 14], v: 9 }, { p: [15], v: 10 }]
];
const records = window.recordings || {};
const photoViewer = $('.photo-viewer');
const viewerImage = photoViewer.querySelector('img');
const zoomButton = $('#zoom-photo');

function togglePhotoZoom() {
  const zoomed = photoViewer.classList.toggle('zoomed');
  zoomButton.textContent = zoomed ? 'Thu nhỏ' : 'Phóng to';
  zoomButton.setAttribute('aria-pressed', String(zoomed));
}

zoomButton.addEventListener('click', togglePhotoZoom);
viewerImage.addEventListener('click', togglePhotoZoom);
$('#close-photo').addEventListener('click', () => photoViewer.close());
// On older iOS Safari, 100vh may extend behind the address bar.
if (!CSS.supports('height', '100dvh')) {
  const updateVisibleHeight = () => {
    document.documentElement.style.setProperty('--visible-height', window.innerHeight + 'px');
  };
  window.addEventListener('resize', updateVisibleHeight);
  updateVisibleHeight();
}
let page = 0;
let playing = [];
let isTurning = false;
let activeVoiceBox = null;

function resetVoiceButton(box) {
  const button = box.querySelector('.play');
  if (!button) return;
  button.textContent = '▶';
  button.setAttribute('aria-label', 'Phát lời nhắn ' + box.dataset.v);
}

function pausePlaying() {
  playing.forEach(audio => audio.pause());
  playing = [];
  if (activeVoiceBox) resetVoiceButton(activeVoiceBox);
  activeVoiceBox = null;
}

function memoryMarkup(group) {
  const photos = group.p.map(number =>
    '<img class="photo ' + (group.p.length === 1 ? 'hero' : '') +
    '" src="assets/' + number + '.png" alt="Ảnh kỷ niệm ' + number + '">'
  ).join('');
  return '<div class="memory' + (group.c ? ' with-caption' : '') + '"><div class="photos' +
    (group.p.length === 1 ? ' single-photo' : '') + '">' + photos + '</div>' +
    (group.c ? '<div class="caption">' + group.c + '</div>' : '') +
    voice(group.v) + '</div>';
}

function renderSection(section, group) {
  section.innerHTML = memoryMarkup(group);
}

function draw() {
  pausePlaying();
  spread.forEach((section, index) => renderSection(section, pages[page][index]));
  $('#count').textContent = '♡  Trang ' + (page + 1) + ' / 5  ♡';
}

function voice(number) {
  const file = records[number];
  const bars = Array.from({ length: 48 }, (_, index) =>
    '<i style="height:' + (20 + 70 * Math.abs(Math.sin(index * 5 + number * 2))) + '%"></i>'
  ).join('');
  if (!file) {
    return '<div class="voice waiting"><button class="play" disabled>♡</button>' +
      '<div class="meta">' + String(number).padStart(2, '0') +
      '<small>Chờ lời nhắn</small><div class="wave">' + bars + '</div></div></div>';
  }
  return '<div class="voice" data-v="' + number + '">' +
    '<button class="play" aria-label="Phát lời nhắn ' + number + '">▶</button>' +
    '<div class="meta">' + String(number).padStart(2, '0') +
    '<small>–:––</small><div class="wave">' + bars + '</div></div></div>';
}

function pairMarkup(pageIndex) {
  return '<div class="turn-page-pair">' +
    pages[pageIndex].map(group => '<section class="turn-memory">' +
      memoryMarkup(group) + '</section>').join('') + '</div>';
}

function turnPage(direction) {
  if (isTurning || !stage.classList.contains('open')) return;

  const oldPage = page;
  const nextPage = (page + direction + pages.length) % pages.length;
  const turningBack = direction < 0;
  const mobile = window.matchMedia('(max-width: 799px)').matches;
  const sheet = document.createElement('div');
  sheet.className = 'page-turn ' +
    (turningBack ? 'page-turn-backward' : 'page-turn-forward') +
    (mobile ? ' page-turn-mobile' : '');
  sheet.setAttribute('aria-hidden', 'true');
  sheet.inert = true;

  if (mobile) {
    spread.forEach((section, index) => renderSection(section, pages[nextPage][index]));
    sheet.innerHTML = '<div class="page-turn-face page-turn-front">' +
      pairMarkup(oldPage) + '</div><div class="page-turn-face page-turn-back">' +
      pairMarkup(nextPage) + '</div>';
  } else if (turningBack) {
    renderSection(spread[0], pages[nextPage][0]);
    renderSection(spread[1], pages[oldPage][1]);
    sheet.innerHTML = '<div class="page-turn-face page-turn-front">' +
      memoryMarkup(pages[oldPage][0]) + '</div><div class="page-turn-face page-turn-back">' +
      memoryMarkup(pages[nextPage][1]) + '</div>';
  } else {
    renderSection(spread[0], pages[oldPage][0]);
    renderSection(spread[1], pages[nextPage][1]);
    sheet.innerHTML = '<div class="page-turn-face page-turn-front">' +
      memoryMarkup(pages[oldPage][1]) + '</div><div class="page-turn-face page-turn-back">' +
      memoryMarkup(pages[nextPage][0]) + '</div>';
  }

  pausePlaying();
  spread[0].parentElement.appendChild(sheet);
  isTurning = true;

  let fallback;
  const finish = () => {
    if (!isTurning) return;
    isTurning = false;
    window.clearTimeout(fallback);
    sheet.remove();
    page = nextPage;
    draw();
  };
  sheet.addEventListener('animationend', finish, { once: true });
  fallback = window.setTimeout(finish, 1100);

  requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('turning')));
}

document.addEventListener('click', async event => {
  const photo = event.target.closest('.spread > section .photo');
  if (photo && !isTurning && stage.classList.contains('open')) {
    viewerImage.src = photo.src;
    viewerImage.alt = photo.alt;
    photoViewer.classList.remove('zoomed');
    zoomButton.textContent = 'Phóng to';
    zoomButton.setAttribute('aria-pressed', 'false');
    if (typeof photoViewer.showModal === 'function') photoViewer.showModal();
    return;
  }
  if (event.target.closest('#cover')) {
    stage.classList.remove('closed');
    stage.classList.add('open');
    return;
  }
  if (event.target.closest('#next')) {
    turnPage(1);
    return;
  }
  if (event.target.closest('#prev')) {
    turnPage(-1);
    return;
  }

  const button = event.target.closest('.voice .play:not(:disabled)');
  if (!button || isTurning) return;

  const box = button.closest('.voice');
  const number = +box.dataset.v;
  if (box._audio && !box._audio.paused) {
    box._audio.pause();
    resetVoiceButton(box);
    if (activeVoiceBox === box) {
      playing = [];
      activeVoiceBox = null;
    }
    return;
  }

  pausePlaying();
  const audio = box._audio || new Audio('voice/' + encodeURIComponent(records[number]));
  box._audio = audio;
  playing = [audio];
  activeVoiceBox = box;
  button.textContent = 'Ⅱ';
  button.setAttribute('aria-label', 'Tạm dừng lời nhắn ' + number);
  const small = box.querySelector('small');
  if (!audio._albumListenersAdded) {
    audio._albumListenersAdded = true;
    audio.addEventListener('loadedmetadata', () =>
      small.textContent = fmt(audio.duration) + ' / ' + fmt(audio.duration)
    );
    audio.addEventListener('timeupdate', () => {
      small.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
      box.querySelectorAll('.wave i').forEach((bar, index) =>
        bar.classList.toggle('on', index < 48 * audio.currentTime / audio.duration)
      );
    });
    audio.addEventListener('ended', () => {
      if (activeVoiceBox === box) {
        resetVoiceButton(box);
        playing = [];
        activeVoiceBox = null;
      }
    });
  }
  try {
    await audio.play();
  } catch {
    pausePlaying();
    small.textContent = 'Kiểm tra tệp';
  }
});

function fmt(time) {
  return Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0');
}

let touchStart = null;
stage.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 && !event.target.closest('button, nav, .voice')
    ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
    : null;
}, { passive: true });
stage.addEventListener('touchend', event => {
  if (!touchStart) return;
  const distance = event.changedTouches[0].clientX - touchStart.x;
  const vertical = event.changedTouches[0].clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(distance) > 55 && Math.abs(distance) > Math.abs(vertical) * 1.5) {
    turnPage(distance < 0 ? 1 : -1);
  }
}, { passive: true });
stage.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });

draw();
