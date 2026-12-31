export type MailLanguage = "en" | "ar";

export interface EmailBlock {
  type: "heading" | "text" | "button" | "image" | "divider" | "spacer" | "details" | "note" | "pin" | "raw_html";
  text?: string;
  level?: 1 | 2 | 3;
  label?: string;
  linkVar?: string;
  assetId?: string;
  alt?: string;
  width?: number;
  height?: number;
  rows?: Array<{ label: string; value: string }>;
  tone?: "info" | "warning";
  codeVar?: string;
  html?: string;
}

export interface MailVariableDef {
  name: string;
  label: string;
  description: string;
  sampleValue: string;
  required: boolean;
  kind: "text" | "link" | "date" | "code";
}

export interface MailTemplateSummary {
  templateId: string;
  code: string;
  name: string;
  description: string | null;
  category: string;
  kind: "SYSTEM" | "BROADCAST";
  isSecurity: boolean;
  isEnabled: boolean;
  variantCount: number;
  publishedVersionNo: number | null;
  editorMode: "BLOCKS" | "HTML" | null;
  publishedByName: string | null;
  updatedAt: string | null;
  languages: MailLanguage[];
  variables: MailVariableDef[];
}

export interface MailSender {
  senderId: string;
  name: string;
  kind: "SMTP" | "GRAPH" | "RESEND";
  fromName: string;
  fromAddress: string;
  replyTo: string | null;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpSecurity: "NONE" | "STARTTLS" | "TLS" | null;
  smtpUsername: string | null;
  graphTenantId: string | null;
  graphClientId: string | null;
  graphMailbox: string | null;
  secretEnvName: string;
  isDefault: boolean;
  isActive: boolean;
  lastTestAt: string | null;
  lastTestResult: "OK" | "FAILED" | null;
  lastTestMessage: string | null;
}

export interface MailMessageRow {
  messageId: string;
  templateCode: string;
  templateName: string;
  variantId: string | null;
  versionId: string | null;
  usedCodeDefault: boolean;
  language: MailLanguage;
  category: string;
  recipientMasked: string;
  senderName: string | null;
  broadcastId: string | null;
  status: string;
  errorText: string | null;
  attempts: number;
  variableNames: string | null;
  queuedAt: string;
  sentAt: string | null;
}

export interface MailOverviewData {
  senders: MailSender[];
  last24h: { sent: number; failed: number; queued: number; skipped: number };
  recentFailures: Array<{
    messageId: string;
    templateCode: string;
    category: string;
    recipientMasked: string;
    status: string;
    errorText: string | null;
    attempts: number;
    queuedAt: string;
  }>;
}

async function mailFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/platform/email${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (json && (json.message || json.error?.message || json.error)) ||
      `Request failed (${res.status})`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return (json?.data ?? json) as T;
}

export interface MailTemplateVariant {
  variantId: string;
  name: string;
  audienceKind: string;
  audienceValue: string | null;
  priority: number;
  isActive: boolean;
}

export interface MailTemplateVersion {
  versionId: string;
  variantId: string;
  language: MailLanguage;
  versionNo: number;
  editorMode: "BLOCKS" | "HTML";
  subject: string;
  blocksJson: string | null;
  html: string;
  textBody: string;
  status: string;
  changeNote: string | null;
  publishedByName: string | null;
  createdByName: string | null;
  createdAt: string;
  publishedAt: string | null;
}

export interface MailTemplateDetail extends MailTemplateSummary {
  variants: MailTemplateVariant[];
  versions: MailTemplateVersion[];
  codeDefault: {
    en: { subject: string; blocks: EmailBlock[]; html?: string; text: string };
    ar?: { subject: string; blocks: EmailBlock[]; html?: string; text: string };
  } | null;
}

