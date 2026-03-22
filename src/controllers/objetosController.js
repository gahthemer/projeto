const { pool } = require("../config/database");

async function listar(req, res) {
  const {
    busca, categoria_id, status_id, local_id,
    condicao, data_inicio, data_fim,
    page = 1, limit = 20,
  } = req.query;

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const params = [];
  let where = "WHERE o.ativado = 1";

  if (busca) {
    where += " AND (o.nome LIKE ? OR o.marca LIKE ? OR o.lacre LIKE ?)";
    const like = `%${busca}%`;
    params.push(like, like, like);
  }
  if (categoria_id) { where += " AND o.categoria_id = ?"; params.push(categoria_id); }
  if (status_id)    { where += " AND o.status_id = ?";    params.push(status_id); }
  if (local_id)     { where += " AND o.local_id = ?";     params.push(local_id); }
  if (condicao)     { where += " AND o.condicao = ?";     params.push(condicao); }
  if (data_inicio)  { where += " AND DATE(o.dataRegistro) >= ?"; params.push(data_inicio); }
  if (data_fim)     { where += " AND DATE(o.dataRegistro) <= ?"; params.push(data_fim); }

  const sql = `
    SELECT
      o.id, o.nome, o.marca, o.lacre, o.condicao, o.observacao, o.dataRegistro,
      c.id AS categoria_id, c.nome AS categoria, c.prazo,
      s.id AS status_id,   s.nome AS status,
      l.id AS local_id,    l.nome AS local,
      f.id AS funcionario_id, f.nome AS funcionario,
      fo.caminho AS foto
    FROM Objeto o
    LEFT JOIN Categoria   c  ON c.id  = o.categoria_id
    LEFT JOIN status      s  ON s.id  = o.status_id
    LEFT JOIN Local       l  ON l.id  = o.local_id
    LEFT JOIN Funcionario f  ON f.id  = o.funcionario_id
    LEFT JOIN Foto        fo ON fo.id = o.foto_id
    ${where}
    ORDER BY o.dataRegistro DESC
    LIMIT ? OFFSET ?
  `;

  try {
    const [rows]      = await pool.query(sql, [...params, parseInt(limit), offset]);
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM Objeto o ${where}`, params
    );

    return res.json({
      data: rows,
      pagination: {
        total, page: parseInt(page), limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("Erro ao listar objetos:", err);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
}

async function detalhe(req, res) {
  const { id } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT
        o.id, o.nome, o.marca, o.lacre, o.condicao, o.observacao, o.dataRegistro,
        c.id AS categoria_id, c.nome AS categoria, c.prazo,
        s.id AS status_id,   s.nome AS status,
        l.id AS local_id,    l.nome AS local,
        f.id AS funcionario_id, f.nome AS funcionario,
        fo.caminho AS foto
       FROM Objeto o
       LEFT JOIN Categoria   c  ON c.id  = o.categoria_id
       LEFT JOIN status      s  ON s.id  = o.status_id
       LEFT JOIN Local       l  ON l.id  = o.local_id
       LEFT JOIN Funcionario f  ON f.id  = o.funcionario_id
       LEFT JOIN Foto        fo ON fo.id = o.foto_id
       WHERE o.id = ? AND o.ativado = 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Objeto não encontrado." });
    }

    const objeto = rows[0];

    if (objeto.categoria_id === 2) {
      const [vest] = await pool.query(
        "SELECT cor, tamanho FROM Vestuario WHERE objeto_id = ?", [id]
      );
      objeto.vestuario = vest[0] || null;
    }

    if (objeto.categoria_id === 15) {
      const [elet] = await pool.query(
        "SELECT modelo FROM Eletronico WHERE objeto_id = ?", [id]
      );
      objeto.eletronico = elet[0] || null;
    }

    return res.json(objeto);
  } catch (err) {
    console.error("Erro ao buscar objeto:", err);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
}

module.exports = { listar, detalhe };
