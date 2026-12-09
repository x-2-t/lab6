import express from 'express';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

//setting up database connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PWD,
    database: process.env.DB_NAME,
    connectionLimit: 10,
    waitForConnections: true
});

//routes
app.get('/', (req, res) => {
    res.render('index')
});


//Displays form for input Author info
app.get("/author/new", (req, res) => {
    res.render("newAuthor");
});


//displays the list of all authors
app.get("/authors", async function (req, res) {
    let sql = `SELECT * 
               FROM q_authors
               ORDER BY lastName`;

    const [rows] = await pool.query(sql);
    res.render("authorList", { "authors": rows });
});


//gets the info for the selected author
app.get("/author/edit", async function (req, res) {
    let authorId = req.query.authorId;
    let sql = `SELECT *,
              DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
              DATE_FORMAT(dod, '%Y-%m-%d') dodISO
              FROM q_authors
              WHERE authorId = ${authorId}`;

    const [rows] = await pool.query(sql);
    res.render("editAuthor", { "authorInfo": rows });
});


//updates the author info
app.post("/author/edit", async function (req, res) {
    let sql = `UPDATE q_authors
                  SET firstName = ?,
                  lastName = ?,
                  dob = ?,
                  dod = ?,
                  sex = ?,
                  profession = ?,
                  country = ?,
                  portrait = ?,
                  biography = ?
                  WHERE authorId = ?`;
    let params = [req.body.fName,
    req.body.lName,
    req.body.dob,
    req.body.dod || null,
    req.body.sex,
    req.body.profession,
    req.body.country,
    req.body.portrait,
    req.body.biography,
    req.body.authorId];

    const [rows] = await pool.query(sql, params);
    res.redirect("/authors");
});


//Deletes the selected author from the database
app.get("/author/delete", async function (req, res) {

    let authorId = req.query.authorId;
    let sql = `DELETE 
              FROM q_authors
              WHERE authorId = ?`;

    const [rows] = await pool.query(sql, [authorId]);
    res.redirect("/authors");
});




//inserts new author info into the database. Displays confirmation msg.
app.post("/author/new"
    , async function (req, res) {
        let fName = req.body.fName;
        let lName = req.body.lName;
        let birthDate = req.body.birthDate;
        let deathDate = req.body.deathDate || null;
        let sex = req.body.sex;
        let profession = req.body.profession;
        let country = req.body.country;
        let portrait = req.body.portrait;
        let biography = req.body.biography;

        let sql = `INSERT INTO q_authors
(firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        let params = [fName, lName, birthDate, deathDate, sex, profession, country, portrait, biography];
        const [rows] = await pool.query(sql, params);
        res.render("newAuthor", { "message": "Author added!" });
    });



//form for the user to input quotes
app.get("/quote/new", async function (req, res) {

    let sql = `SELECT authorId, firstName, lastName
               FROM q_authors
               ORDER BY lastName`;

    const [authors] = await pool.query(sql);

    sql = `SELECT DISTINCT category
           FROM q_quotes
           ORDER BY category`;

    const [categories] = await pool.query(sql);

    res.render("newQuote", { "authors": authors, "categories": categories });
});


//Inserts new quote into the database
app.post("/quote/new", async function (req, res) {

    let quote = req.body.quote;
    let authorId = req.body.authorId;
    let category = req.body.category;
    let likes = req.body.likes || null;


    let sql = `INSERT INTO q_quotes
               (quote, authorID, category, likes)
               VALUES (?, ?, ?, ?)`;

    let params = [quote, authorId, category, likes];
    const [rows] = await pool.query(sql, params);
    res.redirect("/quote/new");
});


//displays the list of quotes, adds the authors name
app.get("/quotes", async function (req, res) {

    let sql = `SELECT *
              FROM q_quotes
              NATURAL JOIN q_authors
              ORDER BY lastName`;

    const [rows] = await pool.query(sql);

    res.render("quoteList", { "quotes": rows });
});


//gets the info for the selected quote
app.get("/quote/edit", async function (req, res) {

    let quoteId = req.query.quoteId;

    let sql = `SELECT *
              FROM q_quotes
              WHERE quoteId = ?`;

    const [rows] = await pool.query(sql, [quoteId]);

    sql = `SELECT authorId, firstName, lastName
          FROM q_authors
          ORDER BY lastName`;

    const [authors] = await pool.query(sql);

    sql = `SELECT DISTINCT category
          FROM q_quotes
          ORDER BY category`;


    const [categories] = await pool.query(sql);

    res.render("editQuote", { "quoteInfo": rows, "authors": authors, "categories": categories });
});



//Updates the selected quote
app.post("/quote/edit", async function (req, res) {

    let sql = `UPDATE q_quotes
              SET quote = ?, authorId = ?, category = ?, likes = ?
              WHERE quoteId = ?`;

    let params = [req.body.quote, req.body.authorId, req.body.category, req.body.likes || null, req.body.quoteId];

    const [rows] = await pool.query(sql, params);

    res.redirect("/quotes");
});


//deletes the quote from the database
app.get("/quote/delete", async function (req, res) {

    let quoteId = req.query.quoteId;

    let sql = `DELETE
               FROM q_quotes
               WHERE quoteId = ?`;

    const [rows] = await pool.query(sql, [quoteId]);

    res.redirect("/quotes");
})




app.get("/dbTest", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});//dbTest

app.listen(3000, () => {
    console.log("Express server running")
})

