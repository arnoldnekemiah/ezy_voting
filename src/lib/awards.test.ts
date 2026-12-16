import { describe, expect, it } from "vitest";
import { AWARDS, BallotError, REASON_MAX, tallyAwards, validateBallot } from "./awards";

const full = (a: string, b: string, c: string, reasons: Partial<Record<string, string>> = {}) => ({
  "game-changer": { nominee: a, reason: reasons["game-changer"] },
  "peoples-champion": { nominee: b, reason: reasons["peoples-champion"] },
  "ezyagric-star": { nominee: c, reason: reasons["ezyagric-star"] },
});

describe("AWARDS", () => {
  it("has the three end of year awards", () => {
    expect(AWARDS.map((a) => a.name)).toEqual([
      "The Game Changer Award",
      "The People's Champion Award",
      "The EzyAgric Star Award",
    ]);
  });
});

describe("validateBallot", () => {
  it("accepts a vote for every award, trims reasons and drops empty ones", () => {
    const ballot = validateBallot(full("okot", "okot", "baker", { "game-changer": "  Shipped it  ", "peoples-champion": "   " }), "patrick");
    expect(ballot).toEqual({
      "game-changer": { nominee: "okot", reason: "Shipped it" },
      "peoples-champion": { nominee: "okot" },
      "ezyagric-star": { nominee: "baker" },
    });
  });

  it("allows a reason of exactly the maximum length", () => {
    const reason = "x".repeat(REASON_MAX);
    expect(validateBallot(full("okot", "baker", "billy", { "ezyagric-star": reason }), "patrick")["ezyagric-star"].reason).toBe(reason);
  });

  it.each([
    ["a self-vote", full("patrick", "okot", "baker")],
    ["a missing award", { "game-changer": { nominee: "okot" }, "peoples-champion": { nominee: "baker" } }],
    ["an unknown award", { ...full("okot", "baker", "billy"), "best-dancer": { nominee: "okot" } }],
    ["an unknown nominee", full("santa", "okot", "baker")],
    ["a non-string nominee", full(1 as unknown as string, "okot", "baker")],
    ["a non-string reason", full("okot", "baker", "billy", { "game-changer": 42 as unknown as string })],
    ["a reason that is too long", full("okot", "baker", "billy", { "game-changer": "x".repeat(REASON_MAX + 1) })],
    ["an array", [{ nominee: "okot" }]],
    ["nothing", undefined],
  ])("rejects %s", (_label, input) => {
    expect(() => validateBallot(input, "patrick")).toThrow(BallotError);
  });
});

describe("tallyAwards", () => {
  it("counts votes per award, orders by votes and picks the winner", () => {
    const tally = tallyAwards({
      patrick: full("okot", "baker", "okot", { "game-changer": "Delivered the app" }),
      billy: full("okot", "baker", "baker"),
      simon: full("baker", "okot", "okot", { "game-changer": "Always helps" }),
    });
    expect(tally.voters).toBe(3);
    const gc = tally.awards.find((a) => a.id === "game-changer")!;
    expect(gc.results.map((r) => [r.id, r.votes])).toEqual([
      ["okot", 2],
      ["baker", 1],
    ]);
    expect(gc.winners).toEqual([{ id: "okot", name: "Okot" }]);
    expect(gc.tiedForFirst).toBe(false);
    expect(gc.results[0].reasons).toEqual(["Delivered the app"]);
    expect(gc.results[1].reasons).toEqual(["Always helps"]);
  });

  it("reports joint winners on a tie, in participant list order", () => {
    const tally = tallyAwards({
      patrick: full("baker", "okot", "okot"),
      billy: full("okot", "okot", "okot"),
    });
    const gc = tally.awards[0];
    expect(gc.winners.map((w) => w.id)).toEqual(["okot", "baker"]);
    expect(gc.tiedForFirst).toBe(true);
  });

  it("sorts reasons alphabetically so their order doesn't reveal the voter", () => {
    const tally = tallyAwards({
      zilla: full("okot", "baker", "billy", { "game-changer": "Zebra" }),
      anita: full("okot", "baker", "billy", { "game-changer": "Apple" }),
    });
    expect(tally.awards[0].results[0].reasons).toEqual(["Apple", "Zebra"]);
  });

  it("ignores self-votes, unknown nominees, unknown awards and empty ballots", () => {
    const tally = tallyAwards({
      patrick: { "game-changer": { nominee: "patrick" }, "best-dancer": { nominee: "okot" } } as never,
      billy: { "game-changer": { nominee: "santa" } },
      simon: null,
      juliet: {},
      okot: { "ezyagric-star": { nominee: "baker" } },
    });
    expect(tally.voters).toBe(1);
    expect(tally.awards[0].results).toEqual([]);
    expect(tally.awards[0].winners).toEqual([]);
    expect(tally.awards[2].winners).toEqual([{ id: "baker", name: "Baker" }]);
  });

  it("handles no votes", () => {
    const tally = tallyAwards({});
    expect(tally.voters).toBe(0);
    expect(tally.awards).toHaveLength(3);
    expect(tally.awards.every((a) => a.results.length === 0 && !a.tiedForFirst)).toBe(true);
  });
});