export interface MailLayoutRow {
  layoutId: string;
  code: string;
  name: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface MailAssetRow {
  assetId: string;
  name: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  isActive: boolean;
  createdAt: string;
}

export interface MailRouteRow {
  category: string;
  senderId: string;
  senderName: string;
  updatedAt: string;
  updatedBy: string | null;
}

export interface MailDnsResult {
  domain: string;
  spf: { present: boolean; records: string[] };
  dkim: { present: boolean; records: string[] };
  dmarc: { present: boolean; records: string[] };
}

export const emailApi = {
  overview: () => mailFetch<MailOverviewData>("/overview"),
  listTemplates: (kind?: "SYSTEM" | "BROADCAST") =>
    mailFetch<MailTemplateSummary[]>(`/templates${kind ? `?kind=${kind}` : ""}`),
  getTemplate: (idOrCode: string) => mailFetch<MailTemplateDetail>(`/templates/${encodeURIComponent(idOrCode)}`),
  setTemplateEnabled: (code: string, isEnabled: boolean) =>
    mailFetch<{ code: string; isEnabled: boolean }>(`/templates/${encodeURIComponent(code)}/enabled`, {
      method: "POST",
      body: JSON.stringify({ isEnabled }),
    }),
  createBroadcastTemplate: (body: { code: string; name: string; subject: string; blocks?: EmailBlock[]; html?: string }) =>
    mailFetch<MailTemplateDetail>("/templates/broadcast", { method: "POST", body: JSON.stringify(body) }),
  createDraft: (variantId: string, body: { language?: MailLanguage; fromDefault?: boolean }) =>
    mailFetch<MailTemplateVersion>(`/variants/${encodeURIComponent(variantId)}/drafts`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  addVariant: (templateId: string, body: { name: string; audienceKind: string; audienceValue?: string | null; priority?: number }) =>
    mailFetch<{ variantId: string }>(`/templates/${encodeURIComponent(templateId)}/variants`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  saveDraft: (versionId: string, body: { subject?: string; blocks?: EmailBlock[]; html?: string; textBody?: string }) =>
    mailFetch<MailTemplateVersion & { removed?: string[] }>(`/versions/${encodeURIComponent(versionId)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  switchToHtml: (versionId: string, confirm: boolean) =>
    mailFetch<{ versionId: string; editorMode: "HTML" }>(`/versions/${encodeURIComponent(versionId)}/switch-to-html`, {
      method: "POST",
      body: JSON.stringify({ confirm }),
    }),
  publishVersion: (versionId: string, changeNote: string) =>
    mailFetch<{ versionId: string; status: string; changeNote: string }>(`/versions/${encodeURIComponent(versionId)}/publish`, {
      method: "POST",
      body: JSON.stringify({ changeNote }),
    }),
  history: (variantId: string, language: MailLanguage) =>
    mailFetch<MailTemplateVersion[]>(`/variants/${encodeURIComponent(variantId)}/history?language=${language}`),
  rollbackVersion: (versionId: string) =>
    mailFetch<{ versionId: string; status: string }>(`/versions/${encodeURIComponent(versionId)}/rollback`, { method: "POST" }),
  preview: (code: string, body: { versionId?: string; language?: MailLanguage; sampleValues?: Record<string, string> }) =>
    mailFetch<{ subject: string; html: string; text: string; removed: string[]; dir: string; lang: string; usedFallback: boolean }>(
      `/templates/${encodeURIComponent(code)}/preview`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  sendTestTemplate: (code: string, body: { versionId?: string; language?: MailLanguage }) =>
    mailFetch<{ sent: boolean; message: string }>(`/templates/${encodeURIComponent(code)}/send-test`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listLayouts: () => mailFetch<MailLayoutRow[]>("/layouts"),
  saveLayoutVersion: (layoutId: string, body: { language?: MailLanguage; html: string; branding?: Record<string, unknown>; changeNote?: string; publish?: boolean }) =>
    mailFetch<{ layoutVersionId: string; versionNo: number; status: string }>(`/layouts/${encodeURIComponent(layoutId)}/versions`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listAssets: () => mailFetch<MailAssetRow[]>("/assets"),
  uploadAsset: (body: { name: string; contentType: string; contentBase64: string }) =>
    mailFetch<MailAssetRow>("/assets", { method: "POST", body: JSON.stringify(body) }),
  setAssetActive: (assetId: string, isActive: boolean) =>
    mailFetch<{ assetId: string; isActive: boolean }>(`/assets/${encodeURIComponent(assetId)}/active`, {
      method: "POST",
      body: JSON.stringify({ isActive }),
    }),
  listSenders: () => mailFetch<MailSender[]>("/senders"),
  createSender: (body: Record<string, unknown>) =>
    mailFetch<MailSender>("/senders", { method: "POST", body: JSON.stringify(body) }),
  updateSender: (id: string, body: Record<string, unknown>) =>
    mailFetch<MailSender>(`/senders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  setSenderDefault: (id: string) =>
    mailFetch<MailSender>(`/senders/${encodeURIComponent(id)}/default`, { method: "POST" }),
  setSenderActive: (id: string, isActive: boolean) =>
    mailFetch<MailSender>(`/senders/${encodeURIComponent(id)}/active`, {
      method: "POST",
      body: JSON.stringify({ isActive }),
    }),
  testSenderConnection: (id: string) =>
    mailFetch<{ result: string; message: string; testedAt: string }>(`/senders/${encodeURIComponent(id)}/test-connection`, {
      method: "POST",
    }),
  sendSenderTest: (id: string) =>
    mailFetch<{ sent: boolean; message: string; to: string }>(`/senders/${encodeURIComponent(id)}/send-test`, {
      method: "POST",
    }),
  senderDns: (id: string) =>
    mailFetch<MailDnsResult>(
      `/senders/${encodeURIComponent(id)}/dns`,
    ),
  listRoutes: () => mailFetch<MailRouteRow[]>("/routes"),
  listBroadcasts: () => mailFetch<Array<{
    broadcastId: string;
    title: string;
    templateCode: string;
    recipientCount: number | null;
    status: string;
    throttlePerMinute: number;
    scheduledFor: string | null;
  }>>("/broadcasts"),
  previewAudience: (audience: Record<string, unknown>) =>
    mailFetch<{ count: number; sample: Array<{ userId: string; name: string; maskedEmail: string }> }>(
      "/broadcasts/preview-audience",
      { method: "POST", body: JSON.stringify({ audience }) },
    ),
  createBroadcast: (body: { title: string; templateId: string; audience: Record<string, unknown>; throttlePerMinute?: number; scheduledFor?: string | null }) =>
    mailFetch<{ broadcastId: string; recipientCount: number; status: string }>("/broadcasts", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  sendBroadcast: (id: string, body: { confirmCount: number; throttlePerMinute?: number; scheduledFor?: string | null }) =>
    mailFetch<{ broadcastId: string; status: string; progress: Record<string, number> }>(
      `/broadcasts/${encodeURIComponent(id)}/send`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  cancelBroadcast: (id: string) =>
    mailFetch<{ broadcastId: string; status: string; progress: Record<string, number> }>(
      `/broadcasts/${encodeURIComponent(id)}/cancel`,
      { method: "POST" },
    ),
  setRoute: (category: string, senderId: string) =>
    mailFetch(`/routes/${encodeURIComponent(category)}`, {
      method: "PUT",
      body: JSON.stringify({ senderId }),
    }),
  deleteRoute: (category: string) =>
    mailFetch(`/routes/${encodeURIComponent(category)}`, { method: "DELETE" }),
  listMessages: (params?: { templateCode?: string; status?: string; category?: string; recipient?: string }) => {
    const q = new URLSearchParams();
    if (params?.templateCode) q.set("templateCode", params.templateCode);
    if (params?.status) q.set("status", params.status);
    if (params?.category) q.set("category", params.category);
    if (params?.recipient) q.set("recipient", params.recipient);
    const qs = q.toString();
    return mailFetch<MailMessageRow[]>(`/messages${qs ? `?${qs}` : ""}`);
  },
};

// ---------- HR Email Studio (/api/email/*) ----------

export interface HrTimingChip {
  key: string;
  label: string;
  unit: string;
  value: number[];
  displayText: string;
  owningSetting: string;
  owningPermission: string;
  canEdit: boolean;
  readOnlyHint: string | null;
}

export interface HrMapEmailCard {
  code: string;
  name: string;
  description: string | null;
  who: string;
  trigger: string;
  previousCode: string | null;
  order: number;
  status: string;
  isSecurity: boolean;
  isEnabled: boolean;
  languages: MailLanguage[];
  layoutId: string | null;
  layoutName: string | null;
  differentVersionCount: number;
  publishedVersionNo: number | null;
  timingChip: HrTimingChip | null;
}

export interface HrBrandStyle {
  layoutId: string;
  code: string;
  name: string;
  isDefault: boolean;
  usageCount: number;
  versionNo: number;
  updatedAt: string | null;
  branding: {
    logoAssetId: string | null;
    primaryColor: string;
    footerEn: string;
    footerAr: string;
    showAppName: boolean;
  };
  html: string | null;
}

export interface HrMapArea {
  areaKey: string;
  areaName: string;
  emails: HrMapEmailCard[];
}

export interface HrEmailMap {
  deliverySummary: {
    sent24h: number;
    failed24h: number;
    message: string;
  };
  areas: HrMapArea[];
  timingChips: HrTimingChip[];
}

export interface HrVersionChanges {
  changes: string[];
  blockers: string[];
  warnings: string[];
  statusLabel: string;
}

export interface HrLogRow extends MailMessageRow {
  statusLabel: string;
}

async function hrMailFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/email${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (json && (json.message || json.error?.message || json.error)) ||
      `Request failed (${res.status})`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return (json?.data ?? json) as T;
}

export const hrEmailApi = {
  getMap: () => hrMailFetch<HrEmailMap>("/map"),
  updateTiming: (chipKey: string, value: number[]) =>
    hrMailFetch<HrTimingChip>(`/map/timing/${encodeURIComponent(chipKey)}`, {
      method: "PUT",
      body: JSON.stringify({ value }),
    }),
  autosave: (
    versionId: string,
    body: { subject?: string; blocks?: EmailBlock[]; textBody?: string },
  ) =>
    hrMailFetch<{ versionId: string; label: string; savedAt: string }>(
      `/versions/${encodeURIComponent(versionId)}/autosave`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),
  getChanges: (versionId: string) =>
    hrMailFetch<HrVersionChanges>(`/versions/${encodeURIComponent(versionId)}/changes`),
  startArabic: (variantId: string) =>
    hrMailFetch<{
      versionId: string;
      language: MailLanguage;
      blocksCopied: number;
      markedTranslate: number;
      blocks: Array<EmailBlock & { translate?: boolean }>;
    }>(`/variants/${encodeURIComponent(variantId)}/start-arabic`, { method: "POST" }),
  saveBrand: (body: {
    logoAssetId?: string | null;
    primaryColor: string;
    footerEn: string;
    footerAr?: string;
    showAppName?: boolean;
    changeNote?: string;
  }) => hrMailFetch<HrBrandStyle>("/brand", {
    method: "POST",
    body: JSON.stringify(body),
  }),
  listBrands: () => hrMailFetch<HrBrandStyle[]>("/brands"),
  getBrand: (layoutId: string) => hrMailFetch<HrBrandStyle>(`/brands/${encodeURIComponent(layoutId)}`),
  createBrand: (body: {
    name: string;
    logoAssetId?: string | null;
    primaryColor: string;
    footerEn: string;
    footerAr?: string;
    showAppName?: boolean;
    changeNote?: string;
  }) => hrMailFetch<HrBrandStyle>("/brands", { method: "POST", body: JSON.stringify(body) }),
  updateBrand: (
    layoutId: string,
    body: {
      name?: string;
      logoAssetId?: string | null;
      primaryColor: string;
      footerEn: string;
      footerAr?: string;
      showAppName?: boolean;
      changeNote?: string;
    },
  ) => hrMailFetch<HrBrandStyle>(`/brands/${encodeURIComponent(layoutId)}`, { method: "PUT", body: JSON.stringify(body) }),
  setDefaultBrand: (layoutId: string) =>
    hrMailFetch<HrBrandStyle>(`/brands/${encodeURIComponent(layoutId)}/default`, { method: "POST" }),
  assignTemplateBrand: (code: string, layoutId: string | null) =>
    hrMailFetch<{ code: string; layoutId: string | null }>(`/templates/${encodeURIComponent(code)}/brand`, {
      method: "PUT",
      body: JSON.stringify({ layoutId }),
    }),
  listAnnouncements: () =>
    hrMailFetch<
      Array<{
        broadcastId: string;
        title: string;
        recipientCount: number | null;
        status: string;
        throttlePerMinute: number;
        scheduledFor: string | null;
      }>
    >("/announcements"),
  createAnnouncement: (body: {
    title: string;
    subject: string;
    blocks?: EmailBlock[];
    audience: Record<string, unknown>;
  }) =>
    hrMailFetch<{ broadcastId: string; recipientCount: number; status: string; generatedCode: string }>(
      "/announcements",
      { method: "POST", body: JSON.stringify(body) },
    ),
  listLog: (params?: { status?: string; recipient?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.recipient) q.set("recipient", params.recipient);
    const qs = q.toString();
    return hrMailFetch<HrLogRow[]>(`/log${qs ? `?${qs}` : ""}`);
  },
};
