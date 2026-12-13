const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const parse = require('pg-connection-string');

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '::1', '[::1]'];
const DOCKER_HINT = [
  'Para levantar una base de tests local:',
  '  docker run --name doggypedia-test-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=dogs_test -p 5433:5432 -d postgres:16',
  '  TEST_DB_URL=postgres://postgres:postgres@localhost:5433/dogs_test npm test',
].join('\n');

const abort = (message) => {
  console.error(`\n[tests] ${message}\n\n${DOCKER_HINT}\n`);
  process.exit(1);
};

const readAppDbUrl = () => {
  if (process.env.DB_URL) return process.env.DB_URL;
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return undefined;
  return dotenv.parse(fs.readFileSync(envPath)).DB_URL;
};

const dbTarget = (url) => {
  const { host, port, database, user } = parse(url);
  const normalizedHost = (host || 'localhost').toLowerCase();
  return {
    host: LOOPBACK_HOSTS.includes(normalizedHost) ? 'localhost' : normalizedHost,
    port: String(port || 5432),
    database: database || user,
  };
};

const { TEST_DB_URL } = process.env;

if (!TEST_DB_URL) {
  abort('TEST_DB_URL no está definida. Los tests borran tablas: necesitan una base propia, distinta de DB_URL.');
}
if (!/^postgres(ql)?:\/\//i.test(TEST_DB_URL)) {
  abort('TEST_DB_URL tiene que ser una URL postgres:// o postgresql://.');
}

const testTarget = dbTarget(TEST_DB_URL);
if (!testTarget.database) {
  abort('TEST_DB_URL no indica el nombre de la base.');
}

const appDbUrl = readAppDbUrl();
if (appDbUrl) {
  const appTarget = dbTarget(appDbUrl);
  if (Object.keys(testTarget).every((key) => testTarget[key] === appTarget[key])) {
    abort(`TEST_DB_URL apunta a la misma base que DB_URL (${testTarget.host}:${testTarget.port}/${testTarget.database}). Usá una base exclusiva para tests.`);
  }
}

process.env.DB_URL = TEST_DB_URL;
