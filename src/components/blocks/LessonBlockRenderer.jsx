import RevealCardsBlock from './RevealCardsBlock';
import AnnotatedVersesBlock from './AnnotatedVersesBlock';
import StoppingSimulatorBlock from './StoppingSimulatorBlock';
import SurahDiscoveryLabBlock from './SurahDiscoveryLabBlock';
import MultiRuleBoardBlock from './MultiRuleBoardBlock';
import InteractiveQuizBlock from './InteractiveQuizBlock';
import TheoryExplanationBlock from './TheoryExplanationBlock';
import VideoLessonBlock from './VideoLessonBlock';
import DualDefinitionBlock from './DualDefinitionBlock';
import ExamplesTableBlock from './ExamplesTableBlock';
import PoetryWitnessBlock from './PoetryWitnessBlock';
import ExceptionAndAlertBlock from './ExceptionAndAlertBlock';

const BLOCK_COMPONENTS = {
  reveal_cards: RevealCardsBlock,
  annotated_verses: AnnotatedVersesBlock,
  stopping_simulator: StoppingSimulatorBlock,
  surah_discovery_lab: SurahDiscoveryLabBlock,
  multi_rule_board: MultiRuleBoardBlock,
  interactive_quiz: InteractiveQuizBlock,
  theory_explanation: TheoryExplanationBlock,
  video_lesson: VideoLessonBlock,
  dual_definition: DualDefinitionBlock,
  examples_table: ExamplesTableBlock,
  poetry_witness: PoetryWitnessBlock,
  exception_and_alert: ExceptionAndAlertBlock
};

export default function LessonBlockRenderer({
  block,
  onQuizScore,
  isPresentation = false
}) {
  const Component = BLOCK_COMPONENTS[block?.type];
  if (!Component) {
    return (
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs text-amber-900">
        قالب غير معروف: {block?.type}
      </div>
    );
  }

  return (
    <Component
      key={block?.id}
      block={block}
      isPresentation={isPresentation}
      onScoreChange={
        block.type === 'interactive_quiz' ? onQuizScore : undefined
      }
    />
  );
}
