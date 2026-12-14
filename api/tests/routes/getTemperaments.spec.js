/* eslint-disable import/no-extraneous-dependencies */
const path = require('path');
const { expect } = require('chai');
const request = require('supertest');

const srcDir = path.join(__dirname, '..', '..', 'src') + path.sep;
const srcModules = () => Object.keys(require.cache).filter((file) => file.startsWith(srcDir));
const stub = (file, exports) => {
  const id = require.resolve(file);
  require.cache[id] = { id, filename: id, loaded: true, exports };
};

const temperamentCount = 200;
const allTemperaments = Array.from({ length: temperamentCount }, (_, i) => `Temperament ${i + 1}`);
// Each breed shares half of its temperaments with the next one, so every name arrives twice.
const apiDogs = [
  ...Array.from({ length: temperamentCount / 4 }, (_, i) => ({
    id: String(i + 1),
    name: `Breed ${i + 1}`,
    temperament: Array.from(
      { length: 8 },
      (_, j) => allTemperaments[(i * 4 + j) % temperamentCount],
    ).join(', '),
  })),
  { id: '999', name: 'Mystery' },
];

// Runs only against a disposable database: it drops and recreates every table.
const { TEST_DB_URL } = process.env;

describe('GET /temperaments', () => {
  const savedModules = {};
  const previousDbUrl = process.env.DB_URL;
  let app;
  let conn;
  let Temperament;

  before(async function () {
    if (!TEST_DB_URL) {
      this.skip();
    }
    this.timeout(20000);
    process.env.DB_URL = TEST_DB_URL;
    srcModules().forEach((file) => {
      savedModules[file] = require.cache[file];
      delete require.cache[file];
    });
    stub('../../src/helpers/API/dogsAPIHelper', {
      getDogsAPI: async () => ({ data: apiDogs }),
    });
    app = require('../../src/app.js');
    ({ conn, Temperament } = require('../../src/db.js'));
    await conn.sync({ force: true });
  });

  beforeEach(() => Temperament.truncate({ cascade: true, restartIdentity: true }));

  after(async () => {
    if (!app) {
      return;
    }
    await conn.close();
    srcModules().forEach((file) => delete require.cache[file]);
    Object.assign(require.cache, savedModules);
    if (previousDbUrl === undefined) {
      delete process.env.DB_URL;
    } else {
      process.env.DB_URL = previousDbUrl;
    }
  });

  it('responds 200 with every temperament once over an empty database', async () => {
    const response = await request(app).get('/temperaments');

    expect(response.status).to.equal(200);
    expect(response.body).to.have.members(allTemperaments);
  });

  it('does not duplicate rows when it is called again', async () => {
    await request(app).get('/temperaments');
    const response = await request(app).get('/temperaments');

    expect(response.status).to.equal(200);
    expect(response.body).to.have.members(allTemperaments);
    expect(await Temperament.count()).to.equal(temperamentCount);
  });

  // One findOrCreate (and its transaction) per temperament exhausts the 5-connection pool.
  it('stores the temperaments without one query per temperament', async () => {
    let queries = 0;
    conn.addHook('beforeQuery', 'countQueries', () => {
      queries += 1;
    });
    let response;
    try {
      response = await request(app).get('/temperaments');
    } finally {
      conn.removeHook('beforeQuery', 'countQueries');
    }

    expect(response.status).to.equal(200);
    expect(queries).to.be.at.most(3);
  });

  it('responds 500 when the database fails and keeps serving requests', async () => {
    // Mocha traps unhandled rejections; outside the test runner Node exits on the first one.
    const unhandledRejections = [];
    const recordUnhandled = (reason) => unhandledRejections.push(reason);
    process.on('unhandledRejection', recordUnhandled);
    conn.addHook('beforeQuery', 'failQueries', () => {
      throw new Error('database unavailable');
    });
    let failed;
    let recovered;
    try {
      failed = await request(app).get('/temperaments');
      conn.removeHook('beforeQuery', 'failQueries');
      recovered = await request(app).get('/temperaments');
    } finally {
      conn.removeHook('beforeQuery', 'failQueries');
      process.removeListener('unhandledRejection', recordUnhandled);
    }

    expect(failed.status).to.equal(500);
    expect(unhandledRejections).to.be.empty;
    expect(recovered.status).to.equal(200);
    expect(recovered.body).to.have.members(allTemperaments);
  });
});
