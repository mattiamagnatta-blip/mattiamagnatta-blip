# Google review policy and how it shapes this app

Checked 23 December 2026. Google's help site could not be opened directly from the build
environment, so this was read through search results that quote Google's own pages. Wording
varies between versions of those pages. **Read the first two links yourself before launch.**

- [Prohibited and restricted content](https://support.google.com/contributionpolicy/answer/7400114?hl=en)
- [Rating manipulation](https://support.google.com/contributionpolicy/answer/16597280?hl=en)
- [Tips to get more reviews](https://support.google.com/business/answer/3474122?hl=en)
- [Create a link or QR code to request reviews](https://support.google.com/business/answer/16816815?hl=en)

## What Google says, and what the app does

| Google's rule | Effect on the design |
|---|---|
| Businesses may ask for reviews of genuine experiences, without incentives and without trying to influence the rating or the content. | Asking by link, QR code and email is allowed. That is all the app does. |
| No discouraging negative reviews, and no selectively asking for positive ones. | Emails go to everyone who is due one. There is no way to pick recipients, no "how was it?" question first, and no field for how happy someone is. Links go straight to Google; only Google review addresses are accepted. |
| No payment, discounts, or free goods or services for posting, changing or removing a review. | The email and sign wording is fixed and offers nothing. AI replies are told never to offer compensation or ask for a review to be changed. |
| Don't ask for specific content. Asking staff to collect reviews naming an employee is included. | The email asks for the customer's own words. No suggested text, keywords, star rating or staff names, and no AI help for writing reviews. |
| Don't set staff a number of reviews to collect. | No targets, leaderboards or per-employee links. |
| Don't require or pressure customers to review while on the premises. | The sign says "whenever it suits you", and the sign page tells owners not to press people. There is no tablet or kiosk mode. |
| Breaking the rules can mean reviews removed, new reviews blocked for a time, or a public warning on the profile. | The rules above are built in, not settings an owner can turn off. |
| Reviewers must be signed in to a Google account. | The email says so. |

Marketing blogs report that the staff-quota, staff-name and on-premises rules were added in
February or April 2026. They disagree on the date, and no dated Google announcement was found.

## Limits of what software can do

- An owner can still leave unhappy customers off the list. The app tells them not to but can't detect it.
- Reminders also go to people who clicked, because a click doesn't show whether someone reviewed.
  The reminder tells anyone who already has to ignore it.
- A sign on the counter is fine. Standing over someone while they use it is not.

## Email rules

- US CAN-SPAM ([FTC guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)):
  every email needs a valid postal address (a registered P.O. box counts) and an opt-out that needs no login,
  works for at least 30 days and is honored within 10 business days. Here it is immediate and never expires.
- Gmail ([sender guidelines](https://support.google.com/mail/answer/81126?hl=en)): authenticate the sending domain
  and support one-click unsubscribe. The app sends the one-click headers; you set up the domain records.
- Other countries can be stricter about consent. The app records how each customer agreed and when they were
  added, but this is not legal advice.
