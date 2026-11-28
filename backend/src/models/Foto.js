// Representa as fotos e mantém seus dados e vínculos no MongoDB.
const { getDb } = require('../database/connection');
const { toObjectId, requireString, validateUrl, validateDescription, textFilter, criarErro } = require('../utils/validation');

class Foto {
  // Prepara uma foto e associa seu proprietário autenticado.
  constructor(data, usuarioId) {
    this.titulo = requireString(data.titulo, 'titulo');
    this.url = validateUrl(data.url);
    this.descricao = validateDescription(data.descricao);
    this.usuarioId = toObjectId(usuarioId);
    this.criadoEm = new Date();
  }

  // Insere uma foto na biblioteca do usuário.
  static async create(data, usuarioId) {
    const foto = new Foto(data, usuarioId);
    const result = await getDb().collection('fotos').insertOne(foto);
    return { _id: result.insertedId, ...foto };
  }

  // Lista as fotos do usuário com uma busca opcional pelo título.
  static async findAll(usuarioId, titulo) {
    const query = { usuarioId: toObjectId(usuarioId) };
    if (titulo !== undefined && titulo !== '') query.titulo = textFilter(titulo, 'titulo');
    return getDb().collection('fotos').find(query).sort({ criadoEm: -1 }).toArray();
  }

  // Consulta uma foto somente quando ela pertence ao usuário.
  static async findById(id, usuarioId) {
    return getDb().collection('fotos').findOne({ _id: toObjectId(id), usuarioId: toObjectId(usuarioId) });
  }

  // Atualiza os campos informados sem alterar o proprietário da foto.
  static async update(id, data, usuarioId) {
    const query = { _id: toObjectId(id), usuarioId: toObjectId(usuarioId) };
    const fields = {};
    if (data.titulo !== undefined) fields.titulo = requireString(data.titulo, 'titulo');
    if (data.url !== undefined) fields.url = validateUrl(data.url);
    if (data.descricao !== undefined) fields.descricao = validateDescription(data.descricao);
    if (!Object.keys(fields).length) throw criarErro('Informe ao menos titulo, url ou descricao para atualizar.');
    return getDb().collection('fotos').findOneAndUpdate(query, { $set: fields }, { returnDocument: 'after' });
  }

  // Remove a foto e retira suas referências dos álbuns do usuário.
  static async remove(id, usuarioId) {
    const query = { _id: toObjectId(id), usuarioId: toObjectId(usuarioId) };
    const foto = await getDb().collection('fotos').findOne(query);
    if (!foto) throw criarErro('Foto não encontrada.', 404);
    await getDb().collection('albuns').updateMany({ usuarioId: query.usuarioId }, { $pull: { fotos: query._id } });
    return getDb().collection('fotos').deleteOne(query);
  }
}

module.exports = Foto;
