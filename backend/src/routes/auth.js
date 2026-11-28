// Define as rotas de cadastro, login, consulta da sessão e logout.
const express = require('express');
const controller = require('../controllers/authController');
const { autenticar } = require('../middlewares/authentication');
const router = express.Router();

router.post('/registrar', controller.registrar);
router.post('/login', controller.login);
router.get('/me', autenticar, controller.me);
router.post('/logout', controller.logout);

module.exports = router;
