// Abre e compartilha a conexão com o MongoDB usando o driver oficial.
const { MongoClient } = require('mongodb');

let client;
let db;

// Conecta ao MongoDB e garante que os e-mails dos usuários sejam únicos.
async function connectDatabase() {
  let uri = process.env.MONGO_URI;
  if (!uri) {
    const host = process.env.MONGO_HOST || 'localhost';
    const port = process.env.MONGO_PORT || 27017;
    const user = encodeURIComponent(process.env.MONGO_ROOT_USER || '');
    const password = encodeURIComponent(process.env.MONGO_ROOT_PASSWORD || '');
    const credentials = user ? `${user}:${password}@` : '';
    uri = `mongodb://${credentials}${host}:${port}/?authSource=admin`;
  }
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  db = client.db(process.env.MONGO_DATABASE_NAME || 'web_backend');
  await db.collection('usuarios').createIndex({ email: 1 }, { unique: true });
  return db;
}

// Retorna o banco conectado para os models.
function getDb() {
  if (!db) throw new Error('Banco de dados ainda não conectado.');
  return db;
}

// Fecha a conexão quando o servidor falha ou os testes terminam.
async function closeDatabase() {
  if (client) await client.close();
  db = null;
}

module.exports = { connectDatabase, getDb, closeDatabase };
