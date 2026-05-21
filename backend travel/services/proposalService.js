const axios = require('axios');
const proposalModel = require('../models/proposalModel');
const payloadUtil = require('../utils/payloadUtil');
const { PROPOSAL_REQUESTID_URL } = require('../config/apiKeys');

const axiosInstance = axios.create({
    timeout: 30000, // 30 seconds
});

// Function to send the Proposal API request
exports.sendProposalRequest = async (UUID, user_id, company_id, plan_id, proposalPayload) => {
    console.log('Proposal Payload 1:', proposalPayload);

    const proposalTemplate = await proposalModel.getProposalJson(plan_id);
    if (!proposalTemplate) {
        throw new Error('Proposal template not found');
    }

    let updatedProposalJson = JSON.parse(proposalTemplate);

    console.log('Proposal Template:', updatedProposalJson);

    updatedProposalJson = payloadUtil.payload(updatedProposalJson, proposalPayload);

    console.log('Proposal Payload 2:', updatedProposalJson);

    try {
                const startTime = Date.now();

        const response = await axiosInstance.post(PROPOSAL_REQUESTID_URL, updatedProposalJson,
            { headers: { 'Content-Type': 'application/json' } }
        );
        const endTime = Date.now();
        console.log(`API Response Time: ${endTime - startTime} ms`);

        console.log('Proposal API Response:', response.data);

        // Step 7: Save all the request and response data into the database
        const travelData = {
            UUID,
            company_id,
            plan_id,
            proposal_req: JSON.stringify(updatedProposalJson),
            proposal_res: JSON.stringify(response.data),
            created_by: user_id
        };

        await proposalModel.saveRequestResponse(travelData);

        return response.data;

    } catch (error) {
        console.error('Error sending Proposal request:', error.response?.data || error.message);
        throw new Error('Failed to send Proposal request');
    }
};
