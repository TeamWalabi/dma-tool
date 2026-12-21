import { describe, it, expect } from "vitest";
import { levelStatuses, achievedLevelIndex, bulletType } from "./level-status";

const opts = [
  { value: 1, bullets: ["a", "b", "c", "d"], bulletTypes: ["C", "C", "B", "B"] },
  { value: 2, bullets: ["a", "b", "c"], bulletTypes: ["C", "C", "C"] },
];

describe("capability/barrier level rule", () => {
  it("half of all statements (C and B) achieves a level", () => {
    expect(achievedLevelIndex(opts, { 1: [false, false, true, true] })).toBe(0);
  });
  it("fewer than half does not achieve a level", () => {
    expect(achievedLevelIndex(opts, { 1: [true, false, false, false] })).toBe(-1);
  });
  it("next level needs every capability of the previous level", () => {
    const s = levelStatuses(opts, { 1: [true, false, true, true], 2: [true, true, true] });
    expect(s[1].achieved).toBe(false);
    expect(s[1].locked).toBe(true);
  });
  it("unchecked barriers on the previous level do not block", () => {
    expect(achievedLevelIndex(opts, { 1: [true, true, false, false], 2: [true, true, false] })).toBe(1);
  });
  it("statements without a type are classified by proposal", () => {
    expect(bulletType({ bullets: ["Bedrijfsprocessen zijn niet beschreven."] }, 0)).toBe("B");
    expect(bulletType({ bullets: ["KPIs are used to monitor processes."] }, 0)).toBe("C");
  });
});
