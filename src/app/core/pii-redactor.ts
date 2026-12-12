export interface PiiRedactionResult {
  redacted: string;
  maskedCount: number;
  categories: string[];
}

const RUT_PATTERN = /\b\d{1,2}(?:\.?\d{3}){2}-[\dkK]\b/g;
const PHONE_PATTERN = /(?:\+?56[\s-]?)?(?:9[\s-]?\d{4}[\s-]?\d{4}|\b2[\s-]?\d{4}[\s-]?\d{4})\b/g;
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const ADDRESS_PATTERN =
  /\b(?:Av\.?|Avenida|Calle|Pasaje|Pje\.?)\s+[A-Za-zÁÉÍÓÚÑáéíóúñ]+(?:\s+[A-Za-zÁÉÍÓÚÑáéíóúñ]+){0,3}\s+\d{1,5}\b/gi;

/**
 * Redacts Chilean PII (RUT, phone numbers, emails, and street addresses)
 * before writing messages or telemetry into municipal audit logs.
 */
export function redactPii(input: string): PiiRedactionResult {
  let redacted = input;
  let maskedCount = 0;
  const categories = new Set<string>();

  const apply = (pattern: RegExp, token: string, category: string): void => {
    redacted = redacted.replace(pattern, () => {
      maskedCount += 1;
      categories.add(category);
      return token;
    });
  };

  apply(RUT_PATTERN, '[RUT-REDACTED]', 'RUT');
  apply(EMAIL_PATTERN, '[EMAIL-REDACTED]', 'Email');
  apply(PHONE_PATTERN, '[PHONE-REDACTED]', 'Phone');
  apply(ADDRESS_PATTERN, '[ADDRESS-REDACTED]', 'Address');

  return {
    redacted,
    maskedCount,
    categories: Array.from(categories),
  };
}
