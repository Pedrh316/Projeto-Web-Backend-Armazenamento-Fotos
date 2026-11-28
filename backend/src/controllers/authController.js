// Processa o cadastro, o login, a consulta da sessão e o logout.
const Usuario = require('../models/Usuario');

// Formata os dados públicos usados pelas telas de autenticação.
function dadosUsuario(usuario) {
  return { id: usuario._id.toString(), nome: usuario.nome, email: usuario.email };
}

// Cadastra uma conta sem iniciar uma sessão automaticamente.
async function registrar(req, res, next) {
  try {
    const usuario = await Usuario.create(req.body);
    res.status(201).json({ usuario: dadosUsuario(usuario) });
  } catch (erro) {
    next(erro);
  }
}

// Verifica as credenciais e cria uma nova sessão para o usuário.
async function login(req, res, next) {
  try {
    const usuario = await Usuario.authenticate(req.body);
    req.session.regenerate(erro => {
      if (erro) return next(erro);
      req.session.usuarioId = usuario._id.toString();
      req.session.save(erro => {
        if (erro) return next(erro);
        res.json({ usuario: dadosUsuario(usuario) });
      });
    });
  } catch (erro) {
    next(erro);
  }
}

// Retorna os dados atuais do usuário autenticado.
function me(req, res) {
  res.json({ usuario: dadosUsuario(req.usuario) });
}

// Encerra a sessão no servidor e remove seu cookie do navegador.
function logout(req, res, next) {
  req.session.destroy(erro => {
    if (erro) return next(erro);
    res.clearCookie('sessao', { path: '/' });
    res.json({ mensagem: 'Sessão terminada.' });
  });
}

module.exports = { registrar, login, me, logout };
