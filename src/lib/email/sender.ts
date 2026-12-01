// The columns that make a template go out as a business other than Akani.
export type SenderColumns = {
  sender_name: string;
  sign_off: string;
  footer_reason: string;
  reply_to: string | null;
};

export type SenderInput = {
  name?: unknown;
  signOff?: unknown;
  footerReason?: unknown;
  replyTo?: unknown;
};

export type ParsedSender = { ok: true; columns: SenderColumns | null } | { ok: false; error: string };

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

// No input means the usual Akani email. Once another sender is chosen every
// required field must be there: falling back to Akani's wording would put the
// wrong business, and the wrong reason for writing, in front of the recipient.
export function parseSender(input: unknown, includePermissionButtons: boolean): ParsedSender {
  if (input === null || input === undefined) return { ok: true, columns: null };
  if (typeof input !== "object") return { ok: false, error: "Invalid sender details" };

  const { name, signOff, footerReason, replyTo } = input as SenderInput;
  const columns: SenderColumns = {
    sender_name: text(name),
    sign_off: text(signOff),
    footer_reason: text(footerReason),
    reply_to: text(replyTo) || null,
  };

  if (!columns.sender_name || !columns.sign_off || !columns.footer_reason) {
    return {
      ok: false,
      error: "Sender name, sign-off and the reason for writing are required for another business",
    };
  }
  // The name goes into the From header.
  if (/[\r\n"<>\\]/.test(columns.sender_name)) {
    return { ok: false, error: "Sender name can't contain quotes, angle brackets or line breaks" };
  }
  if (columns.reply_to && !/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(columns.reply_to)) {
    return { ok: false, error: "Reply-to must be a single email address" };
  }
  if (includePermissionButtons) {
    return { ok: false, error: "Permission buttons are only available for Akani emails" };
  }
  return { ok: true, columns };
}

// Keeps the verified sending address and swaps only the display name.
export function formatFrom(from: string, name?: string): string {
  const clean = name?.replace(/[\r\n"<>\\]/g, "").trim();
  if (!clean) return from;
  const address = from.match(/<([^<>]+)>/)?.[1] ?? from;
  return `"${clean}" <${address.trim()}>`;
}
