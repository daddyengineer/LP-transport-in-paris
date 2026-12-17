const HERO_AVIF = "/images/v/hero.6c0ed0d6.720.avif";

/** Ask phones for the 720px hero before the client bundle hydrates. */
export function HeroPreload() {
  return (
    <link
      rel="preload"
      as="image"
      href={HERO_AVIF}
      type="image/avif"
      fetchPriority="high"
      media="(max-width: 767px)"
    />
  );
}
