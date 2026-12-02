const path = require('node:path');

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

require('dotenv').config({
  path: path.join(__dirname, '..', '..', '.env.test'),
  override: false,
});

const STORAGE_TYPE = (
  process.env.TEST_STORAGE_TYPE ||
  process.env.STORAGE_TYPE ||
  'json'
).toLowerCase();

if (STORAGE_TYPE === 'mongodb') {
  const { MongoClient } = require('mongodb');
  const databasePath = require.resolve('../../src/db');
  const mongoStoragePath = require.resolve('../../src/storage/mongodb');

  const originalURI = process.env.MONGODB_URI;
  const originalDatabaseName = process.env.MONGODB_DB;

  async function withDatabaseMocks(mocks, test) {
    const originalMethods = {
      connect: MongoClient.prototype.connect,
      db: MongoClient.prototype.db,
      close: MongoClient.prototype.close,
    };
    const originalInfo = console.info;

    MongoClient.prototype.connect = mocks.connect;
    MongoClient.prototype.db = mocks.db;
    MongoClient.prototype.close = mocks.close;
    console.info = () => {};

    try {
      delete require.cache[databasePath];

      const database = require('../../src/db');

      await test(database);
    } finally {
      MongoClient.prototype.connect = originalMethods.connect;
      MongoClient.prototype.db = originalMethods.db;
      MongoClient.prototype.close = originalMethods.close;
      console.info = originalInfo;

      delete require.cache[databasePath];
    }
  }

  describe('database connection state', () => {
    it('requires a URI and database name before loading the database module', () => {
      try {
        delete require.cache[databasePath];
        delete process.env.MONGODB_URI;
        process.env.MONGODB_DB = 'job_tracker_test';

        assert.throws(
          () => require('../../src/db'),
          /MONGODB_URI environment variable is required/,
        );

        delete require.cache[databasePath];
        process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017';
        delete process.env.MONGODB_DB;

        assert.throws(() => require('../../src/db'), /MONGODB_DB environment variable is required/);
      } finally {
        if (originalURI === undefined) {
          delete process.env.MONGODB_URI;
        } else {
          process.env.MONGODB_URI = originalURI;
        }

        if (originalDatabaseName === undefined) {
          delete process.env.MONGODB_DB;
        } else {
          process.env.MONGODB_DB = originalDatabaseName;
        }

        delete require.cache[databasePath];
      }
    });

    it('shares a single connection between simultaneous calls', async () => {
      let connectCount = 0;
      let resolveConnection;

      const expectedDB = { databaseName: process.env.MONGODB_DB };

      await withDatabaseMocks(
        {
          connect() {
            connectCount += 1;

            return new Promise(resolve => {
              resolveConnection = () => resolve(this);
            });
          },
          db: () => expectedDB,
          async close() {},
        },
        async database => {
          const firstConnection = database.connectDB();
          const secondConnection = database.connectDB();

          assert.equal(connectCount, 1);

          resolveConnection();

          const [firstDB, secondDB] = await Promise.all([firstConnection, secondConnection]);

          assert.equal(firstDB, expectedDB);
          assert.equal(secondDB, expectedDB);
          assert.equal(database.getDB(), expectedDB);
          assert.equal(connectCount, 1);
        },
      );
    });

    it('allows retrying the connection after a failure', async () => {
      let connectCount = 0;

      const expectedDB = { databaseName: process.env.MONGODB_DB };

      await withDatabaseMocks(
        {
          async connect() {
            connectCount += 1;

            if (connectCount === 1) {
              throw new Error('Connection failed');
            }

            return this;
          },
          db: () => expectedDB,
          async close() {},
        },
        async database => {
          await assert.rejects(database.connectDB(), { message: 'Connection failed' });

          assert.throws(() => database.getDB(), { message: 'MongoDB is not connected' });

          assert.equal(await database.connectDB(), expectedDB);
          assert.equal(connectCount, 2);
        },
      );
    });

    it('waits for a pending connection before closing and allows reconnecting', async () => {
      let connectCount = 0;
      let closeCount = 0;
      let resolveConnection;

      const expectedDB = { databaseName: process.env.MONGODB_DB };

      await withDatabaseMocks(
        {
          connect() {
            connectCount += 1;

            if (connectCount === 1) {
              return new Promise(resolve => {
                resolveConnection = () => resolve(this);
              });
            }

            return Promise.resolve(this);
          },
          db: () => expectedDB,
          async close() {
            closeCount += 1;
          },
        },
        async database => {
          const connection = database.connectDB();
          const closing = database.closeDB();

          assert.equal(connectCount, 1);
          assert.equal(closeCount, 0);

          resolveConnection();

          assert.equal(await connection, expectedDB);

          await closing;

          assert.equal(closeCount, 1);

          assert.throws(() => database.getDB(), { message: 'MongoDB is not connected' });

          assert.equal(await database.connectDB(), expectedDB);
          assert.equal(connectCount, 2);
          assert.equal(database.getDB(), expectedDB);
        },
      );
    });

    it('closes idempotently when there is no connection', async () => {
      let closeCount = 0;

      await withDatabaseMocks(
        {
          async connect() {
            return this;
          },
          db: () => ({}),
          async close() {
            closeCount += 1;
          },
        },
        async database => {
          await database.closeDB();
          await database.closeDB();

          assert.equal(closeCount, 0);

          await database.connectDB();

          await database.closeDB();
          await database.closeDB();

          assert.equal(closeCount, 1);

          assert.throws(() => database.getDB(), { message: 'MongoDB is not connected' });
        },
      );
    });
  });

  describe('MongoDB storage', () => {
    it('handles MongoDB update no-ops, invalid revisions, and exhausted retries', async () => {
      delete require.cache[databasePath];
      const database = require('../../src/db');
      const originalGetDB = database.getDB;

      let findOneFilter;
      let current;
      let replaceCalls;
      let replacementResult;

      const collection = {
        async findOne(filter) {
          findOneFilter = filter;
          return current;
        },
        async replaceOne(_filter, replacement) {
          replaceCalls += 1;
          replacementResult = replacement;
          return { matchedCount: 0 };
        },
      };

      let insertedRecord;

      const cursor = {
        sort() {
          return this;
        },
        project() {
          return this;
        },
        limit() {
          return this;
        },
        async next() {
          return null;
        },
      };

      const recordCollection = {
        ...collection,
        find: () => cursor,
        async insertOne(record) {
          insertedRecord = record;
        },
      };

      const counterCollection = {
        async updateOne() {},
        async findOneAndUpdate() {
          return { seq: 1 };
        },
      };

      const fakeDB = {
        collection(name) {
          return name === '_counters' ? counterCollection : recordCollection;
        },
      };

      database.getDB = () => fakeDB;

      delete require.cache[mongoStoragePath];

      const { createMongoStorage } = require('../../src/storage/mongodb');
      const storage = createMongoStorage();

      try {
        current = {
          _id: 'record',
          id: 1,
          notes: '',
          _storageRevision: 0,
        };
        replaceCalls = 0;

        const unchanged = await storage.update('applications', 1, { notes: '' });

        assert.equal(unchanged._id, undefined);
        assert.equal(unchanged._storageRevision, undefined);
        assert.equal(replaceCalls, 0);

        current = {
          _id: 'record',
          id: 1,
          notes: '',
        };
        replaceCalls = 0;

        await assert.rejects(
          storage.update('applications', 1, { notes: '' }),
          /Revisión interna no válida para applications con id 1/,
        );

        assert.equal(replaceCalls, 0);

        current = null;

        assert.equal(await storage.update('applications', 1, { notes: 'Missing' }), null);

        const created = await storage.create('contacts', { contact: 'Eva' });

        assert.equal(created.id, 1);
        assert.equal(created._storageRevision, undefined);
        assert.equal(insertedRecord._storageRevision, 0);

        current = {
          _id: 'record',
          id: 1,
          notes: '',
          _storageRevision: -1,
        };

        await assert.rejects(
          storage.update('applications', 1, { notes: 'Changed' }),
          /Revisión interna no válida para applications con id 1/,
        );

        current = {
          _id: 'record',
          id: 1,
          notes: '',
        };

        await assert.rejects(
          storage.update('applications', 1, { notes: 'Changed' }),
          /Revisión interna no válida para applications con id 1/,
        );

        current = {
          _id: 'record',
          id: 1,
          notes: '',
          _storageRevision: 0,
        };
        replaceCalls = 0;

        await assert.rejects(
          storage.update('applications', 1, { notes: 'Changed' }),
          /Could not update applications with id 1 due to concurrent changes/,
        );

        assert.equal(replaceCalls, 5);
        assert.equal(replacementResult._storageRevision, 1);

        current = {
          _id: 'record',
          id: 1,
          status: 'pending',
          appliedAt: '2026-01-01T00:00:00.000Z',
          notes: '',
          history: [],
          _storageRevision: 0,
        };

        await storage.updateIfAlertable(
          'applications',
          1,
          'appliedAt',
          current.appliedAt,
          [],
          ['pending'],
          { notes: '' },
        );

        assert.deepEqual(findOneFilter.history, []);
        assert.equal(findOneFilter.$or, undefined);
      } finally {
        database.getDB = originalGetDB;

        delete require.cache[mongoStoragePath];
        delete require.cache[databasePath];
      }
    });
  });
}
