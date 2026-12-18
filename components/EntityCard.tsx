import Link from "next/link";
import { getPublicEntityPath, type Entity } from "@/lib/catalog";
import { StatusBadge } from "./StatusBadge";
import { EntityLogo } from "./EntityLogo";
import { AgentSecurityReport } from "./AgentSecurityReport";

export function EntityCard({ entity }: { entity: Entity }) {
  return (
    <article className="card">
      <div className="cardTop">
        <EntityLogo name={entity.name} sourceUrl={entity.sourceUrl} developer={entity.developer} />
        <div>
          <p className="eyebrow">{entity.type}</p>
          <h3><Link href={getPublicEntityPath(entity)}>{entity.name}</Link></h3>
          <p className="muted">{entity.developer}</p>
        </div>
      </div>
      <p>{entity.summary}</p>
      <div className="tagRow">
        <StatusBadge state={entity.verification} />
        {entity.categories.slice(0, 3).map((tag) => <span className="tag" key={tag}>{tag}</span>)}
      </div>
      {entity.type === "agent" && entity.sourceUrl.startsWith("https://github.com/")
        ? <AgentSecurityReport entitySlug={entity.slug} sourceUrl={entity.sourceUrl} compact />
        : null}
    </article>
  );
}
