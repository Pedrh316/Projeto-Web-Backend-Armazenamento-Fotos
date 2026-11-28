// Testa a API por HTTP com MongoDB real e um banco temporário exclusivo.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../../.env'), quiet: true });
const { connectDatabase, getDb, closeDatabase } = require('../src/database/connection');

const bancoTeste = `acervo_teste_${process.pid}_${Date.now()}`;
process.env.MONGO_DATABASE_NAME = bancoTeste;
process.env.SESSION_SECRET = 'chave-exclusiva-dos-testes-de-integracao';
const app = require('../src/app');
let servidor;
let base;

// Envia JSON ou formulário e devolve o status, os dados e o cookie recebidos.
async function requisicao(rota, metodo = 'GET', dados, cookie = '') {
  const headers = { Cookie: cookie };
  let body;
  if (dados !== undefined) {
    const formulario = dados instanceof URLSearchParams;
    headers['Content-Type'] = formulario ? 'application/x-www-form-urlencoded' : 'application/json';
    body = formulario ? dados.toString() : JSON.stringify(dados);
  }
  const resposta = await fetch(base + rota, { method: metodo, headers, body });
  const texto = await resposta.text();
  return { status: resposta.status, dados: texto ? JSON.parse(texto) : null, cookie: resposta.headers.get('set-cookie') };
}

