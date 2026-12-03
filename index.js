/* Python Implementation, comment out js implementaion below before running

    const spawn = require("child_process").spawn;
    // you can add arguments with spawn('python',["path/to/script.py", arg1, arg2, ...])
    const pythonProcess = spawn('python',["database_manager.py"]);

*/

const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("database/data_source.db");

const express = require("express");
const path = require("path");
const app = express();
app.use(express.static(path.join(__dirname, "public")));
let bodyParser = require("body-parser");
app.use(bodyParser.urlencoded({ extended: false }));

app.get("/", function (req, res) {
  res.sendFile(path.join(__dirname, "public/index.html"));
  res.sendFile(path.join(__dirname, "public/add.html"));
});

app.post("/add.html", function (req, res) {
  db.serialize(() => {
    db.run(
      "INSERT INTO contact_list(email,name) VALUES(?,?)",
      [req.body.email, req.body.name],
      function (err) {
        if (err) {
          return console.log(err.message);
        }
        res.send(
          "Thank you " +
            req.body.name +
            " we have added your email " +
            req.body.email +
            " to our distribution list."
        );
      }
    );
  });
});

app.get('/search', (req, res) => {
    const searchQuery = (req.query.q || '').trim();
    const typeQuery = (req.query.searchBy);

    let sql;
    let params;

    if (typeQuery == "location") {
        sql = `SELECT * FROM carparks WHERE street LIKE ? OR suburb LIKE ? OR city LIKE ? LIMIT 21`;
        params = [`%${searchQuery}%`, `%${searchQuery}%`, `%${searchQuery}%`];
    }
    else {
        sql = `SELECT * FROM carparks WHERE ${typeQuery} LIKE ? LIMIT 22`;
        params = [`%${searchQuery}%`]
    }
    const all = db.all(sql, params, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});


app.listen(3454, () =>
  console.log(
    "Server is running on Port 3454, visit http://localhost:3454/ or http://127.0.0.1:3454 to access your website"
  )
);
