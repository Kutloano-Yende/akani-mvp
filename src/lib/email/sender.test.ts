import { describe, expect, it } from "vitest";
import { formatFrom, parseSender } from "./sender";

const full = { name: " Northwind ", signOff: "Regards,\nSam", footerReason: "We spoke before.", replyTo: "" };

describe("parseSender", () => {
  it("means the usual Akani email when nothing is given", () => {
    expect(parseSender(undefined, true)).toEqual({ ok: true, columns: null });
    expect(parseSender(null, false)).toEqual({ ok: true, columns: null });
  });

  it("trims the fields and stores a blank reply-to as null", () => {
    expect(parseSender(full, false)).toEqual({
      ok: true,
      columns: { sender_name: "Northwind", sign_off: "Regards,\nSam", footer_reason: "We spoke before.", reply_to: null },
    });
  });

  it.each(["name", "signOff", "footerReason"] as const)("requires %s rather than falling back to Akani", (key) => {
    expect(parseSender({ ...full, [key]: "  " }, false).ok).toBe(false);
  });

  it("rejects header characters, bad reply-to addresses and permission buttons", () => {
    expect(parseSender({ ...full, name: "Evil <a@b.co>" }, false).ok).toBe(false);
    expect(parseSender({ ...full, name: "A\r\nBcc: x" }, false).ok).toBe(false);
    expect(parseSender({ ...full, replyTo: "a@b.co, c@d.co" }, false).ok).toBe(false);
    expect(parseSender(full, true).ok).toBe(false);
  });
});

describe("formatFrom", () => {
  it("leaves the configured sender alone without a name", () => {
    expect(formatFrom("Akani <hello@akani.co.za>")).toBe("Akani <hello@akani.co.za>");
  });

  it("swaps the display name and keeps the address", () => {
    expect(formatFrom("Akani <hello@akani.co.za>", "Northwind")).toBe('"Northwind" <hello@akani.co.za>');
    expect(formatFrom("hello@akani.co.za", "Northwind")).toBe('"Northwind" <hello@akani.co.za>');
  });
});
