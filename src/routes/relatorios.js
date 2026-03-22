const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/relatoriosController");
const { authMiddleware } = require("../middlewares/auth");

router.use(authMiddleware);
router.get("/resumo",        ctrl.resumo);
router.get("/por-categoria", ctrl.porCategoria);
router.get("/por-status",    ctrl.porStatus);
router.get("/historico",     ctrl.historico);
router.get("/por-mes",       ctrl.porMes);

module.exports = router;
