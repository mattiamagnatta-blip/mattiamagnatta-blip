import { SITE_NAME, CONTACT_EMAIL } from '@/lib/site';

export const metadata = {
  title: 'Privacy Policy',
  description: `How ${SITE_NAME} handles your data, cookies, and third-party advertising including Google AdSense.`,
  alternates: { canonical: '/privacy/' },
};

export default function Privacy() {
  return (
    <div className="container prose">
      <h1>Privacy Policy</h1>
      <p className="muted">Last updated: December 18, 2026</p>
      <p>
        This Privacy Policy explains how {SITE_NAME} (“we”, “us”) collects, uses and protects information when you use
        this website. By using the site, you agree to this policy.
      </p>

      <h2>Information you enter into our tools</h2>
      <p>
        All of our tools (GPA calculator, score converter, citation generator, word counter, etc.) run entirely in your
        web browser. The grades, text, citations and deadlines you enter are <strong>not sent to our servers</strong>.
        Some tools save your entries in your browser’s local storage so they are still there when you come back; you can
        clear this at any time by clearing your browser’s site data.
      </p>

      <h2>Cookies and advertising</h2>
      <p>
        We use third-party advertising to keep the site free. Third-party vendors, including Google, use cookies to serve
        ads based on your prior visits to this website or other websites.
      </p>
      <ul>
        <li>
          Google’s use of advertising cookies enables it and its partners to serve ads to you based on your visit to this
          site and/or other sites on the Internet.
        </li>
        <li>
          You may opt out of personalized advertising by visiting{' '}
          <a href="https://adssettings.google.com" rel="nofollow noopener" target="_blank">Google Ads Settings</a>, or opt
          out of some third-party vendors’ use of cookies for personalized advertising at{' '}
          <a href="https://www.aboutads.info/choices/" rel="nofollow noopener" target="_blank">www.aboutads.info</a>.
        </li>
        <li>
          Learn more about how Google uses data at{' '}
          <a href="https://policies.google.com/technologies/partner-sites" rel="nofollow noopener" target="_blank">
            How Google uses information from sites that use its services
          </a>.
        </li>
      </ul>
      <p>
        Visitors in the European Economic Area, the UK and Switzerland will be shown a consent message (provided through
        Google’s certified consent management platform) before personalized ads or non-essential cookies are used.
      </p>

      <h2>Analytics and logs</h2>
      <p>
        Our hosting provider may automatically collect standard technical information such as IP address, browser type,
        and pages visited, for security and performance purposes. If we add an analytics service, it will be used only to
        understand aggregate usage and improve the site.
      </p>

      <h2>Affiliate links</h2>
      <p>
        Some pages contain affiliate links. If you click one and make a purchase, we may earn a commission at no extra
        cost to you. Affiliate partners may set their own cookies, governed by their own privacy policies.
      </p>

      <h2>Children’s privacy</h2>
      <p>
        {SITE_NAME} is intended for high school and college students. We do not knowingly collect personal information
        from children under 13. Because our tools process data only in your browser, we do not ask for names, emails or
        other personal details to use them. If you believe a child has provided us personal information, contact us and we
        will delete it.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live (for example under the GDPR or the California Consumer Privacy Act), you may have the
        right to access, correct or delete personal information we hold about you, and to opt out of the “sale” or
        “sharing” of personal information for targeted advertising. To make a request, contact us.
      </p>

      <h2>Changes to this policy</h2>
      <p>We may update this policy from time to time. Changes will be posted on this page with a new “last updated” date.</p>

      <h2>Contact</h2>
      <p>
        Questions about this policy? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </div>
  );
}
