import { describe, it, expect } from "vitest";
import {
  addDefinition,
  switchDefinition,
  newAssessmentDefinitionId,
  installBuiltinModels,
  setNewAssessmentModel,
} from "./definition-state";

const initial = {
  activeDefinitionId: "default",
  definitionsById: { default: { id: "default", dimensions: [] } },
  definitionMetaById: { default: { displayName: "Default" } },
  assessmentsByDefinitionId: {
    default: [{ id: 42, status: "draft", resp: { _meta: { org: "Existing company" } } }],
  },
  systemsByDefinitionId: { default: [{ id: "system" }] },
};

describe("Assessment model storage and switching", () => {
  it("retains an uploaded model in the persisted state", () => {
    const state = addDefinition(
      initial,
      { id: "nxtgen_2026_10", dimensions: [{ id: "business_process" }] },
      { displayName: "NXTGEN oktober 2026" },
    );
    const restored = JSON.parse(JSON.stringify(state));
    expect(restored.definitionsById.nxtgen_2026_10.dimensions[0].id).toBe("business_process");
    expect(restored.definitionMetaById.nxtgen_2026_10.displayName).toBe("NXTGEN oktober 2026");
  });
  it("keeps existing assessments and systems when switching away and back", () => {
    const added = addDefinition(initial, { id: "nxtgen_2026_10", dimensions: [] }, {});
    const switched = switchDefinition(added, "nxtgen_2026_10");
    expect(switched.activeDefinitionId).toBe("nxtgen_2026_10");
    const back = switchDefinition(switched, "default");
    expect(back.assessmentsByDefinitionId.default[0].id).toBe(42);
    expect(back.systemsByDefinitionId.default[0].id).toBe("system");
    expect(back.assessmentsByDefinitionId.nxtgen_2026_10).toEqual([]);
  });
  it("does not overwrite an existing model on a duplicate import", () => {
    const added = addDefinition(initial, { id: "default", dimensions: [{ id: "new" }] }, {});
    expect(added.definitionsById.default.dimensions).toEqual([]);
    expect(added.definitionsById.default_1.dimensions[0].id).toBe("new");
  });
  it("rejects switching to an unknown model", () => {
    expect(switchDefinition(initial, "missing")).toBe(initial);
  });
  it("starts every new assessment with the newest built-in model", () => {
    const added = addDefinition(initial, { id: "nxtgen_2026_11", dimensions: [] }, {});
    expect(newAssessmentDefinitionId(added, "nxtgen_2026_11")).toBe("nxtgen_2026_11");
  });
  it("falls back safely when the built-in model is unavailable", () => {
    expect(newAssessmentDefinitionId(initial, "nxtgen_2026_11")).toBe("default");
  });
  it("uses the model chosen in Settings for new assessments", () => {
    const added = addDefinition(
      addDefinition(initial, { id: "nxtgen_2026_11", dimensions: [] }, {}),
      { id: "nxtgen_2026_12", dimensions: [] },
      {},
    );
    expect(newAssessmentDefinitionId(added, "nxtgen_2026_12")).toBe("nxtgen_2026_12");
    const pinned = setNewAssessmentModel(added, "nxtgen_2026_11");
    expect(newAssessmentDefinitionId(pinned, "nxtgen_2026_12")).toBe("nxtgen_2026_11");
    expect(newAssessmentDefinitionId(setNewAssessmentModel(pinned, null), "nxtgen_2026_12")).toBe(
      "nxtgen_2026_12",
    );
    expect(setNewAssessmentModel(added, "missing")).toBe(added);
  });
});

describe("Built-in models", () => {
  const nov = {
    definition: { id: "nxtgen_2026_11", dimensions: [{ id: "a" }] },
    meta: { displayName: "Nov", updatedAt: "2026-12-02T07:00:00.000Z" },
  };
  const dec = {
    definition: { id: "nxtgen_2026_12", dimensions: [{ id: "b" }] },
    meta: { displayName: "Dec", updatedAt: "2026-12-19T12:00:00.000Z" },
  };
  it("adds every built-in model without touching existing assessments", () => {
    const state = installBuiltinModels(initial, [nov, dec]);
    expect(Object.keys(state.definitionsById)).toEqual([
      "default",
      "nxtgen_2026_11",
      "nxtgen_2026_12",
    ]);
    expect(state.definitionMetaById.nxtgen_2026_12.builtin).toBe(true);
    expect(state.assessmentsByDefinitionId.default[0].id).toBe(42);
    expect(state.assessmentsByDefinitionId.nxtgen_2026_12).toEqual([]);
  });
  it("refreshes a stored built-in model only when the bundled one is newer", () => {
    const stored = installBuiltinModels(initial, [nov]);
    const withDraft = {
      ...stored,
      assessmentsByDefinitionId: {
        ...stored.assessmentsByDefinitionId,
        nxtgen_2026_11: [{ id: 7 }],
      },
    };
    const newer = {
      ...nov,
      definition: { ...nov.definition, dimensions: [{ id: "a2" }] },
      meta: { ...nov.meta, updatedAt: "2026-12-10T00:00:00.000Z" },
    };
    const refreshed = installBuiltinModels(withDraft, [newer]);
    expect(refreshed.definitionsById.nxtgen_2026_11.dimensions[0].id).toBe("a2");
    expect(refreshed.assessmentsByDefinitionId.nxtgen_2026_11[0].id).toBe(7);
    expect(
      installBuiltinModels(refreshed, [nov]).definitionsById.nxtgen_2026_11.dimensions[0].id,
    ).toBe("a2");
  });
});
