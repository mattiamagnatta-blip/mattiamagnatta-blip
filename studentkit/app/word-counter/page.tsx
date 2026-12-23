import ToolPage, { toolMetadata, type Faq } from '@/components/ToolPage';
import WordCounter from '@/components/tools/WordCounter';

const slug = 'word-counter';
export const metadata = toolMetadata(slug);

const faqs: Faq[] = [
  { q: 'How long is the Common App essay?', a: 'The Common App personal essay has a 650-word maximum, and the application requires at least 250 words. Most strong essays land between 550 and 650 words.' },
  { q: 'How long are the UC Personal Insight Questions?', a: 'Each UC Personal Insight Question response has a 350-word limit. You answer four of the eight prompts.' },
  { q: 'Do hyphenated words count as one word?', a: 'This counter treats hyphenated words like “well-known” and contractions like “don’t” as one word, which matches how Microsoft Word, Google Docs and the Common App count them.' },
  { q: 'Why does my count differ slightly from another tool?', a: 'Tools handle symbols, numbers, dashes and URLs a little differently. Always check the count in the official application portal before submitting.' },
  { q: 'Is my essay saved or uploaded?', a: 'Your text is saved only in your own browser so you don’t lose it if you refresh. It is never sent to our servers.' },
];

export default function Page() {
  return (
    <ToolPage slug={slug} faqs={faqs} guide={
      <>
        <h2>How to use the word and character counter</h2>
        <p>
          Paste or type your writing into the box and the counter updates instantly. You’ll see the number of{' '}
          <strong>words, characters (with and without spaces), sentences and paragraphs</strong>, plus estimated reading and
          speaking time. It’s built for essays, college application responses, scholarship prompts, and speeches.
        </p>
        <p>
          Choose a <strong>word limit</strong> from the menu — including the Common App (650 words), the UC Personal Insight
          Questions (350 words), and typical 250- and 150-word supplements — or set your own. A progress bar shows how close you
          are, and the counter tells you exactly how many words you have left or how many to cut.
        </p>
        <h2>Common word limits for students</h2>
        <ul>
          <li><strong>Common App personal essay:</strong> 250–650 words.</li>
          <li><strong>UC Personal Insight Questions:</strong> up to 350 words each.</li>
          <li><strong>College supplemental essays:</strong> usually 100–400 words; “Why us?” essays are often 250.</li>
          <li><strong>Scholarship essays:</strong> commonly 250, 500 or 1,000 words.</li>
          <li><strong>Character limits:</strong> some activity descriptions (like the Common App’s 150 characters) count characters, not words — use the character count for those.</li>
        </ul>
        <h2>Tips for cutting words without losing meaning</h2>
        <ol>
          <li><strong>Remove filler.</strong> Words like “really,” “very,” “just,” and “that” can often go.</li>
          <li><strong>Use strong verbs.</strong> “I made a decision to” becomes “I decided to.”</li>
          <li><strong>Cut the warm-up.</strong> Many essays improve when the first sentence or two is deleted.</li>
          <li><strong>Show, don’t summarize.</strong> One specific moment beats a list of general traits.</li>
        </ol>
        <h2>How reading time is estimated</h2>
        <p>
          Reading time assumes an average adult silent reading speed of about 238 words per minute; speaking time assumes about
          150 words per minute, a comfortable pace for presentations. Practicing a speech? Time yourself and compare.
        </p>
        <p>
          Citing sources in your essay? The <a href="/citation-generator/">citation generator</a> formats MLA, APA and Chicago
          citations for you, and the <a href="/college-deadline-countdown/">deadline countdown</a> helps you finish on time.
        </p>
      </>
    }>
      <WordCounter />
    </ToolPage>
  );
}
