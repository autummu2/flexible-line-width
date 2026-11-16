import { readFileSync } from 'node:fs';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

const manifest = readJson('manifest.json');
const pkg = readJson('package.json');
const versions = readJson('versions.json');

const errors = [];
const semver = /^\d+\.\d+\.\d+$/;

if (!semver.test(manifest.version)) {
  errors.push(`manifest.version "${manifest.version}" is not semver (x.y.z)`);
}
if (pkg.version !== manifest.version) {
  errors.push(`package.json version ${pkg.version} != manifest.json version ${manifest.version}`);
}
if (versions[manifest.version] !== manifest.minAppVersion) {
  errors.push(
    `versions.json["${manifest.version}"] = ${versions[manifest.version]} does not match minAppVersion ${manifest.minAppVersion}`
  );
}
if (!/^[a-z0-9-]+$/.test(manifest.id)) {
  errors.push(`manifest.id "${manifest.id}" must be lowercase letters, digits and hyphens`);
}
if (manifest.id.includes('obsidian')) {
  errors.push('manifest.id must not contain "obsidian"');
}
if (manifest.id.endsWith('plugin')) {
  errors.push('manifest.id must not end with "plugin"');
}
if (manifest.description.length > 250) {
  errors.push(`manifest.description is ${manifest.description.length} characters (max 250)`);
}
if (!manifest.description.trim().endsWith('.')) {
  errors.push('manifest.description must end with a period');
}
if (!manifest.author) {
  errors.push('manifest.author is required');
}
if (!semver.test(manifest.minAppVersion)) {
  errors.push(`manifest.minAppVersion "${manifest.minAppVersion}" is not semver`);
}
if (pkg.main !== 'main.js') {
  errors.push('package.json "main" must be "main.js"');
}

if (errors.length > 0) {
  console.error('Release check failed:');
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`Release metadata OK: ${manifest.id} ${manifest.version} (min app ${manifest.minAppVersion})`);
