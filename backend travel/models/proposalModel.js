const db = require('../config/db');

// Fetch Proposal JSON using plan_id
exports.getProposalJson = async (plan_id) => {
    const [rows] = await db.execute('SELECT proposal_json FROM payload_json WHERE plan_id = ?', [plan_id]);
    return rows[0]?.proposal_json || null;
};

// Save request and response data into travel_req_res table or update if UUID exists
exports.saveRequestResponse = async (data) => {
    const { UUID, company_id, plan_id, proposal_req, proposal_res, created_by } = data;

    // Check if the UUID already exists in the database
    const [existingRecord] = await db.execute(`
        SELECT * FROM travel_req_res WHERE uuid = ?
    `, [UUID]);

    if (existingRecord.length > 0) {
        // If the record exists, update it
        const [result] = await db.execute(`
            UPDATE travel_req_res
            SET proposal_req = ?, proposal_res = ?
            WHERE uuid = ? AND created_by = ?
        `, [proposal_req, proposal_res, UUID, created_by]);

        return result.affectedRows;  // Returns the number of affected rows
    } else {
        // If the record doesn't exist, insert a new one
        const [result] = await db.execute(`
            INSERT INTO travel_req_res 
            (uuid, company_id, plan_id, proposal_req, proposal_res, created_by)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [UUID, company_id, plan_id, proposal_req, proposal_res, created_by]);

        return result.insertId;  // Returns the insertId of the new record
    }
};
