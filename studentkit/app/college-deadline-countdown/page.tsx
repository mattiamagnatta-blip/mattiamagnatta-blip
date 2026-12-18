import ToolPage, { toolMetadata, type Faq } from '@/components/ToolPage';
import DeadlineCountdown from '@/components/tools/DeadlineCountdown';

const slug = 'college-deadline-countdown';
export const metadata = toolMetadata(slug);

const faqs: Faq[] = [
  { q: 'When are Early Decision deadlines?', a: 'Most Early Decision and Early Action deadlines are November 1, with some colleges using November 15. Early Decision II deadlines are usually in early to mid January.' },
  { q: 'When are Regular Decision deadlines?', a: 'Regular Decision deadlines typically fall between January 1 and February 1, though some colleges have later or rolling deadlines.' },
  { q: 'What is the difference between Early Decision and Early Action?', a: 'Early Decision is binding: if you are admitted, you commit to attend and withdraw other applications. Early Action is non-binding, so you can apply early and still compare offers until May 1.' },
  { q: 'When should I submit the FAFSA?', a: 'The FAFSA typically opens October 1 for the following school year. Submitting early matters because some state and college aid is first-come, first-served.' },
  { q: 'Are my deadlines saved?', a: 'Yes, any deadlines you add are saved in your browser on this device. Nothing is uploaded, so you don’t need an account.' },
];

export default function Page() {
  return (
    <ToolPage slug={slug} faqs={faqs} guide={
      <>
        <h2>How to use the college deadline countdown</h2>
        <p>
          College application season is full of dates that sneak up on you. This countdown shows exactly{' '}
          <strong>how many days are left</strong> until each deadline, sorted so the most urgent one is always on top.
          Deadlines within two weeks are highlighted so nothing slips through the cracks.
        </p>
        <ol>
          <li><strong>Start with common deadlines.</strong> The list includes typical U.S. dates for Early Decision, Early Action, the UC application, Regular Decision, FAFSA and National College Decision Day.</li>
          <li><strong>Add your own colleges.</strong> Type a school or task name (like “Michigan EA” or “Scholarship essay”), pick the date, and press Add.</li>
          <li><strong>Remove what doesn’t apply.</strong> Tap × to hide a common deadline or delete one you added. You can restore hidden ones anytime.</li>
        </ol>
        <p>Everything is saved in your browser, so you can bookmark this page and check your countdown every day — no login needed.</p>
        <h2>Understanding application rounds</h2>
        <ul>
          <li><strong>Early Decision (ED):</strong> binding — apply to one first-choice school, usually by November 1 or 15.</li>
          <li><strong>Early Action (EA):</strong> non-binding early application, usually November 1 or 15. Restrictive or Single-Choice EA limits other early applications.</li>
          <li><strong>Early Decision II:</strong> a second binding round, typically in January.</li>
          <li><strong>Regular Decision (RD):</strong> the standard deadline, often January 1–February 1.</li>
          <li><strong>Rolling admission:</strong> applications are reviewed as they arrive — earlier is better.</li>
        </ul>
        <h2>Tips for staying ahead</h2>
        <p>
          Set a personal deadline about a week before each real one to leave room for technical problems, recommendation
          letters and test score sends. Remember that many portals close at 11:59 p.m. in the applicant’s local time, but some
          use the college’s time zone — always confirm on the college’s admissions website.
        </p>
        <p>
          While you prepare, check your essays against word limits with the <a href="/word-counter/">word counter</a>, compare
          test scores with the <a href="/act-sat-converter/">ACT/SAT converter</a>, and calculate your GPA with the{' '}
          <a href="/gpa-calculator/">GPA calculator</a>.
        </p>
      </>
    }>
      <DeadlineCountdown />
    </ToolPage>
  );
}
