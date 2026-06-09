require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const State = require('../models/State');
const District = require('../models/District');
const City = require('../models/City');

const STATE_CODES = {
  "Andhra Pradesh": "AP",
  "Arunachal Pradesh": "AR",
  "Assam": "AS",
  "Bihar": "BR",
  "Chhattisgarh": "CG",
  "Goa": "GA",
  "Gujarat": "GJ",
  "Haryana": "HR",
  "Himachal Pradesh": "HP",
  "Jharkhand": "JH",
  "Karnataka": "KA",
  "Kerala": "KL",
  "Madhya Pradesh": "MP",
  "Maharashtra": "MH",
  "Manipur": "MN",
  "Meghalaya": "ML",
  "Mizoram": "MZ",
  "Nagaland": "NL",
  "Odisha": "OD",
  "Punjab": "PB",
  "Rajasthan": "RJ",
  "Sikkim": "SK",
  "Tamil Nadu": "TN",
  "Telangana": "TG",
  "Tripura": "TR",
  "Uttar Pradesh": "UP",
  "Uttarakhand": "UK",
  "West Bengal": "WB",
  "Andaman and Nicobar Islands (UT)": "AN",
  "Chandigarh (UT)": "CH",
  "Dadra and Nagar Haveli and Daman and Diu (UT)": "DN",
  "Delhi (NCT)": "DL",
  "Jammu and Kashmir": "JK",
  "Ladakh (UT)": "LA",
  "Lakshadweep (UT)": "LD",
  "Puducherry (UT)": "PY"
};

const ADDITIONAL_PLACES = {
  "Punjab": {
    "Ludhiana": ["Ludhiana", "Khanna", "Jagraon", "Samrala", "Raikot", "Doraha", "Sahnewal"]
  },
  "Maharashtra": {
    "Mumbai City": ["Mumbai", "Colaba", "Dharavi"],
    "Mumbai Suburban": ["Mumbai", "Bandra", "Andheri", "Borivali", "Kurla"]
  },
  "Delhi (NCT)": {
    "New Delhi": ["New Delhi", "Connaught Place", "Chanakyapuri"],
    "Central Delhi": ["Central Delhi", "Karol Bagh", "Pahar Ganj"]
  },
  "Jammu and Kashmir": {
    "Srinagar": ["Srinagar", "Badgam"],
    "Jammu": ["Jammu", "Samba"]
  },
  "Ladakh (UT)": {
    "Leh": ["Leh", "Nubra"],
    "Kargil": ["Kargil", "Drass"]
  }
};

