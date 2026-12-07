'use strict';

(() => {
  // Each row is one moment the reader can move forward to, or revisit.
  const editor = {
    title: 'Try the Friday hours change',
    columns: ['Your editor', 'Saved draft', 'Dentist’s open page'],
    steps: [
      ['Open the editor', ['5 PM', '5 PM', '5 PM'], 'It’s Thursday morning. You open the Friday hours in the editor. The dentist has the public website open on her phone.'],
      ['Change 5 PM to 4 PM', ['4 PM', '5 PM', '5 PM'], 'You’ve typed the new closing time. Only the box you’re typing in has changed.'],
      ['Save draft', ['4 PM', '4 PM', '5 PM'], 'The editor confirms “Draft saved.” You can leave for lunch and finish later.'],
      ['Close the editor for lunch', ['Closed', '4 PM', '5 PM'], 'You close the editor and go to lunch. The saved draft still holds your work.'],
      ['Reopen the draft after lunch', ['4 PM', '4 PM', '5 PM'], 'After lunch you open the same draft. It says 4 PM. The dentist calls from the public page, where she still sees 5 PM.'],
      ['Publish the new hours', ['4 PM', '4 PM', '5 PM'], 'Publishing makes 4 PM available to visitors. The dentist’s phone is still displaying the page she opened earlier.'],
      ['Refresh the dentist’s page', ['4 PM', '4 PM', '4 PM'], 'The dentist refreshes the public page. It now says 4 PM, so she knows what patients visiting the website will see.']
    ]
  };
  const calendar = {
    title: 'Try the two calendar edits',
    columns: ['Saved calendar row', 'Mia’s open editor'],
    steps: [
      ['Open both editors', ['Friday · Mia', 'Friday · Mia'], 'You and Mia have both opened the same article. Both screens started with Friday and Mia.'],
      ['Save your move to Thursday', ['Thursday · Mia', 'Friday · Mia'], 'You save Thursday. Mia’s editor has been open since before your change, so it still shows Friday.'],
      ['Have Mia choose Sam', ['Thursday · Mia', 'Friday · Sam'], 'Mia changes the writer to Sam. Now she needs to save. Try what happens if the app accepts her entire screen.'],
      ['Save everything on Mia’s screen', ['Friday · Sam', 'Friday · Sam'], 'Your Thursday edit is gone. The app put Friday back even though Mia only meant to change the writer. Rewind to that save and try checking her revision first.'],
      ['Replay that save with a revision check', ['Thursday · Mia', 'Thursday · Mia'], 'This time the app notices that Mia opened an older revision. It keeps Thursday and shows her the newest record before asking her to choose the writer again.'],
      ['Choose Sam again and save', ['Thursday · Sam', 'Thursday · Sam'], 'Now the saved row keeps your Thursday date and Mia’s choice of Sam. Reopen the article and both people will see these values.']
    ]
  };

  function element(tag, value, className) {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    if (className) node.className = className;
    return node;
  }

  function prepareActivity(root, model) {
    let step = 0;
    root.className = 'course-activity';
    const heading = element('h3', model.title);
    const records = element('dl', '', 'activity-records');
    const cells = model.columns.map(label => {
      const field = element('div');
      const value = element('dd');
      field.append(element('dt', label), value);
      records.append(field);
      return value;
    });
    const status = element('p', '', 'activity-status');
    status.setAttribute('role', 'status');
    const controls = element('div', '', 'activity-controls');
    const back = element('button', 'Back one step');
    const advance = element('button');
    back.type = advance.type = 'button';
    controls.append(advance, back);
    root.append(heading, records, status, controls);

    function show() {
      const [, values, explanation] = model.steps[step];
      cells.forEach((cell, index) => { cell.textContent = values[index]; });
      status.textContent = explanation;
      back.disabled = step === 0;
      advance.textContent = step === model.steps.length - 1 ? 'Start again' : model.steps[step + 1][0];
    }
    back.addEventListener('click', () => { step = Math.max(0, step - 1); show(); });
    advance.addEventListener('click', () => { step = (step + 1) % model.steps.length; show(); });
    show();
    root.hidden = false;
  }

  document.querySelectorAll('[data-activity]').forEach(root => {
    const model = {calendar, editor}[root.dataset.activity];
    if (model) prepareActivity(root, model);
  });

  // Old bookmarks may point to headings that now live in the folded reference.
  function revealReference() {
    let target;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch { return; }
    if (!target) return;
    const details = target.closest('details.course-reference');
    if (details && !details.open) {
      details.open = true;
      target.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', revealReference);
  document.addEventListener('click', event => {
    if (event.target.closest('a[href="#reference"]')) {
      const reference = document.querySelector('details.course-reference');
      if (reference) reference.open = true;
    }
  });
  revealReference();
})();
