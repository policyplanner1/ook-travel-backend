const bajajBBModel = require("../models/bajajBBModel");

exports.getPremium = async (req, res) => {
  try {
    const rawNoOfDays = req.body?.no_of_days ?? req.body?.noOfDays;
    const noOfDays = Number(rawNoOfDays);

    if (!Number.isInteger(noOfDays) || noOfDays <= 0) {
      return res.status(400).json({ error: "Valid no_of_days is required" });
    }

    const details = await bajajBBModel.getDetailsByNoOfDays(noOfDays);

    if (!details) {
      return res.status(404).json({
        error: `No Bharat Bhraman details found for no_of_days ${noOfDays}`,
      });
    }

    return res.json({
      product: "Bharat Bhraman",
      no_of_days: noOfDays,
      details,
    });
  } catch (err) {
    console.error("Error fetching Bajaj Bharat Bhraman details:", err);
    return res.status(500).json({ error: "Server error" });
  }
};
