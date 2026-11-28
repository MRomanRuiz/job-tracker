const { RECORD_STATUSES } = require('../../../shared/constants.json');

const dateTime = {
  type: 'string',
  format: 'date-time',
  pattern: String.raw`^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$`,
  description: 'ISO 8601 UTC timestamp with milliseconds.',
  example: '2026-01-15T10:30:00.000Z',
};

const errorResponse = {
  description: 'Error response',
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/Error' },
    },
  },
};

const APPLICATION_LABEL = '#/components/schemas/Application';
const CONTACT_LABEL = '#/components/schemas/Contact';

const jsonResponse = (description, schema) => ({
  description,
  content: {
    'application/json': { schema },
  },
});

const recordId = {
  name: 'id',
  in: 'path',
  required: true,
  description: 'Numeric record ID represented as a string.',
  schema: {
    type: 'string',
    example: '1',
  },
};

const applicationProperties = {
  company: {
    type: 'string',
    example: 'OpenAI',
  },
  position: {
    type: 'string',
    example: 'Software Engineer',
  },
  city: {
    type: 'string',
    example: 'London',
  },
  country: {
    type: 'string',
    example: 'United Kingdom',
  },
  type: {
    type: 'string',
    enum: ['industry', 'research'],
    example: 'industry',
  },
  notes: {
    type: 'string',
    example: 'Follow up next week',
  },
  appliedAt: dateTime,
  durationType: {
    type: 'string',
    enum: ['', 'fixed', 'indefinite'],
    default: '',
    description: 'Employment duration type. An empty string represents an unspecified duration.',
    example: 'fixed',
  },
  durationMonths: {
    type: ['integer', 'null'],
    minimum: 1,
    default: null,
    description:
      'Must be a positive integer for fixed duration. Must be null for indefinite or unspecified duration.',
    example: 12,
  },
  status: {
    type: 'string',
    enum: RECORD_STATUSES.application,
    default: 'pending',
    example: 'pending',
  },
};

const contactProperties = {
  contact: {
    type: 'string',
    example: 'Jane Smith',
  },
  email: {
    type: 'string',
    example: 'jane@example.com',
  },
  institution: {
    type: 'string',
    example: 'Example University',
  },
  department: {
    type: 'string',
    example: 'Computer Science',
  },
  city: {
    type: 'string',
    example: 'Madrid',
  },
  country: {
    type: 'string',
    example: 'Spain',
  },
  notes: {
    type: 'string',
    example: 'Met at a conference',
  },
  contactedAt: dateTime,
  status: {
    type: 'string',
    enum: RECORD_STATUSES.contact,
    default: 'pending',
    example: 'pending',
  },
};

const applicationInput = {
  type: 'object',
  additionalProperties: false,
  required: ['company', 'position', 'type', 'country', 'appliedAt'],
  properties: applicationProperties,
  allOf: [
    {
      if: {
        properties: {
          durationType: { const: 'fixed' },
        },
        required: ['durationType'],
      },
      then: {
        required: ['durationMonths'],
        properties: {
          durationMonths: {
            type: 'integer',
            minimum: 1,
          },
        },
      },
      else: {
        properties: {
          durationMonths: {
            type: 'null',
          },
        },
      },
    },
  ],
};

const applicationPatch = {
  type: 'object',
  minProperties: 1,
  additionalProperties: false,
  description:
    'Only supplied fields are updated. Duration fields are validated against the resulting application, including existing values.',
  properties: applicationProperties,
};

const contactInput = {
  type: 'object',
  additionalProperties: false,
  required: ['contact', 'email', 'institution', 'country', 'contactedAt'],
  properties: contactProperties,
};

const contactPatch = {
  type: 'object',
  minProperties: 1,
  additionalProperties: false,
  description: 'Only supplied fields are updated.',
  properties: contactProperties,
};

const historyEvent = {
  type: 'object',
  required: ['oldValue', 'newValue', 'field', 'changedAt'],
  properties: {
    oldValue: {
      type: ['string', 'null'],
    },
    newValue: {
      type: 'string',
    },
    field: {
      type: 'string',
      enum: ['status'],
    },
    changedAt: dateTime,
  },
  additionalProperties: false,
};

