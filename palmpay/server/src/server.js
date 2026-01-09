import mongoose from 'mongoose';
import dotenv from 'dotenv';
import app from './app.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
// Extract DB name from URI or use default
const mongoUriBase = process.env.MONGO_URI || 'mongodb://localhost:27017';
const dbName = process.env.MONGO_DB || 'palm_system';
const MONGO_URI = process.env.MONGO_URI?.includes('/') 
  ? process.env.MONGO_URI.split('/').slice(0, -1).join('/') + '/' + dbName
  : `${mongoUriBase}/${dbName}`;

mongoose
  .connect(MONGO_URI, { autoIndex: true })
  .then(() => {
    const connectedDb = mongoose.connection.db.databaseName;
    console.log('✅ MongoDB connected');
    console.log(`✅ Database name: ${connectedDb}`);
    if (connectedDb !== 'palm_system') {
      console.warn(`⚠️  WARNING: Expected 'palm_system' but connected to '${connectedDb}'`);
    }
    app.listen(PORT, () => {
      console.log(`🚀 PalmPay Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error', err);
    process.exit(1);
  });


