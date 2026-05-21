const ckycService = require('../services/ckycService');
const userModel = require('../models/userModel');
const dateUtil = require('../utils/dateUtil');
const commonUtil = require('../utils/commonUtil');
const { BAGIC_USERNAME, BAGIC_PASSWORD } = require('../config/apiKeys');

const { v4: uuidv4 } = require('uuid');

// Controller function to process CKYC and set the session with user data
exports.processCKYC = async (req, res) => {
    try {
        let { docNumber, dob, userPhone } = req.body; // Extracting the Angular payload and userPhone

        // Generate a new UUID
        const UUID = uuidv4();
        
        dob = dateUtil.formatToDDMMMYYYY(dob);
        
        // Example: generate unique CKYC reference number
        const quote_no = commonUtil.generateUnique10DigitNumberSecure();

        // Fetch user details using the User_Phone column from the travel_user table
        const user = await userModel.getUserByPhone(userPhone);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Set user data in session
        req.session.user = {
            quote_no,
            user_id: user.User_id,
            name: user.User_Fname,
            email: user.User_Email,
            userPhone: user.User_Phone, // Assuming User_Phone is the phone number column
        };

        angularPayload = {
            quote_no,
            docNumber,
            dob,
            BAGIC_USERNAME,
            BAGIC_PASSWORD,
        };

        // Process CKYC using the service (this will be explained in the next section)
        const ckycResponse = await ckycService.processCkyc(UUID, user.User_id, angularPayload);

        // Add dob to the ckycResponse
        ckycResponse.UUID = UUID;
        ckycResponse.dob = dob;  // Adding the dob to the ckycResponse object

        // Save CKYC response in session for use in the next step (like Proposal)
        req.session.ckycResponse = ckycResponse;

        res.status(200).json({
            status: 'success',
            message: 'CKYC process completed',
            UUID,
            quote_no,
            userPhone,
            user_id: user.User_id,
            ckycResponse
        });
    } catch (err) {
        // console.error('Error processing CKYC:', err);
        res.status(500).json({ message: 'Failed to process CKYC' });
    }
};