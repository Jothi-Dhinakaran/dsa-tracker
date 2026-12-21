import { build } from 'esbuild';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
const outdir = process.argv[2] || '../public/vendor';
await rm(outdir, { recursive: true, force: true });

// The editor lazily imports every translation and code language. Keep English and the languages we offer.
const unused = /[\\/](?:(?:ar|de|es|fa|fr|he|hr|is|it|ja|ko|nl|no|pl|pt|ru|sk|tr|nb|uk|uz|vi|zh|zh-\w+)-[\w-]{6,}|(?:typescript|tsx|jsx|latex|mermaid|julia|csharp|haskell|glsl|graphql|haml|kotlin|lua|objective-c|php|r|ruby|rust|sass|scala|scss|shellscript|swift|vue|vue-html|wgsl|xml|yaml|mdc|mdx|markdown|marko|pug|postcss|less|svelte|angular-html|angular-ts|astro))\.m?js$/;
const prune = {
  name: 'prune',
  setup(b) {
    b.onLoad({ filter: unused }, (a) => /blocknote|shiki/.test(a.path) ? { contents: 'export default [];', loader: 'js' } : null);
  },
};
const result = await build({
  entryPoints: { ui: 'ui.js', editor: 'editor.js', fonts: 'fonts.css' },
  bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', outdir,
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.woff2': 'file' }, legalComments: 'linked', metafile: true, plugins: [prune], logLevel: 'warning',
});
const sizes = Object.entries(result.metafile.outputs).map(([f, o]) => [o.bytes, f]).sort((a, b) => b[0] - a[0]);
console.log(sizes.length, 'files', (sizes.reduce((n, s) => n + s[0], 0) / 1e6).toFixed(1), 'MB');
console.log(sizes.slice(0, 14).map((s) => `${(s[0] / 1e3).toFixed(0)} kB  ${s[1]}`).join('\n'));

// These libraries ask for their licences to travel with the code.
const packages = new Set(Object.keys(result.metafile.inputs).map((f) => /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(f)?.[1]).filter(Boolean));
const notices = [];
for (const dir of [...packages].sort()) {
  const p = JSON.parse(await readFile(`${dir}/package.json`, 'utf8'));
  const file = (await readdir(dir)).find((f) => /^(licen[cs]e|copying)/i.test(f));
  const source = (p.repository?.url || p.repository || p.homepage || '').replace(/^git\+/, '');
  notices.push(`${p.name} ${p.version}\nLicence: ${p.license}\nSource: ${source}\n\n${file ? (await readFile(`${dir}/${file}`, 'utf8')).trim() : 'No licence file in the package.'}\n`);
}
await writeFile(`${outdir}/THIRD-PARTY-NOTICES.txt`, notices.join(`\n${'-'.repeat(72)}\n\n`));
console.log(notices.length, 'licence notices');
