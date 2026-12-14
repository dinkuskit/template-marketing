import assert from "node:assert/strict";
import test from "node:test";

import { A11yError, assertHeadingOutline, requiredAlt } from "../../src/lib/a11y.ts";

function expectA11yError(code: string, fn: () => unknown) {
	assert.throws(fn, (error: unknown) => {
		assert.ok(error instanceof A11yError);
		assert.equal(error.code, code);
		return true;
	});
}

test("image alt text must describe the image", () => {
	assert.equal(requiredAlt("  Three asterisks on paper  "), "Three asterisks on paper");
	expectA11yError("alt-empty", () => requiredAlt(""));
	expectA11yError("alt-empty", () => requiredAlt("   "));
	expectA11yError("alt-filename", () => requiredAlt("hero.png"));
	expectA11yError("alt-filename", () => requiredAlt("card.SVG"));
});

test("heading outlines require one h1 and no skipped levels", () => {
	assert.doesNotThrow(() => assertHeadingOutline([1, 2, 2, 3]));
	expectA11yError("heading-missing", () => assertHeadingOutline([]));
	expectA11yError("heading-start", () => assertHeadingOutline([2, 3]));
	expectA11yError("heading-h1-count", () => assertHeadingOutline([1, 2, 1]));
	expectA11yError("heading-skip", () => assertHeadingOutline([1, 3]));
	expectA11yError("heading-range", () => assertHeadingOutline([1, 7]));
	expectA11yError("heading-range", () => assertHeadingOutline([1, 1.5]));
});
