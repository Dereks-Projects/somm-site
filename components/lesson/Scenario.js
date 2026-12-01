// components/lesson/Scenario.js
// "Your call" block: a guest situation with a few possible answers. After the
// reader picks one, the best call is marked and feedback explains why. The
// call itself is ScenarioCall, which CallSequence also uses.
// All content comes from the lesson's block file (see lib/lessonBlocks.js).

import LessonStation from './LessonStation';
import ScenarioCall from './ScenarioCall';

export default function Scenario({ scenario }) {
  return (
    <LessonStation
      id="your-call"
      tone="black"
      eyebrow={scenario.eyebrow}
      title={scenario.title}
      intro={scenario.intro}
    >
      <ScenarioCall call={scenario} />
    </LessonStation>
  );
}