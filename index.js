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
const bcrypt = require("bcrypt");
const session = require("express-session");

let bodyParser = require("body-parser");
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());

app.use((req, res, next) => {
    console.log(`[${req.method}] ${req.url}`);
    next();
})


app.use(
    session({
        secret: 'idk-some-key',
        resave: false,
        saveUninitialized: false,
        cookie: { maxAge: 1000 * 60 * 60 }
    })
);

function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.redirect("/login.html");
    }
    next();
}

app.get("/", function (req, res) {
  res.sendFile(path.join(__dirname, "public/index.html"));
});

app.get("/search", (req, res) => {
    const searchQuery = (req.query.q || '').trim();
    const typeQuery = (req.query.searchBy);

    let sql;
    let params;

    if (typeQuery == "location") {
        sql = `SELECT * FROM carparks WHERE street LIKE ? OR suburb LIKE ? OR city LIKE ? ORDER BY name ASC LIMIT 15`;
        params = [`%${searchQuery}%`, `%${searchQuery}%`, `%${searchQuery}%`];
    }
    else {
        sql = `SELECT * FROM carparks WHERE ${typeQuery} LIKE ? ORDER BY name ASC LIMIT 15`;
        params = [`%${searchQuery}%`]
    }
    const all = db.all(sql, params, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

app.use(express.static(path.join(__dirname, "public"), { extensions: ['html'] }));

app.post("/signup", async (req, res) => {
    const { fName, lName, email, phone, password, passwordConf} = req.body;

    if (!fName || !lName) {
        return res.status(400).json({ error: "First and last name are required." });
    }
    else if (!phone) {
        return res.status(400).json({ error: "Phone number is required." });
    }
    else if (!password) {
        return res.status(400).json({ error: "Password is required." });
    }
    else if (passwordConf != password) {
        return res.status(400).json({ error: "Passwords must match." });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const query = `INSERT INTO users_public (first_name, last_name, phone, email, password) VALUES (?, ?, ?, ?, ?)`;
        const params = [fName, lName, phone, email, hashedPassword]
        db.run(query, params, function (err) {
            if (err) {
                if (err.message.includes("UNIQUE constraint failed")) {
                    return res.status(400).send("Phone or Email is already linked to an account.");
                }
                return res.status(500).send("Database error.");
            }

            req.session.userId = this.lastID;
            req.session.name = [fName, lName];
            res.redirect('/');
        });
    }
    catch (error) {
        res.status(500).send("Server error.");
    }
});

app.post("/login", (req, res) => {
    const { identifier, password } = req.body;

    const query = `SELECT * FROM users_public WHERE phone = ? OR email = ?`;
    const params = [identifier, identifier];
    db.get(query, params, async (err, user) => {
        if (err) {
            return res.status(500).json("Server error. Please try again.");
        }
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: "Invalid login identifer or password." });/*maybe change 'login identifier' to something else, sounds ugly*/
        }

        req.session.userId = user.id;
        req.session.name = [user.fName, user.lName];
        res.redirect('/');
    });
});

app.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect('/');
    });
});

app.post("/add", function (req, res) {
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

app.listen(3454, () =>
  console.log(
    "Server is running on Port 3454, visit http://localhost:3454/ or http://127.0.0.1:3454 to access your website"
  )
);
