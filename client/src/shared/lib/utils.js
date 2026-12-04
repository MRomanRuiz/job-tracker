import { ALL_STATUSES } from './constants.js';
import { LABELS } from './labels.js';

export const isRejected = item =>
  item.status === 'rejected' || item.status === 'suspended' || item.status === 'declined';
export const isPending = item => item.status === 'pending' || item.status === 'follow_up';
export const isInInterviews = item => item.status === 'interview' || item.status === 'offer';

export const getCityOrCountry = record => {
  const city = typeof record.city === 'string' ? record.city.trim() : '';

  return city || record.country;
};

export const matchesStatus = (item, statusFilter) => {
  if (statusFilter === ALL_STATUSES) {
    return true;
  }

  if (statusFilter === 'pending') {
    return isPending(item);
  }

  if (statusFilter === 'rejected') {
    return isRejected(item);
  }

  if (statusFilter === 'interview') {
    return isInInterviews(item);
  }

  return item.status === statusFilter;
};

export const matchesText = (values, searchText) => {
  const query = typeof searchText === 'string' ? searchText.trim().toLowerCase() : '';

  if (!query) {
    return true;
  }

  return values.some(value => typeof value === 'string' && value.toLowerCase().includes(query));
};

export const sortByDateDesc = (items, dateField) =>
  [...items].sort((a, b) => new Date(b[dateField]) - new Date(a[dateField]));

export const formatDate = value => {
  if (typeof value !== 'string' || !value) {
    return LABELS.common.unknownDate;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return LABELS.common.unknownDate;
  }

  return value.slice(0, 10);
};

export const formatDateTime = value => {
  if (typeof value !== 'string' || !value) {
    return LABELS.common.unknownDate;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return LABELS.common.unknownDate;
  }

  return new Intl.DateTimeFormat(LABELS.locale, {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
};

export const replaceById = (items, updatedItem) =>
  items.map(item => (item.id === updatedItem.id ? updatedItem : item));

export const countByStatus = (items, status) =>
  items.filter(item => matchesStatus(item, status)).length;
