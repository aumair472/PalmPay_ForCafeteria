const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Extract DB name from URI or use default
    const mongoUriBase = process.env.MONGODB_URI || 'mongodb://localhost:27017';
    const dbName = process.env.MONGO_DB || 'palm_system';
    const mongoUri = process.env.MONGODB_URI?.includes('/') 
      ? process.env.MONGODB_URI.split('/').slice(0, -1).join('/') + '/' + dbName
      : `${mongoUriBase}/${dbName}`;
    
    const conn = await mongoose.connect(mongoUri);
    const connectedDb = conn.connection.db.databaseName;
    console.log(`📦 MongoDB Connected: ${conn.connection.host}`);
    console.log(`✅ Database name: ${connectedDb}`);
    if (connectedDb !== 'palm_system') {
      console.warn(`⚠️  WARNING: Expected 'palm_system' but connected to '${connectedDb}'`);
    }
  } catch (error) {
    console.error(`❌ Database connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

