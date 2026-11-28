// Reúne as validações de campos e identificadores usadas pelos models.
const { ObjectId } = require('mongodb');

// Cria um erro com a mensagem e o status HTTP da resposta.
function criarErro(message, status = 400) {
  const erro = new Error(message);
  erro.status = status;
  return erro;
}

// Valida e converte um identificador recebido pela API.
function toObjectId(id) {
  if (typeof id !== 'string' || !/^[a-fA-F0-9]{24}$/.test(id)) throw criarErro('ID inválido.');
  return new ObjectId(id);
}

// Valida um campo de texto obrigatório e remove espaços nas extremidades.
function requireString(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw criarErro(`O campo "${field}" é obrigatório e deve ser texto.`);
  return value.trim();
}

// Valida a descrição opcional de uma foto ou de um álbum.
function validateDescription(value = '') {
  if (typeof value !== 'string') throw criarErro('O campo "descricao" deve ser texto.');
  return value.trim();
}

// Valida e normaliza o e-mail informado pelo usuário.
function validateEmail(value) {
  const email = requireString(value, 'email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw criarErro('E-mail inválido.');
  return email;
}

// Valida o tamanho da senha antes de gerar seu hash com bcrypt.
function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value, 'utf8') > 72) {
    throw criarErro('A senha deve ter pelo menos 8 caracteres e no máximo 72 bytes.');
  }
  return value;
}

// Aceita somente endereços HTTP ou HTTPS para as fotos.
function validateUrl(value) {
  const text = requireString(value, 'url');
  try {
    const url = new URL(text);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error();
    return url.toString();
  } catch {
    throw criarErro('O campo "url" deve ser uma URL HTTP ou HTTPS válida.');
  }
}

// Monta uma busca parcial tratando os caracteres recebidos como texto.
function textFilter(value, field) {
  const text = requireString(value, field);
  if (text.length > 100) throw criarErro('A busca deve ter no máximo 100 caracteres.');
  return { $regex: text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
}

module.exports = { criarErro, toObjectId, requireString, validateDescription, validateEmail, validatePassword, validateUrl, textFilter };
