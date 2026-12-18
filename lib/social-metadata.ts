import type { Metadata } from "next";
import { SITE } from "@/lib/site";

const defaultImage = {
  url: new URL("/social-card.png", SITE.url).href,
  width: 1200,
  height: 630,
  alt: "BestAIAgent.in evidence directory for AI agents and models"
};

export function withSocialMetadata(metadata: Metadata): Metadata {
  const canonical = metadata.alternates?.canonical;
  const url = typeof canonical === "string" || canonical instanceof URL ? canonical : canonical?.url;
  if (!url) return metadata;

  const pageTitle = metadata.title;
  const title = typeof pageTitle === "string"
    ? pageTitle
    : (pageTitle && ("absolute" in pageTitle ? pageTitle.absolute : pageTitle.default)) || SITE.name;
  const description = metadata.description || SITE.description;
  const openGraph = metadata.openGraph;
  const assets = openGraph?.images ?? [defaultImage];
  const images = Array.isArray(assets) ? assets : [assets];
  const imageUrls = images.map(image =>
    typeof image === "string" || image instanceof URL ? image : image.url
  );
  return {
    ...metadata,
    openGraph: {
      type: "website",
      ...openGraph,
      title: openGraph?.title || title,
      description: openGraph?.description || description,
      siteName: openGraph?.siteName || SITE.name,
      url,
      images
    },
    twitter: {
      ...metadata.twitter,
      card: "summary_large_image",
      title: metadata.twitter?.title || openGraph?.title || title,
      description: metadata.twitter?.description || openGraph?.description || description,
      images: metadata.twitter?.images ?? imageUrls
    }
  };
}
