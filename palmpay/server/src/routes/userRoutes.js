import express from 'express';
import {
  getMe,
  updateProfile,
  updatePassword,
  uploadProfilePicture,
  removeProfilePicture,
  profilePictureUpload,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  addFunds,
} from '../controllers/userController.js';
import { verifyUserAuth, verifyAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Current user routes
router.get('/me', verifyUserAuth, getMe);
router.put('/me', verifyUserAuth, updateProfile);
router.put('/me/password', verifyUserAuth, updatePassword);
router.post('/me/profile-picture', verifyUserAuth, profilePictureUpload, uploadProfilePicture);
router.delete('/me/profile-picture', verifyUserAuth, removeProfilePicture);

// Admin-only routes
router.get('/', verifyUserAuth, verifyAdmin, getAllUsers);
router.get('/:id', verifyUserAuth, verifyAdmin, getUserById);
router.put('/:id', verifyUserAuth, verifyAdmin, updateUser);
router.delete('/:id', verifyUserAuth, verifyAdmin, deleteUser);
router.post('/:id/add-funds', verifyUserAuth, verifyAdmin, addFunds);

export default router;
