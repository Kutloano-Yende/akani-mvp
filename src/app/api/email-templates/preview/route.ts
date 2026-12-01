import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildCampaignEmail } from "@/lib/email/campaign-email";
import { parseSender } from "@/lib/email/sender";

// Renders a template exactly as recipients will see it, with sample data.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { subject, body, includePermission, sender } = await request.json();
  if (typeof subject !== "string" || typeof body !== "string") {
    return NextResponse.json({ error: "Subject and body are required" }, { status: 400 });
  }

  const parsed = parseSender(sender, includePermission === true);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const origin = new URL(request.url).origin;
  const email = buildCampaignEmail(
    { subject, body, include_permission_buttons: includePermission === true, ...parsed.columns },
    { firstName: "Anele", companyName: "Cape Coastal Engineering", token: "preview" },
    origin,
  );

  // The preview renders in a sandboxed frame, which can't always load images by
  // address (the site's security policy treats it as a different origin), so the
  // logo is embedded in the preview itself. Real emails link to the hosted file.
  const logoAddress = `${origin}/email/akani-logo.png`;
  let logoSource = logoAddress;
  try {
    const png = await readFile(path.join(process.cwd(), "public", "email", "akani-logo.png"));
    logoSource = `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    // Fall back to the address if the file can't be read.
  }

  // Links in a preview must not navigate anywhere.
  const inert = email.html
    .replace(logoAddress, logoSource)
    .replace("</head>", "<style>a{pointer-events:none;cursor:default}</style></head>");
  return NextResponse.json({ subject: email.subject, html: inert });
}
