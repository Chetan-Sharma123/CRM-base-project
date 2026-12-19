require('dotenv').config();

const app = require('./app');
const connectDB = require('./dbconnections/dbconfig');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
      throw new Error('JWT_SECRET is not defined in environment variables');
    }
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      if (process.env.NODE_ENV !== 'production' || process.env.ENABLE_API_DOCS === 'true') {
        console.log(`API docs available at http://localhost:${PORT}/api/docs`);
      }
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
