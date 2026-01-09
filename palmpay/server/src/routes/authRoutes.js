import express from 'express';
import { login, logout, palmUploadMiddleware, register, palmUploadMemoryMiddleware, registerWithPalm } from '../controllers/authController.js';

const router = express.Router();

// Signup requires palm image + password
router.post('/register', palmUploadMiddleware, register);
// New register with palm enrollment via Flask service
router.post('/register-with-palm', palmUploadMemoryMiddleware, registerWithPalm);
// Login is email + password only
router.post('/login', login);
router.post('/logout', logout);

export default router;

