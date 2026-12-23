import { SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'About',
  description: `${SITE_NAME} builds free, fast, private tools for high school and college students — no login required.`,
  alternates: { canonical: '/about/' },
};

export default function About() {
  return (
    <div className="container prose">
      <h1>About {SITE_NAME}</h1>
      <p className="lead">Free, simple tools for students — built by a student.</p>
      <p>
        {SITE_NAME} started with a simple frustration: the tools students need every week — GPA calculators, citation
        makers, study timers — are often cluttered, slow, or locked behind sign-ups. We wanted one place where each tool
        loads instantly, works great on a phone, and gets out of your way.
      </p>
      <h2>What we believe</h2>
      <ul>
        <li><strong>Free forever.</strong> Every tool is free to use. The site is supported by ads and occasional affiliate links.</li>
        <li><strong>No login.</strong> You should never need an account to calculate a GPA.</li>
        <li><strong>Private by design.</strong> Calculations happen in your browser. We don’t store your grades, essays or deadlines on a server.</li>
        <li><strong>Helpful, honest guidance.</strong> Each tool comes with a plain-English guide. Results are estimates — always double-check with your school or the official source.</li>
      </ul>
      <h2>Suggest a tool</h2>
      <p>
        Have an idea for a tool that would help you? Found a bug? We’d love to hear from you on the{' '}
        <a href="/contact/">contact page</a>.
      </p>
    </div>
  );
}