async function seed() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected!');

    // Read the raw JSON
    const rawJsonPath = path.join(__dirname, '../../client/src/data/states-and-districts-raw.json');
    if (!fs.existsSync(rawJsonPath)) {
      throw new Error(`Raw JSON not found at: ${rawJsonPath}`);
    }
    const rawData = JSON.parse(fs.readFileSync(rawJsonPath, 'utf8'));

    // Read and parse southIndiaPlaces.js using VM
    const southIndiaPlacesPath = path.join(__dirname, '../../client/src/data/southIndiaPlaces.js');
    if (!fs.existsSync(southIndiaPlacesPath)) {
      throw new Error(`South India places file not found at: ${southIndiaPlacesPath}`);
    }
    const fileContent = fs.readFileSync(southIndiaPlacesPath, 'utf8');
    const vmContext = {};
    vm.createContext(vmContext);
    const scriptCode = fileContent.replace(/export\s+const\s+SOUTH_INDIA_PLACES\s*=/, 'var SOUTH_INDIA_PLACES =');
    vm.runInContext(scriptCode, vmContext);
    const SOUTH_INDIA_PLACES = vmContext.SOUTH_INDIA_PLACES || {};

    // Standardize & Merge states from raw JSON
    let statesList = rawData.states.map(s => ({
      state: s.state,
      districts: [...s.districts]
    }));

    // Find and modify Jammu and Kashmir to remove Leh/Kargil
    const jkIndex = statesList.findIndex(s => s.state === 'Jammu and Kashmir');
    if (jkIndex !== -1) {
      statesList[jkIndex].districts = statesList[jkIndex].districts.filter(d => d !== 'Leh' && d !== 'Kargil');
    }

    // Merge Dadra and Nagar Haveli (UT) and Daman and Diu (UT)
    const dnhIndex = statesList.findIndex(s => s.state === 'Dadra and Nagar Haveli (UT)');
    const ddIndex = statesList.findIndex(s => s.state === 'Daman and Diu (UT)');
    let mergedDnhDdDistricts = [];
    if (dnhIndex !== -1) mergedDnhDdDistricts.push('Dadra & Nagar Haveli');
    if (ddIndex !== -1) mergedDnhDdDistricts.push('Daman', 'Diu');

    // Remove the individual ones
    statesList = statesList.filter(s => s.state !== 'Dadra and Nagar Haveli (UT)' && s.state !== 'Daman and Diu (UT)');

    // Add merged Dadra and Nagar Haveli and Daman and Diu (UT)
    statesList.push({
      state: "Dadra and Nagar Haveli and Daman and Diu (UT)",
      districts: mergedDnhDdDistricts
    });

    // Add Ladakh (UT)
    statesList.push({
      state: "Ladakh (UT)",
      districts: ["Leh", "Kargil"]
    });

    // Add Andaman and Nicobar Islands (UT)
    statesList.push({
      state: "Andaman and Nicobar Islands (UT)",
      districts: ["Nicobar", "North and Middle Andaman", "South Andaman"]
    });

    console.log(`Prepared ${statesList.length} states/UTs for seeding.`);

    // Clear existing collections to make it safely re-runnable (idempotent)
    console.log('Clearing existing State, District, and City collections...');
    await State.deleteMany({});
    await District.deleteMany({});
    await City.deleteMany({});
    console.log('Collections cleared.');

    let stateCount = 0;
    let districtCount = 0;
    let cityCount = 0;

    const stateDocs = [];
    const districtDocs = [];
    const cityDocs = [];

    for (const row of statesList) {
      const stateName = row.state;
      const stateCode = STATE_CODES[stateName];
      if (!stateCode) {
        console.warn(`WARNING: No state code found for state "${stateName}". Skipping.`);
        continue;
      }

      // Determine type
      let type = 'state';
      if (stateName.endsWith('(UT)') || stateName.endsWith('(NCT)') || stateName === 'Jammu and Kashmir') {
        type = 'union_territory';
      }

      stateDocs.push({
        name: stateName,
        code: stateCode,
        type: type,
        isActive: true
      });
      stateCount++;

      for (const distName of row.districts) {
        districtDocs.push({
          name: distName,
          stateName: stateName,
          stateCode: stateCode,
          isActive: true
        });
        districtCount++;

        // Determine cities for this district
        let citiesForDistrict = [];
        const statePlaces = SOUTH_INDIA_PLACES[stateName] || ADDITIONAL_PLACES[stateName];
        if (statePlaces && statePlaces[distName]) {
          citiesForDistrict = statePlaces[distName];
        } else {
          // Fallback cities
          citiesForDistrict = [
            `${distName} (HQ / municipal area)`,
            'Other town or notified area in district',
            'Rural village / gram panchayat',
            'Other locality (not listed)'
          ];
        }

        for (const cityName of citiesForDistrict) {
          cityDocs.push({
            name: cityName,
            districtName: distName,
            stateName: stateName,
            isActive: true
          });
          cityCount++;
        }
      }
    }

    console.log('Inserting States...');
    await State.insertMany(stateDocs);

    console.log('Inserting Districts...');
    await District.insertMany(districtDocs);

    console.log('Inserting Cities (this might take a few seconds)...');
    await City.insertMany(cityDocs);

    console.log('\n--- Seeding Complete ---');
    console.log(`States Seeded: ${stateCount}`);
    console.log(`Districts Seeded: ${districtCount}`);
    console.log(`Cities Seeded: ${cityCount}`);

    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

seed();
