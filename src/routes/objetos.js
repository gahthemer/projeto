const express = require("express");
const router = express.Router();
const { listar, detalhe } = require("../controllers/objetosController");
const { authMiddleware } = require("../middlewares/auth");

router.use(authMiddleware);
router.get("/", listar);
router.get("/:id", detalhe);

module.exports = router;
