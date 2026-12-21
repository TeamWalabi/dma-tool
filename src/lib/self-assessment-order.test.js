import { describe, expect, it } from "vitest";
import { orderSelfAssessmentStatements } from "./self-assessment-order";

describe("self assessment dimension order", () => {
  it("places Data en analyse immediately after all Technologie statements", () => {
    const statements = [
      { id: "bp", dimension: "Bedrijfsproces" },
      { id: "data1", dimension: "Data en analyse" },
      { id: "data2", dimension: "Data en analyse" },
      { id: "tech1", dimension: "Technologie" },
      { id: "tech2", dimension: "Technologie" },
      { id: "gov", dimension: "Governance" },
    ];
    expect(orderSelfAssessmentStatements(statements).map(s => s.id)).toEqual(["bp", "tech1", "tech2", "data1", "data2", "gov"]);
    expect(statements[1].id).toBe("data1");
  });
  it("also recognises the existing Dutch and English dimension names", () => {
    for (const [data, tech] of [["Gegevens en analyses", "Technologie"], ["Data & analysis", "Technology"]]) {
      expect(orderSelfAssessmentStatements([{ dimension: data }, { dimension: tech }, { dimension: "Strategy" }]).map(s => s.dimension)).toEqual([tech, data, "Strategy"]);
    }
  });
  it("preserves the order when technology is absent", () => {
    const statements = [{ dimension: "Data en analyse" }, { dimension: "Strategie" }];
    expect(orderSelfAssessmentStatements(statements)).toEqual(statements);
  });
});