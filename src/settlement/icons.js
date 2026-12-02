const icons = {
  leaf: '<path d="M19.5 3.5c-8.5-.5-14 3.3-14 9a5.8 5.8 0 0 0 5.8 5.8c6 0 9.2-5.4 8.2-14.8Z"/><path d="M4 21c2.8-5.1 5.6-8.6 10.9-12"/>',
  coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.8"/><path d="M12 8.8v6.4"/>',
  hammer: '<path d="m13.4 3.4 6.8 6.8-2.6 2.6-2.8-2.8-2.1 2.1-4.8-4.8 2.1-2.1 1.1 1.1zM11.5 11 4 18.5l2.5 2.5 7.5-7.5"/>',
  home: '<path d="m3 10 9-7 9 7M5 9.5v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-10M10 20.5v-6h4v6"/>',
  wheat: '<path d="M12 21V5m0 6C7 11 5 9 5 6c4 0 7 2 7 5Zm0 6c-5 0-7-2-7-5 4 0 7 2 7 5Zm0-6c5 0 7-2 7-5-4 0-7 2-7 5Zm0 6c5 0 7-2 7-5-4 0-7 2-7 5Z"/>',
  music: '<path d="M10 16V6l10-2v10M10 9l10-2"/><ellipse cx="7" cy="17" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  shop: '<path d="M4 11v9h16v-9M3 11l2-7h14l2 7m-18 0c0 2.5 4.5 2.5 4.5 0 0 2.5 4.5 2.5 4.5 0 0 2.5 4.5 2.5 4.5 0 0 2.5 4.5 2.5 4.5 0M9 20v-4h6v4"/>',
  sprout: '<path d="M12 21v-9c0-4 3-7 8-7 0 5-2 8-8 8C7 13 4 10 4 6c5 0 8 2 8 6M8 21h8"/>',
  care: '<path d="M12 20 4.5 13a4.8 4.8 0 0 1 7-6.6l.5.5.5-.5a4.8 4.8 0 0 1 7 6.6Z"/><path d="M8.8 12.5h6.4M12 9.3v6.4"/>',
  storage: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9M8 5.25l8 4.5"/>',
  waves: '<path d="M3 9c2 0 2-2 4.5-2s2 2 4.5 2 2-2 4.5-2S19 9 21 9M3 14c2 0 2-2 4.5-2s2 2 4.5 2 2-2 4.5-2S19 14 21 14M3 19c2 0 2-2 4.5-2s2 2 4.5 2 2-2 4.5-2S19 19 21 19"/>',
  land: '<path d="m3 13 9-6 9 6-9 6zM8.8 7.5 12 3l3.2 4.5"/>',
  design: '<path d="m3 16 13-13 5 5L8 21zM13 6l2.6 2.6M9.5 9.5l2.6 2.6M6 13l2.6 2.6"/>',
  guide: '<path d="M12 7c-2-2-5-2.8-9-2.5v14c4-.3 7 .5 9 2.5 2-2 5-2.8 9-2.5v-14c-4-.3-7 .5-9 2.5Zm0 0v13.5M6.5 9.2l2.8.8m-2.8 3 2.8.8m5.5-3.8 2.8-.8"/>',
  eye: '<path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/>',
  speaker: '<path d="m3 9 4 0 4-4v14l-4-4H3zM15 9a4.5 4.5 0 0 1 0 6m2.5-8a7.5 7.5 0 0 1 0 10"/>',
  mute: '<path d="m3 9 4 0 4-4v14l-4-4H3zm12.5 1 5 5m0-5-5 5"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.8 7.5-2.3 6-5.3 3 2.3-6z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4m0-13.4-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
  moon: '<path d="M20.6 14.6A9 9 0 0 1 9.5 3.4a9 9 0 1 0 11.1 11.2Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  spark: '<path d="M12 2.5c.7 5.4 3.1 7.8 8.5 8.5-5.4.7-7.8 3.1-8.5 8.5-.7-5.4-3.1-7.8-8.5-8.5 5.4-.7 7.8-3.1 8.5-8.5Z"/><path d="M19 3v4m-2-2h4"/>',
  chat: '<path d="M21 11.5c0 4-3.9 7-9 7-1.2 0-2.4-.2-3.5-.5L4 20l1.4-4C3.9 14.8 3 13.2 3 11.5c0-4 3.9-7 9-7s9 3 9 7Z"/><path d="M8 11.5h.1m3.9 0h.1m3.9 0h.1"/>',
  arrow: '<path d="m10 6 6 6-6 6"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  edit: '<path d="m14.5 5.5 4 4M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19l-5 1Z"/>',
  family: '<circle cx="9" cy="7" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M3 20v-2.5a6 6 0 0 1 12 0V20H3Zm13-6.5a5 5 0 0 1 5 5V20h-3"/>',
  bolt: '<path d="m13.5 2-8 11H11l-.5 9 8-11H13z"/>',
};

export const symbol = id => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id] ?? ''}</svg>`;
export function fillSymbols(root = document) {
  for (const el of root.querySelectorAll('[data-symbol]')) el.innerHTML = symbol(el.dataset.symbol);
}
