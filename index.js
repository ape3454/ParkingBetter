/* Python Implementation, comment out js implementaion below before running

    const spawn = require("child_process").spawn;
    // you can add arguments with spawn('python',["path/to/script.py", arg1, arg2, ...])
    const pythonProcess = spawn('python',["database_manager.py"]);

*/

/*
    query = `SELECT company_id, COUNT(id) from carparks GROUP BY company_id ORDER BY company_id ASC`;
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


app.use(
    session({
        secret: 'idk-some-key',
        resave: false,
        saveUninitialized: false,
        cookie: { maxAge: 1000 * 60 * 60 }
    })
    /* session attributes : {
        userId : { integer, id of user in database },
        name : { array<string> [first name in database, last name in database] }, 
        companyId : { integer, id of company in database },
        carparkId : { integer, id of carpark in database },
        } */
);

function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.redirect("/login");
    }
    next();
}

app.get("/", function (req, res) {
  res.sendFile(path.join(__dirname, "public/index.html"));
});

app.get("/auth-status", (req, res) => {
    const signedin = Boolean(req.session.userId);
    console.log(req.session.userId, req.session.name);
    res.json({
        signedIn: signedin,
        name: signedin ? req.session.name : null,
    })
})

app.get("/business-auth-status", (req, res) => {
    const signedin = Boolean(req.session.companyId);
    console.log(req.session.companyId, req.session.carparkId);
    res.json({
        signedIn: signedin,
        identity: signedin ? req.session.carparkId : null,
    })
})

app.get("/authentication", (req, res) => {
    res.redirect("/");
    console.log("Business 'Authentication' page not yet implemented.")
})

app.get("/loadUserProfile", (req, res) => {
        const query = `SELECT first_name, last_name, phone, email FROM users_public WHERE id = ?`;
        const params = [req.session.userId];
    db.get(query, params, async (err, user) => {
        if (err) {
            return res.status(500).json({ error: "Could not reach database" });
        }
        res.json(user);
    })
})

app.get("/profile", requireAuth, (req, res, next) => {
    next();
})

app.get("/search", (req, res) => {
    const searchQuery = (req.query.q || '').trim();
    const typeQuery = (req.query.searchBy);

    let query;
    let params;

    if (typeQuery == "location") {
        query = `SELECT p.*, c.logo, c.logo_mime_type FROM carparks AS p LEFT JOIN companies AS c ON c.company_id = p.company_id WHERE p.street LIKE ? OR p.suburb LIKE ? OR p.city LIKE ? ORDER BY p.name ASC LIMIT 15`;
        params = [`%${searchQuery}%`, `%${searchQuery}%`, `%${searchQuery}%`];
    }
    else {
        query = `SELECT p.*, c.logo, c.logo_mime_type FROM carparks AS p LEFT JOIN companies AS c ON c.company_id = p.company_id WHERE p.${typeQuery} LIKE ? ORDER BY name ASC LIMIT 15`;
        params = [`%${searchQuery}%`];
    }
    const all = db.all(query, params, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});

app.get("/search-advanced", (req, res) => {
    const { location, carparkName, company, capacity1, capacity2, pageLimit, page } = req.query;
    console.log(req.query, "this query");
    
    try {
        const query = `SELECT p.*, c.logo, c.logo_mime_type FROM carparks AS p LEFT JOIN companies AS c ON c.company_id = p.company_id WHERE p.name LIKE ? AND (p.street LIKE ? OR p.suburb LIKE ? OR p.city LIKE ?) AND p.company LIKE ? AND p.capacity BETWEEN ? AND ? ORDER BY p.free_capacity DESC`;
        const params = [`%${carparkName}%`, `%${location}%`, `%${location}%`, `%${location}%`, `%${company}%`, `${Math.min(+capacity1, +capacity2)}`, `${Math.max(+capacity1, +capacity2)}`];
        
        console.log(query, params);

        const all = db.all(query, params, (err, rows) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            const totalResults = rows.length;
            const totalPages = Math.ceil(totalResults / pageLimit) || 1;
            const pageNumber = Math.min(page, totalPages);
            const startIndex = (pageNumber - 1) * +pageLimit;
            const rowsDisplay = rows.slice(startIndex, startIndex + +pageLimit);
            console.log(totalResults, totalPages, pageNumber, startIndex, pageLimit);

            res.json({
                results: rowsDisplay,
                pagination: {
                    pageNumber,
                    totalPages,
                    totalResults,
                    pageLimit
                }
            });
        })
    }
    catch (error) {
        res.status(500).json({ error: "Server error." });
        console.log(error);
    }
})

app.get("/history-search", (req, res) => {
    const userId = req.session.userId;

    try {
        const query = `SELECT * FROM bookings WHERE user_id = ? ORDER BY MIN(ABS(booked_time - unixepoch("now")), ABS(book_until - unixepoch("now"))) ASC LIMIT 3`;
        const params = [userId];

        const all = db.all(query, params, (err, rows) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(rows);
        })
    }
    catch (error) {
        res.status(500).json({ error: "Server error." });
        console.log(error);
    }
})

