import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { getPublicCatalogStats } from "@/lib/catalog";
import { API_ENDPOINTS, API_VERSION, CLI_COMMANDS } from "@/lib/ultimate/platform";

const description =
  "Versioned public JSON API for the BestAIAgent.in catalog, plus a CLI that reads the same endpoints.";

export const metadata: Metadata = withSocialMetadata({
  title: "Developer Platform — versioned public API and CLI",
  description,
  alternates: { canonical: "/developers" }
});

export default function DevelopersPage() {
  const stats = getPublicCatalogStats();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Developer Platform</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Developer Platform</p>
        <h1>Developer Platform</h1>
        <p className="lead">
          A versioned, read-only JSON API served as static files. There is no request-time server, no database and no
          authentication — so there is also no rate limit to negotiate.
        </p>
        <div className="metricStrip">
          <span>API v{API_VERSION}</span>
          <span>{API_ENDPOINTS.length} endpoints</span>
          <span>{stats.entities} entities exposed</span>
        </div>
      </section>

      <section>
        <h2>Endpoints</h2>
        <table>
          <thead>
            <tr><th scope="col">Path</th><th scope="col">Returns</th><th scope="col">Shape</th></tr>
          </thead>
          <tbody>
            {API_ENDPOINTS.map((endpoint) => (
              <tr key={endpoint.path}>
                <th scope="row"><a href={endpoint.path}>{endpoint.path}</a></th>
                <td>{endpoint.description}</td>
                <td><code>{endpoint.shape}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Quick start</h2>
        <pre className="atlasCostOutput" style={{ whiteSpace: "pre-wrap" }}>
{`curl -s https://bestaiagent.in/api/v1/index.json | jq .
curl -s https://bestaiagent.in/api/v1/entities.json | jq '.entities[] | {name, type}'`}
        </pre>
      </section>

      <section>
        <h2>CLI</h2>
        <p>The CLI reads the same endpoints, or a local build output directory with --base.</p>
        <ul>
          {CLI_COMMANDS.map((command) => (
            <li key={command.command}>
              <code>{command.command}</code> — {command.description}
            </li>
          ))}
        </ul>
      </section>

      <section className="prose">
        <h2>Versioning policy</h2>
        <p>
          The version lives in the path: <code>/api/v1/</code>. Fields may be added within a version; an existing
          field is not renamed or removed without a new version. Every response carries a{" "}
          <code>version</code> field so a client can assert what it is reading.
        </p>
        <p>
          Only public, evidence-gated records are exposed. A record that fails the gate is not in the HTML, not in the
          sitemap and not in the API.
        </p>
      </section>
    </div>
  );
}
