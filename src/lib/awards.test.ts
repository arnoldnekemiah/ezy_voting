import { describe, expect, it } from "vitest";
import { AWARDS, BallotError, REASON_MAX, SINGLE_AWARD, tallyAwards, validateBallot } from "./awards";

const PC = "peoples-champion";
const vote = (nominee: string, reason?: unknown) => ({ [PC]: { nominee, reason } });

describe("AWARDS", () => {
  it("has only The People's Champion Award", () => {
    expect(AWARDS.map((a) => a.name)).toEqual(["The People's Champion Award"]);
    expect(SINGLE_AWARD).toBe(true);
  });
});

describe("validateBallot", () => {
  it("accepts a vote, trims the reason and drops an empty one", () => {
    expect(validateBallot(vote("okot", "  Always helps  "), "patrick")).toEqual({ [PC]: { nominee: "okot", reason: "Always helps" } });
    expect(validateBallot(vote("okot", "   "), "patrick")).toEqual({ [PC]: { nominee: "okot" } });
    expect(validateBallot(vote("okot"), "patrick")).toEqual({ [PC]: { nominee: "okot" } });
  });

  it("allows a reason of exactly the maximum length", () => {
    const reason = "x".repeat(REASON_MAX);
    expect(validateBallot(vote("okot", reason), "patrick")[PC].reason).toBe(reason);
  });

  it("tells people with an old page open to reload when a removed award is sent", () => {
    const old = { ...vote("okot"), "game-changer": { nominee: "baker" }, "ezyagric-star": { nominee: "billy" } };
    expect(() => validateBallot(old, "patrick")).toThrow(/reload the page/);
  });

  it.each([
    ["a self-vote", vote("patrick")],
    ["no vote", {}],
    ["an unknown nominee", vote("santa")],
    ["a non-string nominee", vote(1 as unknown as string)],
    ["a non-string reason", vote("okot", 42)],
    ["a reason that is too long", vote("okot", "x".repeat(REASON_MAX + 1))],
    ["an array", [{ nominee: "okot" }]],
    ["nothing", undefined],
  ])("rejects %s", (_label, input) => {
    expect(() => validateBallot(input, "patrick")).toThrow(BallotError);
  });
});

describe("tallyAwards", () => {
  it("counts votes, orders by votes and picks the winner", () => {
    const tally = tallyAwards({
      patrick: { [PC]: { nominee: "okot", reason: "Delivered the app" } },
      billy: { [PC]: { nominee: "okot" } },
      simon: { [PC]: { nominee: "baker", reason: "Always helps" } },
    });
    expect(tally.voters).toBe(3);
    const pc = tally.awards[0];
    expect(pc.results.map((r) => [r.id, r.votes])).toEqual([
      ["okot", 2],
      ["baker", 1],
    ]);
    expect(pc.winners).toEqual([{ id: "okot", name: "Okot" }]);
    expect(pc.tiedForFirst).toBe(false);
    expect(pc.results[0].reasons).toEqual(["Delivered the app"]);
    expect(pc.results[1].reasons).toEqual(["Always helps"]);
  });

  it("reports joint winners on a tie, in participant list order", () => {
    const tally = tallyAwards({ patrick: { [PC]: { nominee: "baker" } }, billy: { [PC]: { nominee: "okot" } } });
    expect(tally.awards[0].winners.map((w) => w.id)).toEqual(["okot", "baker"]);
    expect(tally.awards[0].tiedForFirst).toBe(true);
  });

  it("sorts reasons alphabetically so their order doesn't reveal the voter", () => {
    const tally = tallyAwards({
      zilla: { [PC]: { nominee: "okot", reason: "Zebra" } },
      anita: { [PC]: { nominee: "okot", reason: "Apple" } },
    });
    expect(tally.awards[0].results[0].reasons).toEqual(["Apple", "Zebra"]);
  });

  it("ignores self-votes, unknown nominees, removed awards and empty ballots", () => {
    const tally = tallyAwards({
      patrick: { [PC]: { nominee: "patrick" }, "game-changer": { nominee: "okot" } },
      billy: { [PC]: { nominee: "santa" } },
      simon: null,
      juliet: {},
      okot: { [PC]: { nominee: "baker" } },
    });
    expect(tally.voters).toBe(1);
    expect(tally.awards).toHaveLength(1);
    expect(tally.awards[0].winners).toEqual([{ id: "baker", name: "Baker" }]);
  });

  it("handles no votes", () => {
    const tally = tallyAwards({});
    expect(tally.voters).toBe(0);
    expect(tally.awards[0].results).toEqual([]);
    expect(tally.awards[0].tiedForFirst).toBe(false);
  });
});
