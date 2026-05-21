const db = require('../config/db');

// Get user data by phone number (User_Phone column in travel_user table)
// If the user doesn't exist, create a new user
exports.getUserByPhone = async (userPhone) => {
    // Step 1: Check if the user exists
    const [rows] = await db.execute('SELECT * FROM travel_user WHERE User_Phone = ?', [userPhone]);

    // If the user exists, return the user data
    if (rows.length > 0) {
        return rows[0];  // Return the first matching user
    }

    // Step 2: If the user doesn't exist, create a new user
    const newUser = {
        name: 'Unknown',  // You can set default values here, or pass them from the frontend payload
        email: 'unknown@example.com',  // Same for email or other fields you want to set by default
        User_Phone: userPhone,  // The phone number will be passed from the frontend
    };

    // Insert new user into the database
    const [insertResult] = await db.execute(`
        INSERT INTO travel_user (User_Fname, User_Email, User_Phone)
        VALUES (?, ?, ?)`, 
        [newUser.name, newUser.email, newUser.User_Phone]
    );

    // Step 3: Return the newly created user
    const [newUserRows] = await db.execute('SELECT * FROM travel_user WHERE User_id  = ?', [insertResult.insertId]);
    return newUserRows[0];  // Return the newly created user
};
