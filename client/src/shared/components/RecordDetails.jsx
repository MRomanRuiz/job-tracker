import { useEffect } from 'react';
import { getRecordFields } from '../../lib/recordFields';
import { LABELS } from '../lib/labels';
import RecordTimeline from './RecordTimeline';
import StatusSelect from './StatusSelect';
import sharedConstants from '../../../../shared/constants.json';

function getRecordDetailsTitle(item, kind) {
  if (kind === 'application') {
    return {
      main: item.position || LABELS.recordDetails.applicationFallback,
      secondary: item.company || '',
    };
  }

  return {
    main: item.contact || LABELS.recordDetails.contactFallback,
    secondary: item.institution || '',
  };
}

function getRecordDetailsFieldGroups(kind) {
  if (kind === 'application') {
    return [
      {
        title: LABELS.recordDetails.information,
        fields: ['type', 'country', 'city', 'durationType', 'durationMonths'],
      },
      {
        title: LABELS.recordDetails.tracking,
        fields: ['appliedAt'],
      },
      {
        title: LABELS.recordDetails.notes,
        fields: ['notes'],
      },
    ];
  }

  return [
    {
      title: LABELS.recordDetails.information,
      fields: ['email', 'institution', 'department', 'country', 'city'],
    },
    {
      title: LABELS.recordDetails.tracking,
      fields: ['contactedAt'],
    },
    {
      title: LABELS.recordDetails.notes,
      fields: ['notes'],
    },
  ];
}

function isRecordFieldVisible(field, item) {
  if (field.name === 'notes') {
    return true;
  }
  if (field.name === 'durationMonths' && item.durationType !== 'fixed') {
    return false;
  }

  const value = item[field.name];
  return value !== null && value !== undefined && value !== '';
}

function setupRecordDetailsKeyListener(item, onClose) {
  if (!item) {
    return undefined;
  }

  const handleKeyDown = event => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      onClose();
    }
  };

  globalThis.addEventListener('keydown', handleKeyDown);

  return () => globalThis.removeEventListener('keydown', handleKeyDown);
}

function RecordDetailsHeading({ item, title, kind, onStatusChange }) {
  return (
    <header className="record-details-header">
      <div className="record-details-heading">
        <div className="record-details-title-group">
          <h2 id="record-details-title">{title.main}</h2>
          {title.secondary && <span className="record-details-subtitle">{title.secondary}</span>}
        </div>

        <StatusSelect
          value={item.status}
          statuses={sharedConstants.RECORD_STATUSES[kind]}
          transitions={sharedConstants.RECORD_TRANSITIONS[kind]}
          labels={LABELS.statuses[kind]}
          onChange={status => onStatusChange(item.id, status)}
        />
      </div>
    </header>
  );
}

function RecordDetailsStaleAlert({ item, isStale, onSuspend }) {
  if (!isStale || item.status !== 'pending') {
    return null;
  }

  return (
    <div className="stale-alert record-details-alert">
      <span className="warning-icon">⚠️</span>
      <div>
        <strong>{LABELS.alerts.staleRecord}</strong>
      </div>
      <button type="button" className="suspend-button" onClick={() => onSuspend(item.id)}>
        {LABELS.alerts.suspend}
      </button>
    </div>
  );
}

function RecordDetailsField({ field, item }) {
  const rawValue = item[field.name];
  const isEmptyNotes = field.name === 'notes' && !rawValue;
  const value = field.format ? field.format(rawValue) : rawValue;

  let displayValue;

  if (field.badge) {
    displayValue = <span className={`status-badge ${rawValue}`}>{String(value)}</span>;
  } else if (isEmptyNotes) {
    displayValue = '—';
  } else {
    displayValue = String(value);
  }

  return (
    <div
      className={`record-details-field${field.multiline ? ' record-details-field-wide' : ''}`}
      key={field.name}
    >
      {field.name !== 'notes' && <span className="record-details-label">{field.label}</span>}
      <div className={`record-details-value${isEmptyNotes ? ' record-details-value-empty' : ''}`}>
        {displayValue}
      </div>
    </div>
  );
}

function RecordDetailsSection({ group, fields, item }) {
  const visibleFields = group.fields
    .map(name => fields.find(field => field.name === name))
    .filter(field => field && isRecordFieldVisible(field, item));

  return (
    <section className="record-details-section">
      <h3 className="record-details-section-title">{group.title}</h3>
      <div className="record-details-section-grid">
        {visibleFields.map(field => (
          <RecordDetailsField field={field} item={item} key={field.name} />
        ))}
      </div>
    </section>
  );
}

function RecordDetails({
  item,
  kind,
  isStale = false,
  onClose,
  onSuspend,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  useEffect(() => setupRecordDetailsKeyListener(item, onClose), [item, onClose]);

  if (!item) {
    return null;
  }

  const fields = getRecordFields(kind);
  const title = getRecordDetailsTitle(item, kind);
  const fieldGroups = getRecordDetailsFieldGroups(kind);

  const handleBackdropClick = event => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="record-details-backdrop" onMouseDown={handleBackdropClick}>
      <section
        className="record-details"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-details-title"
      >
        <RecordDetailsHeading
          item={item}
          title={title}
          kind={kind}
          onStatusChange={onStatusChange}
        />
        <RecordDetailsStaleAlert item={item} isStale={isStale} onSuspend={onSuspend} />

        <div className="record-details-content">
          {fieldGroups.map(group => (
            <RecordDetailsSection group={group} fields={fields} item={item} key={group.title} />
          ))}
        </div>

        <RecordTimeline record={item} recordType={kind} />

        <footer className="record-details-actions">
          <button type="button" className="delete-button" onClick={() => onDelete?.(item.id)}>
            {LABELS.common.delete}
          </button>

          <div className="record-details-actions-right">
            <button type="button" className="secondary-button" onClick={onClose}>
              {LABELS.common.close}
            </button>

            <button type="button" className="primary-button" onClick={() => onEdit?.(item)}>
              {LABELS.common.edit}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}

export default RecordDetails;
