/* eslint-disable import/no-extraneous-dependencies, global-require */
const path = require('path');
const { expect } = require('chai');
const request = require('supertest');
const { UniqueConstraintError } = require('sequelize');

const srcDir = path.join(__dirname, '..', '..', 'src') + path.sep;
const controllerPath = require.resolve('../../src/controllers/Dogs/postDogController');

const purgeSrc = () => {
  Object.keys(require.cache)
    .filter((key) => key.startsWith(srcDir))
    .forEach((key) => delete require.cache[key]);
};

// Lo que manda el form del front: todos los inputs llegan como string.
const validDog = {
  image: 'https://example.com/dogs/mestizo.jpg',
  name: 'Mestizo',
  height_min: '30',
  height_max: '45',
  weight_min: '10',
  weight_max: '18.5',
  anios_min: '0',
  anios_max: '14',
  temperaments: ['Playful', 'Loyal'],
};

describe('POST /dogs validation', () => {
  let app;
  let calls;
  let controllerError;
  let originalDbUrl;

  before(function () {
    this.timeout(10000);
    originalDbUrl = process.env.DB_URL;
    process.env.DB_URL = 'postgres://u:p@127.0.0.1:5999/none';
    purgeSrc();
    require.cache[controllerPath] = {
      id: controllerPath,
      filename: controllerPath,
      loaded: true,
      exports: {
        postDogController: async (...args) => {
          calls.push(args);
          if (controllerError) throw controllerError;
          return 'Success in creating the breed!';
        },
      },
    };
    app = require('../../src/app.js');
  });

  after(() => {
    purgeSrc();
    if (originalDbUrl === undefined) delete process.env.DB_URL;
    else process.env.DB_URL = originalDbUrl;
  });

  beforeEach(() => {
    calls = [];
    controllerError = null;
  });

  const expectRejected = async (body, field) => {
    const res = await request(app).post('/dogs').send(body);
    expect(res.status).to.equal(400);
    expect(res.body.error).to.be.a('string').that.includes(field);
    expect(calls).to.have.lengthOf(0);
  };

  describe('missing fields', () => {
    Object.keys(validDog).forEach((field) => {
      it(`responds 400 naming ${field} when it is missing`, () => {
        const { [field]: omitted, ...body } = validDog;
        return expectRejected(body, field);
      });
    });

    it('responds 400 when a field arrives as an empty string', () =>
      expectRejected({ ...validDog, weight_max: '' }, 'weight_max'));
  });

  describe('invalid values', () => {
    const invalidCases = [
      ['a blank name', { name: '   ' }, 'name'],
      ['a name that is not a string', { name: 42 }, 'name'],
      ['a name longer than the column', { name: 'a'.repeat(256) }, 'name'],
      ['an image that is not an http(s) URL', { image: 'javascript:alert(1)' }, 'image'],
      ['a non numeric height', { height_min: 'abc' }, 'height_min'],
      ['a numeric prefix followed by text', { weight_max: '18kg' }, 'weight_max'],
      ['a weight below 1', { weight_min: '0' }, 'weight_min'],
      ['a negative life span', { anios_min: '-1' }, 'anios_min'],
      ['height_min above height_max', { height_min: '50', height_max: '45' }, 'height_max'],
      ['weight_min above weight_max', { weight_min: '20', weight_max: '18.5' }, 'weight_max'],
      ['anios_max equal to anios_min', { anios_min: '14', anios_max: '14' }, 'anios_max'],
      ['temperaments that is not an array', { temperaments: 'Playful' }, 'temperaments'],
      ['an empty temperaments array', { temperaments: [] }, 'temperaments'],
      ['temperaments with non string items', { temperaments: ['Playful', { name: 'Loyal' }] }, 'temperaments'],
    ];

    invalidCases.forEach(([description, overrides, field]) => {
      it(`responds 400 naming ${field} for ${description}`, () =>
        expectRejected({ ...validDog, ...overrides }, field));
    });
  });

  describe('valid body', () => {
    it('creates the breed with what the front form sends', async () => {
      const res = await request(app).post('/dogs').send(validDog);
      expect(res.status).to.equal(200);
      expect(res.body).to.equal('Success in creating the breed!');
      expect(calls).to.deep.equal([
        [validDog.image, 'Mestizo', '30 - 45', '10 - 18.5', '0 - 14 years', ['Playful', 'Loyal']],
      ]);
    });

    it('accepts numbers sent as JSON numbers and equal height/weight bounds', async () => {
      const res = await request(app).post('/dogs').send({
        ...validDog,
        height_min: 30,
        height_max: 30,
        weight_min: 1,
        weight_max: 1,
        anios_min: 0,
        anios_max: 1,
      });
      expect(res.status).to.equal(200);
      expect(calls[0].slice(2, 5)).to.deep.equal(['30 - 30', '1 - 1', '0 - 1 years']);
    });
  });

  describe('errors after validation', () => {
    it('responds 409 when the name already exists', async () => {
      controllerError = new UniqueConstraintError({});
      const res = await request(app).post('/dogs').send(validDog);
      expect(res.status).to.equal(409);
      expect(res.body.error).to.include('name');
    });

    it('keeps 500 for unexpected server errors', async () => {
      controllerError = new Error('connection refused');
      const res = await request(app).post('/dogs').send(validDog);
      expect(res.status).to.equal(500);
    });
  });
});
