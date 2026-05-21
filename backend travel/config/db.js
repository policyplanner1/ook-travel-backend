// const mysql = require('mysql2');
// db.js
require('dotenv').config();
const mysql = require('mysql2');

// Create a MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 10,
});

// Check if the connection to the database is successful
pool.getConnection((err, connection) => {
    if (err) {
        console.error('Database connection error:', err.message);
    } else {
        console.log('Database connected successfully!');
        connection.release();  // Release the connection back to the pool
    }
});

module.exports = pool.promise();  // Return promise for async/await support
