const fs = require("fs");
const updates = {
  "docs/plan/phase-0-foundation.md": ["P0-T01","P0-T02","P0-T03","P0-T04","P0-T05","P0-T06","P0-T07","P0-T08","P0-T09"],
  "docs/plan/phase-1-mvp.md": ["P1-T01","P1-T02","P1-T03","P1-T04","P1-T05","P1-T06","P1-T07","P1-T08","P1-T09","P1-T10","P1-T11","P1-T12","P1-T13"],
  "docs/plan/phase-2-automation.md": ["P2-T01","P2-T03","P2-T04","P2-T05","P2-T07","P2-T09","P2-T10","P2-T11","P2-T12","P2-T13","P2-T15"],
  "docs/plan/phase-3-scale.md": ["P3-T02","P3-T05","P3-T06","P3-T07","P3-T10","P3-T11","P3-T13","P3-T14"],
  "docs/plan/phase-4-legacy.md": ["P4-T01","P4-T02","P4-T07"]
};

for (const [file, ids] of Object.entries(updates)) {
  if (!fs.existsSync(file)) { console.log("MISSING:", file); continue; }
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  let changed = 0;
  const newLines = lines.map(line => {
    if (line.includes("[x]")) return line;
    for (const id of ids) {
      if (line.includes(id) && /\[\s+\]/.test(line)) {
        changed++;
        return line.replace(/\[\s+\]/, "[x]");
      }
    }
    return line;
  });
  fs.writeFileSync(file, newLines.join("\n"), "utf8");
  console.log(`${file}: ${changed} rows updated`);
}