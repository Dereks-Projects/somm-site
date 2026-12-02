// data/lesson-blocks/index.js
//
// The list of lessons that have interactive content (the hero summary, quiz,
// flash cards, guest question, and the other blocks). Each lesson's content
// lives in its own small JSON file, named after the lesson's slug, inside a
// folder named after its course. The lesson text itself stays in the
// *-lessons.json files and is never edited for these blocks.
//
// To add a lesson: create its JSON file, import it below, and add one line
// under its course. A lesson that is not listed has no interactive blocks.
//
// Server only: the lesson page reads this file on the server, so visitors
// receive only the content for the lesson they are reading.

import introCourseWhiteWine from './introduction-to-wine/intro-course-white-wine.json';
import introCourseRedWine from './introduction-to-wine/intro-course-red-wine.json';
import introCourseOldWorld from './introduction-to-wine/intro-course-old-world.json';
import introCourseNewWorld from './introduction-to-wine/intro-course-new-world.json';
import introCourseWineGeography from './introduction-to-wine/intro-course-wine-geography.json';
import introCourseGreatProducers from './introduction-to-wine/intro-course-great-producers.json';
import introCourseMoreChardonnay from './introduction-to-wine/intro-course-more-chardonnay.json';
import introCourseMorePinotNoir from './introduction-to-wine/intro-course-more-pinotnoir.json';
import introCourseBordeauxGrapes from './introduction-to-wine/intro-course-bordeaux-grapes.json';
import theRoleOfTheSommelier from './the-sommelier-position/the-role-of-the-sommelier.json';
import wineServiceFundamentals from './the-sommelier-position/wine-service-fundamentals.json';
import buildingAndManagingAWineList from './the-sommelier-position/building-and-managing-a-wine-list.json';
import tablesideMannerAndGuestRelations from './the-sommelier-position/tableside-manner-and-guest-relations.json';
import tastingMethodologyAndPalateDevelopment from './the-sommelier-position/tasting-methodology-and-palate-development.json';
import certificationAndCareerDevelopment from './the-sommelier-position/certification-and-career-development.json';
import beverageProgramDesignAndStrategy from './beverage-management-proseminar/beverage-program-design-and-strategy.json';
import financialAcumenAndCostControl from './beverage-management-proseminar/financial-acumen-and-cost-control.json';
import vendorRelationsAndPurchasing from './beverage-management-proseminar/vendor-relations-and-purchasing.json';
import staffLeadershipAndTeamDevelopment from './beverage-management-proseminar/staff-leadership-and-team-development.json';
import theModernBeveragePortfolio from './beverage-management-proseminar/the-modern-beverage-portfolio.json';
import organizationalLeadershipAndCareerNavigation from './beverage-management-proseminar/organizational-leadership-and-career-navigation.json';

const LESSON_BLOCKS = {
  'introduction-to-wine': {
    'intro-course-white-wine': introCourseWhiteWine,
    'intro-course-red-wine': introCourseRedWine,
    'intro-course-old-world': introCourseOldWorld,
    'intro-course-new-world': introCourseNewWorld,
    'intro-course-wine-geography': introCourseWineGeography,
    'intro-course-great-producers': introCourseGreatProducers,
    'intro-course-more-chardonnay': introCourseMoreChardonnay,
    'intro-course-more-pinotnoir': introCourseMorePinotNoir,
    'intro-course-bordeaux-grapes': introCourseBordeauxGrapes,
  },
  'the-sommelier-position': {
    'the-role-of-the-sommelier': theRoleOfTheSommelier,
    'wine-service-fundamentals': wineServiceFundamentals,
    'building-and-managing-a-wine-list': buildingAndManagingAWineList,
    'tableside-manner-and-guest-relations': tablesideMannerAndGuestRelations,
    'tasting-methodology-and-palate-development': tastingMethodologyAndPalateDevelopment,
    'certification-and-career-development': certificationAndCareerDevelopment,
  },
  'beverage-management-proseminar': {
    'beverage-program-design-and-strategy': beverageProgramDesignAndStrategy,
    'financial-acumen-and-cost-control': financialAcumenAndCostControl,
    'vendor-relations-and-purchasing': vendorRelationsAndPurchasing,
    'staff-leadership-and-team-development': staffLeadershipAndTeamDevelopment,
    'the-modern-beverage-portfolio': theModernBeveragePortfolio,
    'organizational-leadership-and-career-navigation': organizationalLeadershipAndCareerNavigation,
  },
};

/**
 * The interactive content file for one lesson, or null when it has none.
 *
 * @param {string} courseSlug - For example "introduction-to-wine".
 * @param {string} lessonSlug - For example "intro-course-white-wine".
 * @returns {object|null}
 */
export function getLessonBlockData(courseSlug, lessonSlug) {
  const course = Object.hasOwn(LESSON_BLOCKS, courseSlug) ? LESSON_BLOCKS[courseSlug] : null;
  if (!course || !Object.hasOwn(course, lessonSlug)) return null;
  return course[lessonSlug];
}