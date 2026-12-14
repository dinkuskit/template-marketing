import { resolvePageMetadata, type PageMetadataInput, type SiteIdentity } from "./lib/seo.ts";

export const site = {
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
} as const satisfies SiteIdentity;

export const pageCatalog = [
	{
		path: "/",
		title: "Lumen",
		description: site.description,
	},
	{
		path: "/about",
		title: "About",
		description:
			"Meet the Lumen starter: a small Astro marketing site that treats metadata, heading order, and landmark regions as product contracts.",
	},
	{
		path: "/contact",
		title: "Contact",
		description:
			"Contact the Lumen maintainers about forking this EmDash marketing starter, wiring your own content, or extending the SEO guarantees.",
	},
] as const satisfies readonly PageMetadataInput[];

export type CatalogPath = (typeof pageCatalog)[number]["path"];

export const notFoundPage = {
	path: "/404",
	title: "Page not found",
	description:
		"This Lumen page is missing. Use skip navigation or the primary landmark links to return to home, about, or contact.",
	indexable: false,
} as const satisfies PageMetadataInput;

export function pageByPath(path: CatalogPath): PageMetadataInput {
	const page = pageCatalog.find((entry) => entry.path === path);
	if (!page) {
		throw new Error(`Missing catalog entry for ${path}`);
	}
	return page;
}

export function indexablePaths(): CatalogPath[] {
	return pageCatalog.map((entry) => entry.path);
}

export function resolvedCatalog() {
	return pageCatalog.map((page) => resolvePageMetadata(site, page));
}
