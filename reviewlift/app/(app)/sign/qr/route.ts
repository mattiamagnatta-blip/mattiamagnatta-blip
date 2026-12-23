import { requireBusiness } from "@/lib/auth";
import { qrSvg } from "@/lib/qr";

export async function GET() {
  const { business } = await requireBusiness();
  return new Response(await qrSvg(business.slug), {
    headers: { "Content-Type": "image/svg+xml", "Content-Disposition": 'attachment; filename="review-qr-code.svg"', "Cache-Control": "private, no-store" },
  });
}
