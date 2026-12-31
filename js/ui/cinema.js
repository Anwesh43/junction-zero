// The page elements of the cutscenes: black bars, subtitles, the name of a new villain and fades.
import { byId, hideElement, showElement } from '../core/dom.js';
import { clamp } from '../core/math.js';

export function showCinema() {
  document.body.classList.add('cinema'); // hides the HUD, see index.html
  showElement('cinema');
  showSubtitle('', '');
  hideVillainName();
  setCurtain(1);
}

export function hideCinema() {
  document.body.classList.remove('cinema');
  hideElement('cinema');
}

/** Shows a card with the spoken line. An empty text removes the card. */
export function showSubtitle(speaker, text) {
  if (text) showElement('subtitle');
  else hideElement('subtitle');
  byId('speaker').textContent = speaker;
  byId('spoken').textContent = text;
}

export function showVillainName(name) {
  byId('villain').textContent = name;
  byId('villain').classList.add('on');
}

export const hideVillainName = () => byId('villain').classList.remove('on');

/** @param {number} amount 0 = open, 1 = black */
export function setCurtain(amount) {
  byId('curtain').style.opacity = clamp(amount, 0, 1);
}
