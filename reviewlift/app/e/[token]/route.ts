import { visit } from "@/lib/visits";

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  return visit(request, "email", (await params).token);
}
export const HEAD = GET;
