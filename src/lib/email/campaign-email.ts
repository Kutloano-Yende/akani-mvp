import { renderBrandedEmail } from "./branded";
import { renderSubject, renderTemplate } from "./render";

export type CampaignTemplate = {
  subject: string;
  body: string;
  include_permission_buttons: boolean;
  // Set when the template goes out as a business other than Akani.
  sender_name?: string | null;
  sign_off?: string | null;
  footer_reason?: string | null;
  reply_to?: string | null;
};

export type CampaignRecipient = {
  firstName: string;
  companyName: string;
  // The per-recipient token that authorises unsubscribe and permission links.
  token: string;
};

// Builds the complete email for one recipient of a campaign: personalised
// subject and body, a tokenised unsubscribe link, and, if the template asks,
// the Yes / No permission buttons. A template with its own sender gets a plain
// layout carrying none of Akani's branding or wording.
export function buildCampaignEmail(
  template: CampaignTemplate,
  recipient: CampaignRecipient,
  appUrl: string,
  env: Record<string, string | undefined> = process.env,
) {
  const vars = { firstName: recipient.firstName, companyName: recipient.companyName };
  const other = template.sender_name?.trim() || null;
  const permission = !other && template.include_permission_buttons;
  // The unsubscribe page drops Akani's branding for another sender's emails.
  const unsubscribeUrl = `${appUrl}/unsubscribe/${recipient.token}${other ? "?from=other" : ""}`;
  const subject = renderSubject(template.subject, vars);

  const { html, text } = renderBrandedEmail({
    subject,
    preheader: permission ? "A quick yes or no is all we need." : undefined,
    bodyText: renderTemplate(template.body, vars),
    permission: permission
      ? {
          yesUrl: `${appUrl}/permission/${recipient.token}?answer=yes`,
          noUrl: `${appUrl}/permission/${recipient.token}?answer=no`,
        }
      : undefined,
    unsubscribeUrl,
    ...(other
      ? {
          plain: true,
          signOff: renderTemplate(template.sign_off ?? "", vars),
          reason: renderTemplate(template.footer_reason ?? "", vars),
          senderName: other,
        }
      : {
          signOff: env.EMAIL_SIGN_OFF || "Warm regards,\nThe Akani team",
          reason: `You're receiving this because ${recipient.companyName} was identified as a possible fit for Akani's B-BBEE services.`,
          senderName: env.EMAIL_SENDER_NAME || "Akani BEE Ratings",
          logoUrl: `${appUrl}/email/akani-logo.png`,
          address: env.EMAIL_FOOTER_ADDRESS || null,
        }),
  });

  return {
    subject,
    html,
    text,
    unsubscribeUrl,
    fromName: other ?? undefined,
    replyTo: (other && template.reply_to) || undefined,
  };
}
