import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import User from './models/User.js';
import Food from './models/Food.js';

dotenv.config();

const mongoUriBase = process.env.MONGO_URI || 'mongodb://localhost:27017';
const dbName = process.env.MONGO_DB || 'palm_system';
const MONGO_URI = process.env.MONGO_URI?.includes('/') 
  ? process.env.MONGO_URI.split('/').slice(0, -1).join('/') + '/' + dbName
  : `${mongoUriBase}/${dbName}`;

const sampleFoods = [
  // Breakfast
  { name: 'Paratha & Egg', description: 'Flaky layered paratha with fried egg', price: 150, category: 'Breakfast' },
  { name: 'Aloo Paratha', description: 'Stuffed potato paratha with butter', price: 120, category: 'Breakfast' },
  { name: 'Halwa Puri', description: 'Traditional sweet halwa with puris', price: 180, category: 'Breakfast' },
  { name: 'Omelette Toast', description: 'Fluffy omelette with buttered toast', price: 130, category: 'Breakfast' },
  
  // Lunch
  { name: 'Chicken Biryani', description: 'Aromatic rice with tender chicken', price: 350, category: 'Lunch' },
  { name: 'Beef Pulao', description: 'Spiced rice with beef chunks', price: 320, category: 'Lunch' },
  { name: 'Chicken Karahi', description: 'Wok-fried chicken in tomato gravy', price: 450, category: 'Lunch' },
  { name: 'Dal Chawal', description: 'Lentils with steamed rice', price: 180, category: 'Lunch' },
  { name: 'Chicken Qorma', description: 'Creamy chicken curry with naan', price: 380, category: 'Lunch' },
  
  // Snacks
  { name: 'Samosa', description: 'Crispy pastry with spiced filling (2 pcs)', price: 80, category: 'Snacks' },
  { name: 'Pakora', description: 'Crispy fritters with chutney', price: 100, category: 'Snacks' },
  { name: 'French Fries', description: 'Golden crispy fries with ketchup', price: 150, category: 'Snacks' },
  { name: 'Chicken Roll', description: 'Grilled chicken wrapped in paratha', price: 200, category: 'Snacks' },
  { name: 'Seekh Kebab', description: 'Spiced minced meat kebabs (2 pcs)', price: 180, category: 'Snacks' },
  
  // Beverages
  { name: 'Chai', description: 'Traditional milk tea', price: 50, category: 'Beverages' },
  { name: 'Coffee', description: 'Hot brewed coffee', price: 100, category: 'Beverages' },
  { name: 'Fresh Lime', description: 'Refreshing lemon drink', price: 80, category: 'Beverages' },
  { name: 'Mango Shake', description: 'Creamy mango smoothie', price: 150, category: 'Beverages' },
  { name: 'Lassi', description: 'Sweet yogurt drink', price: 120, category: 'Beverages' },
  
  // Desserts
  { name: 'Gulab Jamun', description: 'Sweet milk dumplings in syrup (2 pcs)', price: 100, category: 'Desserts' },
  { name: 'Kheer', description: 'Creamy rice pudding', price: 120, category: 'Desserts' },
  { name: 'Jalebi', description: 'Crispy sweet spirals', price: 80, category: 'Desserts' },
  { name: 'Ice Cream', description: 'Vanilla ice cream scoop', price: 100, category: 'Desserts' },
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    const connectedDb = mongoose.connection.db.databaseName;
    console.log('✅ Connected to MongoDB');
    console.log(`✅ Database name: ${connectedDb}`);
    if (connectedDb !== 'palm_system') {
      console.warn(`⚠️  WARNING: Expected 'palm_system' but connected to '${connectedDb}'`);
    }
    console.log('');

    // Clear existing data
    await Food.deleteMany({});
    console.log('Cleared existing foods');

    // Insert sample foods
    await Food.insertMany(sampleFoods);
    console.log(`Inserted ${sampleFoods.length} food items`);

    // Check if admin exists, create if not
    console.log('👤 Checking admin user...');
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      const passwordHash = await bcrypt.hash('admin123', 10);
      const admin = await User.create({
        name: 'Admin User',
        email: 'admin@palmpay.com',
        passwordHash,
        role: 'admin',
        walletBalance: 10000,
      });
      console.log('✅ Created admin user:');
      console.log(`   - ID: ${admin._id}`);
      console.log(`   - Email: admin@palmpay.com`);
      console.log(`   - Password: admin123`);
      console.log(`   - Wallet Balance: ${admin.walletBalance}`);
      console.log(`   - Role: ${admin.role}`);
    } else {
      console.log('ℹ️  Admin user already exists:');
      console.log(`   - Email: ${adminExists.email}`);
      console.log(`   - ID: ${adminExists._id}`);
    }

    // Create a sample user if none exist
    console.log('\n👤 Checking demo user...');
    const userCount = await User.countDocuments({ role: 'user' });
    if (userCount === 0) {
      const passwordHash = await bcrypt.hash('user123', 10);
      const demoUser = await User.create({
        name: 'Demo User',
        email: 'user@palmpay.com',
        passwordHash,
        role: 'user',
        walletBalance: 5000,
      });
      console.log('✅ Created demo user:');
      console.log(`   - ID: ${demoUser._id}`);
      console.log(`   - Email: user@palmpay.com`);
      console.log(`   - Password: user123`);
      console.log(`   - Wallet Balance: ${demoUser.walletBalance}`);
      console.log(`   - Role: ${demoUser.role}`);
    } else {
      console.log(`ℹ️  ${userCount} user(s) already exist`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ Database seeded successfully!');
    console.log('='.repeat(60));
    console.log('\n📋 Login Credentials:');
    console.log('   Admin: admin@palmpay.com / admin123');
    console.log('   User:  user@palmpay.com / user123');
    console.log(`\n📦 Database: ${connectedDb}`);
    console.log('='.repeat(60));
    
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seedDatabase();

