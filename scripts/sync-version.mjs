import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const versionConfigPath = path.join(rootDir, 'version.config.json');
const pkgPath = path.join(rootDir, 'package.json');
const constantsPath = path.join(rootDir, 'src', 'utils', 'constants.ts');
const androidVersionPropsPath = path.join(rootDir, 'android', 'app', 'version.properties');
const androidConfigXmlPath = path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'xml', 'config.xml');
const iosPbxprojPath = path.join(rootDir, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj');
const iosConfigXmlPath = path.join(rootDir, 'ios', 'App', 'App', 'config.xml');

function bumpSemver(versionName, kind) {
  const parts = versionName.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const [major = 1, minor = 0, patch = 0] = parts;
  if (kind === 'major') return `${major + 1}.0.0`;
  if (kind === 'minor') return `${major}.${minor + 1}.0`;
  if (kind === 'patch') return `${major}.${minor}.${patch + 1}`;
  return versionName;
}

const args = process.argv.slice(2);
const bumpArg = args.find((a) => ['major', 'minor', 'patch', 'build'].includes(a));

const config = JSON.parse(fs.readFileSync(versionConfigPath, 'utf8'));

if (bumpArg) {
  if (bumpArg !== 'build') {
    config.versionName = bumpSemver(config.versionName, bumpArg);
  }
  config.versionCode = Number(config.versionCode || 1) + 1;
  fs.writeFileSync(versionConfigPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}

const { versionName, versionCode } = config;

// 1. package.json
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.version = versionName;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

// 2. src/utils/constants.ts
if (fs.existsSync(constantsPath)) {
  const constantsRaw = fs.readFileSync(constantsPath, 'utf8');
  const updatedConstants = constantsRaw.replace(
    /version:\s*'[^']*'/,
    `version: '${versionName}'`
  );
  fs.writeFileSync(constantsPath, updatedConstants, 'utf8');
}

// 3. android/app/version.properties
fs.writeFileSync(
  androidVersionPropsPath,
  `# Managed by scripts/sync-version.mjs\nVERSION_NAME=${versionName}\nVERSION_CODE=${versionCode}\n`,
  'utf8'
);

// 4. Android & iOS config.xml
for (const xmlPath of [androidConfigXmlPath, iosConfigXmlPath]) {
  if (fs.existsSync(xmlPath)) {
    const raw = fs.readFileSync(xmlPath, 'utf8');
    const updated = raw.replace(
      /(<widget[^>]*\bversion=")[^"]*(")/,
      `$1${versionName}$2`
    );
    fs.writeFileSync(xmlPath, updated, 'utf8');
  }
}

// 5. ios/App/App.xcodeproj/project.pbxproj
if (fs.existsSync(iosPbxprojPath)) {
  let pbx = fs.readFileSync(iosPbxprojPath, 'utf8');
  pbx = pbx.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${versionName};`);
  pbx = pbx.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${versionCode};`);
  fs.writeFileSync(iosPbxprojPath, pbx, 'utf8');
}

console.log(`Synced version across Web, Android, and iOS: ${versionName} (${versionCode})`);
