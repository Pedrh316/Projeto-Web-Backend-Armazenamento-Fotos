// Representa os álbuns e controla a associação das fotos de cada usuário.
const { getDb } = require('../database/connection');
const { toObjectId, requireString, validateDescription, textFilter, criarErro } = require('../utils/validation');

class Album {
  // Prepara um álbum vazio para o usuário autenticado.
  constructor(data, usuarioId) {
    this.nome = requireString(data.nome, 'nome');
    this.descricao = validateDescription(data.descricao);
    this.fotos = [];
    this.usuarioId = toObjectId(usuarioId);
    this.criadoEm = new Date();
  }

  // Cadastra um álbum na biblioteca do usuário.
  static async create(data, usuarioId) {
    const album = new Album(data, usuarioId);
    const result = await getDb().collection('albuns').insertOne(album);
    return { _id: result.insertedId, ...album };
  }

  // Lista os álbuns do usuário com uma busca opcional pelo nome.
  static async findAll(usuarioId, nome) {
    const query = { usuarioId: toObjectId(usuarioId) };
    if (nome !== undefined && nome !== '') query.nome = textFilter(nome, 'nome');
    return getDb().collection('albuns').find(query).sort({ nome: 1 }).toArray();
  }

  // Consulta um álbum somente quando ele pertence ao usuário.
  static async findById(id, usuarioId) {
    return getDb().collection('albuns').findOne({ _id: toObjectId(id), usuarioId: toObjectId(usuarioId) });
  }

  // Altera os campos informados sem trocar o proprietário do álbum.
  static async update(id, data, usuarioId) {
    const query = { _id: toObjectId(id), usuarioId: toObjectId(usuarioId) };
    const fields = {};
    if (data.nome !== undefined) fields.nome = requireString(data.nome, 'nome');
    if (data.descricao !== undefined) fields.descricao = validateDescription(data.descricao);
    if (!Object.keys(fields).length) throw criarErro('Informe ao menos nome ou descricao para atualizar.');
    return getDb().collection('albuns').findOneAndUpdate(query, { $set: fields }, { returnDocument: 'after' });
  }

  // Adiciona uma foto do mesmo usuário sem duplicar sua referência.
  static async addPhoto(id, fotoId, usuarioId) {
    const query = { _id: toObjectId(id), usuarioId: toObjectId(usuarioId) };
    const foto = toObjectId(fotoId);
    const exists = await getDb().collection('fotos').findOne({ _id: foto, usuarioId: query.usuarioId });
    if (!exists) throw criarErro('Foto não encontrada.', 404);
    return getDb().collection('albuns').findOneAndUpdate(query, { $addToSet: { fotos: foto } }, { returnDocument: 'after' });
  }

  // Retira uma foto do álbum sem apagá-la da biblioteca.
  static async removePhoto(id, fotoId, usuarioId) {
    const query = { _id: toObjectId(id), usuarioId: toObjectId(usuarioId) };
    const foto = toObjectId(fotoId);
    const album = await getDb().collection('albuns').findOne(query);
    if (!album) throw criarErro('Álbum não encontrado.', 404);
    if (!album.fotos.some(item => item.equals(foto))) throw criarErro('Foto não encontrada neste álbum.', 404);
    return getDb().collection('albuns').findOneAndUpdate(query, { $pull: { fotos: foto } }, { returnDocument: 'after' });
  }

  // Exclui um álbum sem apagar as fotos da biblioteca.
  static async remove(id, usuarioId) {
    return getDb().collection('albuns').deleteOne({ _id: toObjectId(id), usuarioId: toObjectId(usuarioId) });
  }
}

module.exports = Album;
