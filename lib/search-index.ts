import { isAuthorityPageEvidenceReady, isMethodologyPageReady } from "@/lib/authority-evidence";
import { authorityPages } from "@/lib/authority-pages";
import { getPublicEntityPath, publicEntities } from "@/lib/catalog";

export function getSearchIndex() {
  const entities = publicEntities.map(entity => ({
    id: entity.id,
    name: entity.name,
    type: entity.type,
    slug: entity.slug,
    summary: entity.summary,
    verification: entity.verification,
    url: getPublicEntityPath(entity),
    keywords: [entity.developer, ...entity.categories].join(" ")
  }));

  const guides = Object.entries(authorityPages)
    .filter(([slug, page]) => page.index && (
      isAuthorityPageEvidenceReady(slug, page.evidenceIds) || isMethodologyPageReady(page)
    ))
    .map(([slug, page]) => ({
      id: `authority:${slug}`,
      name: page.title,
      type: "guide",
      slug,
      summary: page.directAnswer,
      verification: page.evidenceIds?.length ? "evidence-backed" : "editorial-methodology",
      url: `/${slug}`,
      keywords: page.description
    }));

  const results = [...entities, ...guides];
  return { count: results.length, results };
}
