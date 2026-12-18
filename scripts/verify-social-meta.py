#!/usr/bin/env python3
"""Verify rendered social metadata for canonical HTML URLs in an export."""

import argparse
import csv
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

OG = ("title", "description", "image", "url", "type", "site_name")
TWITTER = ("card", "title", "description", "image")
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = {}
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href")
        if tag == "meta":
            name = attrs.get("property") or attrs.get("name")
            if name and attrs.get("content", "").strip():
                self.values.setdefault(name, []).append(attrs["content"])


def normalized(url):
    parts = urlsplit(url)
    return parts.scheme, parts.netloc, parts.path.rstrip("/") or "/", parts.query, parts.fragment


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--path", type=Path, default=Path("out"))
    parser.add_argument("--csv", type=Path, default=Path("missing-og-tags.csv"))
    args = parser.parse_args()
    export = args.path
    locations = [node.text for node in ET.parse(export / "sitemap.xml").findall("s:url/s:loc", NS)]
    if not locations or len(locations) != len(set(locations)):
        parser.error("Sitemap is empty or contains duplicate URLs")

    failures = []
    for location in locations:
        route = urlsplit(location).path.strip("/")
        candidates = [export / route / "index.html", export / (route + ".html")]
        file = next((path for path in candidates if path.is_file()), None)
        if not file:
            failures.append((location, "HTML file missing"))
            continue

        meta = Metadata()
        meta.feed(file.read_text(encoding="utf-8"))
        names = [f"og:{tag}" for tag in OG] + [f"twitter:{tag}" for tag in TWITTER]
        issues = [name for name in names if name not in meta.values]
        for name in (name for name in names if not name.endswith(":image")):
            if len(meta.values.get(name, [])) > 1:
                issues.append(f"duplicate {name}")
        social_url = next(iter(meta.values.get("og:url", [])), "")
        if not meta.canonical or normalized(meta.canonical) != normalized(location):
            issues.append("canonical differs from sitemap")
        if not social_url or normalized(social_url) != normalized(location):
            issues.append("og:url differs from sitemap")
        for name in ("og:image", "twitter:image"):
            for image in meta.values.get(name, []):
                parts = urlsplit(image)
                if parts.scheme != "https" or not parts.netloc:
                    issues.append(f"{name} is not an absolute HTTPS URL")
                elif parts.hostname == urlsplit(location).hostname and not (export / parts.path.lstrip("/")).is_file():
                    issues.append(f"{name} asset missing: {parts.path}")
        if issues:
            failures.append((location, "; ".join(issues)))

    with args.csv.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(("url", "issues"))
        writer.writerows(failures)
    print(f"Social metadata: {len(locations) - len(failures)}/{len(locations)} passed. Failures: {args.csv}")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
