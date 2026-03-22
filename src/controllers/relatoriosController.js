const { pool } = require("../config/database");

async function resumo(req, res) {
  try {
    const [[totais]] = await pool.query(`
      SELECT
        COUNT(*)                                                   AS total_objetos,
        SUM(o.status_id = 4)                                       AS no_prazo,
        SUM(o.status_id = 2)                                       AS destinados,
        SUM(o.status_id = 3)                                       AS vencidos,
        SUM(o.status_id = 2 AND d.destinatario_id IS NOT NULL)     AS devolvidos_dono
      FROM Objeto o
      LEFT JOIN Destinacao d ON d.objeto_id = o.id
      WHERE o.ativado = 1
    `);

    const [[solicitacoes]] = await pool.query(`
      SELECT
        COUNT(*)                 AS total,
        SUM(estado = 'aberto')   AS abertas,
        SUM(estado = 'resolvido') AS resolvidas,
        SUM(estado = 'expirado') AS expiradas
      FROM Solicitacao WHERE ativado = 1
    `);

    return res.json({ objetos: totais, solicitacoes });
  } catch (err) {
    console.error("Erro resumo:", err);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
}

async function porCategoria(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT c.id, c.nome AS categoria, COUNT(o.id) AS total
      FROM Categoria c
      LEFT JOIN Objeto o ON o.categoria_id = c.id AND o.ativado = 1
      WHERE c.ativado = 1
      GROUP BY c.id, c.nome
      ORDER BY total DESC
    `);
    return res.json(rows);
  } catch (err) {
    console.error("Erro por-categoria:", err);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
}

async function porStatus(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT s.id, s.nome AS status, COUNT(o.id) AS total
      FROM status s
      LEFT JOIN Objeto o ON o.status_id = s.id AND o.ativado = 1
      WHERE s.ativado = 1
      GROUP BY s.id, s.nome
    `);
    return res.json(rows);
  } catch (err) {
    console.error("Erro por-status:", err);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
}

async function historico(req, res) {
  const { data_inicio, data_fim, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const params = [];
  let where = "WHERE d.ativado = 1";

  if (data_inicio) { where += " AND DATE(d.dataDevolucao) >= ?"; params.push(data_inicio); }
  if (data_fim)    { where += " AND DATE(d.dataDevolucao) <= ?"; params.push(data_fim); }

  try {
    const [rows] = await pool.query(
      `SELECT
        d.id, d.dataDevolucao,
        o.id AS objeto_id, o.nome AS objeto, o.lacre,
        dt.nome AS destinatario, dt.cpf, dt.telefone,
        de.nome AS destino,
        fo.caminho AS foto_saida
       FROM Destinacao d
       LEFT JOIN Objeto       o  ON o.id  = d.objeto_id
       LEFT JOIN Destinatario dt ON dt.id = d.destinatario_id
       LEFT JOIN Destino      de ON de.id = d.destino_id
       LEFT JOIN Foto         fo ON fo.id = d.foto_id
       ${where}
       ORDER BY d.dataDevolucao DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM Destinacao d ${where}`, params
    );

    return res.json({
      data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    console.error("Erro histórico:", err);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
}

async function porMes(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT DATE_FORMAT(dataRegistro, '%Y-%m') AS mes, COUNT(*) AS total
      FROM Objeto
      WHERE ativado = 1 AND dataRegistro >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY mes
      ORDER BY mes ASC
    `);
    return res.json(rows);
  } catch (err) {
    console.error("Erro por-mes:", err);
    return res.status(500).json({ error: "Erro interno no servidor." });
  }
}

module.exports = { resumo, porCategoria, porStatus, historico, porMes };
