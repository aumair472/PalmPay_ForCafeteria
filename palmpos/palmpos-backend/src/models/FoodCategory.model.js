const mongoose = require('mongoose');

const foodCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: '🍽️' // Emoji icon for category
  },
  sortOrder: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for sorting
foodCategorySchema.index({ sortOrder: 1 });

module.exports = mongoose.model('FoodCategory', foodCategorySchema);

