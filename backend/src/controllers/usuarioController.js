// Recebe as requisições de cadastro e manutenção das contas de usuário.
const Usuario = require('../models/Usuario');
const { criarErro } = require('../utils/validation');

// Cadastra outra conta a partir dos dados enviados pelo formulário.
async function create(req, res, next) {
  try {
    res.status(201).json(await Usuario.create(req.body));
  } catch (erro) {
    next(erro);
  }
}

// Lista a conta que o usuário autenticado pode administrar.
function findAll(req, res) {
  res.json([req.usuario]);
}

// Retorna a conta após a autorização feita pela rota.
function findById(req, res) {
  res.json(req.usuario);
}

// Atualiza a conta do usuário autenticado.
async function update(req, res, next) {
  try {
    const usuario = await Usuario.update(req.params.id, req.body);
    if (!usuario) throw criarErro('Usuário não encontrado.', 404);
    res.json(usuario);
  } catch (erro) {
    next(erro);
  }
}

// Exclui a conta e encerra a sessão atual.
async function remove(req, res, next) {
  try {
    const result = await Usuario.remove(req.params.id);
    if (!result.deletedCount) throw criarErro('Usuário não encontrado.', 404);
    req.session.destroy(erro => {
      if (erro) return next(erro);
      res.clearCookie('sessao', { path: '/' });
      res.status(204).end();
    });
  } catch (erro) {
    next(erro);
  }
}

module.exports = { create, findAll, findById, update, remove };
