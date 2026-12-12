const express = require('express');
const cookieParser = require('cookie-parser');
const bodyParser = require('body-parser');
const morgan = require('morgan');
const cors = require('cors');
const routes = require('./routes/index.js');

require('./db.js');

const server = express();

server.name = 'API';

const allowedOrigins = ['https://doggypedia-pi.vercel.app', 'http://localhost:3000'];

// Va antes de los body parsers para que sus errores (413, JSON inválido) también lleven CORS.
server.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept'],
}));
server.use(bodyParser.urlencoded({ extended: true, limit: '100kb' }));
server.use(bodyParser.json({ limit: '100kb' }));
server.use(cookieParser());
server.use(morgan('dev'));

server.use('/', routes);

// Error catching endware.
server.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.status || 500;
  const message = err.message || err;
  console.error(err);
  res.status(status).send(message);
});

module.exports = server;
