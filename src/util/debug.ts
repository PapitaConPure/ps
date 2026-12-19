/* eslint-disable @typescript-eslint/no-explicit-any */

import pc from 'picocolors';
import { EmbedData } from '../embedData';
import { makeRGBMapper } from './terminal';
import { shortenText } from './utils';

type TextMap = (unknown: string) => string;
const exChalk = {
	orange: makeRGBMapper(237, 171, 130),
	ice: makeRGBMapper(27, 247, 236),
	mint: makeRGBMapper(13, 222, 191),
	peach: makeRGBMapper(237, 130, 157),
} as const satisfies Record<string, TextMap>;

// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
function isInstance(obj: any): boolean {
	return (
		obj?.constructor?.name
		&& !['Object', 'Array', 'Map', 'EmbedData'].includes(obj.constructor.name)
	);
}

// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
function stringifyPlainPSAST(value: any): string {
	let valueStr: string;

	switch (typeof value) {
		case 'number':
			valueStr = pc.yellowBright(value);
			break;
		case 'string':
			valueStr = pc.greenBright(`'${value}'`);
			break;
		case 'boolean':
			valueStr = exChalk.orange(`${value}`);
			break;
		case 'bigint':
			valueStr = pc.yellowBright(`${value}n`);
			break;
		case 'symbol':
			valueStr = pc.italic(pc.greenBright(value.toString()));
			break;
		case 'function': {
			const fnString = value
				.toString()
				.slice(9 + value.name.length)
				.replace(/(\r?\n)+/g, '')
				.replace(/[\t ]+/g, ' ');
			valueStr = exChalk.peach(
				`fn ${value.name != null ? exChalk.ice(value.name) : exChalk.mint(pc.italic('<anon>'))}${pc.gray(shortenText(fnString, 48))}`,
			);
			break;
		}
		case 'undefined':
			valueStr = pc.bold(pc.gray('undefined'));
			break;
		default:
			valueStr = `${value}`;
			break;
	}

	return valueStr;
}

// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
function stringifySimplePSAST(obj: any, indentSize = 2, indent = indentSize, maxDepth = 5): string {
	if (maxDepth <= 0) return pc.gray('(...)');

	const isArray = Array.isArray(obj);
	const delims = isArray ? '[]' : '{}';
	let name = '';

	if (!isArray) {
		if (Object.hasOwn(obj, 'equals')) {
			const { equals: _, ...rest } = obj;
			obj = rest;
		}
		if (Object.hasOwn(obj, 'compareTo')) {
			const { compareTo: _, ...rest } = obj;
			obj = rest;
		}
		if (Object.hasOwn(obj, 'kind')) {
			const { kind, ...rest } = obj;
			obj = rest;
			name = pc.cyan(`${kind} `);
		}

		if (Object.keys(obj).length === 0) return name ?? pc.gray(delims);
	}

	let result = `${name}${pc.gray(delims[0])} `;

	const prefixer = isArray ? () => '' : (key: string) => `${key}: `;

	let first = true;

	for (const key in obj) {
		if (first) first = false;
		else result += pc.gray(', ');

		if (Object.hasOwn(obj, key)) {
			const value = obj[key];
			result += `${prefixer(key)}${stringifyPSAST(value, indentSize, indent, maxDepth - 1)}`;
		}
	}

	result += ` ${pc.gray(delims[1])}`;

	return result;
}

