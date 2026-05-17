// Sample Indian Location Data (Truncated for performance, focusing on key regions mentioned)
const locationData = {
  states: [
    { name: 'Andhra Pradesh', code: 'AP' },
    { name: 'Telangana', code: 'TS' },
    { name: 'Karnataka', code: 'KA' },
    { name: 'Maharashtra', code: 'MH' },
    { name: 'Tamil Nadu', code: 'TN' },
    { name: 'Kerala', code: 'KL' },
    { name: 'Gujarat', code: 'GJ' },
    { name: 'Rajasthan', code: 'RJ' },
    { name: 'Delhi', code: 'DL' },
    { name: 'Uttar Pradesh', code: 'UP' }
  ],
  districts: {
    'Andhra Pradesh': [
      { name: 'Krishna' },
      { name: 'Guntur' },
      { name: 'Visakhapatnam' },
      { name: 'East Godavari' },
      { name: 'West Godavari' },
      { name: 'Chittoor' },
      { name: 'Nellore' }
    ],
    'Telangana': [
      { name: 'Hyderabad' },
      { name: 'Rangareddy' },
      { name: 'Medchal' },
      { name: 'Warangal' }
    ]
  },
  cities: {
    'Krishna': ['Vijayawada', 'Machilipatnam', 'Gudivada', 'Nuzvid'],
    'Guntur': ['Guntur', 'Tenali', 'Narasaraopet', 'Bapatla'],
    'Hyderabad': ['Charminar', 'Banjara Hills', 'Gachibowli', 'Kukatpally'],
    'Visakhapatnam': ['Gajuwaka', 'Anakapalle', 'Bheemunipatnam']
  }
};

module.exports = locationData;
