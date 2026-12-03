const { TRACKED_FIELDS } = require('../../../shared/constants.json');

const createHistoryEvents = (current, changes, changedAt) => {
  return TRACKED_FIELDS.flatMap(field => {
    if (!Object.hasOwn(changes, field)) {
      return [];
    }

    if (field === 'messages') {
      const currentMessages = current.messages ?? [];
      const nextMessages = changes.messages ?? [];

      const currentIds = new Set(currentMessages.map(message => message.id));

      return nextMessages
        .filter(message => !currentIds.has(message.id))
        .map(message => ({
          newValue: message.id,
          field,
          changedAt,
        }));
    }

    if (changes[field] === current[field]) {
      return [];
    }

    return [
      {
        oldValue: current[field] ?? null,
        newValue: changes[field],
        field,
        changedAt,
      },
    ];
  });
};

const prepareRecordUpdate = (current, changes, now = new Date()) => {
  const effectiveChanges = Object.fromEntries(
    Object.entries(changes).filter(([field, value]) => value !== current[field]),
  );

  if (Object.keys(effectiveChanges).length === 0) {
    return current;
  }

  const changedAt = now.toISOString();
  const historyEvents = createHistoryEvents(current, effectiveChanges, changedAt);

  return {
    ...current,
    ...effectiveChanges,
    updatedAt: changedAt,
    history: [...(current.history ?? []), ...historyEvents],
  };
};

module.exports = {
  TRACKED_FIELDS,
  createHistoryEvents,
  prepareRecordUpdate,
};
