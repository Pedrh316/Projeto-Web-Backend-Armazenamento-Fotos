// Define as rotas protegidas dos álbuns e de suas associações com fotos.
const express = require('express');
const controller = require('../controllers/albumController');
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
router.post('/:id/fotos', controller.addPhoto);
router.post('/:id/fotos/:fotoId/excluir', controller.removePhoto);
router.delete('/:id/fotos/:fotoId', controller.removePhoto);

module.exports = router;
