# Email Studio — Authored Default Wording for Review

These 9 templates had no rendered subject/body wording in code prior to EM1. Only `INTAKE_LINK` and `INTAKE_OTP` preserved existing exact wording from `intake-mail.ts`.

## IDENTITY_EMAIL_VERIFY

- **Name:** Work email change verification
- **Category:** IDENTITY · **Security:** Yes
- **Subject:** `Verify your new work email address — {{appName}}`

**Plain-text body:**

```text
Confirm your new work email on {{appName}}:
{{verifyUrl}}

If you did not request this change, contact your administrator immediately.
```

## IDENTITY_EMAIL_CHANGE_NOTICE

- **Name:** Work email change notice
- **Category:** IDENTITY · **Security:** Yes
- **Subject:** `Security notice: work email change requested — {{appName}}`

**Plain-text body:**

```text
A request was submitted to change the sign-in email address linked to your {{appName}} account. Your current email remains active until the new address is verified. If you did not authorize this, contact your administrator.
```

## IDENTITY_PORTAL_INVITATION

- **Name:** Employee portal invitation
- **Category:** IDENTITY · **Security:** Yes
- **Subject:** `You are invited to {{appName}}`

**Plain-text body:**

```text
You have been invited to access {{appName}}. Accept your invitation:
{{inviteUrl}}

This link expires in 24 hours.
```

## SOURCING_VENDOR_INVITATION

- **Name:** Sourcing vendor invitation
- **Category:** SOURCING · **Security:** No
- **Subject:** `New sourcing invitation: {{designation}} ({{requestNo}})`

**Plain-text body:**

```text
New sourcing invitation for {{designation}} ({{requestNo}}). Deadline: {{deadlineText}}. Portal: {{portalLink}}
```

## SOURCING_DEADLINE_EXTENSION

- **Name:** Sourcing deadline extension
- **Category:** SOURCING · **Security:** No
- **Subject:** `More time for {{designation}}: CVs by {{deadlineText}}`

**Plain-text body:**

```text
More time for {{designation}} ({{requestNo}}): new CV deadline is {{deadlineText}}. Portal: {{portalLink}}
```

## SOURCING_DEADLINE_REMINDER

- **Name:** Sourcing deadline reminder
- **Category:** SOURCING · **Security:** No
- **Subject:** `Reminder: CVs for {{designation}} are due {{deadlineText}}`

**Plain-text body:**

```text
Reminder: CVs for {{designation}} ({{requestNo}}) are due {{deadlineText}}. Please submit before the deadline: {{portalLink}}
```

## VENDOR_DOC_EXPIRY_REMINDER

- **Name:** Vendor document expiry reminder
- **Category:** VENDOR_PORTAL · **Security:** No
- **Subject:** `Document expiry reminder: {{docName}} expires on {{expiryText}}`

**Plain-text body:**

```text
Reminder: {{docName}} expires on {{expiryText}} ({{daysLeft}} days remaining). Please upload a renewed copy in the vendor portal.
```

## VENDOR_USER_INVITATION

- **Name:** Vendor portal user invitation
- **Category:** VENDOR_PORTAL · **Security:** Yes
- **Subject:** `Vendor portal invitation — {{appName}}`

**Plain-text body:**

```text
An account has been created for you on the {{appName}} Vendor Portal. Set your password:
{{inviteUrl}}

This link expires on {{expiresAt}}.
```

## USER_PASSWORD_RESET

- **Name:** Password reset
- **Category:** AUTH · **Security:** Yes
- **Subject:** `Password reset requested — {{appName}}`

**Plain-text body:**

```text
An administrator has initiated a password reset for your {{appName}} account. Reset your password:
{{resetUrl}}

This link expires in 1 hour ({{expiresAt}}).
```

