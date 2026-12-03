// components/layout/HamburgerMenu.js
// The hamburger button in the header and the site menu it opens: a panel that
// slides in from the right, below the header. Top to bottom: encyclopedia
// search, the eight main links, a button that opens the Wine Suggestion
// Engine, and the social links. The links are part of every page's HTML
// whether the menu is open or closed.
//
// While the menu is open, Escape closes it and Tab moves between the close
// button and the menu's own controls only. While it is closed, nothing in it
// can be reached by keyboard.
//
// Rendered by components/layout/Header.js, which owns the open and closed
// state and the dark overlay behind the panel.

'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import EncyclopediaSearch from './EncyclopediaSearch';
import styles from './HamburgerMenu.module.css';

const MENU_ID = 'site-menu';
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/articles', label: 'Article Collection' },
  { href: '/study-guides', label: 'Regional Reports' },
  { href: '/videos', label: 'Videos' },
  { href: '/courses', label: 'Courses' },
  { href: '/quizzes', label: 'Wine Quiz' },
  { href: '/encyclopedia', label: 'Encyclopedia' },
  { href: '/about', label: 'About Us' },
];

const SOCIALS = [
  {
    href: 'https://www.instagram.com/somm.site/',
    label: 'Instagram',
    icon: <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />,
  },
  {
    href: 'https://tiktok.com/@somm.site',
    label: 'TikTok',
    icon: <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />,
  },
  {
    href: 'https://www.linkedin.com/company/somm-site/',
    label: 'LinkedIn',
    icon: <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />,
  },
];

// Home is lit only on "/"; every other link is lit for its whole section.
// Same rule as the phone bottom nav (components/layout/MobileNav.js).
function isInSection(pathname, href) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Arrow() {
  return (
    <svg className={styles.arrow} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M6 3l5 5-5 5" />
    </svg>
  );
}

export default function HamburgerMenu({ isOpen, onToggle, onClose, onOpenEngine }) {
  const pathname = usePathname() || '/';
  const buttonRef = useRef(null);
  const panelRef = useRef(null);

  // While the menu is open: Escape closes it, and Tab moves between the close
  // button and the menu's own controls only.
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      const button = buttonRef.current;
      const panel = panelRef.current;
      if (!button || !panel) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        button.focus();
        return;
      }
      if (event.key !== 'Tab') return;

      const stops = [button, ...panel.querySelectorAll(FOCUSABLE)].filter(
        (element) => element.getClientRects().length > 0
      );
      const current = stops.indexOf(document.activeElement);
      const step = event.shiftKey ? -1 : 1;
      let next = current + step;
      if (current === -1) next = event.shiftKey ? stops.length - 1 : 0;
      if (next < 0) next = stops.length - 1;
      if (next >= stops.length) next = 0;

      event.preventDefault();
      stops[next].focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Hamburger / X button */}
      <button
        ref={buttonRef}
        type="button"
        className={isOpen ? `${styles.hamburgerButton} ${styles.hamburgerButtonOpen}` : styles.hamburgerButton}
        onClick={onToggle}
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isOpen}
        aria-controls={MENU_ID}
      >
        <span className={styles.hamburgerLine}></span>
        <span className={styles.hamburgerLine}></span>
        <span className={styles.hamburgerLine}></span>
      </button>

      {/* Slide-in menu panel */}
      <div
        id={MENU_ID}
        ref={panelRef}
        className={isOpen ? `${styles.menuPanel} ${styles.menuOpen}` : styles.menuPanel}
      >
        {/* SEARCH TOPICS */}
        <div className={styles.searchSection}>
          <p className={styles.searchLabel}>Search Topics</p>
          <EncyclopediaSearch onNavigate={onClose} menuOpen={isOpen} />
        </div>

        {/* PRIMARY NAVIGATION */}
        <nav className={styles.mainNav} aria-label="Site menu">
          {LINKS.map((link) => {
            const active = isInSection(pathname, link.href);
            const onThisPage = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? `${styles.mainLink} ${styles.mainLinkActive}` : styles.mainLink}
                aria-current={onThisPage ? 'page' : active ? 'true' : undefined}
                onClick={onClose}
              >
                <span className={styles.mainLinkText}>{link.label}</span>
                <Arrow />
              </Link>
            );
          })}
        </nav>

        {/* WINE SUGGESTION ENGINE: opens the drawer on the left */}
        {onOpenEngine && (
          <button type="button" className={styles.engineRow} onClick={onOpenEngine}>
            <svg className={styles.engineIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M7 3h10c.4 5.2-1.8 9-5 9S6.6 8.2 7 3zM12 12v8M8 21h8" />
            </svg>
            <span className={styles.engineText}>
              <span className={styles.engineName}>Wine Suggestion Engine</span>
              <span className={styles.engineHint}>Not sure what to order? Start here.</span>
            </span>
            <Arrow />
          </button>
        )}

        {/* SOCIAL LINKS */}
        <div className={styles.socialIcons}>
          {SOCIALS.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialIconLink}
              aria-label={`Follow Somm.Site on ${social.label}`}
            >
              <svg className={styles.socialIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                {social.icon}
              </svg>
              <span className={styles.socialLabel}>{social.label}</span>
            </a>
          ))}
        </div>
      </div>
    </>
  );
}