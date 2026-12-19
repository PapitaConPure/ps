export const makeRGBMapper = (r: number, g: number, b: number) => (text: unknown) =>
	`\x1b[38;2;${r};${g};${b}m${text}\x1b[39m`;