app.get("/carpark/:id", (req, res) => {
    res.sendFile(path.join(__dirname, "public/carpark.html"))
})

app.get("/booking/:id", (req, res) => {
    res.sendFile(path.join(__dirname, "public/booking.html"))
})

app.get("/go-back", (req, res) => {
    const previousPage = req.get("Referrer") || '/';
    res.redirect(previousPage);
})

app.use(express.static(path.join(__dirname, "public"), {
    extensions: ['html'],
    maxAge: "1y",
    immutable: true,
}));

app.get("/carpark-get/:id", (req, res) => {
    const query = `SELECT * FROM carparks WHERE id = ?`;
    const params = [req.params.id];

    db.get(query, params, (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.status(404).json({ error: "Carpark Not Found" });
        }
        res.json(row);
    })
})

app.post("/payment", (req, res) => {
    res.redirect("/payment");
})

app.post("/book-pay", async (req, res) => {
    /* Retrieve form values, and insert into 'bookings' database */
})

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

        const query = `INSERT INTO users_public (id, first_name, last_name, phone, email, password) VALUES ((SELECT IFNULL(MAX(id), 0) + 1 FROM users_public), ?, ?, ?, ?, ?)`;
        const params = [fName, lName, phone, email, hashedPassword]
        console.log(query, params);
        db.run(query, params, function (err) {
            if (err) {
                console.log(err);
                if (err.message.includes("UNIQUE constraint failed")) {
                    return res.status(400).json({ error: "Phone or Email is already linked to an account." });
                }
                else {
                    return res.status(500).json({ error: "Database error." });
                }
            }

            req.session.userId = this.lastID;
            req.session.name = [fName, lName];
            res.json({ redirectUrl: "/" });
        });
    }
    catch (error) {
        res.status(500).json({ error: "Server error." });
    }
});

app.post("/login", (req, res) => {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
        return res.status(400).json({ error: "Username and Password are required." })
    }

    const query = `SELECT * FROM users_public WHERE phone = ? OR email = ?`;
    const params = [identifier, identifier];
    db.get(query, params, async (err, user) => {
        if (err) {
            return res.status(500).json({ error: "Server error. Please try again." });
        }
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: "Invalid login or password." });
        }

        req.session.userId = user.id;
        req.session.name = [user.first_name, user.last_name];
        console.log(req.session, user);
        res.json({ redirectUrl: "/" });
    });
});

app.post("/updateDetails", async (req, res) => {
    const { fName, lName, phone, email, oldPassword, newPassword, newPasswordConf } = req.body;
    if (!fName || !lName || !phone) {
        return res.status(400).json({ error: "First name, Last name, and Phone are required." });
    }
    const user = req.session.userId;

    var updateQuery = `UPDATE users_public SET first_name = ?, last_name = ?, phone = ?, email = ?`;
    var updateParams = [fName, lName, phone, email];

    if (oldPassword || newPassword || newPasswordConf) {
        if (!oldPassword || !newPassword || !newPasswordConf) {
            return res.status(400).json({ error: "The previous password and new password are required." });
        }
        else if (newPassword != newPasswordConf) {
            return res.status(400).json({ error: "The new passwords must match." });
        }

        const retrieveQuery = `SELECT password FROM users_public WHERE id = ?`;
        const retrieveParams = [user];
        
        try {
            const user = await new Promise((resolve, reject) => {
                db.get(retrieveQuery, retrieveParams, (err, user) => {
                    if (err) reject(err);
                    else resolve(user);
                });
            });

            if (!(await bcrypt.compare(oldPassword, user.password))) {
                return res.status(401).json({ error: "Old password is incorrect." });
            }

            const hashedNewPassword = await bcrypt.hash(newPassword, 10);
            updateQuery += `, password = ?`;
            updateParams.push(hashedNewPassword);
        }
        catch (err) {
            return res.status(500).json({ error: "Server error. Please try again." });
        }
        console.log("about to happen");
        console.log("happened");
    }

    updateQuery += ` WHERE id = ?`;
    updateParams.push(user);
    console.log("another happeninng");
    db.run(updateQuery, updateParams, function (err) {
        if (err) {
            console.log(err);
            if (err.message.includes("UNIQUE constraint failed")) {
                const match = err.message.match(/UNIQUE constraint failed:\s*(.+)/);
                if (match) {
                    const errored = match[1].split(',').map(col => col.trim().split('.').pop());
                    return res.status(400).json({ error: `${errored.join(", ")} already linked to an account.` });
                }
            }
            else {
                return res.status(400).json({ error: err });
            }
        }
        req.session.name = [fName, lName];
        console.log("another finished");
        res.json({ message: "Details updated" })
    });
});

app.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ message: "Could not log out" });
        }
        res.clearCookie("connect.sid")
        res.status(200).json({ message: "Logged out successfully" });
    });
});

app.listen(3454, () =>
  console.log(
    "Server is running on Port 3454, visit http://localhost:3454/ or http://127.0.0.1:3454 to access your website"
  )
);
