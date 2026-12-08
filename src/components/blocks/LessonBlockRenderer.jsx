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
import SectionHeaderBlock from './SectionHeaderBlock';
import StructuredPrinciplesBlock from './StructuredPrinciplesBlock';
import ImamBiographyBlock from './ImamBiographyBlock';
import ConceptTreeBlock from './ConceptTreeBlock';
import MakhrajCardBlock from './MakhrajCardBlock';
import TahriratMatrixBlock from './TahriratMatrixBlock';
import QuickQuizBlock from './QuickQuizBlock';
import OpeningHadithBlock from './OpeningHadithBlock';

const BLOCK_COMPONENTS = {
  section_header: SectionHeaderBlock,
  structured_principles: StructuredPrinciplesBlock,
  imam_biography: ImamBiographyBlock,
  poetry_witness: PoetryWitnessBlock,
  concept_tree: ConceptTreeBlock,
  makhraj_card: MakhrajCardBlock,
  tahrirat_matrix: TahriratMatrixBlock,
  examples_table: ExamplesTableBlock,
  exception_and_alert: ExceptionAndAlertBlock,
  dual_definition: DualDefinitionBlock,
  theory_explanation: TheoryExplanationBlock,
  video_lesson: VideoLessonBlock,
  reveal_cards: RevealCardsBlock,
  annotated_verses: AnnotatedVersesBlock,
  stopping_simulator: StoppingSimulatorBlock,
  surah_discovery_lab: SurahDiscoveryLabBlock,
  multi_rule_board: MultiRuleBoardBlock,
  interactive_quiz: InteractiveQuizBlock,
  quick_quiz: QuickQuizBlock,
  opening_hadith: OpeningHadithBlock
};

export default function LessonBlockRenderer({
  block,
  onQuizScore,
  isPresentation = false,
  isSectionCompleted = false,
  activeHalqaName = '',
  onToggleSectionCompleted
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
      isSectionCompleted={
        block.type === 'section_header' ? isSectionCompleted : undefined
      }
      activeHalqaName={
        block.type === 'section_header' ? activeHalqaName : undefined
      }
      onToggleSectionCompleted={
        block.type === 'section_header' ? onToggleSectionCompleted : undefined
      }
      onScoreChange={
        block.type === 'interactive_quiz' || block.type === 'quick_quiz'
          ? onQuizScore
          : undefined
      }
    />
  );
}
