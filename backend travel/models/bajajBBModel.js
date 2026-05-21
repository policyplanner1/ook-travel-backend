const pool = require("../config/db");

const DEFAULT_TABLE_NAME = "bajaj_bharat_bhraman";

const bajajBBModel = {
  async getDetailsByNoOfDays(noOfDays, tableName = DEFAULT_TABLE_NAME) {
    if (!Number.isInteger(noOfDays) || noOfDays <= 0) {
      throw new Error("Invalid no_of_days value");
    }

    if (!/^[a-z0-9_]+$/i.test(tableName)) {
      throw new Error("Invalid table name");
    }

    const query = `
      SELECT
        id,
        no_of_days,
        premium,
        basic_coverage,
        loss_of_checked_baggage,
        personal_liability,
        trip_delay,
        hospitalization_daily_allowance,
        trip_cancellation,
        trip_curtailment,
        delay_of_checked_baggage,
        track_a_baggage_service,
        home_burglary_insurance,
        bounced_hotel,
        loss_of_baggage,
        emergency_hotel_extension,
        accidental_hospitalization_expenses,
        emergency_medical_evacuation
      FROM \`${tableName}\`
      WHERE no_of_days = ?
      LIMIT 1
    `;

    const [rows] = await pool.query(query, [noOfDays]);
    return rows.length ? rows[0] : null;
  },
};

module.exports = bajajBBModel;
