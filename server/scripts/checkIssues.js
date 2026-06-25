const mongoose = require('mongoose');
require('dotenv').config();

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  const Issue = mongoose.model('Issue', new mongoose.Schema({}, { strict: false }));

  const issues = await Issue.find({});
  console.log(`Total Issues: ${issues.length}`);

  issues.forEach(issue => {
    console.log('---');
    console.log({
      _id: issue._id,
      title: issue.title,
      category: issue.category,
      address: issue.address,
      assignedTo: issue.assignedTo,
      assignedMunicipality: issue.assignedMunicipality,
      assignmentStatus: issue.assignmentStatus,
      geocodedAddress: issue.geocodedAddress,
      assignmentDebug: issue.assignmentDebug
    });
  });

  process.exit(0);
}

check();
