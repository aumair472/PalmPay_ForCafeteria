const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load env vars
dotenv.config({ path: path.join(__dirname, '../../.env') });

const { User, FoodCategory, FoodItem, Order } = require('../models');

const seedData = async () => {
  try {
    // Connect to MongoDB
    const mongoUriBase = process.env.MONGODB_URI || 'mongodb://localhost:27017';
    const dbName = process.env.MONGO_DB || 'palm_system';
    const mongoUri = process.env.MONGODB_URI?.includes('/') 
      ? process.env.MONGODB_URI.split('/').slice(0, -1).join('/') + '/' + dbName
      : `${mongoUriBase}/${dbName}`;
    await mongoose.connect(mongoUri);
    const connectedDb = mongoose.connection.db.databaseName;
    console.log('📦 Connected to MongoDB');
    console.log(`✅ Database name: ${connectedDb}`);

    // Clear existing data (be careful in production!)
    console.log('🗑️  Clearing existing data...');
    // NOTE: Don't delete users - they are managed by PalmPay admin
    // Only clear food-related data
    await FoodCategory.deleteMany({});
    await FoodItem.deleteMany({});
    // Don't delete orders - they may be pre-existing from the main app

    // Check if default teller user exists, create if not
    console.log('👤 Checking default teller user...');
    const bcrypt = require('bcryptjs');
    let teller = await User.findOne({ email: 'teller@palmpos.local' });
    if (!teller) {
      const passwordHash = await bcrypt.hash('password123', 10);
      teller = await User.create({
        name: 'Default Teller',
        email: 'teller@palmpos.local',
        passwordHash,
        role: 'teller', // Teller role for PalmPSO access
        walletBalance: 0
      });
      console.log(`   Created teller user: ${teller.email} (password: password123)`);
      console.log(`   Role: ${teller.role}`);
    } else {
      // Ensure role is set to teller
      if (teller.role !== 'teller' && teller.role !== 'admin') {
        teller.role = 'teller';
        await teller.save();
        console.log(`   Updated user role to 'teller'`);
      }
      console.log(`   Teller user already exists: ${teller.email}`);
    }

    // Create food categories
    console.log('📁 Creating food categories...');
    const categories = await FoodCategory.insertMany([
      { name: 'Main Dishes', icon: '🍛', description: 'Rice meals and main courses', sortOrder: 1 },
      { name: 'Snacks', icon: '🍟', description: 'Light bites and finger food', sortOrder: 2 },
      { name: 'Beverages', icon: '🥤', description: 'Drinks and refreshments', sortOrder: 3 },
      { name: 'Desserts', icon: '🍰', description: 'Sweet treats', sortOrder: 4 },
      { name: 'Breakfast', icon: '🍳', description: 'Morning meals', sortOrder: 5 }
    ]);
    console.log(`   Created ${categories.length} categories`);

    // Create food items
    console.log('🍔 Creating food items...');
    const mainDishesId = categories.find(c => c.name === 'Main Dishes')._id;
    const snacksId = categories.find(c => c.name === 'Snacks')._id;
    const beveragesId = categories.find(c => c.name === 'Beverages')._id;
    const dessertsId = categories.find(c => c.name === 'Desserts')._id;
    const breakfastId = categories.find(c => c.name === 'Breakfast')._id;

    const items = await FoodItem.insertMany([
      // Main Dishes
      { name: 'Chicken Adobo', price: 85, categoryId: mainDishesId, description: 'Classic Filipino chicken stew', preparationTime: 10 },
      { name: 'Pork Sinigang', price: 90, categoryId: mainDishesId, description: 'Sour soup with pork', preparationTime: 12 },
      { name: 'Beef Kare-Kare', price: 120, categoryId: mainDishesId, description: 'Oxtail peanut stew', preparationTime: 15 },
      { name: 'Grilled Tilapia', price: 95, categoryId: mainDishesId, description: 'Fresh grilled fish', preparationTime: 10 },
      { name: 'Fried Chicken', price: 75, categoryId: mainDishesId, description: 'Crispy fried chicken', preparationTime: 8 },
      { name: 'Pork Sisig', price: 95, categoryId: mainDishesId, description: 'Sizzling chopped pork', preparationTime: 10 },
      
      // Snacks
      { name: 'Lumpia', price: 35, categoryId: snacksId, description: 'Filipino spring rolls (3pcs)', preparationTime: 5 },
      { name: 'French Fries', price: 45, categoryId: snacksId, description: 'Crispy potato fries', preparationTime: 5 },
      { name: 'Chicken Nuggets', price: 55, categoryId: snacksId, description: 'Breaded chicken bites (6pcs)', preparationTime: 5 },
      { name: 'Nachos', price: 65, categoryId: snacksId, description: 'Corn chips with cheese', preparationTime: 5 },
      { name: 'Onion Rings', price: 50, categoryId: snacksId, description: 'Crispy battered onions', preparationTime: 5 },
      
      // Beverages
      { name: 'Iced Tea', price: 25, categoryId: beveragesId, description: 'Refreshing iced tea', preparationTime: 2 },
      { name: 'Calamansi Juice', price: 30, categoryId: beveragesId, description: 'Fresh calamansi drink', preparationTime: 2 },
      { name: 'Bottled Water', price: 20, categoryId: beveragesId, description: '500ml mineral water', preparationTime: 1 },
      { name: 'Soft Drinks', price: 35, categoryId: beveragesId, description: 'Coke, Sprite, or Royal', preparationTime: 1 },
      { name: 'Coffee', price: 40, categoryId: beveragesId, description: 'Hot brewed coffee', preparationTime: 3 },
      { name: 'Mango Shake', price: 55, categoryId: beveragesId, description: 'Fresh mango smoothie', preparationTime: 4 },
      
      // Desserts
      { name: 'Halo-Halo', price: 65, categoryId: dessertsId, description: 'Filipino shaved ice dessert', preparationTime: 5 },
      { name: 'Leche Flan', price: 45, categoryId: dessertsId, description: 'Caramel custard', preparationTime: 2 },
      { name: 'Buko Pandan', price: 50, categoryId: dessertsId, description: 'Coconut pandan salad', preparationTime: 3 },
      { name: 'Turon', price: 25, categoryId: dessertsId, description: 'Banana spring roll (2pcs)', preparationTime: 3 },
      
      // Breakfast
      { name: 'Tapsilog', price: 85, categoryId: breakfastId, description: 'Beef tapa, sinangag, itlog', preparationTime: 8 },
      { name: 'Longsilog', price: 75, categoryId: breakfastId, description: 'Longganisa, sinangag, itlog', preparationTime: 8 },
      { name: 'Bangsilog', price: 80, categoryId: breakfastId, description: 'Bangus, sinangag, itlog', preparationTime: 8 },
      { name: 'Pancakes', price: 55, categoryId: breakfastId, description: 'Fluffy pancakes with syrup', preparationTime: 6 },
      { name: 'French Toast', price: 50, categoryId: breakfastId, description: 'Egg-dipped bread', preparationTime: 5 }
    ]);
    console.log(`   Created ${items.length} food items`);

    // Create sample pending order (for testing pre-order flow)
    console.log('📋 Creating sample pre-order...');
    const sampleOrder = await Order.create({
      orderCode: 'PP-TEST',
      items: [
        { name: 'Chicken Adobo', price: 85, quantity: 2, subtotal: 170 },
        { name: 'Iced Tea', price: 25, quantity: 2, subtotal: 50 }
      ],
      totalAmount: 220,
      orderType: 'pre-order',
      status: 'pending',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    });
    console.log(`   Created sample order: ${sampleOrder.orderCode}`);

    console.log('\n✅ Seed completed successfully!');
    console.log('\n📝 Test Credentials:');
    console.log('   Email: teller@palmpos.local');
    console.log('   Password: password123');
    console.log('   Role: teller');
    console.log('\n📝 Test Order Code: PP-TEST');
    console.log('\n⚠️  NOTE: Users should be managed via PalmPay Admin Panel');
    console.log('   Assign "teller" role to users to grant PalmPSO access');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

seedData();

