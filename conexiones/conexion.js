const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "registrofirmas"
});

db.connect(err => {
  if (err) {
    console.error("Error conectando a MySQL:", err);
    return;
  }
  console.log("Conectado a MySQL ✔");
});
