// Configura o Express, as sessões, as rotas da API e os arquivos do frontend.
const express = require('express');
const session = require('express-session');
const path = require('path');
const tratarErro = require('./middlewares/errorHandler');
const { criarErro } = require('./utils/validation');

const app = express();

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(session({
  name: 'sessao',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 1000 }
}));

app.use('/auth', require('./routes/auth'));
app.use('/usuarios/:userId/albuns', require('./routes/albuns'));
app.use('/usuarios/:userId/fotos', require('./routes/fotos'));
app.use('/usuarios', require('./routes/usuarios'));
app.use(express.static(path.join(__dirname, '../../frontend')));

app.use((req, res, next) => next(criarErro('Rota não encontrada.', 404)));
app.use(tratarErro);

module.exports = app;


