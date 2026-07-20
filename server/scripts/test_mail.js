require('dotenv').config();
const nodemailer = require('nodemailer');

console.log("EMAIL_SERVICE:", process.env.EMAIL_SERVICE);
console.log("EMAIL_USER:", process.env.EMAIL_USER);
console.log("EMAIL_PASS:", process.env.EMAIL_PASS ? "PRESENT" : "MISSING");

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

transporter.verify((error, success) => {
  if (error) {
    console.error("Transporter verification failed:", error);
  } else {
    console.log("Transporter verification succeeded! Ready for messages.");
    
    // Attempt sending a test email to verify delivery
    transporter.sendMail({
      from: `"CivicConnect" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: 'Test Verification Code',
      text: 'Your verification code is 123456',
    }).then(info => {
      console.log("Email sent successfully:", info.messageId);
    }).catch(err => {
      console.error("Failed to send email:", err);
    });
  }
});
