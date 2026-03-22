const { pool } = require("../config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

async function login(req, res) {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ error: "E-mail e senha são obrigatórios." });
  }

  try {
    const [rows] = await pool.query(
      `SELECT f.id, f.nome, f.email, f.senha, f.acesso_id, f.ativado, a.nome AS acesso
       FROM Funcionario f
       JOIN Acesso a ON a.id = f.acesso_id
       WHERE f.email = ? LIMIT 1`,
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    }

    const funcionario = rows[0];

    if (!funcionario.ativado) {
      return res.status(403).json({ error: "Conta desativada. Contate o administrador." });
    }

    // Suporta senha texto puro (banco legado) e bcrypt
    let senhaValida = false;
    if (funcionario.senha.startsWith("$2")) {
      senhaValida = await bcrypt.compare(senha, funcionario.senha);
    } else {
      senhaValida = senha === funcionario.senha;
    }

    if (!senhaValida) {
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    }

    const payload = {
      id: funcionario.id,
      nome: funcionario.nome,
      email: funcionario.email,
      acesso_id: funcionario.acesso_id,
      acesso: funcionario.acesso,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "8h",
    });

    return res.json({
      token,
      funcionario: {
        id: funcionario.id,
        nome: funcionario.nome,
        email: funcionario.email,
        acesso_id: funcionario.acesso_id,
        acesso: funcionario.acesso,
      },
    });
  } catch (err) {
    console.error("Erro no login:", err);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
}

async function me(req, res) {
  return res.json({ funcionario: req.user });
}

module.exports = { login, me };
