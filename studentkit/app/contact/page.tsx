import { SITE_NAME, CONTACT_EMAIL } from '@/lib/site';

export const metadata = {
  title: 'Contact',
  description: `Contact ${SITE_NAME} with questions, bug reports, tool ideas or partnership inquiries.`,
  alternates: { canonical: '/contact/' },
};

export default function Contact() {
  return (
    <div className="container prose">
      <h1>Contact us</h1>
      <p className="lead">Questions, bug reports, tool ideas, or partnership inquiries — we read everything.</p>
      <div className="card">
        <p style={{ marginTop: 0 }}>
          Email: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
        <p className="muted" style={{ marginBottom: 0 }}>We usually reply within a few days.</p>
      </div>
      <h2>Helpful details to include</h2>
      <ul>
        <li>Which tool you were using and what device/browser you were on</li>
        <li>What you expected to happen and what happened instead</li>
        <li>For citation issues, the source details you entered</li>
      </ul>
      <p className="muted">
        Please don’t send personal information such as your student ID, passwords, or full transcripts.
      </p>
    </div>
  );
}
