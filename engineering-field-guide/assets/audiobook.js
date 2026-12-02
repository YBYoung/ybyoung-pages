'use strict';

const fullButton = document.getElementById('copy-full');
const passage = document.getElementById('passage');
const label = document.getElementById('passage-label');
const notice = document.getElementById('notice');
const tracks = document.getElementById('tracks');
const trackNotice = document.getElementById('track-notice');
const previous = document.getElementById('previous');
const next = document.getElementById('next');
let book = '';
let recordings = [];
let current = 0;

function showText(text, name) {
  label.textContent = name;
  if (passage.value !== text) {
    passage.value = text;
    passage.scrollTop = 0;
  }
}

function showSelection() {
  const number = current + 1;
  const title = recordings[current].match(/^(?:Overview\. |Chapter \d+\. |Bonus exercise\. )(.+)$/m)[1];
  document.getElementById('track-name').textContent = 'Track ' + number + ' of ' + recordings.length + ' · ' + title;
  previous.disabled = current === 0;
  next.disabled = number === recordings.length;
  trackNotice.textContent = '';
  notice.textContent = '';
  if (tracks.open) showText(recordings[current], 'Text of track ' + number);
  else showText(book, 'Full audiobook text');
}

function move(direction) {
  current = Math.max(0, Math.min(recordings.length - 1, current + direction));
  history.replaceState(null, '', '#track-' + (current + 1));
  showSelection();
}

async function copy(text, name, status) {
  notice.textContent = '';
  trackNotice.textContent = '';
  showText(text, name);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Browsers that restrict the clipboard still allow a user to copy a selection.
    passage.focus();
    passage.select();
    passage.setSelectionRange(0, text.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* Leave the selection in place. */ }
    if (!copied) {
      status.textContent = name + ' is selected below. Touch and hold the selection and choose Copy.';
      return;
    }
  }
  status.textContent = name + ' copied. You can now paste it into ChatGPT.';
}

async function loadGuide() {
  try {
    const response = await fetch('audiobook.txt');
    if (!response.ok) throw Error('Guide unavailable');
    book = await response.text();
    // The track files in the listening edition use these title lines. Keep the cover with track one.
    const starts = [...book.matchAll(/^(?:Overview\. |Chapter \d+\. |Bonus exercise\. ).+$/gm)].map(m => m.index);
    if (!starts.length) throw Error('Missing tracks');
    recordings = starts.map((offset, i) => book.slice(i === 0 ? 0 : offset, starts[i + 1]));
    const shared = /^#track-([1-9]\d*)$/.exec(location.hash);
    if (shared && Number(shared[1]) <= recordings.length) {
      current = Number(shared[1]) - 1;
      tracks.open = true;
    }
    showSelection();
    fullButton.disabled = false;
    tracks.hidden = false;
    document.getElementById('preview').hidden = false;
  } catch {
    notice.textContent = 'Open the plain text link to read or select the guide.';
  }
}

tracks.addEventListener('toggle', () => { if (recordings.length) showSelection(); });
previous.addEventListener('click', () => move(-1));
next.addEventListener('click', () => move(1));
fullButton.addEventListener('click', () => copy(book, 'Full audiobook text', notice));
document.getElementById('copy-track').addEventListener('click', () => copy(recordings[current], 'Track ' + (current + 1), trackNotice));
loadGuide();
