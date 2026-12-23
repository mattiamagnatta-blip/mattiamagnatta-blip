import type { SavedPhoto } from "./kit";
import { MAX_PHOTOS } from "./listing";
import { type Photo, blobToDataUrl } from "./photos";
import { browserClient } from "./supabase/browser";

const files = () => browserClient().storage.from("photos");

export async function loadPhotos(folder: string, saved: SavedPhoto[]): Promise<Photo[]> {
  return Promise.all(
    saved.map(async ({ slot, label }) => {
      const { data, error } = await files().download(`${folder}/${slot}.jpg`);
      if (error) throw error;
      return { id: `slot-${slot}`, src: await blobToDataUrl(data), label };
    }),
  );
}

/** Makes storage match `photos`. `slots` maps photo ID to file number and is updated along the way. */
export async function syncPhotos(folder: string, photos: Photo[], slots: Map<string, number>): Promise<SavedPhoto[]> {
  const gone = [...slots].filter(([id]) => !photos.some((p) => p.id === id));
  if (gone.length) {
    const { error } = await files().remove(gone.map(([, slot]) => `${folder}/${slot}.jpg`));
    if (error) throw error;
    for (const [id] of gone) slots.delete(id);
  }
  for (const photo of photos) {
    if (slots.has(photo.id)) continue;
    const used = new Set(slots.values());
    const slot = Array.from({ length: MAX_PHOTOS }, (_, i) => i).find((i) => !used.has(i))!;
    const path = `${folder}/${slot}.jpg`;
    const blob = await (await fetch(photo.src)).blob();
    await files().remove([path]); // left over if an earlier save stopped halfway
    const { error } = await files().upload(path, blob, { contentType: "image/jpeg", cacheControl: "0" });
    if (error) throw error;
    slots.set(photo.id, slot);
  }
  return photos.map((p) => ({ slot: slots.get(p.id)!, label: p.label }));
}
