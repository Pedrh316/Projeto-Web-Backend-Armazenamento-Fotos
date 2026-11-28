// Protege as rotas verificando a sessão e o usuário indicado na URL.
const Usuario = require('../models/Usuario');
const { criarErro, toObjectId } = require('../utils/validation');

// Confirma que a sessão pertence a um usuário que ainda existe.
async function autenticar(req, res, next) {
  try {
    if (!req.session.usuarioId) throw criarErro('Faça login para acessar este recurso.', 401);
    const usuario = await Usuario.findById(req.session.usuarioId);
    if (!usuario) throw criarErro('Sessão inválida. Faça login novamente.', 401);
    req.usuario = usuario;
    next();
  } catch (erro) {
    next(erro);
  }
}

// Permite consultar ou alterar somente a conta e a biblioteca do próprio usuário.
function autorizarUsuario(req, res, next) {
  try {
    const id = toObjectId(req.params.userId || req.params.id);
    if (id.toString() !== req.session.usuarioId) throw criarErro('Você não tem autorização para acessar este recurso.', 403);
    next();
  } catch (erro) {
    next(erro);
  }
}

module.exports = { autenticar, autorizarUsuario };

