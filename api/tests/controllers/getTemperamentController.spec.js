/* eslint-disable import/no-extraneous-dependencies */
const path = require('path');
const { expect } = require('chai');

const srcDir = path.join(__dirname, '..', '..', 'src') + path.sep;
const srcModules = () => Object.keys(require.cache).filter((file) => file.startsWith(srcDir));
const stub = (file, exports) => {
  const id = require.resolve(file);
  require.cache[id] = { id, filename: id, loaded: true, exports };
};

describe('getTemperamentController', () => {
  const savedModules = {};
  let storedTemperaments;
  let getTemperamentController;

  before(() => {
    srcModules().forEach((file) => {
      savedModules[file] = require.cache[file];
      delete require.cache[file];
    });
    stub('../../src/helpers/API/dogsAPIHelper', {
      getDogsAPI: async () => ({
        data: [
          { id: 1, name: 'Affenpinscher', temperament: 'Stubborn, Curious, Playful' },
          { id: 2, name: 'Akita', temperament: 'Docile, Alert, Playful' },
          { id: 3, name: 'Mystery' },
        ],
      }),
    });
    stub('../../src/helpers/BD/temperamentsBDHelper', {
      saveTemperamentsBDHelper: (temperaments) =>
        new Promise((resolve) => {
          setTimeout(() => {
            temperaments.forEach((temperament) => storedTemperaments.add(temperament));
            resolve();
          }, 20);
        }),
      loadTemperamentsBDHelper: async () => [...storedTemperaments],
    });
    ({ getTemperamentController } = require('../../src/controllers/Temperaments/getTemperamentController'));
  });

  beforeEach(() => {
    storedTemperaments = new Set();
  });

  after(() => {
    srcModules().forEach((file) => delete require.cache[file]);
    Object.assign(require.cache, savedModules);
  });

  it('returns every temperament on the first call over an empty database', async () => {
    const temperaments = await getTemperamentController();

    expect(temperaments).to.have.members(['Stubborn', 'Curious', 'Playful', 'Docile', 'Alert']);
  });
});
