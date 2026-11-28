// Registra data, horário, operação e mensagem dos erros em arquivo.
const fs = require('fs');
const path = require('path');

// Salva o erro sem registrar senhas, cookies ou corpos de requisição.
function registrarErro(operacao, erro) {
  try {
    const pasta = path.join(__dirname, '../../logs');
    fs.mkdirSync(pasta, { recursive: true });
    const texto = erro.type === 'entity.parse.failed' ? 'JSON inválido.' : erro.message || erro;
    const mensagem = String(texto).replace(/[\r\n]/g, ' ');
    fs.appendFileSync(path.join(pasta, 'error.log'), `[${new Date().toISOString()}] ${operacao}: ${mensagem}\n`);
  } catch {
    console.error('Não foi possível escrever no arquivo de log.');
  }
}

module.exports = registrarErro;
