import { visit } from "@/lib/visits";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  return visit(request, "link", (await params).slug);
}
export const HEAD = GET;
