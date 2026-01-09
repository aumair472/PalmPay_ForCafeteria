const mongoose = require('mongoose');

/**
 * PalmPay Database Connection
 * NOTE: Now uses the SAME palm_system database as the main connection
 * This connection is used for reading user data and updating wallet balances during palm verification
 * All services now use the unified palm_system database
 */

let palmpayConnection = null;

const connectPalmPayDB = async () => {
    try {
        if (palmpayConnection && palmpayConnection.readyState === 1) {
            return palmpayConnection;
        }

        // Use same palm_system database - no separate connection needed
        // Extract DB name from main connection or use default
        const mongoUriBase = process.env.MONGODB_URI || process.env.PALMPAY_MONGODB_URI || 'mongodb://localhost:27017';
        const dbName = process.env.MONGO_DB || 'palm_system';
        const palmpayUri = process.env.PALMPAY_MONGODB_URI?.includes('/')
            ? process.env.PALMPAY_MONGODB_URI.split('/').slice(0, -1).join('/') + '/' + dbName
            : `${mongoUriBase}/${dbName}`;

        palmpayConnection = mongoose.createConnection(palmpayUri);

        // Wait for the connection to be fully established
        await new Promise((resolve, reject) => {
            palmpayConnection.on('connected', resolve);
            palmpayConnection.on('error', reject);
            // If already connected, resolve immediately
            if (palmpayConnection.readyState === 1) resolve();
        });

        const connectedDb = palmpayConnection.db?.databaseName || dbName;
        console.log(`💳 PalmPay DB Connected: ${palmpayConnection.host}`);
        console.log(`✅ Database name: ${connectedDb}`);
        if (connectedDb !== 'palm_system') {
            console.warn(`⚠️  WARNING: Expected 'palm_system' but connected to '${connectedDb}'`);
        }
        return palmpayConnection;
    } catch (error) {
        console.error(`❌ PalmPay DB connection error: ${error.message}`);
        throw error;
    }
};

// PalmPay User Schema (read-only for verification)
const PalmPayUserSchema = new mongoose.Schema({
    name: String,
    email: String,
    phone: String,
    walletBalance: {
        type: Number,
        default: 0
    },
    palmEnrollments: [{
        enrollId: String,
        imagePath: String,
        enrolledAt: Date
    }]
}, {
    timestamps: true,
    collection: 'users' // PalmPay's users collection
});

// Get PalmPay User model
const getPalmPayUserModel = async () => {
    const conn = await connectPalmPayDB();
    return conn.model('User', PalmPayUserSchema);
};

module.exports = {
    connectPalmPayDB,
    getPalmPayUserModel
};
