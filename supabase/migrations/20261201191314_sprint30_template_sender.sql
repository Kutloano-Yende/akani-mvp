-- A template can be sent as a business other than Akani, for outreach that has
-- nothing to do with B-BBEE. All columns null means the usual Akani email.
alter table email_templates
  add column sender_name text,
  add column sign_off text,
  add column footer_reason text,
  add column reply_to text;

-- Another sender needs its own sign-off and its own reason for the footer
-- (POPIA), and can't ask permission: that flow is worded for Akani and starts
-- the B-BBEE lead follow-ups on a yes.
alter table email_templates
  add constraint email_templates_sender_complete check (
    (sender_name is null and sign_off is null and footer_reason is null and reply_to is null)
    or (
      coalesce(btrim(sender_name), '') <> ''
      and coalesce(btrim(sign_off), '') <> ''
      and coalesce(btrim(footer_reason), '') <> ''
      and not include_permission_buttons
    )
  );
