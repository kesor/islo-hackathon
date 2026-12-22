(function (BA) {
/* Import parsing and file export adapters. No DOM templates. */

function parseImportText(text) {
  const trimmed = String(text || "").trim();
  if (trimmed.startsWith("{")) {
    let data;
    try { data = JSON.parse(trimmed); }
    catch (err) { throw new Error(`not valid JSON (${err.message}). Import a file saved with Export JSON`); }
    if (!data || !Array.isArray(data.nodes)) throw new Error("JSON has no nodes array. Import a file saved with Export JSON");
    const report = {};
    const loaded = BA.normalizeSaved(data, report);
    const doc = loaded.document;
    // A file with no positions (all cards on one spot) gets its first placement.
    const piled = doc.nodes.length > 1 && doc.nodes.every(n => n.x === doc.nodes[0].x && n.y === doc.nodes[0].y);
    if (piled) BA.autoLayout(doc.nodes, doc.links);
    const fixes = [
      report.dangling && `dropped ${report.dangling} link${report.dangling === 1 ? "" : "s"} to missing cards`,
      report.selfLinks && `dropped ${report.selfLinks} link${report.selfLinks === 1 ? "" : "s"} from a card to itself`,
      report.renumbered && `gave ${report.renumbered} repeated card id${report.renumbered === 1 ? "" : "s"} a new one`,
      report.badEntries && `skipped ${report.badEntries} entr${report.badEntries === 1 ? "y" : "ies"} that are not objects`,
      piled && "placed the cards, which had no positions"
    ].filter(Boolean);
    const message = `Imported ${doc.nodes.length} cards, ${doc.links.length} links${fixes.length ? `; ${fixes.join(", ")}` : ""}`;
    return {
      document: loaded.document,
      view: loaded.view,
      legacyHiddenCount: loaded.legacyHiddenCount || 0,
      message
    };
  }
  throw new Error("Unrecognized file (expected diagram JSON)");
}

function exportDiagramFile(store) {
  const name = BA.exportFilenames().json;
  BA.download(name, JSON.stringify(store.serialize(), null, 2));
  return name;
}

function exportChangesFile(store) {
  const name = BA.exportFilenames().changes;
  BA.download(name, BA.buildChangesReport(store.state, store.view), "text/markdown");
  return name;
}

Object.assign(BA, { parseImportText, exportDiagramFile, exportChangesFile });
})(window.BA = window.BA || {});
