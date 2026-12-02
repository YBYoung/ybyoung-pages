'use strict';

const lessonPanels = [...document.querySelectorAll('[data-lesson]')];
const firstLesson = lessonPanels[0];
const listedLessons = document.querySelectorAll('.lesson-menu nav a, .phone-lessons nav a');
const editor = { saved: '5 PM', visible: '5 PM' };

function showLesson(moveFocus) {
  const requested = location.hash.slice(1);
  const active = lessonPanels.find(panel => panel.id === requested) || firstLesson;
  for (const panel of lessonPanels) panel.hidden = panel !== active;
  for (const link of listedLessons) {
    if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'step');
    else link.removeAttribute('aria-current');
  }
  document.querySelector('.phone-lessons').open = false;
  if (moveFocus) {
    const heading = active.querySelector('h2');
    heading.focus({ preventScroll: true });
    active.scrollIntoView({ block: 'start' });
  }
}

function displayTime() {
  firstLesson.querySelector('[data-display]').textContent = 'Friday closes at ' + editor.visible;
}

function restart(panel, focus) {
  const question = panel.querySelector('[data-predict]');
  if (!question) return;
  const answer = panel.querySelector('[data-answer]');
  answer.open = false;
  answer.hidden = true;
  answer.querySelectorAll('[data-response]').forEach(response => { response.hidden = true; });
  answer.querySelectorAll('.word').forEach(word => { word.open = false; });
  question.hidden = panel === firstLesson;
  panel.querySelector('[data-retry]').hidden = true;
  const edit = panel.querySelector('[data-edit]');
  if (edit) {
    editor.visible = editor.saved;
    displayTime();
    edit.hidden = false;
  }
  if (focus) (edit || question.querySelector('button')).focus();
}

for (const panel of lessonPanels) {
  const predictions = panel.querySelector('[data-predict]');
  if (!predictions) continue;
  restart(panel, false);
  const edit = panel.querySelector('[data-edit]');
  if (edit) edit.addEventListener('click', () => {
    editor.visible = '4 PM';
    displayTime();
    edit.hidden = true;
    predictions.hidden = false;
    predictions.querySelector('.question').focus();
  });
  const answer = panel.querySelector('[data-answer]');
  predictions.querySelectorAll('[data-prediction]').forEach(button => {
    button.addEventListener('click', () => {
      if (panel === firstLesson) {
        // Reopen from the record. Editing above changes only the open tab.
        editor.visible = editor.saved;
        displayTime();
        const values = panel.querySelectorAll('.evidence-board dd');
        values[0].textContent = editor.visible;
        values[1].textContent = editor.saved;
      }
      predictions.hidden = true;
      answer.hidden = false;
      answer.open = true;
      const feedback = answer.querySelector('[data-response="' + button.dataset.prediction + '"]');
      feedback.hidden = false;
      panel.querySelector('[data-retry]').hidden = false;
      answer.querySelector('.response').focus();
    });
  });
  panel.querySelector('[data-retry]').addEventListener('click', () => restart(panel, true));
}

document.body.classList.add('interactive');
showLesson(Boolean(location.hash));
window.addEventListener('hashchange', () => showLesson(true));
// A shared link can already point to the active lesson when the menu is opened again.
document.querySelector('.phone-lessons').addEventListener('click', event => {
  const link = event.target.closest('a');
  if (link && link.hash === location.hash) showLesson(true);
});

const practice = document.querySelector('[data-practice]');
const hoursForm = practice.querySelector('[data-hours]');
const hours = hoursForm.elements.namedItem('closing');
const openView = practice.querySelector('[data-current]');
const draftView = practice.querySelector('[data-stored]');
const publicView = practice.querySelector('[data-public]');
const explanation = practice.querySelector('[data-explanation]');
let draftTime = '5 PM';
let publicTime = '5 PM';

function describeViews(message) {
  openView.textContent = hours.value;
  draftView.textContent = draftTime;
  publicView.textContent = publicTime;
  explanation.textContent = message;
}

hoursForm.addEventListener('change', () => {
  describeViews('You changed the time in your open editor. Your coworker can still reopen the draft at ' + draftTime + '.');
});
practice.querySelector('[data-save-draft]').addEventListener('click', () => {
  draftTime = hours.value;
  describeViews('Your coworker can now reopen ' + draftTime + '. The public page still shows ' + publicTime + '.');
});
practice.querySelector('[data-publish]').addEventListener('click', () => {
  publicTime = draftTime;
  describeViews('Customers now see the saved draft, ' + publicTime + '.' +
    (hours.value !== draftTime ? ' Your open editor also has an unsaved change.' : ''));
});
practice.querySelector('[data-reopen]').addEventListener('click', () => {
  hours.value = draftTime;
  describeViews('You reopened the draft at ' + draftTime + ', just as your coworker would.');
});
practice.querySelector('[data-reset-hours]').addEventListener('click', () => {
  hours.value = '5 PM';
  draftTime = '5 PM';
  publicTime = '5 PM';
  describeViews('The experiment has restarted. All three places show 5 PM.');
});
practice.hidden = false;
