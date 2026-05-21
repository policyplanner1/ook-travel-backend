const db = require('../config/db');

// Fetch companies with status = 1 and policy_type like '% %'
exports.getValidCompanies = async () => {
    const [rows] = await db.execute(`
        SELECT cs.company_id, cp.plan_id, cs.policy_type 
        FROM company_status_3 cs
        JOIN company_premium cp ON cs.company_id = cp.company_id
        WHERE cs.status = 1 AND cs.policy_type LIKE '%Travel%' AND cp.status = 1
    `);
    return rows;
};

// Fetch CKYC JSON using plan_id
exports.getCkycJson = async (plan_id) => {
    const [rows] = await db.execute('SELECT ckyc_json FROM payload_json WHERE plan_id = ?', [plan_id]);
    return rows[0]?.ckyc_json || null;
};

// Save request/response data in travel_req_res table
exports.saveTravelRequestResponse = async (data) => {
    const { company_id, plan_id, quote_req, quote_res, ckyc_req, ckyc_res, proposal_req, proposal_res, payment_req, payment_res, policy_req, policy_res, created_by } = data;
    const [result] = await db.execute(`
        INSERT INTO travel_req_res 
        (company_id, plan_id, quote_req, quote_res, ckyc_req, ckyc_res, proposal_req, proposal_res, payment_req, payment_res, policy_req, policy_res, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [company_id, plan_id, quote_req, quote_res, ckyc_req, ckyc_res, proposal_req, proposal_res, payment_req, payment_res, policy_req, policy_res, created_by]);

    return result.insertId;
};

// Save request and response data into travel_req_res table
// exports.saveRequestResponse = async (data) => {
//     const { UUID, company_id, plan_id, ckyc_req, ckyc_res, created_by } = data;
//     const [result] = await db.execute(`
//         INSERT INTO travel_req_res 
//         (uuid, company_id, plan_id, ckyc_req, ckyc_res, created_by)
//         VALUES (?, ?, ?, ?, ?, ?)
//     `, [UUID, company_id, plan_id, ckyc_req, ckyc_res, created_by]);

//     return result.insertId;
// };

// Save request and response data into travel_req_res table or update if UUID exists
exports.saveRequestResponse = async (data) => {
    const { UUID, company_id, plan_id, ckyc_req, ckyc_res, created_by } = data;

    // Check if the UUID already exists in the database
    const [existingRecord] = await db.execute(`
        SELECT * FROM travel_req_res WHERE uuid = ?
    `, [UUID]);

    if (existingRecord.length > 0) {
        // If the record exists, update it
        const [result] = await db.execute(`
            UPDATE travel_req_res
            SET ckyc_req = ?, ckyc_res = ?
            WHERE uuid = ?
        `, [ckyc_req, ckyc_res, UUID]);

        return result.affectedRows;  // Returns the number of affected rows
    } else {
        // If the record doesn't exist, insert a new one
        const [result] = await db.execute(`
            INSERT INTO travel_req_res 
            (uuid, company_id, plan_id, ckyc_req, ckyc_res, created_by)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [UUID, company_id, plan_id, ckyc_req, ckyc_res, created_by]);

        return result.insertId;  // Returns the insertId of the new record
    }
};
