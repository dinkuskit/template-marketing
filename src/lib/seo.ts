import { requiredAlt } from "./a11y.ts";

export const TITLE_MAX = 60;
export const DESCRIPTION_MIN = 50;
export const DESCRIPTION_MAX = 160;

export type SeoErrorCode =
	| "origin-invalid"
	| "locale-invalid"
	| "name-empty"
	| "title-empty"
	| "title-length"
	| "description-length"
	| "path-invalid"
	| "image-src"
	| "image-size"
	| "og-type";

export class SeoError extends Error {
	readonly code: SeoErrorCode;

	constructor(code: SeoErrorCode, message: string) {
		super(message);
		this.name = "SeoError";
		this.code = code;
	}
}

export interface OgImage {
	src: string;
	alt: string;
	width: number;
	height: number;
}

export interface SiteIdentity {
	name: string;
	description: string;
	origin: string;
	locale: string;
	defaultOgImage: OgImage;
}

export interface PageMetadataInput {
	title: string;
	description: string;
	path: string;
	ogImage?: OgImage;
	ogType?: "website" | "article";
	indexable?: boolean;
}

export interface ResolvedOpenGraphImage {
	url: string;
	alt: string;
	width: number;
	height: number;
}

export interface ResolvedOpenGraph {
	title: string;
	description: string;
	url: string;
	type: "website" | "article";
	siteName: string;
	locale: string;
	image: ResolvedOpenGraphImage;
}

export interface JsonLdWebSite {
	"@type": "WebSite";
	"@id": string;
	name: string;
	url: string;
	description: string;
}

export interface JsonLdWebPage {
	"@type": "WebPage";
	"@id": string;
	name: string;
	url: string;
	description: string;
	isPartOf: { "@id": string };
}

export interface JsonLdGraph {
	"@context": "https://schema.org";
	"@graph": [JsonLdWebSite, JsonLdWebPage];
}

export interface ResolvedPageMetadata {
	documentTitle: string;
	description: string;
	canonicalUrl: string;
	locale: string;
	htmlLang: string;
	siteName: string;
	robots: "index,follow" | "noindex,nofollow";
	openGraph: ResolvedOpenGraph;
	twitterCard: "summary_large_image";
	jsonLd: JsonLdGraph;
}

const LOCALE = /^[a-z]{2}(-[A-Z]{2})?$/;

export function resolveOrigin(origin: string): string {
	let parsed: URL;
	try {
		parsed = new URL(origin);
	} catch {
		throw new SeoError("origin-invalid", "Site origin must be an absolute URL");
	}

	if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
		throw new SeoError("origin-invalid", "Site origin must use http or https");
	}
	if (parsed.username || parsed.password) {
		throw new SeoError("origin-invalid", "Site origin must not include credentials");
	}
	if (parsed.search || parsed.hash) {
		throw new SeoError("origin-invalid", "Site origin must not include a query or fragment");
	}
	if (parsed.pathname !== "/" && parsed.pathname !== "") {
		throw new SeoError("origin-invalid", "Site origin must not include a path");
	}

	return parsed.origin;
}

export function resolvePath(path: string): string {
	if (typeof path !== "string" || path.length === 0) {
		throw new SeoError("path-invalid", "Page path is required");
	}
	if (path !== path.trim()) {
		throw new SeoError("path-invalid", "Page path must not include surrounding whitespace");
	}
	if (!path.startsWith("/")) {
		throw new SeoError("path-invalid", "Page path must start with /");
	}
	if (path.includes("?") || path.includes("#") || path.includes("\\")) {
		throw new SeoError("path-invalid", "Page path must not include a query, fragment, or backslash");
	}
	if (path.includes("//")) {
		throw new SeoError("path-invalid", "Page path must not include empty segments");
	}
	if (path !== "/" && path.endsWith("/")) {
		throw new SeoError("path-invalid", "Page path must not end with a trailing slash");
	}

	const segments = path === "/" ? [] : path.slice(1).split("/");
	for (const segment of segments) {
		if (segment.length === 0 || segment === "." || segment === "..") {
			throw new SeoError("path-invalid", "Page path must not include relative segments");
		}
		if (/%2e/i.test(segment)) {
			throw new SeoError("path-invalid", "Page path must not include encoded relative segments");
		}
	}

	return path;
}

