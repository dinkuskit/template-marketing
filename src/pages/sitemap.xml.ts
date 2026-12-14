import type { APIRoute } from "astro";

import { canonicalUrl } from "../lib/seo.ts";
import { indexablePaths, site } from "../site.ts";

export const GET: APIRoute = () => {
	const urls = indexablePaths()
		.map((path) => `  <url><loc>${escapeXml(canonicalUrl(site.origin, path))}</loc></url>`)
		.join("\n");
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

	return new Response(body, {
		headers: {
			"Content-Type": "application/xml; charset=utf-8",
		},
	});
};

function escapeXml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}
