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

const apiDogWithNumberId = { id: 1, name: 'Affenpinscher' };
const apiDogWithStringId = { id: '1', name: 'Affenpinscher' };
const storedDog = { id: '3f2b8c1e-7a4d-4e9b-9c1a-5d6e7f8a9b0c', name: 'Firulais' };
const uuidSyntax = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe('GET /dogs/:id', () => {
  const savedModules = {};
  const previousDbUrl = process.env.DB_URL;
  let app;
  let apiDogs;

  before(function () {
    this.timeout(10000);
    process.env.DB_URL = 'postgres://u:p@127.0.0.1:5999/none';
    srcModules().forEach((file) => {
      savedModules[file] = require.cache[file];
      delete require.cache[file];
    });
    stub('../../src/helpers/API/dogsAPIHelper', {
      getDogsAPI: async () => ({ data: apiDogs }),
    });
    stub('../../src/helpers/BD/dogsBDHelper', {
      // Postgres rejects any value that is not a uuid before looking the row up.
      getDogPk: async (id) => {
        if (!uuidSyntax.test(id)) {
          throw new Error(`invalid input syntax for type uuid: "${id}"`);
        }
        return id.toLowerCase() === storedDog.id ? storedDog : null;
      },
    });
    app = require('../../src/app.js');
  });

  beforeEach(() => {
    apiDogs = [apiDogWithNumberId];
  });

  after(() => {
    srcModules().forEach((file) => delete require.cache[file]);
    Object.assign(require.cache, savedModules);
    if (previousDbUrl === undefined) {
      delete process.env.DB_URL;
    } else {
      process.env.DB_URL = previousDbUrl;
    }
  });

  it('responds 404 for a numeric id that does not exist', async () => {
    const response = await request(app).get('/dogs/999999');

    expect(response.status).to.equal(404);
  });

  it('responds 404 for a numeric id that does not exist when TheDogAPI sends string ids', async () => {
    apiDogs = [apiDogWithStringId];

    const response = await request(app).get('/dogs/999999');

    expect(response.status).to.equal(404);
  });

  it('responds 404 for a UUID that does not exist', async () => {
    const response = await request(app).get('/dogs/0b9d6f1a-2c3e-4f5a-8b7c-9d0e1f2a3b4c');

    expect(response.status).to.equal(404);
  });

  it('responds 400 for an id that is neither an integer nor a UUID', async () => {
    const response = await request(app).get('/dogs/abc');

    expect(response.status).to.equal(400);
  });

  it('still returns the dog for an existing numeric id', async () => {
    const response = await request(app).get('/dogs/1');

    expect(response.status).to.equal(200);
    expect(response.body).to.deep.equal(apiDogWithNumberId);
  });

  it('returns the API dog when TheDogAPI sends its id as a string', async () => {
    apiDogs = [apiDogWithStringId];

    const response = await request(app).get('/dogs/1');

    expect(response.status).to.equal(200);
    expect(response.body).to.deep.equal(apiDogWithStringId);
  });

  it('still returns the dog for an existing UUID', async () => {
    const response = await request(app).get(`/dogs/${storedDog.id.toUpperCase()}`);

    expect(response.status).to.equal(200);
    expect(response.body).to.deep.equal(storedDog);
  });
});
