import fs from 'fs';
import path from 'path';

const srcDir = path.join(process.cwd(), 'src');

const aliasRoots = ['components', 'context', 'utils', 'hooks', 'data', 'styles'];

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(js|jsx|mjs)$/.test(entry.name)) files.push(full);
  }
  return files;
}

function toAlias(importPath) {
  if (!importPath.startsWith('.')) return importPath;
  let p = importPath.replace(/\\/g, '/');
  while (p.startsWith('../')) p = p.slice(3);
  while (p.startsWith('./')) p = p.slice(2);
  for (const root of aliasRoots) {
    if (p === root || p.startsWith(`${root}/`)) {
      return `@/${p}`;
    }
  }
  return importPath;
}

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  content = content.replace(
    /from\s+(['"])(\.\.?\/[^'"]+)\1/g,
    (match, quote, importPath) => {
      const aliased = toAlias(importPath);
      return aliased === importPath ? match : `from ${quote}${aliased}${quote}`;
    }
  );

  content = content.replace(
    /import\s+(['"])(\.\.?\/[^'"]+)\1/g,
    (match, quote, importPath) => {
      const aliased = toAlias(importPath);
      return aliased === importPath ? match : `import ${quote}${aliased}${quote}`;
    }
  );

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  }
  return false;
}

const files = walk(srcDir);
let count = 0;
for (const file of files) {
  if (fixFile(file)) {
    count += 1;
    console.log('fixed:', path.relative(process.cwd(), file));
  }
}
console.log(`Done. Updated ${count} files.`);
