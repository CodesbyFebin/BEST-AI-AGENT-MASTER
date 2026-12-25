import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import { buildIndiaHub } from "@/lib/ultimate/india";

const description =
  "Indian and Indic models, agents and language tooling from the verified catalog — India relevance recorded as a fact field, not a compliance claim.";

export const metadata: Metadata = withSocialMetadata({
  title: "India AI Hub — Indian and Indic models and agents",
  description,
  alternates: { canonical: "/india-ai" }
});

export default function IndiaAiPage() {
  const hub = buildIndiaHub();

  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / India AI Hub</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · India AI Hub</p>
        <h1>India AI Hub</h1>
        <p className="lead">
          Records whose primary source carries an India-relevance fact. India relevance is a recorded field — it is
          never inferred from a name or a language, and it is not converted into a residency, DPDP or sovereignty
          claim.
        </p>
        <div className="metricStrip">
          <span>{hub.records.length} India-relevant records</span>
          <span>{hub.developers.length} publishers</span>
          <span>{hub.withLanguageCount} with a recorded language count</span>
        </div>
      </section>

      <section>
        <h2>Records</h2>
        <div className="grid">
          {hub.records.map((record) => (
            <article className="card" key={record.id}>
              <p className="eyebrow">{record.type} · {record.developer}</p>
              <h3><Link href={record.path}>{record.name}</Link></h3>
              <p>{record.summary}</p>
              <ul>
                <li>India relevance: {record.indiaRelevance}</li>
                <li>Languages recorded: {record.languageCount ?? "unknown"}</li>
                <li>Licence: {record.license ?? "unknown"}</li>
                <li>Architecture: {record.architecture ?? "unknown"}</li>
                <li>Parameters: {record.parameters ?? "unknown"}</li>
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>Publishers</h2>
        <table>
          <thead><tr><th scope="col">Publisher</th><th scope="col">Records</th></tr></thead>
          <tbody>
            {hub.developers.map((row) => (
              <tr key={row.developer}><th scope="row">{row.developer}</th><td>{row.count}</td></tr>
            ))}
          </tbody>
        </table>
        {hub.maxLanguageCount !== null ? (
          <p>Highest recorded language count: {hub.maxLanguageCount}. Recorded by the publisher, not measured here.</p>
        ) : null}
      </section>

      <section className="prose">
        <h2>What this hub does not claim</h2>
        <p>
          A model being Indian, Indic or locally runnable does not establish DPDP compliance, data residency, security
          or sovereignty. Those are separate claims that would each need their own primary source. See the{" "}
          <Link href="/india">India evidence hub</Link> for the existing policy context and{" "}
          <Link href="/methodology">the methodology</Link> for the evidence policy.
        </p>
      </section>
    </div>
  );
}
