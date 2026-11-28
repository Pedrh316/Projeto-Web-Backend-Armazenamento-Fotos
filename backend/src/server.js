// Carrega a configuração e inicia o servidor depois de conectar ao MongoDB.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env'), quiet: true });
const { connectDatabase, closeDatabase } = require('./database/connection');
const registrarErro = require('./utils/logger');

// Conecta ao banco e disponibiliza a aplicação na porta configurada.
async function iniciar() {
  try {
    if (!process.env.SESSION_SECRET) throw new Error('Defina SESSION_SECRET no arquivo .env.');
    await connectDatabase();
    const app = require('./app');
    const porta = process.env.NODE_PORT || 8000;
    const servidor = app.listen(porta, () => console.log(`Aplicação em http://localhost:${porta}`));
    servidor.on('error', encerrarComErro);
  } catch (erro) {
    await encerrarComErro(erro);
  }
}

// Registra uma falha de inicialização e fecha a conexão com o banco.
async function encerrarComErro(erro) {
  registrarErro('Inicialização', erro);
  console.error('Não foi possível iniciar. Confira o .env, o MongoDB e backend/logs/error.log.');
  await closeDatabase();
  process.exitCode = 1;
}

iniciar();
