const User = require('./User.model');
const Order = require('./Order.model');
const Transaction = require('./Transaction.model');
const FoodCategory = require('./FoodCategory.model');
const FoodItem = require('./FoodItem.model');

// Keep Teller as alias to User for backward compatibility
const Teller = User;

module.exports = {
  User,
  Teller, // Backward compatibility
  Order,
  Transaction,
  FoodCategory,
  FoodItem
};

