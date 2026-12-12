/* eslint-disable import/no-extraneous-dependencies, global-require */
const path = require('path');
const { expect } = require('chai');
const request = require('supertest');

const srcDir = path.join(__dirname, '..', '..', 'src') + path.sep;
const controllerPath = require.resolve('../../src/controllers/Dogs/postDogController');

const purgeSrc = () => {
  Object.keys(require.cache)
    .filter((key) => key.startsWith(srcDir))
    .forEach((key) => delete require.cache[key]);
};

const FRONT_ORIGIN = 'https://doggypedia-pi.vercel.app';
const LOCAL_ORIGIN = 'http://localhost:3000';
const FOREIGN_ORIGIN = 'https://evil.example.com';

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

describe('app body limit and CORS', () => {
  let app;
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
      exports: { postDogController: async () => 'Success in creating the breed!' },
    };
    app = require('../../src/app.js');
  });

  after(() => {
    purgeSrc();
    if (originalDbUrl === undefined) delete process.env.DB_URL;
    else process.env.DB_URL = originalDbUrl;
  });

  describe('body limit', () => {
    const oversized = { ...validDog, image: `https://example.com/${'a'.repeat(150 * 1024)}.jpg` };

    it('responds 413 to a JSON body above the limit', async () => {
      const res = await request(app).post('/dogs').send(oversized);
      expect(res.status).to.equal(413);
    });

    it('responds 413 to a urlencoded body above the limit', async () => {
      const res = await request(app).post('/dogs').type('form').send(oversized);
      expect(res.status).to.equal(413);
    });

    it('lets the published front read the 413', async () => {
      const res = await request(app).post('/dogs').set('Origin', FRONT_ORIGIN).send(oversized);
      expect(res.status).to.equal(413);
      expect(res.headers['access-control-allow-origin']).to.equal(FRONT_ORIGIN);
    });
  });

  describe('CORS', () => {
    [FRONT_ORIGIN, LOCAL_ORIGIN].forEach((origin) => {
      it(`reflects the allowed origin ${origin}`, async () => {
        const res = await request(app).post('/dogs').set('Origin', origin).send(validDog);
        expect(res.status).to.equal(200);
        expect(res.headers['access-control-allow-origin']).to.equal(origin);
        expect(res.headers.vary).to.match(/\bOrigin\b/);
      });
    });

    it('does not send Access-Control-Allow-Origin to a foreign origin', async () => {
      const res = await request(app).post('/dogs').set('Origin', FOREIGN_ORIGIN).send(validDog);
      expect(res.headers).to.not.have.property('access-control-allow-origin');
      expect(res.headers.vary).to.match(/\bOrigin\b/);
    });

    it('still serves requests without an Origin header', async () => {
      const res = await request(app).post('/dogs').send(validDog);
      expect(res.status).to.equal(200);
      expect(res.headers).to.not.have.property('access-control-allow-origin');
    });

    it('answers the preflight of an allowed origin', async () => {
      const res = await request(app)
        .options('/dogs')
        .set('Origin', FRONT_ORIGIN)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type');
      expect(res.status).to.equal(204);
      expect(res.headers['access-control-allow-origin']).to.equal(FRONT_ORIGIN);
      expect(res.headers['access-control-allow-methods']).to.match(/\bPOST\b/);
      expect(res.headers['access-control-allow-headers']).to.match(/content-type/i);
    });

    it('does not authorize the preflight of a foreign origin', async () => {
      const res = await request(app)
        .options('/dogs')
        .set('Origin', FOREIGN_ORIGIN)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type');
      expect(res.headers).to.not.have.property('access-control-allow-origin');
    });
  });
});
