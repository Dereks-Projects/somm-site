// app/courses/page.js
// Purpose: The course catalog. The shared sub-page hero
// (components/shared/PageHero.js) carries the h1; below it are the intro
// callout, one card per course, and the FAQ. Course and FAQ structured data
// are written into the page.

import Header from '../../components/layout/Header';
import Footer from '../../components/layout/Footer';
import PageHero from '../../components/shared/PageHero';
import ProjectsCTA from '../../components/ProjectsCTA';
import { getAllCourses } from '../../data/getCourseData';
import Link from 'next/link';
import styles from './page.module.css';

export const metadata = {
  title: "Free Sommelier Courses & Wine Education",
  description: "Free sommelier courses covering wine fundamentals, professional wine service, and beverage management. Comprehensive wine education for hospitality professionals and enthusiasts at every level.",
  alternates: { canonical: '/courses' },
  openGraph: {
    title: "Free Sommelier Courses & Wine Education - Somm.Site",
    description: "Free sommelier courses covering wine fundamentals, professional wine service, and beverage management. Built for the hospitality community.",
    type: "website"
  }
};

export default function CourseCatalog() {
  const courses = getAllCourses();

  const courseListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Free Sommelier Courses and Wine Education",
    "description": "Professional sommelier courses and wine education covering wine fundamentals, wine service, and beverage management.",
    "numberOfItems": courses.length,
    "itemListElement": courses.map((course, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": {
        "@type": "Course",
        "name": course.courseTitle,
        "description": course.courseDescription,
        "provider": {
          "@type": "Organization",
          "@id": "https://somm.site/#organization",
          "name": "Somm.Site",
          "url": "https://www.somm.site"
        },
        "isAccessibleForFree": true,
        "educationalLevel": course.difficulty,
        "url": `https://www.somm.site/courses/${course.courseSlug}`
      }
    }))
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Are these wine courses free?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. Every course on Somm.Site is completely free with no paywalls, subscriptions, or hidden costs. Our mission is to make professional wine and sommelier education accessible to everyone in the hospitality community."
        }
      },
      {
        "@type": "Question",
        "name": "Who are these wine courses designed for?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Our courses serve learners at every level, from someone beginning their wine education to experienced sommeliers and beverage directors looking for structured reference material. The Introduction to Wine course is built for beginners, The Sommelier Position targets working wine service professionals, and the Beverage Management Proseminar is designed for current and aspiring wine and beverage directors."
        }
      },
      {
        "@type": "Question",
        "name": "Do these courses prepare me for sommelier certification exams?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Our courses build foundational and intermediate wine knowledge that supports preparation for (but is not affiliated with) certification exams through the Court of Master Sommeliers and the Wine and Spirit Education Trust. They cover grape varieties, wine regions, tasting methodology, service technique, and beverage program management. While no online course replaces hands-on tasting practice, these lessons provide the theoretical framework that certification study requires."
        }
      },
      {
        "@type": "Question",
        "name": "How long does each course take to complete?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "The Introduction to Wine course contains 9 lessons and takes approximately 2 hours to complete. The Sommelier Position and Beverage Management Proseminar courses each contain 6 lessons and take approximately 2.5 hours."
        }
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseListJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div>
        <Header />
        <main className={styles.catalogMain}>
          <PageHero
            label="Course Catalog"
            title="Free Sommelier Courses & Wine Education"
            description="Professional education in wine, sommelier practice, and beverage management. Free, comprehensive, and built for the wine community."
          />

          <div className={styles.catalogIntro}>
            <p className={styles.catalogIntroText}>
              Three courses. Twenty-one lessons.
            </p>
            <p className={styles.catalogIntroSub}>
              Whether you are casually learning or studying for sommelier certification, the journey begins here.
            </p>
          </div>

          <div className={styles.catalogGrid}>
            {courses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.courseSlug}`}
                className={styles.card}
              >
                <div className={styles.cardImageContainer}>
                  <img
                    src={course.courseImage}
                    alt={course.courseImageAlt}
                    className={styles.cardImage}
                  />
                  <div className={styles.cardImageOverlay} />
                </div>
                <div className={styles.cardContent}>
                  <p className={styles.cardDifficulty}>{course.difficulty}</p>
                  <h2 className={styles.cardTitle}>{course.courseTitle}</h2>
                  <p className={styles.cardDescription}>{course.courseDescription}</p>
                  <div className={styles.cardMeta}>
                    <span className={styles.cardMetaItem}>{course.lessonCount} Lessons</span>
                    <span className={styles.cardMetaDivider} aria-hidden="true" />
                    <span className={styles.cardMetaItem}>{course.estimatedTime}</span>
                  </div>
                  <span className={styles.cardCta}>View Course</span>
                </div>
              </Link>
            ))}
          </div>

          <section className={styles.faqSection}>
            <h2 className={styles.faqTitle}>Frequently Asked Questions</h2>
            <div className={styles.faqList}>
              <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>Are these courses completely free?</summary>
                <p className={styles.faqAnswer}>
                  Yes. Every course on Somm.Site is completely free with no paywalls, subscriptions, or hidden costs. Our mission is to make beverage education accessible to everyone in the hospitality community. Look for these offerings to evolve and expand over time, with new courses and lessons added regularly.
                </p>
              </details>
              <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>Who are these wine courses designed for?</summary>
                <p className={styles.faqAnswer}>
                  Our courses serve learners at every level, from someone beginning their wine education to experienced sommeliers and beverage directors looking for structured reference material. The Introduction to Wine course is built for beginners, The Sommelier Position targets working wine service professionals, and the Beverage Management Proseminar is designed for current and aspiring managers and directors.
                </p>
              </details>
              <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>Do these courses prepare me for beverage certification exams?</summary>
                <p className={styles.faqAnswer}>
                  Yes. Our courses build foundational and intermediate wine knowledge that supports preparation for certification exams. They cover grape varieties, wine regions, tasting methodology, service technique, and beverage program management. While no online course replaces hands-on practice and experience, these lessons provide the theoretical framework that certification study requires.
                </p>
              </details>
              <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>How long does each course take to complete?</summary>
                <p className={styles.faqAnswer}>
                  The Introduction to Wine course contains 9 lessons and takes approximately 3 hours to complete. The Sommelier Position and Beverage Management Proseminar courses each contain 6 lessons and take approximately 2.5 hours.
                </p>
              </details>
               <details className={styles.faqItem}>
                <summary className={styles.faqQuestion}>Which organization are you affiliated with?</summary>
                <p className={styles.faqAnswer}>
                  We are an independent educational resource and are not affiliated with any certification body. Our courses are designed to provide foundational and intermediate knowledge that supports preparation for certification exams, but they are not a substitute for hands-on practice or formal training.
                </p>
              </details>
            </div>
          </section>

        </main>
        <ProjectsCTA />
        <Footer />
      </div>
    </>
  );
}