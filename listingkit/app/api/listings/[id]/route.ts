import { z } from "zod";
import { kitSchema, savedPhotosSchema } from "@/lib/kit";
import { getUser, userClient } from "@/lib/supabase/server";

const patchSchema = z.object({ kit: kitSchema.optional(), photos: savedPhotosSchema.optional() });
const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Saves edits. Database rules limit this to the person's own listing and to these two columns. */
export async function PATCH(request: Request, { params }: RouteContext<"/api/listings/[id]">) {
  const { id } = await params;
  if (!(await getUser())) return fail("Sign in again to keep saving.", 401);
  const raw = await request.text();
  if (raw.length > 120_000) return fail("This listing is too long to save.", 413);
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {}
  const patch = patchSchema.safeParse(json);
  if (!patch.success || !z.uuid().safeParse(id).success) return fail("Invalid request.", 400);

  const { data, error } = await (await userClient())
    .from("listings")
    .update({ ...patch.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) {
    console.error("[listing save]", error);
    return fail("Couldn't save.", 500);
  }
  return data.length ? Response.json({ ok: true }) : fail("Listing not found.", 404);
}

export async function DELETE(_request: Request, { params }: RouteContext<"/api/listings/[id]">) {
  const { id } = await params;
  const user = await getUser();
  if (!user) return fail("Sign in first.", 401);
  if (!z.uuid().safeParse(id).success) return fail("Invalid request.", 400);
  const db = await userClient();
  const photos = await db.storage.from("photos").remove(Array.from({ length: 8 }, (_, i) => `${user.id}/${id}/${i}.jpg`));
  const { error } = photos.error ? photos : await db.from("listings").delete().eq("id", id);
  if (error) {
    console.error("[listing delete]", error);
    return fail("Couldn't delete this listing. Please try again.", 500);
  }
  return Response.json({ ok: true });
}
