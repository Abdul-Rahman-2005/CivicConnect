require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { corsOriginDelegate } = require('./config/cors');
const initEscalationEngine = require('./utils/escalationEngine');
const { initSocket } = require('./socket');
const { apiLimiter, authLimiter } = require('./middleware/rateLimiter');
const { sanitize } = require('./middleware/sanitize');

const app = express();
const server = http.createServer(app);

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Connect to Database
connectDB();

// Initialize Socket.io
initSocket(server);

// Initialize Automation
initEscalationEngine();

// Middleware (helmet can interfere with Socket.io polling in some setups)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: corsOriginDelegate,
    credentials: true,
  })
);
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(sanitize);

// Routes
app.use('/api', apiLimiter);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/issues', require('./routes/issueRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/higher-authority', require('./routes/authorityRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/regions', require('./routes/regionRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/intelligence', require('./routes/intelligenceRoutes'));
app.use('/api/debug', require('./routes/debugRoutes'));

app.get('/', (req, res) => {
  res.json({ message: 'Welcome to CivicConnect API' });
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode);
  res.json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  console.log(`Socket.io attached on port ${PORT}`);
});
