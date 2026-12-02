import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/apiRequest';
import { LABELS } from '../lib/labels';
import { replaceById } from '../lib/utils';
import sharedConstants from '../../../../shared/constants.json';
const { TRACKED_FIELDS } = sharedConstants;

export default function useCollection(name) {
  const [items, setItems] = useState([]);
  const [staleItems, setStaleItems] = useState([]);
  const [error, setError] = useState('');
  const latestStaleRequest = useRef(0);

  const reportError = useCallback(
    requestError => {
      setError(
        typeof requestError?.message === 'string' && requestError.message
          ? requestError.message
          : LABELS.common.requestError,
      );
    },
    [setError],
  );

  const request = useCallback(
    async (path = '', options = {}) => {
      const url = `/${name}${path}`;

      return apiRequest(url, options);
    },
    [name],
  );

  // Ignores responses from older requests so the alert never goes back in time.
  const loadStale = useCallback(async () => {
    latestStaleRequest.current += 1;
    const requestId = latestStaleRequest.current;
    const data = await request('/old');

    if (data && requestId === latestStaleRequest.current) {
      setStaleItems(data[name]);
    }
  }, [name, request]);

  useEffect(() => {
    void request()
      .then(data => {
        if (data) {
          setItems(data[name]);
          setError('');
        }
      })
      .catch(reportError);

    void loadStale().catch(reportError);
  }, [name, request, loadStale, reportError]);

  const replace = async (path, body, { throwErrors = false } = {}) => {
    let updated;

    try {
      updated = await request(path, { method: 'PATCH', body });
    } catch (requestError) {
      reportError(requestError);

      if (throwErrors) {
        throw requestError;
      }

      return false;
    }

    if (!updated) {
      return false;
    }

    setError('');
    setItems(current => replaceById(current, updated));

    return updated;
  };

  const create = async values => {
    let created;

    try {
      created = await request('', { method: 'POST', body: values });
    } catch (requestError) {
      reportError(requestError);
      return false;
    }

    if (!created) {
      return false;
    }

    setError('');
    setItems(current => [...current, created]);
    void loadStale().catch(reportError);

    return true;
  };

  const update = async (id, changes) => {
    const updated = await replace(`/${id}`, changes, { throwErrors: true });

    const affectsStale = Object.keys(changes).some(field => TRACKED_FIELDS.includes(field));

    if (updated && affectsStale) {
      void loadStale().catch(reportError);
    }

    return updated;
  };

  const suspend = async id => {
    if (await replace(`/${id}/suspend`)) {
      void loadStale().catch(reportError);
    }
  };

  const remove = async id => {
    let deleted;

    try {
      deleted = await request(`/${id}`, { method: 'DELETE' });
    } catch (requestError) {
      reportError(requestError);
      return false;
    }

    if (!deleted) {
      return false;
    }

    setError('');
    setItems(current => current.filter(item => item.id !== Number(id)));
    void loadStale().catch(reportError);

    return true;
  };

  const clearError = () => setError('');

  return { items, staleItems, error, clearError, create, update, suspend, remove };
}
