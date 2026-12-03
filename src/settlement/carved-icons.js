import { symbol } from './icons.js';

// Alderbrook's own painted wooden pieces. Keep the original symbols as
// fallbacks and leave the Family Lodge and archived expedition untouched.
const drawn = {
  leaf: '<path fill="#8d6537" d="M3 18 8 4l13 2-2 12-7 4z"/><path fill="#8eb65a" d="M7 15C5 9 11 6 18 7c1 7-3 11-8 10Z"/><path stroke="#eff3b0" d="m7 19 8-9m-4 5-1-3"/><path stroke="#e2bb78" d="m5 17 3-9"/>',
  coin: '<path fill="#a65b35" d="M20 12v3c0 4-4 7-8 7s-8-3-8-7v-3z"/><ellipse fill="#f2b752" cx="12" cy="11.5" rx="8" ry="8.2"/><ellipse fill="#ffe498" cx="12" cy="11.5" rx="5" ry="5.2"/><path fill="#bf773c" stroke="none" d="m12 7 1.1 2.8 2.9.4-2.1 2 .5 3-2.4-1.5-2.5 1.5.5-3-2.1-2 3-.4z"/>',
  design: '<path fill="#af6b49" d="m5 12 10-10 7 7L10 21l-7 1z"/><path fill="#ffce79" d="m4 14 11-11 5 5L9 19 3 21z"/><path fill="#ffebbd" d="m3 21 1-7 5 5z"/><path d="m12 6 1.6 1.6m-5 2 1.6 1.6m-5 2 1.6 1.6"/>',
  guide: '<path fill="#b77c42" d="M2 5c4-1 7 0 10 2 3-2 6-3 10-2v15c-4-1-7 0-10 2-3-2-6-3-10-2z"/><path fill="#fff0bf" d="M3 4c4-.8 7 0 9 2 2-2 5-2.8 9-2v13c-4-.7-7 .1-9 2-2-1.9-5-2.7-9-2z"/><path stroke="#a46d44" d="M12 6v13M5.6 8l3.3.8m-3.3 2.4 3.3.8m6-3.1 3.2-.8m-3.2 3.9 3.2-.8"/>',
  map: '<path fill="#c28e55" d="m2 6 6-3 8 3 6-3v15l-6 4-8-3-6 3Z"/><path fill="#f9e5b0" d="m2 5 6-3 8 3 6-3v15l-6 4-8-3-6 3Z"/><path stroke="#ba9461" d="M8 2v16m8-13v16"/><path stroke="#a65a42" stroke-dasharray="1.6 2.2" d="M4.5 15c5-4 7 3 12-5"/><path fill="#be6249" d="M20 7c0 2-3 4-3 4s-3-2-3-4a3 3 0 1 1 6 0Z"/>',
  compass: '<circle fill="#9e613e" cx="12" cy="13" r="9"/><circle fill="#f2d8a3" cx="12" cy="11" r="8.5"/><path fill="#c46649" d="m15.8 5.4-2.1 7.5-6.2 3.8 2.7-7.4z"/><path fill="#6a9f98" d="m13.7 12.9-6.2 3.8 2.7-7.4z"/><circle fill="#fff4cf" cx="11.8" cy="11.2" r="1"/>',
  hammer: '<path fill="#be824a" d="m4 18 8-8 3 3-8 8z"/><path fill="#748a91" d="m8 5 4-4 10 8-4 5z"/><path fill="#b1c4c1" d="m9 4 3-3 9 7-3 3z"/>',
  home: '<path fill="#e8b970" d="M5 10h14v11H5z"/><path fill="#b75e45" d="m2 10 10-8 10 8-1.9 2L12 6l-8.1 6Z"/><path fill="#926443" d="M10 21v-6h4v6"/><path stroke="#fff2ba" d="M7.5 12.5h1.5"/>',
  wheat: '<path stroke="#815839" d="M12 22V5"/><path fill="#f6d26f" d="M12 8c-4-3-2-6 0-7 2 2 4 4 0 7Zm0 5C7 14 5 10 5 8c4 0 7 2 7 5Zm0 0c5 1 7-3 7-5-4 0-7 2-7 5Zm0 6c-5 1-7-3-7-5 4 0 7 2 7 5Zm0 0c5 1 7-3 7-5-4 0-7 2-7 5Z"/>',
  sprout: '<path fill="#b87a48" d="M5 16h14l-2 6H7z"/><path fill="#eab276" d="M4 14h16v3H4z"/><path stroke="#456047" d="M12 14V7"/><path fill="#8ebd6c" d="M12 11c-6 0-9-3-8-7 5 0 8 2 8 7Zm0 0c0-6 3-9 8-9 0 5-2 9-8 9Z"/>',
  music: '<path fill="#e2b267" d="M9 15V5l11-2v11h-3V7L12 8v9c0 4-7 5-8 2-1-2 2-5 5-4Z"/><path fill="#dd9167" d="M17 14c-4-1-6 3-3 5 3 1 6-1 6-4z"/>',
  shop: '<path fill="#e6be78" d="M5 10h14v11H5z"/><path fill="#a97046" d="M10 21v-7h5v7"/><path fill="#f9d5a0" d="m3 10 3-6h12l3 6c0 5-4 5-4.5 2-1 3-3.5 3-4.5 0-.7 3-3.6 3-4.5 0C6 15 3 14 3 10Z"/><path fill="#ca6c50" stroke="none" d="M7 5h2l-1 7H5zm8 0h2l2 7h-3z"/>',
  care: '<path fill="#db7e6e" d="M12 21 4 13c-5-6 2-12 8-7 6-5 13 1 8 7z"/><path stroke="#fff1d2" stroke-width="2.2" d="M9 11h6m-3-3v6"/><path stroke="#f9aa8b" d="M5.6 8.5c.5-1.1 1.3-1.7 2.4-1.8"/>',
  spark: '<path fill="#f4bd59" d="M11 2.5 13.6 8l6.3 2.3-6 2.8-2.9 6.2-2.6-6-5.7-2.8L8.9 8Z"/><path fill="#ffedaa" stroke="none" d="M11 4.4v6.4l-6.2-.4 4.4-1.8z"/><path stroke="#f7cb79" stroke-width="1.7" d="M19 17v4m-2-2h4"/>',
  storage: '<path fill="#bc8450" d="m3 8 9-5 9 5v9l-9 5-9-5z"/><path fill="#f0c983" d="m3 8 9-5 9 5-9 5z"/><path fill="#d5a363" d="M12 13v9l9-5V8z"/><path d="m5 14 5 3m4 1 5-3M8 5l9 5"/>',
};
export const carvedSymbol = id => drawn[id]
  ? `<svg class="carved-glyph" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#514234" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawn[id]}</svg>`
  : symbol(id);

export function fillCarvedSymbols(root = document) {
  for (const el of root.querySelectorAll('[data-symbol]')) el.innerHTML = carvedSymbol(el.dataset.symbol);
}
