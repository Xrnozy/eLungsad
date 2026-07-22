const PII_KEYS = [
  "name",
  "first_name",
  "last_name",
  "email",
  "phone",
  "mobile",
  "contact",
  "address",
  "home_address",
  "complainant",
];

export function stripComplainantPii<T extends Record<string, unknown>>(
  report: T,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(report)) {
    if (PII_KEYS.some((pii) => key.toLowerCase().includes(pii))) {
      continue;
    }
    if (value && typeof value === "object" && !Array.isArray(value)) {
      sanitized[key] = stripComplainantPii(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export function sanitizeEreportListItem(item: {
  id: string;
  attributes: {
    case_number: string;
    subject: string;
    status: string;
    formatted_status: string;
  };
}) {
  return {
    caseNumber: item.attributes.case_number,
    subject: item.attributes.subject,
    status: item.attributes.status,
    formattedStatus: item.attributes.formatted_status,
    piiStripped: true,
  };
}

export function sanitizeEreportDetail(detail: {
  data: {
    id: string;
    case_number: string;
    subject: string;
    message: string;
    status: string;
    formatted_status: string;
  };
}) {
  return stripComplainantPii({
    caseNumber: detail.data.case_number,
    subject: detail.data.subject,
    message: detail.data.message,
    status: detail.data.status,
    formattedStatus: detail.data.formatted_status,
    piiStripped: true,
  });
}
