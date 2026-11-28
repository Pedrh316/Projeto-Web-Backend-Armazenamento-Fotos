// Define as rotas protegidas das fotos de um usuário.
const express = require('express');
const controller = require('../controllers/fotoController');
const { autenticar, autorizarUsuario } = require('../middlewares/authentication');
const router = express.Router({ mergeParams: true });

router.use(autenticar, autorizarUsuario);
router.post('/', controller.create);
router.get('/', controller.findAll);
router.get('/:id', controller.findById);
router.post('/:id/atualizar', controller.update);
router.post('/:id/excluir', controller.remove);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
