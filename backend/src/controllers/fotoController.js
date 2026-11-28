// Processa as requisições de cadastro, consulta, edição e exclusão de fotos.
const Foto = require('../models/Foto');
const { criarErro } = require('../utils/validation');

// Cadastra uma foto usando o proprietário identificado pela sessão.
async function create(req, res, next) {
  try {
    res.status(201).json(await Foto.create(req.body, req.session.usuarioId));
  } catch (erro) {
    next(erro);
  }
}

// Lista as fotos e recebe o filtro de título pela query string.
async function findAll(req, res, next) {
  try {
    res.json(await Foto.findAll(req.session.usuarioId, req.query.titulo));
  } catch (erro) {
    next(erro);
  }
}

// Consulta uma foto pelo identificador recebido na URL.
async function findById(req, res, next) {
  try {
    const foto = await Foto.findById(req.params.id, req.session.usuarioId);
    if (!foto) throw criarErro('Foto não encontrada.', 404);
    res.json(foto);
  } catch (erro) {
    next(erro);
  }
}

// Atualiza uma foto com os campos recebidos no corpo da requisição.
async function update(req, res, next) {
  try {
    const foto = await Foto.update(req.params.id, req.body, req.session.usuarioId);
    if (!foto) throw criarErro('Foto não encontrada.', 404);
    res.json(foto);
  } catch (erro) {
    next(erro);
  }
}

// Exclui uma foto da biblioteca e de seus álbuns.
async function remove(req, res, next) {
  try {
    const result = await Foto.remove(req.params.id, req.session.usuarioId);
    if (!result.deletedCount) throw criarErro('Foto não encontrada.', 404);
    res.status(204).end();
  } catch (erro) {
    next(erro);
  }
}

module.exports = { create, findAll, findById, update, remove };
