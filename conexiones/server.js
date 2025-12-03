const express = require("express");
const mysql = require("mysql2");
const fs = require("fs");
const LineByLine = require("line-by-line");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json());

// ---------------------------------------
// CONEXIÓN MYSQL
// ---------------------------------------
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "registrofirmas"
});

db.connect(err => {
  if (err) {
    console.error("❌ Error conectando MySQL:", err);
    return;
  }
  console.log("✔ Conectado a MySQL");
});

// ---------------------------------------
// LECTURA POR STREAM (NO CARGA TODO EL TXT A MEMORIA)
// ---------------------------------------
function cargarTXTporLotes() {
  return new Promise((resolve, reject) => {

    const LOTE = 5000;
    let lote = [];
    let total = 0;

    const archivo = path.join(__dirname, "../data/copidrogas_firmas_url.txt");
    const lr = new LineByLine(archivo);

    let lineaNumero = 0;

    lr.on("line", async (linea) => {
      lineaNumero++;

      // Saltar encabezado
      if (lineaNumero === 1) return;

      linea = linea.trim();
      if (!linea) return;

      const col = linea.split(",");

      lote.push([
        col[0]?.trim(),
        col[1]?.trim(),
        col[2]?.trim(),
        col[3]?.trim()
      ]);

      // Cuando el lote llegue a 5000 → insertar
      if (lote.length === LOTE) {
        lr.pause(); // detener lectura mientras guardamos

        await insertarLote(lote);
        total += lote.length;
        console.log("✔ Insertados:", total);

        lote = [];
        lr.resume(); // continuar lectura
      }
    });

    lr.on("end", async () => {
      // Insertar lo que quede al final
      if (lote.length > 0) {
        await insertarLote(lote);
        total += lote.length;
      }

      console.log("🎉 Carga completa, total:", total);
      resolve();
    });

    lr.on("error", reject);
  });
}

// ---------------------------------------
// FUNCION QUE INSERTA EL LOTE EN MYSQL
// ---------------------------------------
function insertarLote(lote) {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO firmas (guia, planilla, firma_url, fecha_creacion)
      VALUES ?
      ON DUPLICATE KEY UPDATE
        planilla = VALUES(planilla),
        firma_url = VALUES(firma_url),
        fecha_creacion = VALUES(fecha_creacion)
    `;

    db.query(sql, [lote], (err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

// ---------------------------------------
// ENDPOINT VER REGISTROS
// ---------------------------------------
app.get("/registros", (req, res) => {
  db.query("SELECT * FROM firmas LIMIT 200", (err, rows) => {
    if (err) return res.status(500).json({ error: "Error consultando MySQL" });
    res.json(rows);
  });
});

// ---------------------------------------
// INICIAR SERVIDOR
// ---------------------------------------
app.listen(PORT, async () => {
  console.log(`🚀 Servidor activo en http://localhost:${PORT}`);
  console.log("⏳ Cargando archivo por lotes, sin usar RAM...");

  await cargarTXTporLotes();
});