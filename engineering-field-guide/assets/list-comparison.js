(() => {
  'use strict';

  const form = document.getElementById('pairs-form');
  if (!form) return;

  const status = document.getElementById('pairs-status');
  const findings = document.getElementById('pairs-findings');
  const exampleButton = document.getElementById('pairs-example');
  const sides = ['left', 'right'].map((side, index) => ({
    name: index === 0 ? 'List A' : 'List B',
    field: document.getElementById('pairs-' + side),
    empty: document.getElementById('pairs-' + side + '-empty')
  }));

  function readList(side) {
    const records = new Map();
    const problems = [];
    if (side.empty.checked) return { records, problems, total: 0n };

    const lines = side.field.value.split(/\r\n|\r|\n/);
    let foundRow = false;
    let total = 0n;
    let totalKnown = true;
    for (const [index, line] of lines.entries()) {
      if (!line.trim() && !line.includes('\t')) continue;
      const cells = line.split('\t').map(cell => cell.trim());
      if (!foundRow && cells.length === 2 && /^id$/i.test(cells[0]) && /^count$/i.test(cells[1])) {
        foundRow = true;
        continue;
      }
      foundRow = true;
      const [id, raw] = cells;
      const where = side.name + ', row ' + (index + 1);
      if (cells.length !== 2 || !id) {
        problems.push(where + ' needs an ID and a count column, separated by a tab.');
        continue;
      }
      const unknown = raw === '' || raw === '?' || /^unknown$/i.test(raw);
      if (!unknown && !/^\d+$/.test(raw)) {
        problems.push(where + ' needs digits only, such as 0 or 1200. Leave an unknown count blank.');
        continue;
      }
      const value = unknown ? null : BigInt(raw);
      if (!records.has(id)) records.set(id, []);
      const entries = records.get(id);
      entries.push({ value, row: index + 1 });
      if (unknown || entries.length > 1) totalKnown = false;
      if (!unknown) total += value;
    }
    if (!records.size && !problems.length) {
      problems.push(side.name + ' needs records. If it really has none, select “' + side.name + ' has no records.”');
    }
    return { records, problems, total: totalKnown ? total : null };
  }

  function describe(entries) {
    if (!entries) return 'Absent';
    const count = entry => entry.value === null ? 'Unknown' : String(entry.value);
    if (entries.length === 1) return count(entries[0]);
    const locations = entries.map(entry => 'row ' + entry.row + ' (' + count(entry) + ')');
    return 'Repeated ID on ' + locations.join(', ');
  }

  function totals(a, b) {
    if (a !== null && a === b) return 'Both totals are ' + a + '.';
    const value = total => total === null ? 'unavailable' : String(total);
    let text = 'List A total is ' + value(a) + '. List B total is ' + value(b) + '.';
    if (a === null || b === null) text += ' A total needs a known count and one row per ID.';
    return text;
  }

  function compare() {
    const [left, right] = sides.map(readList);
    const problems = [...left.problems, ...right.problems];
    findings.replaceChildren();
    findings.hidden = true;
    for (const [index, list] of [left, right].entries()) {
      sides[index].field.setAttribute('aria-invalid', String(Boolean(list.problems.length)));
    }
    if (problems.length) {
      status.textContent = problems.join(' ');
      return;
    }

    const ids = new Set([...left.records.keys(), ...right.records.keys()]);
    const rows = document.createDocumentFragment();
    let count = 0;
    for (const id of ids) {
      const a = left.records.get(id);
      const b = right.records.get(id);
      if (a && b && a.length === 1 && b.length === 1 &&
          a[0].value !== null && a[0].value === b[0].value) continue;
      count++;
      const item = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = id;
      item.append(label, document.createTextNode(' · List A (' + describe(a) + ') · List B (' + describe(b) + ')'));
      rows.append(item);
    }

    let finding;
    if (count) finding = count + (count === 1 ? ' ID needs' : ' IDs need') + ' a closer look.';
    else if (!ids.size) finding = 'Both lists contain no records.';
    else if (ids.size === 1) finding = 'The one ID and its count match.';
    else finding = 'All ' + ids.size + ' IDs match on count.';
    status.textContent = totals(left.total, right.total) + ' ' + finding;
    findings.append(rows);
    findings.hidden = count === 0;
  }

  function markEdited() {
    if (status.textContent) status.textContent = 'The lists changed. Choose Compare lists to check them again.';
    findings.hidden = true;
    findings.replaceChildren();
    for (const side of sides) {
      side.field.removeAttribute('aria-invalid');
      side.field.disabled = side.empty.checked;
    }
    exampleButton.disabled = sides.some(side => side.field.value || side.empty.checked);
  }

  for (const side of sides) {
    side.field.addEventListener('input', markEdited);
    side.empty.addEventListener('change', markEdited);
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    compare();
  });
  exampleButton.addEventListener('click', () => {
    sides[0].field.value = 'ID\tCount\nA01\t2\nB02\t4\nC03\t2';
    sides[1].field.value = 'ID\tCount\nA01\t2\nB02\t3\nC03\t3';
    markEdited();
    compare();
    form.querySelector('[type=submit]').focus();
  });
  document.getElementById('pairs-clear').addEventListener('click', () => {
    form.reset();
    markEdited();
    status.textContent = 'Both lists cleared.';
    sides[0].field.focus();
  });
  form.hidden = false;
})();
