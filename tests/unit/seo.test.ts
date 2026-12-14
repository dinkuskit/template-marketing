import assert from "node:assert/strict";
import test from "node:test";

import {
	canonicalUrl,
	DESCRIPTION_MAX,
	openGraphLocale,
	resolveAssetUrl,
	resolveOrigin,
	resolvePageMetadata,
	resolvePath,
	SeoError,
	type SiteIdentity,
} from "../../src/lib/seo.ts";
import { notFoundPage, pageCatalog, resolvedCatalog, site } from "../../src/site.ts";

const sampleSite: SiteIdentity = {
	name: "Lumen",
	description:
		"Lumen is a fork-ready Astro marketing starter for EmDash sites. Canonical URLs, Open Graph tags, and accessible landmarks ship on every page.",
	origin: "https://template-marketing.dinkuskit.dev",
	locale: "en-US",
	defaultOgImage: {
		src: "/og.svg",
		alt: "Lumen social card with three asterisks on a warm paper field",
		width: 1200,
		height: 630,
	},
};

function expectSeoError(code: string, fn: () => unknown) {
	assert.throws(fn, (error: unknown) => {
		assert.ok(error instanceof SeoError);
		assert.equal(error.code, code);
		return true;
	});
}

test("catalog pages resolve canonical, Open Graph, and JSON-LD contracts", () => {
	const pages = resolvedCatalog();
	assert.equal(pages.length, pageCatalog.length);

	for (const resolved of pages) {
		assert.equal(resolved.openGraph.url, resolved.canonicalUrl);
		assert.equal(resolved.openGraph.locale, "en_US");
		assert.equal(resolved.htmlLang, "en-US");
		assert.equal(resolved.robots, "index,follow");
		assert.equal(resolved.twitterCard, "summary_large_image");
		assert.equal(resolved.openGraph.image.url, `${site.origin}/og.svg`);
		assert.equal(resolved.jsonLd["@graph"][0]["@type"], "WebSite");
		assert.equal(resolved.jsonLd["@graph"][1].url, resolved.canonicalUrl);
	}

	assert.equal(pages[0]?.documentTitle, "Lumen");
	assert.equal(pages[0]?.canonicalUrl, site.origin);
	assert.equal(pages[1]?.documentTitle, "About · Lumen");
	assert.equal(pages[1]?.canonicalUrl, `${site.origin}/about`);
});

test("404 pages are canonical and noindex", () => {
	const resolved = resolvePageMetadata(site, notFoundPage);
	assert.equal(resolved.canonicalUrl, `${site.origin}/404`);
	assert.equal(resolved.robots, "noindex,nofollow");
	assert.equal(resolved.openGraph.type, "website");
});

test("origin, path, and asset URL edge cases fail closed", () => {
	expectSeoError("origin-invalid", () => resolveOrigin(""));
	expectSeoError("origin-invalid", () => resolveOrigin("ftp://example.com"));
	expectSeoError("origin-invalid", () => resolveOrigin("https://user:pass@example.com"));
	expectSeoError("origin-invalid", () => resolveOrigin("https://example.com/path"));
	expectSeoError("origin-invalid", () => resolveOrigin("https://example.com?q=1"));
	assert.equal(resolveOrigin("https://Example.COM"), "https://example.com");
	assert.equal(resolveOrigin("http://localhost:4321"), "http://localhost:4321");

	expectSeoError("path-invalid", () => resolvePath(""));
	expectSeoError("path-invalid", () => resolvePath("about"));
	expectSeoError("path-invalid", () => resolvePath("/about/"));
	expectSeoError("path-invalid", () => resolvePath("/about?ref=1"));
	expectSeoError("path-invalid", () => resolvePath("/about#team"));
	expectSeoError("path-invalid", () => resolvePath("//evil"));
	expectSeoError("path-invalid", () => resolvePath("/../secret"));
	expectSeoError("path-invalid", () => resolvePath(" /about"));
	expectSeoError("path-invalid", () => resolvePath("/%2e%2e/admin"));
	assert.equal(resolvePath("/work/case-study"), "/work/case-study");

	expectSeoError("image-src", () => resolveAssetUrl(site.origin, ""));
	expectSeoError("image-src", () => resolveAssetUrl(site.origin, "//cdn.example/og.png"));
	expectSeoError("image-src", () => resolveAssetUrl(site.origin, "javascript:alert(1)"));
	assert.equal(resolveAssetUrl(site.origin, "/og.svg"), `${site.origin}/og.svg`);
	assert.equal(
		resolveAssetUrl(site.origin, "https://cdn.example/card.png"),
		"https://cdn.example/card.png",
	);
	assert.equal(canonicalUrl(site.origin, "/"), site.origin);
});

test("title, description, locale, and image size edge cases fail closed", () => {
	expectSeoError("title-empty", () =>
		resolvePageMetadata(sampleSite, {
			title: "   ",
			description: sampleSite.description,
			path: "/",
		}),
	);
	expectSeoError("title-length", () =>
		resolvePageMetadata(sampleSite, {
			title: "T".repeat(61),
			description: sampleSite.description,
			path: "/",
		}),
	);
	expectSeoError("description-length", () =>
		resolvePageMetadata(sampleSite, {
			title: "Lumen",
			description: "Too short.",
			path: "/",
		}),
	);
	expectSeoError("description-length", () =>
		resolvePageMetadata(sampleSite, {
			title: "Lumen",
			description: "D".repeat(DESCRIPTION_MAX + 1),
			path: "/",
		}),
	);
	const home = pageCatalog[0];
	assert.ok(home);
	expectSeoError("locale-invalid", () =>
		resolvePageMetadata({ ...sampleSite, locale: "en_US" }, home),
	);
	expectSeoError("name-empty", () =>
		resolvePageMetadata({ ...sampleSite, name: " " }, home),
	);
	expectSeoError("image-size", () =>
		resolvePageMetadata(sampleSite, {
			...home,
			ogImage: { src: "/og.svg", alt: "A described card", width: 0, height: 630 },
		}),
	);
	expectSeoError("image-src", () =>
		resolvePageMetadata(sampleSite, {
			...home,
			ogImage: { src: "og.svg", alt: "A described card", width: 1200, height: 630 },
		}),
	);
	assert.equal(openGraphLocale("en-US"), "en_US");
	assert.equal(openGraphLocale("en"), "en");
});
