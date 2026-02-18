import { HIGH_SCORE_KEY } from "../constants.js";

export function loadHighScore() {
  const storedValue = window.localStorage.getItem(HIGH_SCORE_KEY);
  if (!storedValue) {
    return 0;
  }

  const parsed = Number.parseInt(storedValue, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function saveHighScore(value) {
  window.localStorage.setItem(HIGH_SCORE_KEY, String(value));
}
