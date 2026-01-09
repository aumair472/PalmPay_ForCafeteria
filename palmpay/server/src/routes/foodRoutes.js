import express from 'express';
import {
  getAllFoods,
  getFoodById,
  createFood,
  updateFood,
  deleteFood,
  getCategories,
  foodImageUpload,
} from '../controllers/foodController.js';
import { verifyUserAuth, verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes (authenticated users can view menu)
router.get('/', verifyUserAuth, getAllFoods);
router.get('/categories', verifyUserAuth, getCategories);
router.get('/:id', verifyUserAuth, getFoodById);

// Admin-only routes
router.post('/', verifyUserAuth, verifyAdmin, foodImageUpload, createFood);
router.put('/:id', verifyUserAuth, verifyAdmin, foodImageUpload, updateFood);
router.delete('/:id', verifyUserAuth, verifyAdmin, deleteFood);

export default router;

