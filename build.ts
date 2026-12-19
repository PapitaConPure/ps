async function buildIt() {
	console.log('Building Browser Bundle...');
	await Bun.build({
		entrypoints: [ './src/index.ts' ],
		outdir: './dist',
		target: 'browser',
		minify: true,
		naming: '[dir]/puréscript.bundle.js',
	});
	console.log('Done.');
}

buildIt();
