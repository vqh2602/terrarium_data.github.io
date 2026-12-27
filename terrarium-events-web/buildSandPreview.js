import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const styles = ['shared/style.css', 'shared/games/sand.css'].map(read).join('\n');
const script = execFileSync('esbuild', ['shared/sandOffline.js','--bundle','--minify','--charset=utf8'], {encoding:'utf8'}).replaceAll('</script', '<\\/script');
const page = read('events/sand.html');
const output = page
  .replace(/<style id="sand-styles">[\s\S]*?<\/style>/, () => '<style id="sand-styles">\n'+styles+'\n</style>')
  .replace(/<script id="sand-game">[\s\S]*?<\/script>/, () => '<script id="sand-game">\n'+script+'</script>');
if (!output.includes(script) || !output.includes(styles)) throw Error('Missing sand build markers');
writeFileSync(new URL('events/sand.html', import.meta.url), output);
