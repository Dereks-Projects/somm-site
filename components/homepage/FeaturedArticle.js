// components/homepage/FeaturedArticle.js
// The large featured article at the top of the homepage. Its title is an h2:
// the homepage's one h1 is the Somm.Site logo in components/layout/Header.js.

import Image from 'next/image';
import Link from 'next/link';
import styles from './FeaturedArticle.module.css';
import { urlFor } from '../../sanity/lib/imageUrl';

export default function FeaturedArticle({ article }) {
  if (!article) return null;

  const heroImageUrl = urlFor(article.mainImage)
    .width(1600)
    .format('webp')
    .quality(80)
    .url();

  return (
    <article className={styles.container}>
      {/* Full-width hero image (linked to the article) */}
      <Link href={`/articles/${article.slug.current}`} className={styles.imageLink}>
        <div className={styles.imageWrapper}>
          <Image
            src={heroImageUrl}
            alt={article.mainImage.alt || article.title}
            fill
            sizes="100vw"
            className={styles.image}
            priority
            unoptimized
            fetchPriority="high"
          />
        </div>
      </Link>

      {/* Content below image */}
      <div className={styles.content}>
        {article.subcategory && (
          <Link href={`/articles?subcategory=${article.subcategory.toLowerCase()}`} className={styles.subcategory}>
            {article.subcategory.toUpperCase()}
          </Link>
        )}

        <Link href={`/articles/${article.slug.current}`} className={styles.titleLink}>
          <h2 className={styles.title}>{article.title}</h2>
        </Link>

        {article.subtitle && (
          <p className={styles.subtitle}>{article.subtitle}</p>
        )}
      </div>
    </article>
  );
}