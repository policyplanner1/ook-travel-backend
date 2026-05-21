// utils/deepReplace.js

// function payload(template, values) {
//     for (let key in template) {
//         // If the key is an object, call deepReplace recursively
//         if (typeof template[key] === 'object' && template[key] !== null && !Array.isArray(template[key])) {
//             payload(template[key], values);
//         } 
//         // If the key is a string, and there is a corresponding value in `values`
//         else if (typeof template[key] === 'string' && values.hasOwnProperty(template[key])) {
//             template[key] = values[template[key]];
//         }
//     }
// }

// module.exports = { payload };

function payload(template, values) {
    for (let key in template) {
        // If the key is an object, call payload recursively
        if (typeof template[key] === 'object' && template[key] !== null && !Array.isArray(template[key])) {
            payload(template[key], values); // Recursive call for nested objects
        } 
        // If the key is an array, loop through and replace values for array elements
        else if (Array.isArray(template[key])) {
            template[key].forEach((item, index) => {
                if (typeof item === 'object') {
                    payload(item, values); // Recursive call if item is an object
                } else if (typeof item === 'string' && values.hasOwnProperty(item)) {
                    template[key][index] = values[item]; // Replace the value in array
                }
            });
        }
        // If the key is a string and there is a corresponding value in `values`
        else if (typeof template[key] === 'string' && values.hasOwnProperty(template[key])) {
            template[key] = values[template[key]]; // Replace the value in the template
        }
    }
    return template; // Return the updated template
}

module.exports = { payload };