const application = {
  type: 'object',
  required: [
    'id',
    'company',
    'position',
    'city',
    'country',
    'type',
    'notes',
    'appliedAt',
    'durationType',
    'durationMonths',
    'status',
    'updatedAt',
    'history',
  ],
  properties: {
    id: {
      type: 'integer',
      example: 1,
    },
    ...applicationProperties,
    status: {
      type: 'string',
      enum: [...RECORD_STATUSES.application, RECORD_STATUSES.suspended],
      example: 'pending',
    },
    updatedAt: dateTime,
    history: {
      type: 'array',
      items: historyEvent,
    },
  },
  additionalProperties: false,
};

const contact = {
  type: 'object',
  required: [
    'id',
    'contact',
    'email',
    'institution',
    'department',
    'city',
    'country',
    'notes',
    'contactedAt',
    'status',
    'updatedAt',
    'history',
  ],
  properties: {
    id: {
      type: 'integer',
      example: 1,
    },
    ...contactProperties,
    status: {
      type: 'string',
      enum: [...RECORD_STATUSES.contact, RECORD_STATUSES.suspended],
      example: 'pending',
    },
    updatedAt: dateTime,
    history: {
      type: 'array',
      items: historyEvent,
    },
  },
  additionalProperties: false,
};

const applicationList = {
  type: 'object',
  required: ['applications'],
  properties: {
    applications: {
      type: 'array',
      items: { $ref: APPLICATION_LABEL },
    },
  },
  additionalProperties: false,
};

const contactList = {
  type: 'object',
  required: ['contacts'],
  properties: {
    contacts: {
      type: 'array',
      items: { $ref: CONTACT_LABEL },
    },
  },
  additionalProperties: false,
};

const applicationPath = '/api/applications';
const contactPath = '/api/contacts';

