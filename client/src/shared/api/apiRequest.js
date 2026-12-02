import sharedConstants from '../../../../shared/constants.json';
import { LABELS } from '../lib/labels';

const API_URL = '/api';
const { HTTP_STATUS } = sharedConstants;
const pendingRequests = new Map();

export class ApiError extends Error {
  constructor({ message, description, details = [], status }) {
    super(message);

    this.name = 'internal_error';
    this.description = description;
    this.details = details;
    this.status = status;
  }
}

const performApiRequest = async (path, { method = 'GET', body } = {}) => {
  const options = { method };

  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${path}`, options);

  const data =
    response.status === HTTP_STATUS.NO_CONTENT ? true : await response.json().catch(() => null);

  if (!response.ok) {
    const detailMessages = Array.isArray(data?.details)
      ? data.details
          .filter(detail => typeof detail?.message === 'string' && detail.message)
          .map(detail => (detail.field ? `${detail.field}: ${detail.message}` : detail.message))
      : [];

    const fallbackMessage =
      response.status === HTTP_STATUS.BAD_GATEWAY
        ? LABELS.common.badGatewayError
        : LABELS.common.httpError.replace('{status}', response.status);

    const message =
      [detailMessages.join('; '), data?.message, data?.error, data?.description].find(Boolean) ||
      fallbackMessage;

    throw new ApiError({
      message,
      description: data?.description,
      details: Array.isArray(data?.details) ? data.details : [],
      status: response.status,
    });
  }

  return data;
};

export const apiRequest = (path, options = {}) => {
  const { deduplicate = false, ...requestOptions } = options;
  const method = requestOptions.method ?? 'GET';

  if (!deduplicate || path !== '/alerts' || method !== 'GET') {
    return performApiRequest(path, requestOptions);
  }

  const requestKey = `${method} ${path}`;
  const pendingRequest = pendingRequests.get(requestKey);

  if (pendingRequest) {
    return pendingRequest;
  }

  const request = performApiRequest(path, requestOptions);
  pendingRequests.set(requestKey, request);
  request.then(
    () => pendingRequests.delete(requestKey),
    () => pendingRequests.delete(requestKey),
  );

  return request;
};
