import { normalizeForMatch, normalizeWhitespace } from "./normalize-text.js";

const monthByToken = {
  jan: 0,
  january: 0,
  ene: 0,
  enero: 0,
  feb: 1,
  february: 1,
  febrero: 1,
  mar: 2,
  march: 2,
  marzo: 2,
  apr: 3,
  april: 3,
  abr: 3,
  abril: 3,
  may: 4,
  mayo: 4,
  jun: 5,
  june: 5,
  junio: 5,
  jul: 6,
  july: 6,
  julio: 6,
  aug: 7,
  august: 7,
  ago: 7,
  agosto: 7,
  sep: 8,
  sept: 8,
  september: 8,
  septiembre: 8,
  oct: 9,
  october: 9,
  octubre: 9,
  nov: 10,
  november: 10,
  noviembre: 10,
  dec: 11,
  december: 11,
  dic: 11,
  diciembre: 11,
};

function dateOnly(value) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

function formatIsoDate(value) {
  return value.toISOString().slice(0, 10);
}

function buildRelativeDate(nowDate, daysAgo) {
  const value = new Date(nowDate);
  value.setUTCDate(value.getUTCDate() - daysAgo);
  return value;
}

function parseAbsoluteDate(rawValue, nowDate) {
  const normalized = normalizeForMatch(rawValue);
  const dayMonthYear = normalized.match(
    /(\d{1,2})\s+(?:de\s+)?([a-z]+)\s+(?:de\s+)?(\d{4})/
  );
  if (dayMonthYear) {
    const [, dayText, monthText, yearText] = dayMonthYear;
    const month = monthByToken[monthText];
    if (month !== undefined) {
      return new Date(Date.UTC(Number(yearText), month, Number(dayText)));
    }
  }

  const dayMonth = normalized.match(/(\d{1,2})\s+(?:de\s+)?([a-z]+)/);
  if (dayMonth) {
    const [, dayText, monthText] = dayMonth;
    const month = monthByToken[monthText];
    if (month !== undefined) {
      return new Date(Date.UTC(nowDate.getUTCFullYear(), month, Number(dayText)));
    }
  }

  return null;
}

export function normalizePublicationDate(rawValue, { now = new Date() } = {}) {
  const nowDate = typeof now === "string" ? new Date(now) : new Date(now);
  const normalized = normalizeForMatch(rawValue);
  let publicationDate = null;

  if (!normalized) {
    return {
      publicationDateIso: null,
      publicationDateLabel: "",
      ageInDays: Number.POSITIVE_INFINITY,
      isRecent: false,
      parseStatus: "missing",
    };
  }

  if (normalized.includes("hoy") || normalized.includes("today")) {
    publicationDate = buildRelativeDate(nowDate, 0);
  } else if (
    normalized.includes("ayer") ||
    normalized.includes("1 dia") ||
    normalized.includes("1 day")
  ) {
    publicationDate = buildRelativeDate(nowDate, 1);
  } else if (normalized.includes("2 dias") || normalized.includes("2 days")) {
    publicationDate = buildRelativeDate(nowDate, 2);
  } else if (normalized.includes("3 dias") || normalized.includes("3 days")) {
    publicationDate = buildRelativeDate(nowDate, 3);
  } else {
    publicationDate = parseAbsoluteDate(rawValue, nowDate);
  }

  if (!publicationDate || Number.isNaN(publicationDate.getTime())) {
    return {
      publicationDateIso: null,
      publicationDateLabel: normalizeWhitespace(rawValue),
      ageInDays: Number.POSITIVE_INFINITY,
      isRecent: false,
      parseStatus: "unknown",
    };
  }

  const ageInDays = Math.floor(
    (dateOnly(nowDate).getTime() - dateOnly(publicationDate).getTime()) / 86400000
  );

  return {
    publicationDateIso: formatIsoDate(dateOnly(publicationDate)),
    publicationDateLabel: normalizeWhitespace(rawValue),
    ageInDays,
    isRecent: ageInDays >= 0 && ageInDays <= 2,
    parseStatus: "parsed",
  };
}
