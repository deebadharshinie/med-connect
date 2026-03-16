const mongoose = require('mongoose');

let mongoServer;

const connectDB = async () => {
  try {
    // Check if we're using in-memory MongoDB
    if (process.env.USE_IN_MEMORY === 'true') {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoServer = await MongoMemoryServer.create();
      const mongoUri = mongoServer.getUri();
      const conn = await mongoose.connect(mongoUri);
      console.log(`In-Memory MongoDB Connected: ${conn.connection.host}`);
      return;
    }

    // Regular MongoDB connection
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    
    // Fallback to in-memory MongoDB if real MongoDB fails
    if (process.env.NODE_ENV === 'development') {
      console.log('Falling back to in-memory MongoDB...');
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        mongoServer = await MongoMemoryServer.create();
        const mongoUri = mongoServer.getUri();
        const conn = await mongoose.connect(mongoUri);
        console.log(`In-Memory MongoDB Connected: ${conn.connection.host}`);
      } catch (memError) {
        console.error(`In-Memory MongoDB Error: ${memError.message}`);
        process.exit(1);
      }
    } else {
      process.exit(1);
    }
  }
};

module.exports = connectDB;
