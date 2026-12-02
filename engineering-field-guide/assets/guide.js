'use strict';

const paymentExamples = {
  original: { paid: '$700', balance: '$1,300', note: 'One $700 payment reduces the balance to $1,300.' },
  repeat: { paid: '$700', balance: '$1,300', note: 'Two notices refer to the same payment. The balance stays at $1,300.' },
  second: { paid: '$1,400', balance: '$600', note: 'Two distinct payments of $700 leave $600 due.' }
};
document.querySelectorAll('[data-case]').forEach(button => {
  button.addEventListener('click', () => {
    const example = paymentExamples[button.dataset.case];
    document.querySelector('#paid').textContent = example.paid;
    document.querySelector('#balance').textContent = example.balance;
    document.querySelector('#case-note').textContent = example.note;
    document.querySelectorAll('[data-case]').forEach(option => {
      option.setAttribute('aria-pressed', String(option === button));
    });
  });
});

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
