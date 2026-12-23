import type { Metadata } from "next";
import { deleteReply, reopenReply } from "@/app/actions";
import { CopyButton, SubmitButton } from "@/components/form-bits";
import { ApproveForm, ReviewForm } from "@/components/forms";
import { requireBusiness } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Replies" };
export const maxDuration = 60;

type Reply = { id: string; reviewer_name: string; stars: number | null; review_text: string; reply_text: string; approved_at: Date | null };

export default async function Replies() {
  const { business } = await requireBusiness();
  const { rows } = await db().query<Reply>(
    `select id, reviewer_name, stars, review_text, reply_text, approved_at from replies
     where business_id = $1 order by created_at desc limit 100`, [business.id]);
  return (
    <div className="space-y-10">
      <h1>Replies</h1>
      <section className="grid gap-6 md:grid-cols-[1fr_1.6fr]">
        <div>
          <h2>Reply to a review</h2>
          <p className="mt-2 text-soft">Paste in a review and AI drafts a reply. Check it, change what you like, then approve it.</p>
          <p className="mt-2 text-soft">We never post for you. Once you approve a reply, copy it into Google yourself.</p>
        </div>
        <div className="panel"><ReviewForm /></div>
      </section>
      {rows.length > 0 && (
        <section>
          <h2>Your replies</h2>
          <ul className="mt-4 space-y-5">
            {rows.map((r) => (
              <li key={r.id} className="panel">
                <p className="text-sm text-soft">{r.reviewer_name || "Reviewer"}{r.stars ? `, ${r.stars} ${r.stars === 1 ? "star" : "stars"}` : ""}</p>
                <blockquote className="mt-1 mb-5 max-w-[70ch] whitespace-pre-wrap wrap-anywhere">{r.review_text || "Stars only, no text."}</blockquote>
                {r.approved_at ? (
                  <div className="rounded-md bg-mint p-4">
                    <p className="text-sm font-semibold">Approved by you</p>
                    <p className="mt-1 max-w-[70ch] whitespace-pre-wrap wrap-anywhere">{r.reply_text}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <CopyButton text={r.reply_text} className="btn">Copy reply</CopyButton>
                      <a className="link" href="https://business.google.com/reviews" target="_blank" rel="noreferrer">Open Google reviews</a>
                      <form action={reopenReply}><input type="hidden" name="id" value={r.id} /><SubmitButton className="link">Edit again</SubmitButton></form>
                    </div>
                  </div>
                ) : <ApproveForm id={r.id} draft={r.reply_text} />}
                <form action={deleteReply} className="mt-3">
                  <input type="hidden" name="id" value={r.id} />
                  <SubmitButton className="link text-sm" confirm="Delete this review and reply from here? Nothing changes on Google.">Delete</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
