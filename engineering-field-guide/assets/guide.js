'use strict';

const clickDays = document.querySelectorAll('[data-month]');
const dateWindows = {
  april: {title: 'April only', months: ['April'], note: 'Five plus seven gives you 12 April clicks. What happens if the report includes one extra day?'},
  extra: {title: 'April plus May 1', months: ['April','May'], note: 'The same records now give you 15. May 1 accounts for all three extra clicks.'},
  may: {title: 'May only', months: ['May'], note: 'May 1 belongs in the May report. The right answer for this sample is three clicks.'}
};
const windowButtons = document.querySelectorAll('[data-window]');
for (const button of windowButtons) {
  button.addEventListener('click', () => {
    const selection = dateWindows[button.dataset.window];
    let total = 0;
    for (const day of clickDays) {
      const included = selection.months.includes(day.dataset.month);
      day.querySelector('.day-inclusion').textContent = included ? 'Counted' : 'Left out';
      if (included) total += Number(day.querySelector('[data-clicks]').textContent);
    }
    document.querySelector('#period-title').textContent = selection.title;
    document.querySelector('#click-total').textContent = total;
    document.querySelector('#case-note').textContent = selection.note;
    for (const option of windowButtons) option.setAttribute('aria-pressed', String(option === button));
  });
}

const searchInput = document.querySelector('#find-source');
if (searchInput) {
  const shelves = Array.from(document.querySelectorAll('[data-shelf]'), section => ({
    section,
    entries: Array.from(section.querySelectorAll('[data-source]'), element => ({
      element, text: element.textContent.toLocaleLowerCase() + ' ' + section.querySelector('h2').textContent.toLocaleLowerCase()
    }))
  }));
  let collection = 'all';
  const clear = document.querySelector('#clear-search');
  function applyFilters() {
    const terms = searchInput.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    let total = 0;
    shelves.forEach(({section, entries}) => {
      let visible = 0;
      entries.forEach(({element, text}) => {
        const show = (collection === 'all' || collection === section.dataset.shelf) && terms.every(term => text.includes(term));
        element.hidden = !show;
        if (show) visible++;
      });
      section.hidden = visible === 0;
      section.querySelector('[data-group-count]').textContent = visible + (visible === 1 ? ' source' : ' sources');
      total += visible;
    });
    document.querySelector('#result-count').textContent = total + (total === 1 ? ' source' : ' sources');
    document.querySelector('.no-results').hidden = total !== 0;
    clear.hidden = !searchInput.value;
    document.querySelectorAll('[data-group]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.group === collection));
    });
  }
  searchInput.addEventListener('input', applyFilters);
  clear.addEventListener('click', () => { searchInput.value = ''; applyFilters(); searchInput.focus(); });
  document.querySelectorAll('[data-group]').forEach(button => {
    button.addEventListener('click', () => {
      collection = button.dataset.group;
      applyFilters();
      const mobile = button.closest('.mobile-filter');
      if (mobile) { mobile.open = false; mobile.querySelector('summary').focus(); }
    });
  });
  document.querySelector('#reset-filters').addEventListener('click', () => {
    collection = 'all';
    searchInput.value = '';
    applyFilters();
    searchInput.focus();
  });
  if (location.hash === '#research-method') document.querySelector('#research-method').open = true;
  document.querySelectorAll('a[href="#research-method"]').forEach(link => link.addEventListener('click', () => {
    document.querySelector('#research-method').open = true;
  }));
}
