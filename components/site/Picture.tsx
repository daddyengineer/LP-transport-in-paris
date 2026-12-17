import photos from "@/components/photos.json";

type Photo = { src: string; w: number; h: number; sizes: string; jpg: string; webp: string; avif: string };
const PHOTO = photos as Record<string, Photo>;

function candidates(srcset: string) {
  return srcset.split(",").map((item) => item.trim()).filter(Boolean);
}

function widthOf(candidate: string) {
  return Number(candidate.match(/(\d+)w$/)?.[1] || 0);
}

/** Phones only get candidates up to 720px so a 2x screen does not pull the 1440 asset. */
function mobileSet(srcset: string) {
  const small = candidates(srcset).filter((item) => {
    const width = widthOf(item);
    return width > 0 && width <= 720;
  });
  return (small.length ? small : candidates(srcset)).join(", ");
}

function urlOf(candidate: string) {
  return candidate.split(/\s+/)[0] || candidate;
}

export function Picture({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  const photo = PHOTO[src];
  if (!photo) return <img className={className} src={src} alt={alt} />;
  const jpg = mobileSet(photo.jpg);
  return (
    <picture>
      <source media="(max-width: 767px)" type="image/avif" srcSet={mobileSet(photo.avif)} />
      <source media="(min-width: 768px)" type="image/avif" srcSet={photo.avif} sizes={photo.sizes} />
      <source media="(max-width: 767px)" type="image/webp" srcSet={mobileSet(photo.webp)} />
      <source media="(min-width: 768px)" type="image/webp" srcSet={photo.webp} sizes={photo.sizes} />
      <img
        className={className}
        src={urlOf(jpg)}
        alt={alt}
        width={photo.w}
        height={photo.h}
        sizes={photo.sizes}
        srcSet={photo.jpg}
        decoding="async"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
      />
    </picture>
  );
}
