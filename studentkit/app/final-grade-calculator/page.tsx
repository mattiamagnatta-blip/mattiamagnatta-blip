import ToolPage, { toolMetadata, type Faq } from '@/components/ToolPage';
import FinalGrade from '@/components/tools/FinalGrade';

const slug = 'final-grade-calculator';
export const metadata = toolMetadata(slug);

const faqs: Faq[] = [
  { q: 'How do I calculate what I need on my final?', a: 'Use this formula: Required score = (Target grade − Current grade × (1 − Final weight)) ÷ Final weight, with the weight written as a decimal. For example, with an 85% now, a 90% goal and a 20% final: (90 − 85 × 0.8) ÷ 0.2 = 110%.' },
  { q: 'Where do I find the final exam weight?', a: 'Check your syllabus, your online gradebook (such as Canvas, Schoology or PowerSchool), or ask your teacher. Finals are commonly worth 10–30% of a semester grade.' },
  { q: 'What if I need more than 100%?', a: 'Then the target isn’t reachable with the final alone. Check the letter-grade table to see the best grade you can still get, and ask your teacher about extra credit or retake options.' },
  { q: 'Does this work for semester grades?', a: 'Yes. Treat any upcoming test or project as the “final” — enter its weight, and the calculator tells you the score you need on it.' },
  { q: 'Should I use my weighted category grade?', a: 'Use the current overall grade shown in your gradebook, which already includes any category weighting your teacher uses.' },
];

export default function Page() {
  return (
    <ToolPage slug={slug} faqs={faqs} guide={
      <>
        <h2>How to use the final grade calculator</h2>
        <p>
          Finals are coming and you want to know exactly where you stand. Enter three numbers and this calculator answers the
          big question: <strong>“What do I need on the final?”</strong>
        </p>
        <ol>
          <li><strong>Current grade:</strong> your overall grade in the class right now, as a percentage. You’ll find it in your online gradebook.</li>
          <li><strong>Grade you want:</strong> the final class grade you’re aiming for, like 90% for an A-.</li>
          <li><strong>Final exam weight:</strong> how much the final counts toward your total grade, from your syllabus (often 10–30%).</li>
        </ol>
        <p>
          The result shows the minimum percentage you need on the final, plus a table showing the score required for every
          letter grade from A to D. That makes it easy to set a realistic goal — and to see which grades you’ve already locked in.
        </p>
        <h2>The formula</h2>
        <p>
          Your final class grade is a weighted average of your current grade and your final exam score:
          <br />
          <em>Final grade = Current × (1 − weight) + Exam × weight</em>
        </p>
        <p>
          Solving for the exam score gives: <em>Exam needed = (Target − Current × (1 − weight)) ÷ weight</em>. For example, if
          you have an 88%, want a 90%, and the final is worth 25%, you need (90 − 88 × 0.75) ÷ 0.25 = 96% on the final.
        </p>
        <h2>Making a plan once you know your number</h2>
        <ul>
          <li><strong>Under 70%:</strong> you’re in good shape. Review steadily and focus on your weakest units.</li>
          <li><strong>70–90%:</strong> build a study schedule now. Redo old tests and practice problems under timed conditions.</li>
          <li><strong>Over 90%:</strong> it’s possible but tight. Prioritize the highest-value topics and ask your teacher what will be emphasized.</li>
          <li><strong>Over 100%:</strong> pick the next-highest reachable grade from the table and aim for that.</li>
        </ul>
        <p>
          Spread your review over several days with the <a href="/pomodoro-timer/">Pomodoro study timer</a>, and once grades
          are in, see how they affect your overall average with the <a href="/gpa-calculator/">GPA calculator</a>.
        </p>
      </>
    }>
      <FinalGrade />
    </ToolPage>
  );
}
