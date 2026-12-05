import type { Metadata } from "next";
import { RouteLanding } from "@/components/route/RouteLanding";
import { routeBySlug, routeJsonLd, SITE } from "@/lib/route-pages";

export function routeMetadata(slug: string): Metadata {
  const route = routeBySlug(slug);
  const canonical = `${SITE}/${route.slug}`;
  return {
    title: route.title,
    description: route.description,
    alternates: { canonical },
    openGraph: {
      title: route.title,
      description: route.description,
      url: canonical,
      siteName: "transportinparis.com",
      type: "website",
      locale: "en_US",
    },
  };
}

export function RouteScreen({ slug }: { slug: string }) {
  const route = routeBySlug(slug);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(routeJsonLd(route)) }} />
      <RouteLanding route={route} />
    </>
  );
}
