import ToolPage, { toolMetadata, type Faq } from '@/components/ToolPage';
import GpaCalculator from '@/components/tools/GpaCalculator';

const slug = 'gpa-calculator';
export const metadata = toolMetadata(slug);

const faqs: Faq[] = [
  { q: 'What is the difference between weighted and unweighted GPA?', a: 'Unweighted GPA uses a 4.0 scale where an A is worth 4.0 no matter how hard the class is. Weighted GPA adds bonus points for advanced classes — typically 0.5 for Honors and 1.0 for AP, IB or dual-enrollment courses — so it can go above 4.0.' },
  { q: 'Do colleges look at weighted or unweighted GPA?', a: 'Both. Many colleges recalculate your GPA using their own formula, often unweighted and using only core academic classes. They also look at the rigor of your schedule, so taking challenging courses matters even if your school does not weight grades.' },
  { q: 'How many credits is a class worth?', a: 'In most high schools a year-long class is 1 credit and a semester class is 0.5 credits. In college, use the credit hours listed for each course, usually 3 or 4. Credits make longer or heavier courses count more toward your GPA.' },
  { q: 'Is an A+ worth more than 4.0?', a: 'On the standard scale used here, an A+ counts as 4.0. Some schools give an A+ 4.3; if yours does, your official GPA may be slightly higher than this estimate.' },
  { q: 'Is my data saved?', a: 'Your courses are saved in your own browser so they are still there when you come back. Nothing is sent to our servers.' },
];

export default function Page() {
  return (
    <ToolPage slug={slug} faqs={faqs} guide={
      <>
        <h2>How to use the GPA calculator</h2>
        <p>
          This free GPA calculator works for high school and college students and shows your <strong>weighted and unweighted GPA</strong> at
          the same time. Enter each class, pick the letter grade you earned (or expect to earn), set the number of credits, and choose
          the course level. Your GPA updates instantly as you type.
        </p>
        <ol>
          <li><strong>Add your courses.</strong> The course name is optional — it just helps you keep track. Tap “Add course” for more rows.</li>
          <li><strong>Choose a grade.</strong> Grades use the standard 4.0 scale: A = 4.0, A- = 3.7, B+ = 3.3, B = 3.0, and so on down to F = 0.</li>
          <li><strong>Set credits.</strong> Use 1 for a full-year high school class and 0.5 for a semester class. College students should enter credit hours (often 3 or 4).</li>
          <li><strong>Pick the level.</strong> Honors adds 0.5 and AP, IB or dual-enrollment adds 1.0 to the weighted GPA only.</li>
        </ol>
        <h2>How GPA is calculated</h2>
        <p>
          Each class earns <em>grade points × credits</em>. Your GPA is the total of those quality points divided by your total
          credits. For example, an A (4.0) in a 1-credit class and a B (3.0) in a 0.5-credit class gives (4.0 + 1.5) ÷ 1.5 = 3.67.
          The weighted GPA uses the same math after adding the level bonus to each grade, which is why students taking AP classes
          can have a weighted GPA above 4.0.
        </p>
        <h2>Calculating your cumulative GPA</h2>
        <p>
          Want to know how this semester changes your overall GPA? Open “Add your previous cumulative GPA,” enter your current
          unweighted GPA and the number of credits you have already completed, and the calculator will combine them with the
          classes above to show your new cumulative GPA.
        </p>
        <h2>Tips for raising your GPA</h2>
        <p>
          Classes with more credits move your GPA the most, so focus extra effort there. Use our{' '}
          <a href="/final-grade-calculator/">final grade calculator</a> to see what you need on upcoming exams, and try the{' '}
          <a href="/pomodoro-timer/">Pomodoro timer</a> to build a consistent study routine. Keep in mind that every school
          weights grades a little differently, so treat this result as an estimate and check your official transcript for the
          exact number.
        </p>
      </>
    }>
      <GpaCalculator />
    </ToolPage>
  );
}
