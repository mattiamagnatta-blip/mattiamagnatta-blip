import ToolPage, { toolMetadata, type Faq } from '@/components/ToolPage';
import CitationGenerator from '@/components/tools/CitationGenerator';

const slug = 'citation-generator';
export const metadata = toolMetadata(slug);

const faqs: Faq[] = [
  { q: 'Which citation style should I use?', a: 'Use whatever your teacher or professor assigns. In general, MLA is common in English and the humanities, APA in psychology, education and the social sciences, and Chicago in history and some business and arts courses.' },
  { q: 'What if a website has no author?', a: 'Leave the author fields blank. MLA and Chicago start the citation with the title, and APA moves the title to the author position. Do not write “Anonymous” unless the source itself says so.' },
  { q: 'What if there is no publication date?', a: 'Leave the date blank. APA uses “n.d.” (no date), and MLA and Chicago add the date you accessed the page instead.' },
  { q: 'Will italics be kept when I paste?', a: 'Yes. The Copy button copies formatted text, so italics are preserved when you paste into Google Docs, Word or most email apps.' },
  { q: 'Which editions do you follow?', a: 'MLA 9th edition, APA 7th edition, and the Chicago Manual of Style 17th edition (notes-bibliography style, bibliography entries).' },
];

export default function Page() {
  return (
    <ToolPage slug={slug} faqs={faqs} guide={
      <>
        <h2>How to use the citation generator</h2>
        <p>
          This free citation generator creates <strong>MLA, APA and Chicago</strong> citations at the same time, so you can
          copy whichever style your class requires. It supports the three sources students use most: websites, books and
          journal articles.
        </p>
        <ol>
          <li><strong>Choose the source type</strong> — Website, Book, or Journal article.</li>
          <li><strong>Add the author(s).</strong> Enter first and last names separately; the generator handles the order, initials and “et al.” rules for each style. Tap “Add author” for co-authors.</li>
          <li><strong>Fill in the details</strong> you can find: title, website or journal name, publisher, date, URL or DOI. Leave anything you can’t find blank.</li>
          <li><strong>Copy your citation.</strong> Each style updates as you type. Press Copy and paste it into your works-cited or references page.</li>
        </ol>
        <h2>Where to find citation information</h2>
        <p>
          For <strong>websites</strong>, look near the top or bottom of the article for the author and date, and use the site’s
          name (for example, <em>NASA</em> or <em>The New York Times</em>) as the website name. For <strong>books</strong>,
          check the title page and copyright page for the publisher, edition and year. For <strong>journal articles</strong>,
          the first page or the database record lists the journal name, volume, issue, page range and DOI. A DOI is a permanent
          link and is preferred over a database URL in APA and MLA.
        </p>
        <h2>MLA vs. APA vs. Chicago at a glance</h2>
        <ul>
          <li><strong>MLA:</strong> author’s full name, titles in title case, date near the end. Used in English and humanities classes.</li>
          <li><strong>APA:</strong> author’s last name and initials, year right after the author, article titles in sentence case. Used in science and social science classes.</li>
          <li><strong>Chicago:</strong> similar to MLA, with full names and title case, but with different punctuation around volume and dates. Common in history.</li>
        </ul>
        <h2>Double-check before you submit</h2>
        <p>
          Automatic tools can’t know every proper noun, so review the capitalization of names and places — especially in APA,
          which lowercases most words in article titles. Then sort your list alphabetically by the first word of each entry
          and use a hanging indent. Need to check your essay length too? Try our <a href="/word-counter/">word counter</a>.
        </p>
      </>
    }>
      <CitationGenerator />
    </ToolPage>
  );
}
