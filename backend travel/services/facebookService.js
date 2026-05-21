const axios = require('axios');

const GRAPH_VERSION = process.env.FB_GRAPH_API_VERSION || 'v23.0';
const PAGE_ACCESS_TOKEN = process.env.FB_PAGE_ACCESS_TOKEN;

if (!PAGE_ACCESS_TOKEN) {
  console.warn('[facebookService] Missing FB_PAGE_ACCESS_TOKEN in .env');
}

/**
 * Fetch lead details by lead ID.
 * Returns the lead with field_data array and useful metadata.
 */
async function fetchLeadById(leadId) {
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${leadId}`;
  const params = {
    access_token: PAGE_ACCESS_TOKEN,
    fields: [
      'id',
      'ad_id','ad_name',
      'campaign_id','campaign_name',
      'form_id',
      'created_time',
      'field_data'
    ].join(',')
  };
  const { data } = await axios.get(url, { params });
  return data;
}


/**
 * Convert field_data array -> object map { fieldName: value }
 */
function normalizeFieldData(fieldDataArr = []) {
  const obj = {};
  for (const item of fieldDataArr) {
    // item.values is usually an array; take first or join
    if (Array.isArray(item.values)) {
      obj[item.name] = item.values.length === 1 ? item.values[0] : item.values.join(', ');
    } else {
      obj[item.name] = item.values || null;
    }
  }
  return obj;
}

module.exports = {
  fetchLeadById,
  normalizeFieldData
};
