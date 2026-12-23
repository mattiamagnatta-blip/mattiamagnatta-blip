import Image from "next/image";
import type { Item } from "@/content";
import { formatRange } from "@/lib/dates";

function Photos({ photos }: { photos: NonNullable<Item["photos"]> }) {
  const [main, ...rest] = photos;
  return (
    <div className="grid gap-1.5 p-1.5">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.25rem]">
        <Image
          src={main.src}
          alt={main.alt}
          fill
          sizes="(min-width: 1024px) 36rem, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
      </div>
      {rest.length > 0 && (
        <div className="grid grid-cols-3 gap-1.5">
          {rest.map((p) => (
            <div key={p.src} className="relative aspect-[4/3] overflow-hidden rounded-xl">
              <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 12rem, 33vw" className="object-cover" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ItemCard({ item, size = "md" }: { item: Item; size?: "lg" | "md" | "sm" }) {
  const lg = size === "lg";
  const photos = item.photos?.length ? item.photos : null;
  return (
    <article
      className={`group relative h-full overflow-hidden rounded-3xl border border-line bg-card transition-colors hover:border-accent/40 ${
        photos ? "grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2" : "flex flex-col"
      }`}
    >
      {photos && <Photos photos={photos} />}

      <div className={`flex h-full flex-col ${lg ? "p-8 sm:p-10" : size === "md" ? "p-7 sm:p-8" : "p-6"}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {item.logo && (
              <div className="mb-4 inline-flex h-14 items-center rounded-lg bg-white px-2.5 py-1.5">
                <Image
                  src={item.logo.src}
                  alt={item.logo.alt}
                  width={200}
                  height={56}
                  className="h-full w-auto object-contain"
                />
              </div>
            )}
            <p className="font-mono text-xs uppercase tracking-[0.15em] text-accent">{item.role}</p>
            <h3
              className={`mt-2 font-bold tracking-tight text-balance ${
                lg ? "text-3xl sm:text-4xl" : size === "md" ? "text-2xl" : "text-lg"
              }`}
            >
              {item.org}
            </h3>
          </div>
          {item.stat && (
            <div className="shrink-0 text-right">
              <p className={`font-extrabold tracking-tight text-accent ${lg ? "text-4xl sm:text-5xl" : "text-3xl"}`}>
                {item.stat.value}
              </p>
              <p className="mt-1 max-w-[9rem] text-xs text-muted">{item.stat.label}</p>
            </div>
          )}
        </div>

        {item.title && (
          <p className="mt-5 border-l-2 border-accent pl-4 text-base font-medium italic text-pretty">
            “{item.title}”
          </p>
        )}

        <p className={`mt-5 leading-relaxed text-pretty text-muted ${lg ? "text-lg" : ""}`}>{item.description}</p>

        {lg && item.highlights && (
          <ul className="mt-6 space-y-2">
            {item.highlights.map((h) => (
              <li key={h} className="flex gap-3">
                <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
          {item.date && <span className="mr-2 font-mono text-xs text-muted">{formatRange(item.date)}</span>}
          {item.tags?.map((t) => (
            <span key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
              {t}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
