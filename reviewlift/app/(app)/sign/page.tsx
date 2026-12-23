import type { Metadata } from "next";
import { PrintButton } from "@/components/form-bits";
import { requireBusiness } from "@/lib/auth";
import { qrSvg } from "@/lib/qr";
import { appUrl, isLocalUrl } from "@/lib/site";

export const metadata: Metadata = { title: "QR sign" };

export default async function Sign() {
  const { business } = await requireBusiness();
  const svg = await qrSvg(business.slug);
  const typed = `${appUrl()}/r/${business.slug}`.replace(/^https?:\/\//, "");
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_1.3fr] print:block">
      <div className="print:hidden">
        <h1>QR sign</h1>
        <p className="mt-3 text-soft">Put it where customers see it on their way out, such as the counter, the door or the back of a receipt.</p>
        <p className="mt-3 text-soft">Let people scan it in their own time. Google doesn&apos;t allow pressing customers to review while they&apos;re still with you, or offering anything in return.</p>
        {isLocalUrl() && (
          <p className="mt-4 rounded-md border border-bad/40 bg-white px-3 py-2 text-bad">Don&apos;t print this yet. It points to a test address ({appUrl()}) that customers can&apos;t open.</p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <PrintButton />
          <a className="btn-plain" href="/sign/qr" download>Download QR code</a>
        </div>
      </div>
      <section aria-label="Sign preview" className="flex aspect-[8.5/11] flex-col items-center overflow-hidden border border-rule bg-white text-center print:aspect-auto print:h-[100vh] print:border-0">
        <div className="awning w-full shrink-0" aria-hidden />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[3%] px-[8%] py-[4%]">
          <p className="font-display text-xl font-bold text-brand text-balance print:text-4xl">{business.name}</p>
          <p className="font-display text-3xl leading-tight font-bold text-balance print:text-6xl">How did we do?</p>
          <div role="img" aria-label="QR code that opens the Google review page" className="w-[58%] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="text-base text-balance print:text-2xl">Scan to leave an honest review on Google, whenever it suits you.</p>
          <p className="text-sm text-soft wrap-anywhere print:text-lg">Or go to {typed}</p>
        </div>
      </section>
    </div>
  );
}
