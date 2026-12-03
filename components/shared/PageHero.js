// components/shared/PageHero.js
// The charcoal band at the top of a sub-page, directly under the site header:
// an optional breadcrumb, a small yellow label, the page's h1, a short
// description, one optional button, and an optional slot for a page's own
// content, such as filter links. It is a server component, so every word is in
// the page's HTML. Used on the Video Collection, Courses, Regional Reports,
// Encyclopedia, and Article Collection pages.
//
// What a page passes in:
//   title        the page's h1 (required)
//   label        the small line above the title
//   description  one or two sentences under the title
//   breadcrumb   a list of { label, href }; the last item is the current page
//                and needs no href
//   action       { href, label, icon } for the one button; icon may be 'play'
//   children     anything placed between the opening and closing tags; it
//                sits last in the hero, full width

import Link from 'next/link';
import styles from './PageHero.module.css';

const ICONS = {
  play: <path d="M7 4.5v15l12-7.5z" />,
};

// Everything except the title is optional, so a page passes only what it
// uses. The comment block below spells that out for the site's TypeScript
// pages, which check it when the site builds.
/**
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.label]
 * @param {string} [props.description]
 * @param {{ label: string, href?: string }[]} [props.breadcrumb]
 * @param {{ href: string, label: string, icon?: string } | null} [props.action]
 * @param {import('react').ReactNode} [props.children]
 */
export default function PageHero({ title, label = '', description = '', breadcrumb = [], action = null, children = null }) {
  const trail = Array.isArray(breadcrumb) ? breadcrumb.filter((item) => item && item.label) : [];
  const hasAction = Boolean(action && action.href && action.label);
  const icon = hasAction ? ICONS[action.icon] : null;

  return (
    <div className={styles.hero}>
      <div className={styles.inner}>
        {trail.length > 1 && (
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <ol className={styles.trail}>
              {trail.map((item, index) => {
                const isCurrent = index === trail.length - 1;
                return (
                  <li key={item.label} className={styles.crumb}>
                    {index > 0 && (
                      <span className={styles.crumbDivider} aria-hidden="true">{'>'}</span>
                    )}
                    {isCurrent || !item.href ? (
                      <span className={styles.crumbText} aria-current={isCurrent ? 'page' : undefined}>
                        {item.label}
                      </span>
                    ) : (
                      <Link href={item.href} className={styles.crumbLink}>{item.label}</Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        {label && <p className={styles.label}>{label}</p>}
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}

        {hasAction && (
          <Link href={action.href} className={styles.action}>
            {icon && (
              <svg className={styles.actionIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                {icon}
              </svg>
            )}
            {action.label}
          </Link>
        )}

        {children && <div className={styles.extra}>{children}</div>}
      </div>
    </div>
  );
}