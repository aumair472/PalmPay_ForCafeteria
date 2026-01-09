const { FoodCategory, FoodItem } = require('../models');

// @desc    Get all food categories
// @route   GET /api/food/categories
// @access  Private
const getCategories = async (req, res) => {
  try {
    const categories = await FoodCategory.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 });

    res.json({
      success: true,
      data: { categories }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message
    });
  }
};

// @desc    Get food items by category
// @route   GET /api/food/items?categoryId=xxx
// @access  Private
const getItems = async (req, res) => {
  try {
    const { categoryId, available } = req.query;
    
    const filter = {};
    
    if (categoryId) {
      filter.categoryId = categoryId;
    }
    
    if (available !== undefined) {
      filter.isAvailable = available === 'true';
    } else {
      filter.isAvailable = true; // Default to only available items
    }

    const items = await FoodItem.find(filter)
      .populate('categoryId', 'name icon')
      .sort({ name: 1 });

    res.json({
      success: true,
      data: { items }
    });
  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching items',
      error: error.message
    });
  }
};

// @desc    Get all items grouped by category
// @route   GET /api/food/menu
// @access  Private
const getMenu = async (req, res) => {
  try {
    const categories = await FoodCategory.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 });

    const menu = await Promise.all(
      categories.map(async (category) => {
        const items = await FoodItem.find({
          categoryId: category._id,
          isAvailable: true
        }).sort({ name: 1 });

        return {
          category: {
            _id: category._id,
            name: category.name,
            icon: category.icon,
            description: category.description
          },
          items
        };
      })
    );

    res.json({
      success: true,
      data: { menu }
    });
  } catch (error) {
    console.error('Get menu error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching menu',
      error: error.message
    });
  }
};

// @desc    Get single food item
// @route   GET /api/food/items/:itemId
// @access  Private
const getItemById = async (req, res) => {
  try {
    const item = await FoodItem.findById(req.params.itemId)
      .populate('categoryId', 'name icon');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Food item not found'
      });
    }

    res.json({
      success: true,
      data: { item }
    });
  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching item',
      error: error.message
    });
  }
};

// @desc    Create food category (manager)
// @route   POST /api/food/categories
// @access  Private (Manager)
const createCategory = async (req, res) => {
  try {
    const { name, description, icon, sortOrder } = req.body;

    const category = await FoodCategory.create({
      name,
      description,
      icon,
      sortOrder
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: { category }
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating category',
      error: error.message
    });
  }
};

// @desc    Create food item (manager)
// @route   POST /api/food/items
// @access  Private (Manager)
const createItem = async (req, res) => {
  try {
    const { name, description, price, categoryId, image, preparationTime, tags } = req.body;

    // Verify category exists
    const category = await FoodCategory.findById(categoryId);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const item = await FoodItem.create({
      name,
      description,
      price,
      categoryId,
      image,
      preparationTime,
      tags
    });

    res.status(201).json({
      success: true,
      message: 'Item created successfully',
      data: { item }
    });
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating item',
      error: error.message
    });
  }
};

// @desc    Update item availability
// @route   PATCH /api/food/items/:itemId/availability
// @access  Private
const updateItemAvailability = async (req, res) => {
  try {
    const { isAvailable } = req.body;

    const item = await FoodItem.findByIdAndUpdate(
      req.params.itemId,
      { isAvailable },
      { new: true }
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Food item not found'
      });
    }

    res.json({
      success: true,
      message: `Item ${isAvailable ? 'enabled' : 'disabled'} successfully`,
      data: { item }
    });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating item availability',
      error: error.message
    });
  }
};

module.exports = {
  getCategories,
  getItems,
  getMenu,
  getItemById,
  createCategory,
  createItem,
  updateItemAvailability
};

