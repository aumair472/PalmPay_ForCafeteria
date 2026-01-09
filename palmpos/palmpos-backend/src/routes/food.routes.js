const express = require('express');
const router = express.Router();
const {
  getCategories,
  getItems,
  getMenu,
  getItemById,
  createCategory,
  createItem,
  updateItemAvailability
} = require('../controllers/food.controller');
const { protect, managerOnly } = require('../middleware/auth.middleware');

// All routes are protected
router.use(protect);

// Get full menu (categories with items)
router.get('/menu', getMenu);

// Category routes
router.get('/categories', getCategories);
router.post('/categories', managerOnly, createCategory);

// Item routes
router.get('/items', getItems);
router.get('/items/:itemId', getItemById);
router.post('/items', managerOnly, createItem);
router.patch('/items/:itemId/availability', updateItemAvailability);

module.exports = router;

