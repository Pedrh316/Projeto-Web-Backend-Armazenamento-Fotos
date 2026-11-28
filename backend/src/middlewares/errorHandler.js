// Centraliza as respostas de erro e o registro das falhas da aplicação.
const registrarErro = require('../utils/logger');

// Responde com uma mensagem compreensível sem expor detalhes internos.
function tratarErro(erro, req, res, next) {
  registrarErro(`${req.method} ${req.path}`, erro);
  if (res.headersSent) return next(erro);
  let status = erro.status || 500;
  let mensagem = erro.message;
  if (erro.type === 'entity.parse.failed') mensagem = 'JSON inválido.';
  if (erro.type === 'entity.too.large') mensagem = 'Os dados enviados ultrapassam o limite permitido.';
  if (erro instanceof URIError) mensagem = 'Endereço da requisição inválido.';
  if (erro.code === 11000) {
    status = 409;
    mensagem = 'Já existe usuário com esse e-mail.';
  }
  if (status >= 500) mensagem = 'Erro interno no servidor. Tente novamente.';
  res.status(status).json({ erro: mensagem });
}

module.exports = tratarErro;
