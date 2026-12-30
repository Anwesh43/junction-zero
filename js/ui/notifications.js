// Text messages: small toasts at the bottom and the large banner between levels.
import { byId } from '../core/dom.js';

const MAX_TOASTS = 4;
const TOAST_MILLISECONDS = 2300;
const BANNER_SECONDS = 3.2;

let bannerTimer = 0;

export function showToast(text, color = '#fff') {
  const toasts = byId('toasts');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.color = color;
  toast.textContent = text;
  toasts.appendChild(toast);
  setTimeout(() => toast.remove(), TOAST_MILLISECONDS);
  while (toasts.children.length > MAX_TOASTS) toasts.firstChild.remove();
}

export function showBanner(title, subtitle) {
  byId('bt').textContent = title;
  byId('bs').textContent = subtitle;
  byId('banner').style.opacity = 1;
  bannerTimer = BANNER_SECONDS;
}

export function updateBanner(dt) {
  if (bannerTimer <= 0) return;
  bannerTimer -= dt;
  if (bannerTimer <= 0) byId('banner').style.opacity = 0;
}
