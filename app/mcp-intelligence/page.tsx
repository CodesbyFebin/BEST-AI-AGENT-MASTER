import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { buildMcpIntelligence } from "@/lib/ultimate/mcp-intelligence";

const description =
  "Verified MCP servers and source-linked directory entries, with their canonical upstreams and verification state shown separately.";

export const metadata: Metadata = withSocialMetadata({
  title: "MCP Intelligence — verified servers and canonical upstreams",
  description,
  alternates: { canonical: "/mcp-intelligence" }
});

export default function McpIntelligencePage() {
  const mcp = buildMcpIntelligence();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / MCP Intelligence</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · MCP Intelligence</p>
        <h1>MCP Intelligence</h1>
        <p className="lead">
          Two tiers, kept apart. Verified servers passed the public evidence gate. Source-linked entries record a
          canonical upstream URL and nothing more.
        </p>
        <div className="metricStrip">
          <span>{mcp.counts.verified} verified</span>
          <span>{mcp.counts.sourceLinked} source-linked</span>
          <span>{mcp.counts.total} total</span>
        </div>
      </section>

      <section>
        <h2>Verified MCP servers</h2>
        {mcp.verified.length ? (
          <div className="grid">
            {mcp.verified.map((server) => (
              <article className="card" key={server.id}>
                <p className="eyebrow">{server.developer} · {server.evidenceCount} evidence receipt(s)</p>
                <h3><Link href={server.path}>{server.name}</Link></h3>
                <p>{server.summary}</p>
                <p className="atlasResultsCaption">{server.categories.join(", ")}</p>
              </article>
            ))}
          </div>
        ) : (
          <p>No MCP server has passed the evidence gate yet.</p>
        )}
      </section>

      <section>
        <h2>Source-linked directory entries</h2>
        <p>
          These record a canonical upstream and a verification status. &quot;source-linked&quot; means the link is
          recorded, not that the project&apos;s capabilities, security or maintenance were verified.
        </p>
        <table>
          <thead>
            <tr><th scope="col">Server</th><th scope="col">Status</th><th scope="col">Upstream</th></tr>
          </thead>
          <tbody>
            {mcp.sourceLinked.map((server) => (
              <tr key={server.slug}>
                <th scope="row">{server.name}</th>
                <td>{server.status}</td>
                <td><a href={server.sourceUrl} rel="nofollow noopener noreferrer">{server.sourceUrl.replace(/^https?:\/\//, "")}</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Clusters</h2>
        <div className="grid">
          {mcp.clusters.map((cluster) => (
            <article className="card" key={cluster.name}>
              <h3>{cluster.name}</h3>
              <p>{cluster.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="prose">
        <h2>What this page will not tell you</h2>
        <p>
          It does not tell you a server is safe to run. A verified record means the identity and the recorded facts
          were checked against a primary source — not that the code has been audited. For pattern-scan results, see
          the <Link href="/trust-center">Trust Center</Link>, where they are labelled as heuristics.
        </p>
      </section>
    </div>
  );
}
