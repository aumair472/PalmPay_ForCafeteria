import Food from '../models/Food.js';
import multer from 'multer';

const upload = multer({ dest: 'uploads/foods/' });
export const foodImageUpload = upload.single('image');

// Get all foods (public)
export const getAllFoods = async (req, res) => {
  try {
    const { category } = req.query;
    const filter = category ? { category } : {};
    const foods = await Food.find(filter).sort({ category: 1, name: 1 });
    res.json({ foods });
  } catch (err) {
    console.error('getAllFoods error:', err.message);
    res.status(500).json({ message: 'Failed to fetch foods' });
  }
};

// Get single food by ID
export const getFoodById = async (req, res) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      return res.status(404).json({ message: 'Food item not found' });
    }
    res.json({ food });
  } catch (err) {
    console.error('getFoodById error:', err.message);
    res.status(500).json({ message: 'Failed to fetch food' });
  }
};

// Create new food item (admin only)
export const createFood = async (req, res) => {
  try {
    const { name, description, price, category } = req.body;
    
    if (!name || typeof price !== 'number' || price < 0) {
      return res.status(400).json({ message: 'Name and valid price are required' });
    }

    const foodData = {
      name,
      description: description || '',
      price,
      category: category || 'Other',
    };

    if (req.file) {
      foodData.image = req.file.path;
    }

    const food = await Food.create(foodData);
    res.status(201).json({ food, message: 'Food item created' });
  } catch (err) {
    console.error('createFood error:', err.message);
    res.status(500).json({ message: 'Failed to create food item' });
  }
};

// Update food item (admin only)
export const updateFood = async (req, res) => {
  try {
    const { name, description, price, category } = req.body;
    const updateData = {};

    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (typeof price === 'number' && price >= 0) updateData.price = price;
    if (category) updateData.category = category;
    if (req.file) updateData.image = req.file.path;

    const food = await Food.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!food) {
      return res.status(404).json({ message: 'Food item not found' });
    }

    res.json({ food, message: 'Food item updated' });
  } catch (err) {
    console.error('updateFood error:', err.message);
    res.status(500).json({ message: 'Failed to update food item' });
  }
};

// Delete food item (admin only)
export const deleteFood = async (req, res) => {
  try {
    const food = await Food.findByIdAndDelete(req.params.id);
    if (!food) {
      return res.status(404).json({ message: 'Food item not found' });
    }
    res.json({ message: 'Food item deleted' });
  } catch (err) {
    console.error('deleteFood error:', err.message);
    res.status(500).json({ message: 'Failed to delete food item' });
  }
};

// Get all categories
export const getCategories = async (req, res) => {
  try {
    const categories = await Food.distinct('category');
    res.json({ categories: categories.filter(Boolean) });
  } catch (err) {
    console.error('getCategories error:', err.message);
    res.status(500).json({ message: 'Failed to fetch categories' });
  }
};

