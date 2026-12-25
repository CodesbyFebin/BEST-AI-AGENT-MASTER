import type { Metadata } from "next";
import Link from "next/link";
import { withSocialMetadata } from "@/lib/social-metadata";
import {
  EVALUATIONS,
  EVALUATION_FIELDS,
  PROTOCOL_STEPS
} from "@/lib/ultimate/benchmark-lab";
import payloadResults from "@/data/benchmark-results/route-payloads.json";

const description =
  "The Benchmark Lab protocol and result schema for reproducible AI agent evaluations. No result is published without its inputs.";

export const metadata: Metadata = withSocialMetadata({
  title: "Benchmark Lab — reproducible evaluation protocol",
  description,
  alternates: { canonical: "/benchmark-lab" }
});

export default function BenchmarkLabPage() {
  return (
    <div className="shell detail">
      <div className="breadcrumbs"><Link href="/">Home</Link> / Benchmark Lab</div>
      <section className="detailHero">
        <p className="eyebrow">Ultimate 3.0 · Benchmark Lab</p>
        <h1>Benchmark Lab</h1>
        <p className="lead">
          A protocol, a schema and a validator for reproducible evaluations — and an honest count of published
          results, which is zero.
        </p>
        <div className="metricStrip">
          <span>{EVALUATIONS.length} published evaluations</span>
          <span>{EVALUATION_FIELDS.length} required fields</span>
          <span>Validator: scripts/verify-benchmark-lab.mjs</span>
        </div>
      </section>

      <section>
        <h2>Published measurement: static payload per module route</h2>
        <p>
          One measurement is published — the size of each module route as built. It is not an agent evaluation, and it
          is labelled as a build measurement: raw numbers, a fixed route list and the exact command that produced them.
        </p>
        <p><code>{payloadResults.command}</code></p>
        <table>
          <thead>
            <tr>
              <th scope="col">Route</th>
              <th scope="col">HTML gzip</th>
              <th scope="col">JS gzip</th>
              <th scope="col">CSS</th>
            </tr>
          </thead>
          <tbody>
            {payloadResults.routes.map((route) => (
              <tr key={route.route}>
                <th scope="row"><code>{route.route}</code></th>
                <td>{route.htmlGzipBytes.toLocaleString("en-IN")} B</td>
                <td>{route.scriptGzipBytes.toLocaleString("en-IN")} B</td>
                <td>{route.cssBytes.toLocaleString("en-IN")} B</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Across {payloadResults.summary.routeCount} routes: mean HTML gzip {payloadResults.summary.htmlGzipBytesMean.toLocaleString("en-IN")} B,
          mean JS gzip {payloadResults.summary.scriptGzipBytesMean.toLocaleString("en-IN")} B. Re-run against a fresh build
          and the numbers are comparable.
        </p>
      </section>

      <section>
        <h2>Why the list is empty</h2>
        <p>
          A benchmark number is only worth publishing when someone else can re-run it. This repository has no
          evaluation run whose dataset, harness commit, seeds and raw outputs are all present, so it publishes none.
          The validator exists so that a result cannot be added without them.
        </p>
      </section>

      <section>
        <h2>The protocol</h2>
        <ol>
          {PROTOCOL_STEPS.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>

      <section>
        <h2>Required fields for a result</h2>
        <table>
          <thead><tr><th scope="col">Field</th><th scope="col">What it pins down</th></tr></thead>
          <tbody>
            <tr><th scope="row">task</th><td>What was measured and on which population.</td></tr>
            <tr><th scope="row">datasetUrl</th><td>The dataset the run used — https URL.</td></tr>
            <tr><th scope="row">harnessCommit</th><td>The exact harness commit (at least 7 characters).</td></tr>
            <tr><th scope="row">model</th><td>Model name and version as run.</td></tr>
            <tr><th scope="row">seeds</th><td>Non-empty array of numeric seeds.</td></tr>
            <tr><th scope="row">command</th><td>The command that produced the result.</td></tr>
            <tr><th scope="row">ranAt</th><td>When the run happened.</td></tr>
            <tr><th scope="row">results</th><td>Metric name to finite number.</td></tr>
            <tr><th scope="row">sourceUrl</th><td>Where the raw outputs can be read — https URL.</td></tr>
          </tbody>
        </table>
        <p>
          An aggregate score with no dataset, harness commit or seeds is rejected by the validator. That is the whole
          point: it is the field that stops an unsupported number from being published.
        </p>
      </section>

      <section className="prose">
        <h2>Publisher-reported numbers stay labelled</h2>
        <p>
          If a number came from the project&apos;s own README or paper, it is publisher-reported and is not an
          evaluation in this lab. See the <Link href="/research-hub">Research Hub</Link> for what a report needs
          before it can be indexed, and <Link href="/methodology">the methodology</Link> for the evidence policy.
        </p>
      </section>
    </div>
  );
}
