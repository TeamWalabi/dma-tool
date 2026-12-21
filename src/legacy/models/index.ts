// Built-in assessment models, ordered from oldest to newest. The last entry is
// the default for new assessments; older ones stay selectable in Settings.
// Add a model by converting its workbook with scripts/excel-to-model.mjs and
// appending an import here.
export async function loadBuiltinModels() {
  const modules = await Promise.all([
    import("./nxtgen-2026-11.json"),
    import("./nxtgen-2026-12.json"),
  ]);
  return modules.map((m) => m.default);
}
