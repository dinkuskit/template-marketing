export type A11yErrorCode =
	| "alt-empty"
	| "alt-filename"
	| "heading-missing"
	| "heading-start"
	| "heading-range"
	| "heading-skip"
	| "heading-h1-count";

export class A11yError extends Error {
	readonly code: A11yErrorCode;

	constructor(code: A11yErrorCode, message: string) {
		super(message);
		this.name = "A11yError";
		this.code = code;
	}
}

const FILENAME_ALT = /\.(avif|gif|jpe?g|png|svg|webp)$/i;

export function requiredAlt(value: string): string {
	if (typeof value !== "string") {
		throw new A11yError("alt-empty", "Image alt text must be a string");
	}
	const alt = value.trim();
	if (alt.length === 0) {
		throw new A11yError("alt-empty", "Image alt text must not be empty");
	}
	if (FILENAME_ALT.test(alt)) {
		throw new A11yError("alt-filename", "Image alt text must describe the image");
	}
	return alt;
}

export function assertHeadingOutline(levels: readonly number[]): void {
	if (levels.length === 0) {
		throw new A11yError("heading-missing", "Page must include a heading outline");
	}

	const first = levels[0];
	if (first !== 1) {
		throw new A11yError("heading-start", "Heading outline must start with h1");
	}

	let h1Count = 0;
	let previous = 0;
	for (const level of levels) {
		if (!Number.isInteger(level) || level < 1 || level > 6) {
			throw new A11yError("heading-range", "Heading levels must be integers from 1 to 6");
		}
		if (level === 1) {
			h1Count += 1;
		}
		if (previous !== 0 && level > previous + 1) {
			throw new A11yError(
				"heading-skip",
				`Heading outline skipped from h${previous} to h${level}`,
			);
		}
		previous = level;
	}

	if (h1Count !== 1) {
		throw new A11yError("heading-h1-count", "Page must have exactly one h1");
	}
}
