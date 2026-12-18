const base = new URL(process.env.LHCI_BASE_URL || "https://bestaiagent.in/");
const root = base.href.endsWith("/") ? base.href : base.href + "/";
const desktop = process.env.LHCI_FORM_FACTOR === "desktop";

module.exports = {
  ci: {
    collect: {
      url: ["", "agents/", "about/", "pricing/"].map(path => new URL(path, root).href),
      numberOfRuns: 3,
      settings: {
        ...(desktop ? { preset: "desktop" } : {}),
        onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
        throttlingMethod: "simulate",
        chromeFlags: "--headless --no-sandbox --disable-dev-shm-usage"
      }
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.90, aggregationMethod: "median" }],
        "categories:accessibility": ["error", { minScore: 1, aggregationMethod: "median" }],
        "categories:best-practices": ["error", { minScore: 0.95, aggregationMethod: "median" }],
        "categories:seo": ["error", { minScore: 1, aggregationMethod: "median" }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500, aggregationMethod: "median" }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1, aggregationMethod: "median" }],
        "total-blocking-time": ["warn", { maxNumericValue: 200, aggregationMethod: "median" }]
      }
    }
  }
};
