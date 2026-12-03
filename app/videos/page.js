// app/videos/page.js
// Purpose: Server-rendered "Video Collection" page. The shared sub-page hero
// (components/shared/PageHero.js) carries the h1 and a button to the
// full-screen feed at /videos/scroll. Below it, a newest-first grid of 9:16
// cards, 2-across on mobile and 4-across on desktop. Each card opens that
// video's own page. Crawlable and indexable.

import { getVideos } from '../../lib/vimeo';
import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';
import PageHero from '../../components/shared/PageHero';
import VideoCard from '../../components/videos/VideoCard';
import styles from './page.module.css';

export const metadata = {
  title: 'Video Collection',
  description:
    'Short wine education videos covering grape varieties, regions, and sommelier knowledge. One-minute lessons from Somm.Site.',
  alternates: {
    canonical: '/videos',
  },
  openGraph: {
    title: 'Video Collection - Somm.Site',
    description: 'Short wine education videos from Somm.Site',
    url: '/videos',
  },
};

export default async function VideosPage() {
  const videos = await getVideos();
  const ordered = [...videos].sort(
    (a, b) => new Date(b.uploadDate) - new Date(a.uploadDate)
  );

  return (
    <>
      <Header />
      <main className={styles.container}>
        <PageHero
          label="Explore Beverage Topics"
          title="Video Collection"
          description="Short educational videos covering grape varieties, regions, and sommelier knowledge."
          action={{ href: '/videos/scroll', label: 'Watch the feed', icon: 'play' }}
        />

        <div className={styles.content}>
          {ordered.length > 0 ? (
            <div className={styles.grid}>
              {ordered.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  href={`/videos/${video.slug}`}
                />
              ))}
            </div>
          ) : (
            <p className={styles.empty}>No videos found.</p>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}