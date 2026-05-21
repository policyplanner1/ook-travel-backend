// commonUtil.js
// Utilities for generating 10-digit IDs (never starting with 0)

const crypto = require("crypto");

/** Get current Unix timestamp in seconds. */
function getUnixSeconds() {
  return Math.floor(Date.now() / 1000);
}

/** Pads a number with leading zeros to a fixed length. */
function padLeft(num, len) {
  const s = String(num);
  return s.length >= len ? s : "0".repeat(len - s.length) + s;
}

/** Ensure a 10-char numeric string does NOT start with 0 (no loops). */
function ensureNoLeadingZero10(s) {
  if (s.length !== 10) throw new Error("ID must be 10 digits");
  if (s[0] !== "0") return s;
  const first = String(crypto.randomInt(1, 10)); // '1'..'9'
  return first + s.slice(1);
}

/**
 * Simple random 10-digit number.
 * Range: 1000000000 - 9999999999 (already never starts with 0)
 */
function generateRandom10DigitNumber() {
  const min = 1_000_000_000;
  const max = 9_999_999_999;
  const n = Math.floor(Math.random() * (max - min + 1)) + min;
  return String(n);
}

/**
 * Unique-ish 10-digit number: 6-digit timestamp suffix + 4 random digits.
 */
function generateUnique10DigitNumber() {
  const timePart = padLeft(getUnixSeconds() % 1_000_000, 6); // 6 digits
  const randomPart = Math.floor(1000 + Math.random() * 9000); // 4 digits
  const id = timePart + String(randomPart);
  return ensureNoLeadingZero10(id);
}

/**
 * Crypto-secure 10-digit number: 6-digit timestamp suffix + 4 crypto-random digits.
 */
function generateUnique10DigitNumberSecure() {
  const timePart = padLeft(getUnixSeconds() % 1_000_000, 6); // 6 digits
  const rand = crypto.randomInt(1000, 10_000); // 1000..9999
  const id = timePart + String(rand);
  return ensureNoLeadingZero10(id);
}

/**
 * Ultra-low collision monotonic 10-digit number within the same process.
 * Uses (last 7 digits of ms timestamp) + 3-digit counter.
 */
const _state = { lastMs: 0, counter: 0 };
function generateMonotonic10Digit() {
  const nowMs = Date.now();
  if (nowMs === _state.lastMs) {
    _state.counter = (_state.counter + 1) % 1000; // 000..999
  } else {
    _state.lastMs = nowMs;
    _state.counter = 0;
  }
  const timePart = padLeft(nowMs % 10_000_000, 7); // last 7 ms-digits
  const cntPart = padLeft(_state.counter, 3);      // 3 digits
  const id = timePart + cntPart;
  return ensureNoLeadingZero10(id);
}

module.exports = {
  generateRandom10DigitNumber,
  generateUnique10DigitNumber,
  generateUnique10DigitNumberSecure,
  generateMonotonic10Digit,
};
