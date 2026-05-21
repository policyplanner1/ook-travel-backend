// utils/dateUtils.js

/**
 * Function to format a date to 'DD-MMM-YYYY' format.
 * @param {string | Date} dateInput - The input date (either string or Date object).
 * @returns {string} The formatted date in 'DD-MMM-YYYY' format.
 */
function formatToDDMMMYYYY(dateInput) {
    // Validate if input is not empty or undefined
    if (!dateInput) {
        throw new Error("Date input is required.");
    }

    // If the input is in DD/MM/YYYY format, split it into day, month, and year
    const dateParts = dateInput.split('/');  // e.g. "09/04/1999" -> ["09", "04", "1999"]
    if (dateParts.length === 3) {
        const day = dateParts[0];
        const month = parseInt(dateParts[1], 10) - 1;  // Subtract 1 because months are 0-indexed
        const year = dateParts[2];

        // Convert to Date object
        const date = new Date(year, month, day);

        // Check if the date is valid
        if (isNaN(date.getTime())) {
            throw new Error("Invalid date format.");
        }

        const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", 
                        "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

        // Get day, month, and year components
        const formattedDay = String(date.getDate()).padStart(2, '0');
        const formattedMonth = months[date.getMonth()];
        const formattedYear = date.getFullYear();

        // Return the formatted date
        return `${formattedDay}-${formattedMonth}-${formattedYear}`;
    } else {
        // Handle the case for Date objects or invalid formats
        const date = new Date(dateInput);
        if (isNaN(date.getTime())) {
            throw new Error("Invalid date format.");
        }

        const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", 
                        "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

        // Get day, month, and year components
        const day = String(date.getDate()).padStart(2, '0');
        const month = months[date.getMonth()];
        const year = date.getFullYear();

        // Return the formatted date
        return `${day}-${month}-${year}`;
    }
}


/**
 * Function to calculate age based on the date of birth (dob).
 * @param {string} dob - The date of birth (in any valid date format).
 * @returns {number} The calculated age.
 */
function calculateAge(dob) {
    const birthDate = new Date(dob);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();

    // Adjust age if the birthday hasn't occurred yet this year
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    return age;
}

module.exports = {
    formatToDDMMMYYYY,
    calculateAge
};
