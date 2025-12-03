app.post("guardar", (req, res) => {
  const { guia, planilla, firma_url, fecha_creacion } = req.body;

  if (!guia || !planilla|| !firma_url || !fecha_creacion) {
    return res.status(400).json({ mensaje: "Faltan datos" });
  }

  const sql = `
    INSERT INTO firmas (guia, planilla, firma_url, fecha_creacion)
    VALUES (?, ?, ?, ?)
  `;

  db.query(sql, [guia, planilla, firma_url, fecha_creacion], (err, result) => {
    if (err) {
      console.log(err);
      return res.status(500).json({ mensaje: "Error al guardar" });
    }

    res.json({
      mensaje: "Registro guardado en MySQL ✔",
      id: result.insertId
    });
  });
});
