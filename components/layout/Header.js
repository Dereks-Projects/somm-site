// components/layout/Header.js
// Site header: the Wine Suggestion Engine button (a wine glass, left), the
// logo (center), and the hamburger menu (right), plus the dark overlay behind
// either drawer.
//
// The engine (components/wine-engine/WineEngine.js) and its wine data load as
// a separate chunk the first time the drawer opens, so no page carries them.
// The two credit links under the tool are written here instead, so they are
// part of every page's HTML.
//
// The logo is the page's h1 on the homepage only. Every other page has its
// own h1, so there the logo is plain text.
//
// On phones the header slides out of view while the reader scrolls down and
// returns when they scroll up (lib/useHideOnScroll.js). It always stays put
// while either drawer is open.

'use client';

import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import HamburgerMenu from './HamburgerMenu';
import { trackEvent } from '../../lib/analytics';
import { isKeyboardFocus, revealBars, useHideOnScroll } from '../../lib/useHideOnScroll';
import styles from './Header.module.css';

const WineEngine = lazy(() => import('../wine-engine/WineEngine'));

const DRAWER_ID = 'wine-engine-drawer';
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

// "Powered by Somm.Tips" and "Presented by Informative Media". Both are our
// own sites, so the links pass the referrer and Somm.Tips analytics can see
// that the visit came from Somm.Site.
function DrawerCredits() {
  return (
    <div className={styles.credits}>
      <a
        href="https://somm.tips"
        target="_blank"
        rel="noopener"
        className={styles.poweredLink}
        onClick={() => trackEvent('somm_tips_click', { link_location: 'wine_engine' })}
      >
        <span>
          Powered by <span className={styles.poweredName}>Somm.Tips</span>
        </span>
      </a>
      <div className={styles.creditsRule} />
      <a
        href="https://informativemedia.com"
        target="_blank"
        rel="noopener"
        className={styles.presentedLink}
      >
        Presented by Informative Media
      </a>
    </div>
  );
}

// What the drawer shows before the engine has loaded, and if it cannot load.
function DrawerShell({ message = null }) {
  return (
    <div className={styles.drawerShell}>
      {message && <p className={styles.drawerMessage} role="status">{message}</p>}
      <DrawerCredits />
    </div>
  );
}

// If the engine's chunk cannot be fetched (for example the visitor went
// offline), the drawer shows a short message and the rest of the page is
// untouched.
class EngineBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <DrawerShell message="The Wine Suggestion Engine did not load. Refresh the page to try again." />;
    }
    return this.props.children;
  }
}

export default function Header() {
  const pathname = usePathname();
  const [isEngineOpen, setIsEngineOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Turns true on the first open and stays true, so the engine loads once.
  const [engineRequested, setEngineRequested] = useState(false);
  const [engineHasResults, setEngineHasResults] = useState(false);

  const scrolledAway = useHideOnScroll();

  const engineButtonRef = useRef(null);
  const drawerRef = useRef(null);

  const toggleEngine = () => {
    revealBars();
    if (isMenuOpen) setIsMenuOpen(false);
    if (!isEngineOpen) {
      setEngineRequested(true);
      trackEvent('wine_engine_open');
    }
    setIsEngineOpen(!isEngineOpen);
  };

  const toggleMenu = () => {
    revealBars();
    if (isEngineOpen) setIsEngineOpen(false);
    setIsMenuOpen(!isMenuOpen);
  };

  // The "Wine Suggestion Engine" button inside the menu: closes the menu and
  // opens the drawer, with keyboard focus on the drawer's close button.
  const openEngineFromMenu = () => {
    revealBars();
    setIsMenuOpen(false);
    setEngineRequested(true);
    setIsEngineOpen(true);
    trackEvent('wine_engine_open', { link_location: 'site_menu' });
    if (engineButtonRef.current) engineButtonRef.current.focus();
  };

  const closeAll = useCallback(() => {
    revealBars();
    setIsMenuOpen(false);
    setIsEngineOpen(false);
  }, []);

  // While the engine drawer is open: Escape closes it, and Tab moves between
  // the close button and the drawer's own controls only.
  useEffect(() => {
    if (!isEngineOpen) return undefined;

    const handleKeyDown = (event) => {
      const button = engineButtonRef.current;
      const drawer = drawerRef.current;
      if (!button || !drawer) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        revealBars();
        setIsEngineOpen(false);
        button.focus();
        return;
      }
      if (event.key !== 'Tab') return;

      const stops = [button, ...drawer.querySelectorAll(FOCUSABLE)].filter(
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
  }, [isEngineOpen]);

  const isOverlayActive = isMenuOpen || isEngineOpen;
  const isHeaderHidden = scrolledAway && !isOverlayActive;
  const LogoTag = pathname === '/' ? 'h1' : 'span';

  // A keyboard user who tabs into the hidden header gets it back.
  const handleHeaderFocus = (event) => {
    if (isKeyboardFocus(event.target)) revealBars();
  };

  const engineButtonClass = isEngineOpen
    ? `${styles.engineButton} ${styles.engineButtonOpen}`
    : styles.engineButton;

  let drawerClass = styles.drawer;
  if (isEngineOpen) drawerClass += ` ${styles.drawerOpen}`;
  if (engineHasResults) drawerClass += ` ${styles.drawerWide}`;

  return (
    <>
      <header
        className={isHeaderHidden ? `${styles.header} ${styles.headerHidden}` : styles.header}
        onFocus={handleHeaderFocus}
      >
        <button
          ref={engineButtonRef}
          type="button"
          className={engineButtonClass}
          onClick={toggleEngine}
          aria-label={isEngineOpen ? 'Close the Wine Suggestion Engine' : 'Open the Wine Suggestion Engine'}
          aria-expanded={isEngineOpen}
          aria-controls={DRAWER_ID}
        >
          {isEngineOpen ? (
            <svg className={styles.engineIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg className={styles.engineIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M7 3h10c.4 5.2-1.8 9-5 9S6.6 8.2 7 3zM12 12v8M8 21h8" />
            </svg>
          )}
        </button>

        <Link href="/" className={styles.logoLink} onClick={closeAll}>
          <LogoTag className={styles.logo}>Somm<span className={styles.logoDot}>.</span>Site</LogoTag>
        </Link>

        <HamburgerMenu
          isOpen={isMenuOpen}
          onToggle={toggleMenu}
          onClose={closeAll}
          onOpenEngine={openEngineFromMenu}
        />
      </header>

      {/* Overlay: outside the header, shared by both drawers */}
      <div
        className={`${styles.overlay} ${isOverlayActive ? styles.overlayVisible : ''}`}
        onClick={closeAll}
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* Wine Suggestion Engine drawer: outside the header, slides from the left */}
      <div
        id={DRAWER_ID}
        ref={drawerRef}
        role="dialog"
        aria-label="Wine Suggestion Engine"
        className={drawerClass}
        inert={!isEngineOpen}
      >
        {engineRequested ? (
          <EngineBoundary>
            <Suspense fallback={<DrawerShell message="Loading the wines." />}>
              <WineEngine
                credits={<DrawerCredits />}
                onResultsChange={setEngineHasResults}
              />
            </Suspense>
          </EngineBoundary>
        ) : (
          <DrawerShell />
        )}
      </div>

      <div className={styles.headerSpacer}></div>
    </>
  );
}