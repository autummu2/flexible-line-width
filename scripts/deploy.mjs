import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const vault = process.env.OBSIDIAN_VAULT;
if (!vault) {
  console.error('Set OBSIDIAN_VAULT to the path of your vault before running npm run deploy.');
  process.exit(1);
}
if (!existsSync('main.js')) {
  console.error('main.js is missing. Run "npm run build" first.');
  process.exit(1);
}

const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
const target = join(vault, '.obsidian', 'plugins', manifest.id);
mkdirSync(target, { recursive: true });

for (const file of ['main.js', 'manifest.json', 'styles.css']) {
  copyFileSync(file, join(target, file));
}

console.log(`Deployed ${manifest.version} to ${target}`);
console.log('data.json was not touched.');
