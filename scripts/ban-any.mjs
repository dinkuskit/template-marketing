import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const scanRoots = ["src", "tests", "scripts"];
const skip = new Set([join(root, "scripts", "ban-any.mjs")]);
const extensions = new Set([".astro", ".cjs", ".cts", ".js", ".mjs", ".mts", ".ts"]);
const typeAny =
	/(?::|\bas)\s*any\b|<\s*any\s*>|\bany\s*\[\]|\bPromise\s*<\s*any\s*>|\bRecord\s*<[^>]*\bany\b/;
const wordAny = /\bany\b/;

async function walk(directory) {
	const files = [];
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const absolute = join(directory, entry.name);
		if (entry.isDirectory()) {
			files.push(...(await walk(absolute)));
			continue;
		}
		if (extensions.has(extname(entry.name)) && !skip.has(absolute)) {
			files.push(absolute);
		}
	}
	return files;
}

const findings = [];
for (const scanRoot of scanRoots) {
	const directory = join(root, scanRoot);
	for (const file of await walk(directory)) {
		const source = await readFile(file, "utf8");
		const lines = source.split(/\r?\n/);
		for (const [index, line] of lines.entries()) {
			if (typeAny.test(line) || wordAny.test(line)) {
				findings.push(`${relative(root, file)}:${index + 1}: ${line.trim()}`);
			}
		}
	}
}

if (findings.length > 0) {
	console.error("Forbidden `any` in source:");
	for (const finding of findings) {
		console.error(`  ${finding}`);
	}
	process.exit(1);
}

console.log("ban-any: clean");
