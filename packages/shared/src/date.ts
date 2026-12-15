import { format, isValid, parseISO } from 'date-fns';
import { sk } from 'date-fns/locale';

type DatePrecision = 'day' | 'month' | 'year';

type DatePoint = {
  date: string | null
  precision: DatePrecision
}

type DatePeriodLegacy = {
  precision?: DatePrecision | null
  is_range?: boolean
  start: string | null
  end: string | null
}

type FuzzyDate = {
  is_range?: boolean
  start: DatePoint | null
  end: DatePoint | null
}


const formats = {
  'day': 'd. M. yyyy',
  'month': 'LLLL yyyy',
  'year': 'yyyy',
};

const formatDateSingle = (date: Date | string | null | undefined, precision: DatePrecision) => {
  if (!date) {
    return null;
  }
  const parsed = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(parsed)) {
    return null;
  }
  return format(parsed, formats[precision], { locale: sk });
};

const formatDatePeriod = (period: FuzzyDate | null) => {
  if (!period) {
    return null;
  }
  const {
    is_range: isRange,
    start,
    end,
  } = period;

  const startFormatted = start && formatDateSingle(start.date, start.precision);
  if (!isRange) {
    return startFormatted;
  }

  const endFormatted = end && formatDateSingle(end.date, end.precision);
  if (!startFormatted && !endFormatted) {
    return null;
  }

  return `${startFormatted ?? '?'} - ${endFormatted ?? '?'}`;
};

const formatLegacyDatePeriod = (period: DatePeriodLegacy | null) => {
  if (!period) {
    return null;
  }
  const {
    precision,
    is_range: isRange,
    start,
    end,
  } = period;

  if (!precision) {
    return null;
  }

  const startFormatted = formatDateSingle(start, precision);
  if (!startFormatted) {
    return null;
  }

  if (isRange && end) {
    const endFormatted = formatDateSingle(end, precision);
    if (!endFormatted) {
      return null;
    }
    return `${startFormatted} - ${endFormatted}`;
  }

  return startFormatted;
};


export {
  type DatePrecision,
  type DatePoint,
  type FuzzyDate,
  type DatePeriodLegacy,
  formatDateSingle,
  formatDatePeriod,
  formatLegacyDatePeriod,
};
