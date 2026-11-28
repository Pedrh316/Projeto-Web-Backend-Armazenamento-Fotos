// Processa as requisições dos álbuns e as associações de fotos.
const Album = require('../models/Album');
const { criarErro } = require('../utils/validation');

// Cria um álbum para o usuário autenticado.
async function create(req, res, next) {
  try {
    res.status(201).json(await Album.create(req.body, req.session.usuarioId));
  } catch (erro) {
    next(erro);
  }
}

// Lista os álbuns e recebe o filtro de nome pela query string.
async function findAll(req, res, next) {
  try {
    res.json(await Album.findAll(req.session.usuarioId, req.query.nome));
  } catch (erro) {
    next(erro);
  }
}

// Consulta um álbum pelo identificador recebido na URL.
async function findById(req, res, next) {
  try {
    const album = await Album.findById(req.params.id, req.session.usuarioId);
    if (!album) throw criarErro('Álbum não encontrado.', 404);
    res.json(album);
  } catch (erro) {
    next(erro);
  }
}

// Atualiza o nome e a descrição de um álbum.
async function update(req, res, next) {
  try {
    const album = await Album.update(req.params.id, req.body, req.session.usuarioId);
    if (!album) throw criarErro('Álbum não encontrado.', 404);
    res.json(album);
  } catch (erro) {
    next(erro);
  }
}

// Exclui um álbum preservando as fotos da biblioteca.
async function remove(req, res, next) {
  try {
    const result = await Album.remove(req.params.id, req.session.usuarioId);
    if (!result.deletedCount) throw criarErro('Álbum não encontrado.', 404);
    res.status(204).end();
  } catch (erro) {
    next(erro);
  }
}

// Adiciona ao álbum a foto indicada no corpo da requisição.
async function addPhoto(req, res, next) {
  try {
    const album = await Album.addPhoto(req.params.id, req.body.fotoId, req.session.usuarioId);
    if (!album) throw criarErro('Álbum não encontrado.', 404);
    res.json(album);
  } catch (erro) {
    next(erro);
  }
}

// Retira do álbum a foto indicada na URL.
async function removePhoto(req, res, next) {
  try {
    const album = await Album.removePhoto(req.params.id, req.params.fotoId, req.session.usuarioId);
    if (!album) throw criarErro('Álbum não encontrado.', 404);
    res.json(album);
  } catch (erro) {
    next(erro);
  }
}

module.exports = { create, findAll, findById, update, remove, addPhoto, removePhoto };
