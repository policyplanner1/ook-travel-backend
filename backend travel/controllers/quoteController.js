const insuranceService = require('../services/insuranceService');

// Create a quote
const createQuote = async (req, res) => {
    try {
        const { quoteDetails } = req.body;

        if (!quoteDetails) {
            return res.status(400).json({ message: 'Quote details are required' });
        }

        // Call the service layer to fetch the quote from the third-party API
        const quote = await insuranceService.getInsuranceQuote(quoteDetails);

        res.status(201).json({ message: 'Quote created successfully', quote });
    } catch (err) {
        console.error('Error creating quote:', err);
        res.status(500).json({ message: 'Failed to create quote' });
    }
};

module.exports = { createQuote };
