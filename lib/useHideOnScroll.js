// lib/useHideOnScroll.js
// Tells the header and the phone bottom nav when to slide out of the way:
// "hidden" turns true when the reader scrolls down the page and false again
// as soon as they scroll up. Used by components/layout/Header.js and
// components/layout/MobileNav.js.
//
// There is one scroll listener and one answer for the whole site, however
// many components ask, so the two bars always move together. The sliding
// itself is CSS in each component's own stylesheet, phones only.

import { useSyncExternalStore } from 'react';

// The bars never hide within this many pixels of the top of the page.
const SHOW_ABOVE = 120;
// Scroll movement smaller than this is ignored, so the bars do not flicker.
const TOLERANCE = 8;

let hidden = false;
let lastY = 0;
let frame = 0;
const listeners = new Set();

function setHidden(next) {
  if (next === hidden) return;
  hidden = next;
  listeners.forEach((listener) => listener());
}

// The scroll position, kept inside the real page. iPhones report positions
// past either end while the page "bounces"; without this the bounce at the
// bottom would read as scrolling up.
function currentY() {
  const pageEnd = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  return Math.min(Math.max(window.scrollY, 0), pageEnd);
}

function measure() {
  frame = 0;
  const y = currentY();

  if (y <= SHOW_ABOVE) {
    lastY = y;
    setHidden(false);
    return;
  }

  const moved = y - lastY;
  if (Math.abs(moved) < TOLERANCE) return;

  lastY = y;
  setHidden(moved > 0);
}

// Scroll events fire many times a second; measure once per painted frame.
function handleScroll() {
  if (frame === 0) frame = window.requestAnimationFrame(measure);
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    lastY = currentY();
    window.addEventListener('scroll', handleScroll, { passive: true });
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('scroll', handleScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
      frame = 0;
      hidden = false;
    }
  };
}

const getSnapshot = () => hidden;
// Pages are always built with the bars showing.
const getServerSnapshot = () => false;

// True while the bars should be out of the way.
export function useHideOnScroll() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// Brings the bars back right away, and counts new scrolling from here. Called
// when a drawer opens or closes and when a keyboard user tabs into a bar.
export function revealBars() {
  if (typeof window === 'undefined') return;
  lastY = currentY();
  setHidden(false);
}

// True when the focus that just arrived came from the keyboard, not a tap.
export function isKeyboardFocus(element) {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}