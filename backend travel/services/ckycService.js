const axios = require('axios');
const ckycModel = require('../models/ckycModel');
const payloadUtil = require('../utils/payloadUtil');
const { CKYC_ENCRYPT_URL, CKYC_VALIDATE_URL, BusinessCorelationId, Auth, CKYC_DECRYPT_URL, CKYC_SECRET_KEY, CKYC_IV } = require('../config/apiKeys');

// Helper function to encrypt CKYC data
const encryptCkycData = async (data) => {
    const payload = {
        data: JSON.stringify(data),
        secretKey: CKYC_SECRET_KEY,
        iv: CKYC_IV
    };

    // console.log('Encrypting CKYC data with payload:', payload); // Log the payload being sent for encryption

    try {
        const response = await axios.post(CKYC_ENCRYPT_URL, payload, { headers: { 'Content-Type': 'application/json' } });
        return response.data;
    } catch (error) {
        // console.error('Error encrypting CKYC data:', error);
        throw new Error('Failed to encrypt CKYC data');
    }
};

// Helper function to validate CKYC data
const validateCkycData = async (encryptedPayload) => {
    const payload = {
        payload: encryptedPayload
    };


    try {
        const response = await axios.post(CKYC_VALIDATE_URL, payload, { headers: { 'Content-Type': 'application/json', BusinessCorelationId, Auth } });
        // console.log('*******************CKYC Validation API Response:', response.data);
        return response.data;
    } catch (error) {
        console.error('Error validating CKYC data:', error);
        throw new Error('Failed to validate CKYC data');
    }
};

// Helper function to decrypt CKYC data
const decryptCkycData = async (encryptedPayload) => {
    const payload = {
        payload: encryptedPayload,
        secretKey: CKYC_SECRET_KEY,
        iv: CKYC_IV
    };

    try {

        // console.log('Decrypting CKYC data with payload:',CKYC_DECRYPT_URL, payload); // Log the payload being sent for decryption
        const response = await axios.post(CKYC_DECRYPT_URL, payload, { headers: { 'Content-Type': 'application/json' } });
        return response.data;
    } catch (error) {
        // console.error('Error decrypting CKYC data:', error);
        throw new Error('Failed to decrypt CKYC data');
    }
};

// Main function to process CKYC for each company
exports.processCkyc = async (UUID, userId, angularPayload) => {
    // Step 1: Fetch valid companies and their plan_ids
    const companies = await ckycModel.getValidCompanies();

    for (const company of companies) {
        const { company_id, plan_id } = company;

        // Step 2: Fetch the CKYC JSON template for the company plan
        const ckycJson = await ckycModel.getCkycJson(plan_id);
        if (!ckycJson) {
            console.log(`No CKYC JSON found for plan_id: ${plan_id}`);
            continue;
        }

        // Step 3: Replace values in the CKYC JSON with values from the Angular payload
        let updatedCkycJson = JSON.parse(ckycJson);  // Assuming it's a JSON string

        updatedCkycJson = payloadUtil.payload(updatedCkycJson, angularPayload);
        // console.log('Updated CKYC JSON:', updatedCkycJson);

        // Step 4: Encrypt CKYC data
        const encryptedData = await encryptCkycData(updatedCkycJson);
        // console.log('Encrypted CKYC Data:', encryptedData);

        // Step 5: Validate the CKYC data with the second API
        const validationResponse = await validateCkycData(encryptedData.payload);
        // console.log('Validation Response:', validationResponse);

        // Step 6: Decrypt the CKYC data to get the final response
        const decryptedResponse = await decryptCkycData(validationResponse.payload);
        const ckycData = JSON.parse(decryptedResponse.data);

        // console.log('CKYC Response:', ckycData);

        // Step 7: Save all the request and response data into the database
        const travelData = {
            UUID,
            company_id,
            plan_id,
            ckyc_req: JSON.stringify(updatedCkycJson),
            ckyc_res: JSON.stringify(ckycData),
            created_by: userId
        };

        await ckycModel.saveRequestResponse(travelData);

        // Step 8: Store CKYC response in session for later use
        return {
            ...ckycData,
            company_id,
            plan_id
        };  // Returning the decrypted CKYC response
    }
};