test('API Express com sessões e MongoDB', async t => {
  t.after(async () => {
    if (servidor) await new Promise(resolve => servidor.close(resolve));
    try {
      const db = getDb();
      if (db.databaseName === bancoTeste && bancoTeste.startsWith('acervo_teste_')) await db.dropDatabase();
    } finally {
      await closeDatabase();
    }
  });
  await connectDatabase();
  servidor = app.listen(0, '127.0.0.1');
  await new Promise(resolve => servidor.once('listening', resolve));
  base = `http://127.0.0.1:${servidor.address().port}`;

  let usuario;
  let outroUsuario;
  let cookie;
  let outroCookie;
  let foto;
  let outraFoto;
  let album;
  let outroAlbum;
  let fotos;
  let albuns;

  await t.test('protege as rotas e serve as telas pelo Express', async () => {
    assert.equal((await requisicao('/usuarios')).status, 401);
    assert.equal((await requisicao('/auth/me')).status, 401);
    assert.equal((await requisicao('/usuarios/000000000000000000000000/fotos')).status, 401);
    const pagina = await fetch(base + '/login.html');
    assert.equal(pagina.status, 200);
    assert.match(await pagina.text(), /loginForm/);
  });

  await t.test('valida o cadastro, impede e-mail duplicado e protege a senha', async () => {
    assert.equal((await requisicao('/auth/registrar', 'POST', {})).status, 400);
    assert.equal((await requisicao('/auth/registrar', 'POST', { nome: 'Aluno', email: 'invalido', password: 'senha1234' })).status, 400);
    assert.equal((await requisicao('/auth/registrar', 'POST', { nome: 'Aluno', email: 'aluno@example.test', password: 'curta' })).status, 400);
    const dados = { nome: 'Aluno', email: 'ALUNO@example.test', password: 'senha1234' };
    const resposta = await requisicao('/auth/registrar', 'POST', dados);
    assert.equal(resposta.status, 201);
    usuario = resposta.dados.usuario;
    assert.equal(usuario.email, 'aluno@example.test');
    assert.equal(usuario.passwordHash, undefined);
    assert.equal((await requisicao('/auth/registrar', 'POST', dados)).status, 409);
    const salvo = await getDb().collection('usuarios').findOne({ email: usuario.email });
    assert.equal(salvo.password, undefined);
    assert.ok(await bcrypt.compare('senha1234', salvo.passwordHash));
  });

  await t.test('autentica por formulário POST e mantém a sessão pelo cookie', async () => {
    assert.equal((await requisicao('/auth/login', 'POST', { email: usuario.email, password: 'senhaerrada' })).status, 401);
    const formulario = new URLSearchParams({ email: usuario.email, password: 'senha1234' });
    const resposta = await requisicao('/auth/login', 'POST', formulario);
    assert.equal(resposta.status, 200);
    assert.match(resposta.cookie, /HttpOnly/);
    assert.match(resposta.cookie, /SameSite=Lax/);
    cookie = resposta.cookie.split(';')[0];
    assert.equal((await requisicao('/auth/me', 'GET', undefined, cookie)).dados.usuario.id, usuario.id);
    const outra = await requisicao('/usuarios', 'POST', { nome: 'Outro', email: 'outro@example.test', password: 'senha1234' }, cookie);
    assert.equal(outra.status, 201);
    outroUsuario = outra.dados;
    const login = await requisicao('/auth/login', 'POST', { email: outroUsuario.email, password: 'senha1234' });
    outroCookie = login.cookie.split(';')[0];
    fotos = `/usuarios/${usuario.id}/fotos`;
    albuns = `/usuarios/${usuario.id}/albuns`;
  });

  await t.test('consulta e atualiza somente a conta autenticada', async () => {
    const lista = await requisicao('/usuarios', 'GET', undefined, cookie);
    assert.equal(lista.dados.length, 1);
    assert.equal(lista.dados[0]._id, usuario.id);
    assert.equal(lista.dados[0].passwordHash, undefined);
    assert.equal((await requisicao(`/usuarios/${usuario.id}`, 'GET', undefined, cookie)).status, 200);
    assert.equal((await requisicao('/usuarios/invalido', 'GET', undefined, cookie)).status, 400);
    assert.equal((await requisicao(`/usuarios/${outroUsuario._id}`, 'GET', undefined, cookie)).status, 403);
    assert.equal((await requisicao(`/usuarios/${usuario.id}/atualizar`, 'POST', {}, cookie)).status, 400);
    assert.equal((await requisicao(`/usuarios/${usuario.id}/atualizar`, 'POST', { email: outroUsuario.email }, cookie)).status, 409);
    const resposta = await requisicao(`/usuarios/${usuario.id}/atualizar`, 'POST', { nome: 'Aluno atualizado', password: 'novasenha123' }, cookie);
    assert.equal(resposta.status, 200);
    assert.equal(resposta.dados.passwordHash, undefined);
    assert.equal((await requisicao('/auth/me', 'GET', undefined, cookie)).dados.usuario.nome, 'Aluno atualizado');
    assert.equal((await requisicao('/auth/login', 'POST', { email: usuario.email, password: 'senha1234' })).status, 401);
  });

  await t.test('cadastra fotos e álbuns validando os campos e o proprietário', async () => {
    assert.equal((await requisicao(fotos, 'POST', { titulo: 'Foto', url: 'javascript:alert(1)' }, cookie)).status, 400);
    assert.equal((await requisicao(albuns, 'POST', { nome: ' ' }, cookie)).status, 400);
    assert.equal((await requisicao(albuns, 'POST', { nome: 'Viagem', descricao: 15 }, cookie)).status, 400);
    const resposta = await requisicao(fotos, 'POST', { titulo: 'Praia [2026]', url: 'https://example.com/foto.jpg', usuarioId: outroUsuario._id }, cookie);
    assert.equal(resposta.status, 201);
    foto = resposta.dados;
    assert.equal(foto.usuarioId, usuario.id);
    const respostaAlbum = await requisicao(albuns, 'POST', new URLSearchParams({ nome: 'Viagem', descricao: 'Férias' }), cookie);
    assert.equal(respostaAlbum.status, 201);
    album = respostaAlbum.dados;
    assert.deepEqual(album.fotos, []);
    outraFoto = (await requisicao(`/usuarios/${outroUsuario._id}/fotos`, 'POST', { titulo: 'Privada', url: 'https://example.com/outra.jpg' }, outroCookie)).dados;
    outroAlbum = (await requisicao(`/usuarios/${outroUsuario._id}/albuns`, 'POST', { nome: 'Privado' }, outroCookie)).dados;
  });

  await t.test('processa parâmetros GET, identificadores e registros inexistentes', async () => {
    assert.equal((await requisicao(fotos + '?titulo=praia', 'GET', undefined, cookie)).dados.length, 1);
    assert.equal((await requisicao(fotos + '?titulo=%5B', 'GET', undefined, cookie)).dados.length, 1);
    assert.equal((await requisicao(fotos + '?titulo=ausente', 'GET', undefined, cookie)).dados.length, 0);
    assert.equal((await requisicao(fotos + '?titulo=a&titulo=b', 'GET', undefined, cookie)).status, 400);
    assert.equal((await requisicao(albuns + '?nome=viagem', 'GET', undefined, cookie)).dados.length, 1);
    assert.equal((await requisicao(fotos + '/invalido', 'GET', undefined, cookie)).status, 400);
    assert.equal((await requisicao(fotos + '/000000000000000000000000', 'GET', undefined, cookie)).status, 404);
    assert.equal((await requisicao(albuns + '/000000000000000000000000', 'GET', undefined, cookie)).status, 404);
    assert.equal((await requisicao(fotos + '/' + foto._id, 'GET', undefined, cookie)).dados._id, foto._id);
    const atualizado = await requisicao(fotos + '/' + foto._id + '/atualizar', 'POST', { descricao: 'Dia de sol' }, cookie);
    assert.equal(atualizado.dados.descricao, 'Dia de sol');
    assert.equal((await requisicao(albuns + '/' + album._id + '/atualizar', 'POST', { nome: 'Viagem editada' }, cookie)).status, 200);
    assert.equal((await requisicao(fotos + '/' + foto._id + '/atualizar', 'POST', {}, cookie)).status, 400);
  });

  await t.test('bloqueia leitura, edição, exclusão e associação de dados de outra conta', async () => {
    assert.equal((await requisicao(`/usuarios/${outroUsuario._id}/fotos`, 'GET', undefined, cookie)).status, 403);
    assert.equal((await requisicao(fotos + '/' + outraFoto._id, 'GET', undefined, cookie)).status, 404);
    assert.equal((await requisicao(fotos + '/' + outraFoto._id + '/atualizar', 'POST', { titulo: 'Alterada' }, cookie)).status, 404);
    assert.equal((await requisicao(fotos + '/' + outraFoto._id + '/excluir', 'POST', undefined, cookie)).status, 404);
    assert.equal((await requisicao(albuns + '/' + outroAlbum._id, 'GET', undefined, cookie)).status, 404);
    assert.equal((await requisicao(albuns + '/' + outroAlbum._id + '/excluir', 'POST', undefined, cookie)).status, 404);
    assert.equal((await requisicao(albuns + '/' + album._id + '/fotos', 'POST', { fotoId: outraFoto._id }, cookie)).status, 404);
    assert.equal((await requisicao(albuns + '/' + outroAlbum._id + '/fotos', 'POST', { fotoId: foto._id }, cookie)).status, 404);
  });

  await t.test('associa fotos sem duplicação e limpa vínculos ao excluir', async () => {
    const rota = albuns + '/' + album._id + '/fotos';
    assert.equal((await requisicao(rota, 'POST', { fotoId: 'invalido' }, cookie)).status, 400);
    assert.equal((await requisicao(rota, 'POST', { fotoId: foto._id }, cookie)).status, 200);
    assert.equal((await requisicao(rota, 'POST', { fotoId: foto._id }, cookie)).dados.fotos.length, 1);
    assert.equal((await requisicao(rota + '/' + foto._id + '/excluir', 'POST', undefined, cookie)).dados.fotos.length, 0);
    assert.equal((await requisicao(fotos + '/' + foto._id, 'GET', undefined, cookie)).status, 200);
    await requisicao(rota, 'POST', { fotoId: foto._id }, cookie);
    assert.equal((await requisicao(fotos + '/' + foto._id + '/excluir', 'POST', undefined, cookie)).status, 204);
    assert.deepEqual((await requisicao(albuns + '/' + album._id, 'GET', undefined, cookie)).dados.fotos, []);
    assert.equal((await requisicao(fotos + '/' + foto._id, 'GET', undefined, cookie)).status, 404);
    assert.equal((await requisicao(albuns + '/' + album._id + '/excluir', 'POST', undefined, cookie)).status, 204);
  });

  await t.test('preserva os dados ao reconectar e trata falhas internas sem expô-las', async () => {
    await closeDatabase();
    const resposta = await requisicao('/auth/me', 'GET', undefined, cookie);
    assert.equal(resposta.status, 500);
    assert.equal(resposta.dados.erro, 'Erro interno no servidor. Tente novamente.');
    await connectDatabase();
    assert.equal((await requisicao('/auth/me', 'GET', undefined, cookie)).dados.usuario.id, usuario.id);
    const rota = `/usuarios/${outroUsuario._id}/fotos/${outraFoto._id}`;
    assert.equal((await requisicao(rota, 'GET', undefined, outroCookie)).status, 200);
    assert.equal((await requisicao(rota, 'PUT', { descricao: 'Atualizada via PUT' }, outroCookie)).status, 200);
  });

  await t.test('trata JSON inválido e rotas desconhecidas e registra os erros', async () => {
    const resposta = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"nao-registrar-esta-senha",}' });
    assert.equal(resposta.status, 400);
    assert.equal((await resposta.json()).erro, 'JSON inválido.');
    assert.equal((await requisicao('/rota-inexistente')).status, 404);
    const log = fs.readFileSync(path.join(__dirname, '../logs/error.log'), 'utf8');
    assert.match(log, /\[\d{4}-\d{2}-\d{2}T.*\] POST \/auth\/login:/);
    assert.match(log, /GET \/rota-inexistente: Rota não encontrada/);
    assert.ok(!log.includes('nao-registrar-esta-senha'));
  });

  await t.test('invalida cookies antigos ao refazer login e ao encerrar a sessão', async () => {
    const login = await requisicao('/auth/login', 'POST', { email: usuario.email, password: 'novasenha123' }, cookie);
    assert.equal(login.status, 200);
    const novoCookie = login.cookie.split(';')[0];
    assert.notEqual(novoCookie, cookie);
    assert.equal((await requisicao('/auth/me', 'GET', undefined, cookie)).status, 401);
    cookie = novoCookie;
    assert.equal((await requisicao('/auth/logout', 'POST', {}, cookie)).status, 200);
    assert.equal((await requisicao('/auth/me', 'GET', undefined, cookie)).status, 401);
  });

  await t.test('exclui a conta com seus registros e bloqueia suas sessões', async () => {
    assert.equal((await requisicao(`/usuarios/${outroUsuario._id}`, 'DELETE', undefined, outroCookie)).status, 204);
    assert.equal((await requisicao('/auth/me', 'GET', undefined, outroCookie)).status, 401);
    assert.equal(await getDb().collection('albuns').countDocuments({}), 0);
    assert.equal(await getDb().collection('fotos').countDocuments({}), 0);
  });
});
