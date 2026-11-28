// Representa os usuários e realiza seu cadastro, consulta, alteração e exclusão.
const { getDb } = require('../database/connection');
const { toObjectId, requireString, validateEmail, validatePassword, criarErro } = require('../utils/validation');
const bcrypt = require('bcryptjs');

class Usuario {
  // Prepara os dados públicos de um novo usuário.
  constructor(data) {
    this.nome = requireString(data.nome, 'nome');
    this.email = validateEmail(data.email);
    this.criadoEm = new Date();
  }

  // Cadastra um usuário armazenando somente o hash da senha.
  static async create(data) {
    const usuario = new Usuario(data);
    usuario.passwordHash = await bcrypt.hash(validatePassword(data.password), 12);
    const result = await getDb().collection('usuarios').insertOne(usuario);
    return Usuario.findById(result.insertedId.toString());
  }

  // Consulta um usuário sem retornar sua senha ou seu hash.
  static async findById(id) {
    const projection = { nome: 1, email: 1, criadoEm: 1 };
    return getDb().collection('usuarios').findOne({ _id: toObjectId(id) }, { projection });
  }

  // Verifica o e-mail e a senha para permitir o login.
  static async authenticate(data) {
    const email = validateEmail(data.email);
    const password = validatePassword(data.password);
    const usuario = await getDb().collection('usuarios').findOne({ email });
    if (!usuario || !usuario.passwordHash || !await bcrypt.compare(password, usuario.passwordHash)) {
      throw criarErro('E-mail ou senha incorretos.', 401);
    }
    return Usuario.findById(usuario._id.toString());
  }

  // Atualiza os campos informados e gera outro hash quando a senha muda.
  static async update(id, data) {
    const fields = {};
    if (data.nome !== undefined) fields.nome = requireString(data.nome, 'nome');
    if (data.email !== undefined) fields.email = validateEmail(data.email);
    if (data.password !== undefined) fields.passwordHash = await bcrypt.hash(validatePassword(data.password), 12);
    if (!Object.keys(fields).length) throw criarErro('Informe ao menos nome, email ou password para atualizar.');
    const projection = { nome: 1, email: 1, criadoEm: 1 };
    return getDb().collection('usuarios').findOneAndUpdate({ _id: toObjectId(id) }, { $set: fields }, { returnDocument: 'after', projection });
  }

  // Exclui a conta e os álbuns e fotos pertencentes ao usuário.
  static async remove(id) {
    const usuarioId = toObjectId(id);
    await getDb().collection('albuns').deleteMany({ usuarioId });
    await getDb().collection('fotos').deleteMany({ usuarioId });
    return getDb().collection('usuarios').deleteOne({ _id: usuarioId });
  }
}

module.exports = Usuario;