const spec = {
  openapi: '3.1.0',

  info: {
    title: 'Job Tracker API',
    version: '2.0.3',
    description: 'REST API for managing job applications and professional contacts.',
  },

  servers: [
    {
      url: 'http://localhost:3001',
      description: 'Local development server',
    },
  ],

  tags: [
    {
      name: 'Applications',
      description: 'Job application management',
    },
    {
      name: 'Contacts',
      description: 'Professional contact management',
    },
  ],

  paths: {
    [applicationPath]: {
      get: {
        tags: ['Applications'],
        summary: 'List applications',
        operationId: 'listApplications',
        responses: {
          200: jsonResponse('Applications retrieved', {
            $ref: '#/components/schemas/ApplicationList',
          }),
          403: errorResponse,
          500: errorResponse,
        },
      },

      post: {
        tags: ['Applications'],
        summary: 'Create application',
        operationId: 'createApplication',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ApplicationInput',
              },
            },
          },
        },
        responses: {
          201: jsonResponse('Application created', {
            $ref: APPLICATION_LABEL,
          }),
          400: errorResponse,
          403: errorResponse,
          413: errorResponse,
          500: errorResponse,
        },
      },
    },

    [`${applicationPath}/old`]: {
      get: {
        tags: ['Applications'],
        summary: 'List old applications',
        description:
          'Returns pending or interview applications whose latest valid history event, ' +
          'regardless of field, is more than 30 UTC calendar days old. ' +
          'When no valid history event exists, the application date is used.',
        operationId: 'listOldApplications',
        responses: {
          200: jsonResponse('Old applications retrieved', {
            $ref: '#/components/schemas/ApplicationList',
          }),
          403: errorResponse,
          500: errorResponse,
        },
      },
    },

    [`${applicationPath}/{id}`]: {
      patch: {
        tags: ['Applications'],
        summary: 'Update application',
        operationId: 'updateApplication',
        parameters: [recordId],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ApplicationPatch',
              },
            },
          },
        },
        responses: {
          200: jsonResponse('Application updated', {
            $ref: APPLICATION_LABEL,
          }),
          400: errorResponse,
          403: errorResponse,
          404: errorResponse,
          409: errorResponse,
          413: errorResponse,
          500: errorResponse,
        },
      },

      delete: {
        tags: ['Applications'],
        summary: 'Delete application',
        operationId: 'deleteApplication',
        parameters: [recordId],
        responses: {
          204: {
            description: 'Application deleted',
          },
          403: errorResponse,
          404: errorResponse,
          500: errorResponse,
        },
      },
    },

    [`${applicationPath}/{id}/suspend`]: {
      patch: {
        tags: ['Applications'],
        summary: 'Suspend stale application',
        description:
          'Suspends an eligible pending or interview application when its latest valid ' +
          'activity is more than 30 UTC calendar days old. Returns 400 if the application ' +
          'is not eligible or is not old enough, and 409 if it changes before suspension is completed.',
        operationId: 'suspendApplication',
        parameters: [recordId],
        responses: {
          200: jsonResponse('Application suspended', {
            $ref: APPLICATION_LABEL,
          }),
          400: errorResponse,
          403: errorResponse,
          404: errorResponse,
          409: errorResponse,
          500: errorResponse,
        },
      },
    },

    [contactPath]: {
      get: {
        tags: ['Contacts'],
        summary: 'List contacts',
        operationId: 'listContacts',
        responses: {
          200: jsonResponse('Contacts retrieved', {
            $ref: '#/components/schemas/ContactList',
          }),
          403: errorResponse,
          500: errorResponse,
        },
      },

      post: {
        tags: ['Contacts'],
        summary: 'Create contact',
        operationId: 'createContact',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ContactInput',
              },
            },
          },
        },
        responses: {
          201: jsonResponse('Contact created', {
            $ref: CONTACT_LABEL,
          }),
          400: errorResponse,
          403: errorResponse,
          413: errorResponse,
          500: errorResponse,
        },
      },
    },

    [`${contactPath}/old`]: {
      get: {
        tags: ['Contacts'],
        summary: 'List old contacts',
        description:
          'Returns pending or in-conversation contacts whose latest valid history event, ' +
          'regardless of field, is more than 30 UTC calendar days old. ' +
          'When no valid history event exists, the contact date is used.',
        operationId: 'listOldContacts',
        responses: {
          200: jsonResponse('Old contacts retrieved', {
            $ref: '#/components/schemas/ContactList',
          }),
          403: errorResponse,
          500: errorResponse,
        },
      },
    },

    [`${contactPath}/{id}`]: {
      patch: {
        tags: ['Contacts'],
        summary: 'Update contact',
        operationId: 'updateContact',
        parameters: [recordId],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ContactPatch',
              },
            },
          },
        },
        responses: {
          200: jsonResponse('Contact updated', {
            $ref: CONTACT_LABEL,
          }),
          400: errorResponse,
          403: errorResponse,
          404: errorResponse,
          409: errorResponse,
          413: errorResponse,
          500: errorResponse,
        },
      },

      delete: {
        tags: ['Contacts'],
        summary: 'Delete contact',
        operationId: 'deleteContact',
        parameters: [recordId],
        responses: {
          204: {
            description: 'Contact deleted',
          },
          403: errorResponse,
          404: errorResponse,
          500: errorResponse,
        },
      },
    },

    [`${contactPath}/{id}/suspend`]: {
      patch: {
        tags: ['Contacts'],
        summary: 'Suspend stale contact',
        description:
          'Suspends an eligible pending or in-conversation contact when its latest valid activity ' +
          'is more than 30 UTC calendar days old. Returns 400 if the contact is not eligible or ' +
          'is not old enough, and 409 if it changes before suspension is completed.',
        operationId: 'suspendContact',
        parameters: [recordId],
        responses: {
          200: jsonResponse('Contact suspended', {
            $ref: CONTACT_LABEL,
          }),
          400: errorResponse,
          403: errorResponse,
          404: errorResponse,
          409: errorResponse,
          500: errorResponse,
        },
      },
    },
  },

  components: {
    schemas: {
      Application: application,
      Contact: contact,
      ApplicationInput: applicationInput,
      ApplicationPatch: applicationPatch,
      ContactInput: contactInput,
      ContactPatch: contactPatch,
      ApplicationList: applicationList,
      ContactList: contactList,

      Error: {
        type: 'object',
        required: ['message'],
        properties: {
          message: {
            type: 'string',
            example: 'Invalid application data',
          },
          description: {
            type: 'string',
            example: 'One or more fields contain invalid values.',
          },
          details: {
            type: 'array',
            items: {
              type: 'object',
              required: ['field', 'code', 'message'],
              properties: {
                field: {
                  type: 'string',
                  example: 'company',
                },
                code: {
                  type: 'string',
                  enum: [
                    'REQUIRED_FIELD',
                    'INVALID_TYPE',
                    'INVALID_FORMAT',
                    'INVALID_VALUE',
                    'FIELD_NOT_ALLOWED',
                  ],
                  example: 'REQUIRED_FIELD',
                },
                message: {
                  type: 'string',
                  example: 'Company is required',
                },
              },
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
    },
  },
};

module.exports = spec;