function stringifyPSASTMap(
	// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
	map: Map<any, any>,
	indentSize = 2,
	indent = indentSize,
	maxDepth = 5,
): string {
	if (maxDepth <= 0) return pc.gray('(...)');

	let spaces = ' '.repeat(indent);

	let result = exChalk.orange(`Map (${exChalk.ice(map.size)})`);

	if (map.size === 0) return result;

	result += ` ${pc.gray('{')}\n`;

	for (const [key, value] of map.entries()) {
		const stringifiedKey = stringifyPSAST(key, indentSize, indent + indentSize, maxDepth - 1);
		const stringifiedValue = stringifyPSAST(
			value,
			indentSize,
			indent + indentSize,
			maxDepth - 1,
		);
		result += `${spaces}${pc.gray(`(${stringifiedKey})`)} ${exChalk.ice('→')} ${stringifiedValue}\n`;
	}

	spaces = ' '.repeat(indent - indentSize);
	result += `${spaces}${pc.gray('}')}`;

	return result;
}

export function stringifyPSAST(
	// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
	obj: object | any[],
	indentSize = 2,
	indent = indentSize,
	maxDepth = 5,
): string {
	if (maxDepth <= 0) return pc.gray('(...)');

	if (typeof obj !== 'object') return stringifyPlainPSAST(obj);

	if (obj == null) return pc.red('null');

	if (obj instanceof Map) return stringifyPSASTMap(obj, indentSize, indent, maxDepth);

	if (obj instanceof EmbedData) return stringifyPSAST(obj.data, indentSize, indent);

	if (isInstance(obj)) return exChalk.orange(obj.toString());

	const isArray = Array.isArray(obj);
	const delims = isArray ? '[]' : '{}';
	let hasKind = false;
	let hasPositionalData = false;
	let name = '';
	let threshold = 2;

	if (!isArray) {
		hasKind = Object.hasOwn(obj, 'kind');
		if (Object.hasOwn(obj, 'equals')) {
			// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
			const { equals: _, ...rest } = obj as { equals: any };
			obj = rest;
		}
		if (Object.hasOwn(obj, 'compareTo')) {
			// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
			const { compareTo: _, ...rest } = obj as { compareTo: any };
			obj = rest;
		}
		if (hasKind) {
			threshold = 3;
			if (Object.hasOwn(obj, 'line')) hasPositionalData = true;
		}
		// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
	} else if ((obj as any[]).length === 0) return pc.gray(delims);

	const values = Object.values(obj);
	if (
		values.length <= threshold
		&& values.every((v) => typeof v !== 'object' || v == null || isInstance(v))
	) {
		const simple = stringifySimplePSAST(obj);
		if (simple.length < 192) return simple;
	}

	if (!isArray && hasKind) {
		if (hasPositionalData) {
			const {
				kind,
				line,
				column: _,
				start,
				end,
				id,
				...rest
				// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
			} = obj as { kind: any; line: any; column: any; start: any; end: any; id: any };
			obj = rest;
			name = `${pc.cyan(kind)} ${exChalk.peach(`(${exChalk.mint(line)}, ${exChalk.mint(`${start}~${end}`)})`)} ${pc.gray(`#${id}`)} `;
		} else {
			// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
			const { kind, ...rest } = obj as { kind: any };
			obj = rest;
			name = pc.cyan(`${kind} `);
		}
	}

	if (values.length === 0) return name ?? pc.gray(delims);

	let spaces = ' '.repeat(indent);
	let result = `${name}${pc.gray(delims[0])}\n`;

	const prefixer = isArray ? () => `${spaces}` : (key: string) => `${spaces}${key}: `;

	for (const key in obj) {
		if (Object.hasOwn(obj, key)) {
			if (!(key in obj)) continue;
			// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
			const value = (obj as any)[key];
			result += `${prefixer(key)}${stringifyPSAST(value, indentSize, indent + indentSize, maxDepth - 1)}\n`;
		}
	}

	spaces = ' '.repeat(indent - indentSize);
	result += `${spaces}${pc.gray(delims[1])}`;

	return result;
}

// biome-ignore lint/suspicious/noExplicitAny: Can literally be any type
export function logPSAST(ast: any, indentSize = 2, indentSteps = 0): void {
	const indent = indentSize + indentSize * indentSteps;
	console.log(stringifyPSAST(ast, indentSize, indent));
}
