// Define as rotas protegidas para cadastro e manutenção de usuários.
const express = require('express');
const controller = require('../controllers/usuarioController');
const { autenticar, autorizarUsuario } = require('../middlewares/authentication');
const router = express.Router();

router.use(autenticar);
router.post('/', controller.create);
router.get('/', controller.findAll);
router.get('/:id', autorizarUsuario, controller.findById);
router.post('/:id/atualizar', autorizarUsuario, controller.update);
router.post('/:id/excluir', autorizarUsuario, controller.remove);
router.put('/:id', autorizarUsuario, controller.update);
router.delete('/:id', autorizarUsuario, controller.remove);

module.exports = router;
