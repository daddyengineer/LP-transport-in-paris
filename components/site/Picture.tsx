import photos from "@/components/photos.json";

type Photo = { src: string; w: number; h: number; sizes: string; jpg: string; webp: string; avif: string };
const PHOTO = photos as Record<string, Photo>;

export function Picture({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  const photo = PHOTO[src];
  if (!photo) return <img className={className} src={src} alt={alt} />;
  return (
    <picture>
      <source type="image/avif" srcSet={photo.avif} sizes={photo.sizes} />
      <source type="image/webp" srcSet={photo.webp} sizes={photo.sizes} />
      <img
        className={className}
        src={photo.src}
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
