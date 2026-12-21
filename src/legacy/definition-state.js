export function addDefinition(state, definition, meta) {
  const definitions = state.definitionsById || {};
  const base =
    String(definition.id || meta.displayName || "definition")
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^a-zA-Z0-9_\-]/g, "")
      .toLowerCase() || "definition";
  let id = base;
  let suffix = 1;
  while (definitions[id]) id = `${base}_${suffix++}`;
  return {
    ...state,
    definitionsById: { ...definitions, [id]: { ...definition, id } },
    definitionMetaById: { ...state.definitionMetaById, [id]: { ...meta, id } },
    assessmentsByDefinitionId: { ...state.assessmentsByDefinitionId, [id]: [] },
    systemsByDefinitionId: { ...state.systemsByDefinitionId, [id]: [] },
  };
}

export function switchDefinition(state, id) {
  if (!state.definitionsById?.[id]) return state;
  return { ...state, activeDefinitionId: id };
}

/**
 * Adds the built-in models (ordered oldest to newest) to the state and refreshes
 * a stored copy when the bundled version is newer. Criterion ids stay the same
 * within one model id, so stored answers remain valid.
 */
export function installBuiltinModels(state, models) {
  let next = {
    ...state,
    definitionsById: { ...(state.definitionsById || {}) },
    definitionMetaById: { ...(state.definitionMetaById || {}) },
    assessmentsByDefinitionId: { ...(state.assessmentsByDefinitionId || {}) },
    systemsByDefinitionId: { ...(state.systemsByDefinitionId || {}) },
  };
  for (const model of models || []) {
    const id = model?.definition?.id;
    if (!id) continue;
    const storedMeta = next.definitionMetaById[id] || {};
    const missing = !next.definitionsById[id];
    if (missing || String(storedMeta.updatedAt || "") < String(model.meta?.updatedAt || "")) {
      next.definitionsById[id] = model.definition;
      next.definitionMetaById[id] = { ...storedMeta, ...(model.meta || {}), id, builtin: true };
    } else if (!storedMeta.builtin) {
      next.definitionMetaById[id] = { ...storedMeta, builtin: true };
    }
    if (!Array.isArray(next.assessmentsByDefinitionId[id])) next.assessmentsByDefinitionId[id] = [];
    if (!Array.isArray(next.systemsByDefinitionId[id])) next.systemsByDefinitionId[id] = [];
  }
  return next;
}

/**
 * Model used for a new assessment: the model chosen in Settings, otherwise the
 * newest built-in model, otherwise the legacy default.
 */
export function newAssessmentDefinitionId(state, latestBuiltinId) {
  const definitions = state?.definitionsById || {};
  const chosen = state?.newAssessmentModelId;
  if (chosen && definitions[chosen]) return chosen;
  if (latestBuiltinId && definitions[latestBuiltinId]) return latestBuiltinId;
  if (definitions.default) return "default";
  return Object.keys(definitions)[0] || "default";
}

/** Stores the Settings choice; null means "always the newest built-in model". */
export function setNewAssessmentModel(state, id) {
  if (id && !state.definitionsById?.[id]) return state;
  return { ...state, newAssessmentModelId: id || null };
}
