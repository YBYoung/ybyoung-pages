'use strict';

(() => {
  const desk = document.querySelector('#desk-interactive');
  const get = selector => desk.querySelector(selector);
  const slips = [
    {id: 'B11', dinner: 'Friday', booked: 'Friday', status: 'Confirmed', guests: 2, earlier: 2},
    {id: 'B12', dinner: 'Friday', booked: 'Thursday', status: 'Confirmed', guests: 4, earlier: 2},
    {id: 'B13', dinner: 'Friday', booked: 'Thursday', status: 'Canceled', guests: 3, earlier: 3},
    {id: 'B14', dinner: 'Saturday', booked: 'Friday', status: 'Confirmed', guests: 4, earlier: 4}
  ];
  const cases = {
    service: {
      title: 'How many places should the kitchen set?',
      context: 'At 6 PM the host and kitchen check the same dinner service. One screen is planning for more people.',
      clue: 'Both lists were prepared at 6 PM. Look at the booking status of the extra party.',
      why: 'The kitchen included B13, a canceled booking for three. The host left it out. That explains all three extra places.',
      proof: 'Check by hand: the two confirmed Friday parties have two and four guests. The kitchen should prepare for six.',
      fix: 'Try counting confirmed bookings only'
    },
    amendment: {
      title: 'Did the change reach the kitchen?',
      context: 'At 5:55 PM one caller changed the size of their party. At 6 PM both screens still carry the same promise about Friday dinner.',
      clue: 'The host read the booking book at 6 PM. The kitchen is still displaying its 5:45 PM copy.',
      why: 'Both screens included B12. The host used its updated party size of four. The kitchen kept the earlier size of two. The difference is how recently each screen read the record.',
      proof: 'The amended slip says four, and B11 adds two. You can account for all six guests from the booking book.',
      fix: 'Try refreshing the kitchen’s copy'
    },
    offset: {
      title: 'Do equal totals mean both lists are right?',
      context: 'Both screens say six. Before the restaurant opens, the host asks whether the kitchen is expecting the same parties.',
      clue: 'When a booking was made and when the guests will eat are two different dates. Look at the slips where those dates differ.',
      why: 'The kitchen selected confirmed bookings made on Friday. It lost B12, a Friday dinner booked on Thursday, and picked up B14, a Saturday dinner booked on Friday. Each party has four guests. Those errors cancel out in the total.',
      proof: 'For Friday dinner, you should be able to point to B11 and B12. Counting six people is only half the check.',
      fix: 'Try choosing by dinner date'
    }
  };
  let active = 'service';
  let repaired = false;

  function hostCount(slip) {
    return slip.dinner === 'Friday' && slip.status === 'Confirmed' ? slip.guests : null;
  }

  function kitchenCount(slip) {
    if (repaired) return hostCount(slip);
    if (active === 'service') return slip.dinner === 'Friday' ? slip.guests : null;
    if (active === 'amendment') return hostCount(slip) === null ? null : slip.earlier;
    return slip.booked === 'Friday' && slip.status === 'Confirmed' ? slip.guests : null;
  }

  function writeCell(row, label, value) {
    const cell = document.createElement('td');
    cell.dataset.column = label;
    cell.textContent = value;
    row.append(cell);
  }

  function renderBooks() {
    const labels = ['Slip', 'What the booking book says', 'Host counted', 'Kitchen counted'];
    const table = document.createElement('table');
    table.className = 'slip-table';
    const caption = table.createCaption();
    caption.textContent = 'Friday dinner booking slips';
    caption.className = 'sr-booking';
    const head = table.createTHead().insertRow();
    for (const label of labels) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      head.append(cell);
    }
    const body = table.createTBody();
    let host = 0;
    let kitchen = 0;
    for (const slip of slips) {
      const left = hostCount(slip);
      const right = kitchenCount(slip);
      const row = body.insertRow();
      const id = document.createElement('th');
      id.scope = 'row';
      id.textContent = slip.id;
      row.append(id);
      let record = slip.status + ' · ' + slip.guests + ' guests for ' + slip.dinner + ' dinner. Booked ' + slip.booked + '.';
      if (active === 'amendment' && slip.id === 'B12') record += ' Changed from two to four at 5:55 PM.';
      writeCell(row, labels[1], record);
      writeCell(row, labels[2], left === null ? 'Left out' : left);
      writeCell(row, labels[3], right === null ? 'Left out' : right);
      host += left ?? 0;
      kitchen += right ?? 0;
    }
    get('#booking-records').replaceChildren(table);
    get('#host-total').textContent = host;
    get('#kitchen-total').textContent = kitchen;
  }

  for (const slip of slips) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = slip.id;
    label.append(input, ' ' + slip.id);
    get('#pick-options').append(label);
  }

  function startCase(key) {
    active = key;
    repaired = false;
    const item = cases[key];
    for (const button of desk.querySelectorAll('[data-desk]')) {
      button.setAttribute('aria-pressed', String(button.dataset.desk === key));
    }
    get('#case-question').textContent = item.title;
    get('#case-context').textContent = item.context;
    get('#source-clue').textContent = item.clue;
    get('#evidence').open = false;
    get('#diagnosis').hidden = true;
    get('#repair').hidden = false;
    get('#verdict').textContent = '';
    get('#repair-message').textContent = '';
    get('#diagnosis-title').textContent = 'What happened';
    get('#diagnosis-text').textContent = item.why;
    get('#independent-check').textContent = item.proof;
    get('#repair').textContent = item.fix;
    for (const box of desk.querySelectorAll('input[type=checkbox]')) box.checked = false;
    get('.pick-slips').disabled = false;
    get('#check-slips').disabled = false;
    get('#reveal-slips').hidden = false;
    renderBooks();
  }

  function explain(message) {
    get('#verdict').textContent = message;
    get('#diagnosis').hidden = false;
    get('#evidence').open = true;
  }
  get('#check-slips').addEventListener('click', () => {
    const chosen = new Set([...desk.querySelectorAll('input:checked')].map(box => box.value));
    if (!chosen.size) {
      get('#verdict').textContent = 'Pick a slip first. You can open the booking slips or choose the walkthrough.';
      return;
    }
    const missing = slips.filter(slip => hostCount(slip) !== kitchenCount(slip) && !chosen.has(slip.id));
    const extras = slips.filter(slip => hostCount(slip) === kitchenCount(slip) && chosen.has(slip.id));
    if (extras.length || missing.length) {
      get('#evidence').open = true;
      get('#verdict').textContent = extras.length ? extras[0].id + ' contributes the same amount on both sides. Try comparing the last two columns again.'
        : 'You found part of it. There is another slip the two screens counted differently.';
      return;
    }
    explain('Yes. Your selection accounts for every difference between the two lists.');
  });
  get('#reveal-slips').addEventListener('click', () => explain('Here is the trail from the booking book to each screen.'));
  get('#repair').addEventListener('click', () => {
    repaired = true;
    renderBooks();
    get('#evidence').open = true;
    get('#repair-message').textContent = 'Both lists now count B11 for two and B12 for four. You can check each slip above. Select any case to start over.';
    get('#repair').hidden = true;
    get('#reveal-slips').hidden = true;
    get('.pick-slips').disabled = true;
    get('#check-slips').disabled = true;
  });
  for (const button of desk.querySelectorAll('[data-desk]')) button.addEventListener('click', () => startCase(button.dataset.desk));
  startCase('service');
  desk.hidden = false;
})();