export function canonicalUrl(origin: string, path: string): string {
	const resolvedOrigin = resolveOrigin(origin);
	const resolvedPath = resolvePath(path);
	return resolvedPath === "/" ? resolvedOrigin : `${resolvedOrigin}${resolvedPath}`;
}

export function resolveAssetUrl(origin: string, src: string): string {
	if (typeof src !== "string" || src.trim().length === 0) {
		throw new SeoError("image-src", "Image src is required");
	}
	const value = src.trim();
	if (value.startsWith("//")) {
		throw new SeoError("image-src", "Image src must not be protocol-relative");
	}
	if (value.startsWith("/")) {
		return `${resolveOrigin(origin)}${resolvePath(value)}`;
	}

	let parsed: URL;
	try {
		parsed = new URL(value);
	} catch {
		throw new SeoError("image-src", "Image src must be a root-relative path or absolute http(s) URL");
	}
	if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
		throw new SeoError("image-src", "Absolute image src must use http or https");
	}
	return parsed.href;
}

export function requireName(value: string): string {
	if (typeof value !== "string" || value.trim().length === 0) {
		throw new SeoError("name-empty", "Site name is required");
	}
	return value.trim();
}

export function requireTitle(value: string): string {
	if (typeof value !== "string" || value.trim().length === 0) {
		throw new SeoError("title-empty", "Page title is required");
	}
	const title = value.trim();
	if (title.length > TITLE_MAX) {
		throw new SeoError("title-length", `Page title must be ${TITLE_MAX} characters or fewer`);
	}
	return title;
}

export function requireDescription(value: string): string {
	if (typeof value !== "string") {
		throw new SeoError("description-length", "Page description is required");
	}
	const description = value.trim();
	if (description.length < DESCRIPTION_MIN || description.length > DESCRIPTION_MAX) {
		throw new SeoError(
			"description-length",
			`Description must be ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters`,
		);
	}
	return description;
}

export function requireLocale(value: string): string {
	if (typeof value !== "string" || !LOCALE.test(value)) {
		throw new SeoError("locale-invalid", "Locale must look like en or en-US");
	}
	return value;
}

export function openGraphLocale(locale: string): string {
	return requireLocale(locale).replace("-", "_");
}

function requirePositiveInteger(value: number, label: string): number {
	if (!Number.isInteger(value) || value < 1) {
		throw new SeoError("image-size", `${label} must be a positive integer`);
	}
	return value;
}

export function resolveOgImage(origin: string, image: OgImage): ResolvedOpenGraphImage {
	return {
		url: resolveAssetUrl(origin, image.src),
		alt: requiredAlt(image.alt),
		width: requirePositiveInteger(image.width, "Image width"),
		height: requirePositiveInteger(image.height, "Image height"),
	};
}

export function resolvePageMetadata(
	site: SiteIdentity,
	page: PageMetadataInput,
): ResolvedPageMetadata {
	const origin = resolveOrigin(site.origin);
	const siteName = requireName(site.name);
	const htmlLang = requireLocale(site.locale);
	const title = requireTitle(page.title);
	const description = requireDescription(page.description);
	const path = resolvePath(page.path);
	const url = canonicalUrl(origin, path);
	const documentTitle = title === siteName ? title : `${title} · ${siteName}`;
	const ogType = page.ogType ?? "website";
	if (ogType !== "website" && ogType !== "article") {
		throw new SeoError("og-type", "Open Graph type must be website or article");
	}

	const image = resolveOgImage(origin, page.ogImage ?? site.defaultOgImage);
	const websiteId = `${origin}/#website`;

	return {
		documentTitle,
		description,
		canonicalUrl: url,
		locale: htmlLang,
		htmlLang,
		siteName,
		robots: page.indexable === false ? "noindex,nofollow" : "index,follow",
		openGraph: {
			title: documentTitle,
			description,
			url,
			type: ogType,
			siteName,
			locale: openGraphLocale(htmlLang),
			image,
		},
		twitterCard: "summary_large_image",
		jsonLd: {
			"@context": "https://schema.org",
			"@graph": [
				{
					"@type": "WebSite",
					"@id": websiteId,
					name: siteName,
					url: origin,
					description: requireDescription(site.description),
				},
				{
					"@type": "WebPage",
					"@id": `${url}#webpage`,
					name: documentTitle,
					url,
					description,
					isPartOf: { "@id": websiteId },
				},
			],
		},
	};
}
