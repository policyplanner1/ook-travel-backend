const proposalService = require('../services/proposalService');
const dateUtil = require('../utils/dateUtil');
const { BAGIC_USERNAME, BAGIC_PASSWORD } = require('../config/apiKeys');

// Controller function to process the Proposal API request using session data
exports.processProposal = async (req, res) => {
    try {
        let { UUID, quote_no, user_id, company_id, plan_id, title, firstName, middleName, lastName, dob, docNumber, gender, userPhone, email, state, city, pincode, maritalstatus, streetname, building, nomineename, fromDate, toDate } = req.body;

        // Step 1: Fetch user details from session and CKYC data from session
        // const user = req.session.user;
        // const ckycResponse = req.session.ckycResponse;

        // if (!user || !ckycResponse) {
        //     return res.status(404).json({ message: 'User or CKYC data not found in session' });
        // }

        // Convert dates
        const age = dateUtil.calculateAge(dob);
        fromDate = dateUtil.formatToDDMMMYYYY(fromDate);
        toDate = dateUtil.formatToDDMMMYYYY(toDate);

        proposalPayload = {
            BAGIC_USERNAME,
            BAGIC_PASSWORD,
            UUID,
            quote_no,
            user_id,  // Using user_id from session
            docNumber: docNumber,  // Assuming docNumber is part of CKYC response
            dob: dob,  // Using dob from CKYC response
            title: title,
            firstname: firstName,
            lastname: lastName,
            middlename: middleName,
            fullname: `${firstName} ${middleName} ${lastName}`,
            age,
            gender,
            userPhone,
            email,
            state,
            city,
            pincode,
            maritalstatus,
            streetname,
            building,
            nomineename,
            fromDate,
            toDate,
            returnUrl: `https://policyplanner.com/travel-insurance/payment/bajaj-return?uuid=${UUID}`, // Redirect URL after payment
        }

        // Step 4: Call the Proposal service to send the request to the Proposal API
        const proposalResponse = await proposalService.sendProposalRequest(UUID, user_id, company_id, plan_id, proposalPayload);

        // Step 5: Return the response to the client
        res.status(200).json({
            message: 'Proposal processed successfully',
            proposalResponse
        });

    } catch (err) {
        console.error('Error processing Proposal:', err);
        res.status(500).json({ message: 'Failed to process Proposal' });
    }
};
