import ToolPage, { toolMetadata, type Faq } from '@/components/ToolPage';
import ScoreConverter from '@/components/tools/ScoreConverter';

const slug = 'act-sat-converter';
export const metadata = toolMetadata(slug);

const faqs: Faq[] = [
  { q: 'Is a 1300 SAT the same as a 28 ACT?', a: 'Very close. According to the official concordance, a 28 ACT corresponds to an SAT range of 1300–1320, with a single-score equivalent of 1310. A 1300 SAT converts to a 28 ACT.' },
  { q: 'Which test is easier, the ACT or SAT?', a: 'Neither is objectively easier. The digital SAT is shorter and adaptive and gives more time per question, while the ACT moves faster and has a dedicated science section. Take a full practice test of each and compare your converted scores.' },
  { q: 'Do colleges prefer the SAT or the ACT?', a: 'No. U.S. colleges that require or consider test scores accept both equally and use concordance tables like this one to compare them.' },
  { q: 'What does percentile mean?', a: 'Your percentile is the share of test takers who scored at or below you. A 75th percentile score means you scored as well as or better than about 75% of students.' },
  { q: 'Are these percentiles official?', a: 'They are approximate national estimates based on recent ACT and College Board reports. Official percentiles change slightly every year, so check your score report for the exact number.' },
];

export default function Page() {
  return (
    <ToolPage slug={slug} faqs={faqs} guide={
      <>
        <h2>How to convert ACT and SAT scores</h2>
        <p>
          Choose a direction — <strong>ACT → SAT</strong> or <strong>SAT → ACT</strong> — and type your score. The converter
          instantly shows the equivalent score on the other test and an estimated national percentile, so you can see how your
          result compares with other students.
        </p>
        <p>
          Conversions are based on the official <strong>ACT/SAT concordance tables</strong> published jointly by ACT and the
          College Board. Concordance does not mean the tests are identical; it links scores that represent similar levels of
          performance. That is why each ACT score maps to a <em>range</em> of SAT scores, along with a single best-estimate
          score. You can open the full concordance table below the converter.
        </p>
        <h2>Should I take the SAT or the ACT?</h2>
        <p>
          The best way to decide is to take a timed practice test for each exam, then use this tool to compare the results on
          the same scale. If one score converts noticeably higher, that test is probably a better fit. Some differences to keep
          in mind:
        </p>
        <ul>
          <li><strong>Timing:</strong> the digital SAT gives you more time per question; the ACT is faster-paced.</li>
          <li><strong>Science:</strong> the ACT includes a science section (now optional on the enhanced ACT); the SAT includes science-based questions inside its other sections.</li>
          <li><strong>Math:</strong> the SAT allows a calculator on all math questions and includes a built-in graphing calculator.</li>
        </ul>
        <h2>What is a good ACT or SAT score?</h2>
        <p>
          “Good” depends on the colleges you are applying to. A helpful approach is to look up each school’s middle 50% score
          range — usually on its admissions page or Common Data Set. Scoring at or above the midpoint of that range makes your
          scores a strength. Nationally, an ACT around 20–21 or an SAT around 1050 is close to average, while scores above
          roughly 30 ACT or 1370 SAT put you in the top 10% of test takers.
        </p>
        <p>
          Planning your applications? Use the <a href="/college-deadline-countdown/">college deadline countdown</a> to keep
          track of test registration and application dates, and the <a href="/gpa-calculator/">GPA calculator</a> to see the
          other half of your academic profile.
        </p>
      </>
    }>
      <ScoreConverter />
    </ToolPage>
  );
}
