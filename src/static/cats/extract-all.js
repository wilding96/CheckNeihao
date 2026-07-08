// Extract path data from ALL 23 split cat SVGs into a single JS file
const fs = require('fs');
const path = require('path');

const splitDir = path.join(__dirname, 'split');
const files = fs.readdirSync(splitDir).filter(f => f.match(/^cat-\d+\.svg$/))
  .sort((a, b) => {
    const na = parseInt(a.match(/\d+/)[0]);
    const nb = parseInt(b.match(/\d+/)[0]);
    return na - nb;
  });

const cats = [];

for (const file of files) {
  const fp = path.join(splitDir, file);
  const content = fs.readFileSync(fp, 'utf-8');

  // Extract viewBox
  const vbMatch = content.match(/viewBox="([^"]+)"/);
  const viewBox = vbMatch ? vbMatch[1] : null;

  // Extract path elements
  const pathRegex = /<path\s+fill="([^"]*)"\s+d="([^"]*)"/g;
  const paths = [];
  let match;
  while ((match = pathRegex.exec(content)) !== null) {
    paths.push({ fill: match[1], d: match[2] });
  }

  if (paths.length > 0) {
    cats.push({
      name: file.replace('.svg', ''),
      viewBox,
      paths
    });
  }
}

// Write JS file
const jsContent = `// Auto-generated from ${files.length} split cat SVGs
// Contains all path data for Plan A/B rendering
window.SPLIT_CATS = ${JSON.stringify(cats, null, 1)};
`;

fs.writeFileSync(path.join(__dirname, 'cat-data.js'), jsContent, 'utf-8');
console.log(`Extracted ${cats.length} cats with total ${cats.reduce((s, c) => s + c.paths.length, 0)} paths`);
cats.forEach(c => console.log(`  ${c.name}: ${c.paths.length} paths, viewBox="${c.viewBox}"`));
