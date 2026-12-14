export function tag(html: string, name: string): string[] {
	return [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, "gi"))].map((match) => match[0]);
}

export function attr(source: string, name: string): string | undefined {
	const double = source.match(new RegExp(`\\b${name}="([^"]*)"`, "i"));
	if (double) {
		return double[1];
	}
	const single = source.match(new RegExp(`\\b${name}='([^']*)'`, "i"));
	return single?.[1];
}

export function textContent(html: string, name: string): string | undefined {
	const match = html.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i"));
	return match?.[1]?.trim();
}

export function metaByName(html: string, name: string): string | undefined {
	return tag(html, "meta")
		.map((entry) => (attr(entry, "name") === name ? attr(entry, "content") : undefined))
		.find((content) => content !== undefined);
}

export function metaByProperty(html: string, property: string): string | undefined {
	return tag(html, "meta")
		.map((entry) => (attr(entry, "property") === property ? attr(entry, "content") : undefined))
		.find((content) => content !== undefined);
}

export function canonicalHref(html: string): string | undefined {
	return tag(html, "link")
		.map((entry) => (attr(entry, "rel") === "canonical" ? attr(entry, "href") : undefined))
		.find((href) => href !== undefined);
}

export function headingLevels(html: string): number[] {
	const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html;
	return [...main.matchAll(/<h([1-6])\b/gi)].map((match) => Number(match[1]));
}

export function images(html: string): { src: string | undefined; alt: string | undefined }[] {
	return tag(html, "img").map((entry) => ({
		src: attr(entry, "src"),
		alt: attr(entry, "alt"),
	}));
}

export function jsonLd(html: string): unknown {
	const match = html.match(
		/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i,
	);
	if (!match?.[1]) {
		return undefined;
	}
	return JSON.parse(match[1]);
}

export function labeledInputs(html: string): string[] {
	const form = html.match(/<form\b[\s\S]*?<\/form>/i)?.[0] ?? "";
	return [...form.matchAll(/<label\s+for="([^"]+)"/gi)].flatMap((match) =>
		match[1] ? [match[1]] : [],
	);
}
