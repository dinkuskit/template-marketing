import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { build } from "astro";

import { assertHeadingOutline } from "../../src/lib/a11y.ts";
import { resolvePageMetadata } from "../../src/lib/seo.ts";
import { notFoundPage, pageCatalog, site } from "../../src/site.ts";
import {
	attr,
	canonicalHref,
	headingLevels,
	images,
	jsonLd,
	labeledInputs,
	metaByName,
	metaByProperty,
	tag,
	textContent,
} from "../helpers/document.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const dist = join(root, "dist");

const pageFiles = {
	"/": "index.html",
	"/about": "about/index.html",
	"/contact": "contact/index.html",
	"/404": "404.html",
} as const;

async function htmlFor(path: keyof typeof pageFiles): Promise<string> {
	return readFile(join(dist, pageFiles[path]), "utf8");
}

test("built pages expose SEO metadata, landmarks, and heading contracts", async () => {
	await build({ root });

	const files = await readdir(dist);
	assert.ok(files.includes("index.html"));

	const expectedPages = [
		...pageCatalog.map((page) => ({ page, path: page.path })),
		{ page: notFoundPage, path: "/404" as const },
	];

	for (const { page, path } of expectedPages) {
		const html = await htmlFor(path === "/404" ? "/404" : path);
		const resolved = resolvePageMetadata(site, page);

		assert.equal(attr(tag(html, "html")[0] ?? "", "lang"), "en-US");
		assert.equal(textContent(html, "title"), resolved.documentTitle);
		assert.equal(metaByName(html, "description"), resolved.description);
		assert.equal(metaByName(html, "robots"), resolved.robots);
		assert.equal(canonicalHref(html), resolved.canonicalUrl);
		assert.equal(metaByProperty(html, "og:title"), resolved.openGraph.title);
		assert.equal(metaByProperty(html, "og:description"), resolved.openGraph.description);
		assert.equal(metaByProperty(html, "og:url"), resolved.canonicalUrl);
		assert.equal(metaByProperty(html, "og:type"), "website");
		assert.equal(metaByProperty(html, "og:site_name"), site.name);
		assert.equal(metaByProperty(html, "og:locale"), "en_US");
		assert.equal(metaByProperty(html, "og:image"), resolved.openGraph.image.url);
		assert.equal(metaByProperty(html, "og:image:alt"), resolved.openGraph.image.alt);
		assert.equal(metaByName(html, "twitter:card"), "summary_large_image");
		assert.equal(metaByName(html, "twitter:image:alt"), resolved.openGraph.image.alt);

		assert.equal(tag(html, "header").length, 1);
		assert.equal(tag(html, "main").length, 1);
		assert.equal(tag(html, "footer").length, 1);
		assert.ok(tag(html, "nav").length >= 2);
		assert.match(html, /href="#main-content"/);
		assert.match(html, /id="main-content"/);
		assert.match(html, /aria-label="Primary"/);
		assert.match(html, /aria-label="Footer"/);

		assertHeadingOutline(headingLevels(html));
		for (const image of images(html)) {
			assert.equal(typeof image.alt, "string");
			assert.ok((image.alt ?? "").length > 0);
		}

		const graph = jsonLd(html) as {
			"@graph": [{ "@type": string; url: string }, { "@type": string; url: string }];
		};
		assert.equal(graph["@graph"][0]["@type"], "WebSite");
		assert.equal(graph["@graph"][1].url, resolved.canonicalUrl);
	}

	const contact = await htmlFor("/contact");
	assert.deepEqual(labeledInputs(contact), ["contact-name", "contact-email", "contact-message"]);
	assert.match(contact, /<label for="contact-name">/);
	assert.match(contact, /id="contact-name"/);

	const home = await htmlFor("/");
	assert.match(home, /aria-current="page"/);

	const robots = await readFile(join(dist, "robots.txt"), "utf8");
	assert.match(robots, /Sitemap: https:\/\/template-marketing\.dinkuskit\.dev\/sitemap\.xml/);

	const sitemap = await readFile(join(dist, "sitemap.xml"), "utf8");
	assert.match(sitemap, /https:\/\/template-marketing\.dinkuskit\.dev<\/loc>/);
	assert.match(sitemap, /https:\/\/template-marketing\.dinkuskit\.dev\/about<\/loc>/);
	assert.match(sitemap, /https:\/\/template-marketing\.dinkuskit\.dev\/contact<\/loc>/);
	assert.doesNotMatch(sitemap, /\/404/);
});
