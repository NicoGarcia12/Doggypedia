/* eslint-disable import/no-extraneous-dependencies, global-require */
const path = require('path');
const { expect } = require('chai');
const session = require('supertest-session');

const srcDir = path.join(__dirname, '..', '..', 'src') + path.sep;
const dogsAPIHelperPath = require.resolve('../../src/helpers/API/dogsAPIHelper');

const purgeSrc = () => {
  Object.keys(require.cache)
    .filter((key) => key.startsWith(srcDir))
    .forEach((key) => delete require.cache[key]);
};

const apiDogs = [{ id: 1, name: 'Affenpinscher' }];
const dog = {
  name: 'Pug',
  image: 'https://example.com/dogs/pug.jpg',
};

describe('Dog routes', () => {
  let agent;
  let Dog;
  let conn;

  before(() => {
    purgeSrc();
    require.cache[dogsAPIHelperPath] = {
      id: dogsAPIHelperPath,
      filename: dogsAPIHelperPath,
      loaded: true,
      exports: {
        getDogsAPI: async () => ({ data: apiDogs }),
        getDogsNameAPI: async () => ({ data: [] }),
      },
    };
    ({ Dog, conn } = require('../../src/db.js'));
    agent = session(require('../../src/app.js'));
    return conn.authenticate();
  });

  after(async () => {
    await conn.close();
    purgeSrc();
  });

  beforeEach(() => conn.sync({ force: true })
    .then(() => Dog.create(dog)));

  describe('GET /dogs', () => {
    it('responds 200 with the API breeds followed by the stored ones', async () => {
      const res = await agent.get('/dogs').expect(200);
      expect(res.body.map(({ name }) => name)).to.deep.equal(['Affenpinscher', 'Pug']);
    });
  });
});
