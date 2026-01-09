const multer = require('multer');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');
const sharp = require('sharp');
const fs = require('fs');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const { getPalmPayUserModel } = require('../config/palmpay-database');
const Order = require('../models/Order.model');

// Configure multer for palm image upload (temporary storage)
const storage = multer.memoryStorage(); // Store in memory, don't persist

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit (increased for TIFF files)
  },
  fileFilter: (req, file, cb) => {
    // Accept JPEG, PNG, WebP, and TIFF
    const allowedTypes = /jpeg|jpg|png|webp|tiff|tif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype.includes('tiff');

    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (jpeg, jpg, png, webp, tiff) are allowed'));
    }
  }
});


// @desc    Unified Palm Verification and Payment
// @route   POST /api/palmpos/palm-verify
// @access  Private
const palmVerifyAndPay = async (req, res) => {
  try {
    const { order_id, amount, flow_type } = req.body;
    const palmImage = req.file;

    // Validate required fields
    if (!order_id || !amount || !flow_type || !palmImage) {
      return res.status(400).json({
        status: 'failed',
        reason: 'Missing required fields: order_id, amount, flow_type, image'
      });
    }

    if (!['preorder', 'new_order'].includes(flow_type)) {
      return res.status(400).json({
        status: 'failed',
        reason: 'Invalid flow_type. Must be "preorder" or "new_order"'
      });
    }

    const requestId = uuidv4().substring(0, 8);
    console.log('==============================================');
    console.log(`[${requestId}] 🔐 Palm Verification Request`);
    console.log(`[${requestId}] Order ID: ${order_id}`);
    console.log(`[${requestId}] Amount: ${amount}`);
    console.log(`[${requestId}] Flow Type: ${flow_type}`);
    console.log(`[${requestId}] Image Size: ${palmImage.size} bytes`);
    console.log(`[${requestId}] Image Type: ${palmImage.mimetype}`);
    console.log('==============================================');

    // Step 1: Convert TIFF to JPEG if needed
    let imageBuffer = palmImage.buffer;
    let imageMimetype = palmImage.mimetype;
    let imageFilename = palmImage.originalname;

    const isTiff = palmImage.mimetype.includes('tiff') ||
      palmImage.originalname.toLowerCase().endsWith('.tiff') ||
      palmImage.originalname.toLowerCase().endsWith('.tif');

    if (isTiff) {
      console.log('🔄 Converting TIFF to JPEG...');
      try {
        imageBuffer = await sharp(palmImage.buffer)
          .jpeg({ quality: 95 })
          .toBuffer();

        imageMimetype = 'image/jpeg';
        imageFilename = palmImage.originalname.replace(/\.tiff?$/i, '.jpg');
        console.log('✅ TIFF converted to JPEG successfully');
      } catch (conversionError) {
        console.error('❌ TIFF conversion error:', conversionError.message);
        req.file.buffer = null;
        return res.status(400).json({
          status: 'failed',
          reason: 'Failed to convert TIFF image. Please use a standard TIFF format.'
        });
      }
    }

    // Step 2: Call Palm Recognition Service /identify
    const palmServiceUrl = process.env.PALM_SERVICE_URL || 'http://127.0.0.1:5003';
    const threshold = parseFloat(process.env.PALM_MATCH_THRESHOLD || '0.80');

    const formData = new FormData();
    formData.append('image', imageBuffer, {
      filename: imageFilename,
      contentType: imageMimetype
    });
    formData.append('threshold', threshold.toString());

    let palmResponse;
    try {
      palmResponse = await axios.post(`${palmServiceUrl}/identify`, formData, {
        headers: formData.getHeaders(),
        timeout: 10000
      });
    } catch (error) {
      console.error('❌ Palm Service Error:', error.message);

      // Clear palm image from memory
      req.file.buffer = null;

      return res.status(503).json({
        status: 'failed',
        reason: 'Palm Recognition Service unavailable'
      });
    }

    // Flask /identify returns: { identified, confidence, user_id, enroll_id, image_path }
    const { identified, confidence, user_id, enroll_id } = palmResponse.data;
    const match = identified; // Alias for clarity
    const best_score = confidence; // Alias for clarity
    const matched_enroll_id = enroll_id; // Alias for clarity

    console.log(`[${requestId}] 🔍 Palm Service Response:`);
    console.log(`[${requestId}] Identified: ${identified}`);
    console.log(`[${requestId}] Confidence/Score: ${best_score}, Threshold: ${threshold}`);
    console.log(`[${requestId}] User ID: ${user_id}`);
    console.log(`[${requestId}] Decision: ${identified ? 'MATCH' : 'NO_MATCH'}`);

    // Clear palm image from memory immediately
    req.file.buffer = null;

    // Step 2: Check if palm matched
    if (!identified || best_score < threshold) {
      return res.status(401).json({
        status: 'failed',
        reason: 'Palm not recognized',
        best_score: best_score
      });
    }

    // Step 3: Fetch user from palm_system database (unified DB)
    const logPath = 'd:\\Learn Or Win\\PalmPay\\.cursor\\debug.log';
    
    // #region agent log
    const logEntry1 = JSON.stringify({
      location: 'palm.controller.js:palmVerifyAndPay:beforeUserFetch',
      message: 'About to fetch user from database',
      data: {
        userId: user_id,
        userIdType: typeof user_id,
        orderId: order_id,
        flowType: flow_type
      },
      timestamp: Date.now(),
      sessionId: 'debug-session',
      runId: 'run6',
      hypothesisId: 'B'
    }) + '\n';
    fs.appendFileSync(logPath, logEntry1);
    // #endregion

    let PalmPayUser;
    try {
      PalmPayUser = await getPalmPayUserModel();
      // #region agent log
      const logEntry2 = JSON.stringify({
        location: 'palm.controller.js:palmVerifyAndPay:userModelObtained',
        message: 'PalmPayUser model obtained',
        data: {
          hasModel: !!PalmPayUser,
          modelName: PalmPayUser?.modelName
        },
        timestamp: Date.now(),
        sessionId: 'debug-session',
        runId: 'run6',
        hypothesisId: 'B'
      }) + '\n';
      fs.appendFileSync(logPath, logEntry2);
      // #endregion
    } catch (modelError) {
      // #region agent log
      const logEntryErr = JSON.stringify({
        location: 'palm.controller.js:palmVerifyAndPay:userModelError',
        message: 'Failed to get PalmPayUser model',
        data: {
          errorMessage: modelError.message,
          errorStack: modelError.stack?.substring(0, 300)
        },
        timestamp: Date.now(),
        sessionId: 'debug-session',
        runId: 'run6',
        hypothesisId: 'B'
      }) + '\n';
      fs.appendFileSync(logPath, logEntryErr);
      // #endregion
      throw modelError;
    }
    
    console.log(`[PalmPSO] Fetching user from database: ${process.env.MONGO_DB || 'palm_system'}`);

    let user;
    try {
      // Convert user_id to ObjectId if it's a string
      const userIdObj = mongoose.Types.ObjectId.isValid(user_id) 
        ? new mongoose.Types.ObjectId(user_id) 
        : user_id;
      
      user = await PalmPayUser.findById(userIdObj);
      
      // #region agent log
      const logEntry3 = JSON.stringify({
        location: 'palm.controller.js:palmVerifyAndPay:userFetched',
        message: 'User fetch completed',
        data: {
          userId: user_id,
          userFound: !!user,
          userIdObj: userIdObj?.toString(),
          userName: user?.name,
          userEmail: user?.email
        },
        timestamp: Date.now(),
        sessionId: 'debug-session',
        runId: 'run6',
        hypothesisId: 'B'
      }) + '\n';
      fs.appendFileSync(logPath, logEntry3);
      // #endregion
    } catch (findError) {
      // #region agent log
      const logEntryFindErr = JSON.stringify({
        location: 'palm.controller.js:palmVerifyAndPay:userFindError',
        message: 'Failed to find user',
        data: {
          userId: user_id,
          errorMessage: findError.message,
          errorStack: findError.stack?.substring(0, 300)
        },
        timestamp: Date.now(),
        sessionId: 'debug-session',
        runId: 'run6',
        hypothesisId: 'B'
      }) + '\n';
      fs.appendFileSync(logPath, logEntryFindErr);
      // #endregion
      throw findError;
    }

    if (!user) {
      return res.status(404).json({
        status: 'failed',
        reason: 'User not found in system'
      });
    }

    console.log(`[${requestId}] 👤 Identified User: ${user.name} (${user.email})`);
    console.log(`[${requestId}] 💰 Wallet Balance: ${user.walletBalance}, Required: ${amount}`);
    console.log(`[${requestId}] Database: ${process.env.MONGO_DB || 'palm_system'}`);
    
    // Step 4: Check wallet balance
    const amountNum = parseFloat(amount);
    if (user.walletBalance < amountNum) {
      console.log(`[${requestId}] ❌ Insufficient balance - Balance: ${user.walletBalance}, Required: ${amountNum}`);
      return res.status(402).json({
        status: 'failed',
        reason: 'Insufficient wallet balance',
        balance: user.walletBalance,
        required: amountNum,
        shortfall: amountNum - user.walletBalance
      });
    }

    // Step 5: Deduct wallet balance
    user.walletBalance -= amountNum;
    await user.save();

    console.log(`[${requestId}] ✅ Wallet deducted. New balance: ${user.walletBalance}`);
    
    // Step 6: Update order based on flow type
    // #region agent log
    const logEntry4 = JSON.stringify({
      location: 'palm.controller.js:palmVerifyAndPay:beforeOrderFind',
      message: 'About to find order',
      data: {
        orderId: order_id,
        orderIdType: typeof order_id
      },
      timestamp: Date.now(),
      sessionId: 'debug-session',
      runId: 'run6',
      hypothesisId: 'C'
    }) + '\n';
    fs.appendFileSync(logPath, logEntry4);
    // #endregion

    let order;
    try {
      order = await Order.findOne({ orderCode: order_id });
      
      // #region agent log
      const logEntry5 = JSON.stringify({
        location: 'palm.controller.js:palmVerifyAndPay:orderFound',
        message: 'Order find completed',
        data: {
          orderId: order_id,
          orderFound: !!order,
          orderStatus: order?.status
        },
        timestamp: Date.now(),
        sessionId: 'debug-session',
        runId: 'run6',
        hypothesisId: 'C'
      }) + '\n';
      fs.appendFileSync(logPath, logEntry5);
      // #endregion
    } catch (orderFindError) {
      // Rollback wallet deduction
      user.walletBalance += amountNum;
      await user.save();
      
      // #region agent log
      const logEntryOrderErr = JSON.stringify({
        location: 'palm.controller.js:palmVerifyAndPay:orderFindError',
        message: 'Failed to find order, rolling back wallet',
        data: {
          orderId: order_id,
          errorMessage: orderFindError.message,
          errorStack: orderFindError.stack?.substring(0, 300)
        },
        timestamp: Date.now(),
        sessionId: 'debug-session',
        runId: 'run6',
        hypothesisId: 'C'
      }) + '\n';
      fs.appendFileSync(logPath, logEntryOrderErr);
      // #endregion
      
      throw orderFindError;
    }
    
    if (!order) {
      // Rollback wallet deduction
      user.walletBalance += amountNum;
      await user.save();
      console.log(`[${requestId}] ❌ Order not found - wallet rollback performed`);
      
      return res.status(404).json({
        status: 'failed',
        reason: 'Order not found'
      });
    }
    
    // Update order with palm verification details
    try {
      // Ensure all order items have subtotal (required by schema)
      // Pre-orders from PalmPay might not have subtotal calculated
      let subtotalCalculated = false;
      if (order.items && order.items.length > 0) {
        order.items = order.items.map(item => {
          if (!item.subtotal && item.price && item.quantity) {
            item.subtotal = item.price * item.quantity;
            subtotalCalculated = true;
          }
          return item;
        });
      }
      
      // #region agent log
      if (subtotalCalculated) {
        const logEntrySubtotal = JSON.stringify({
          location: 'palm.controller.js:palmVerifyAndPay:subtotalCalculated',
          message: 'Calculated missing subtotals for pre-order items',
          data: {
            orderId: order_id,
            itemsCount: order.items?.length
          },
          timestamp: Date.now(),
          sessionId: 'debug-session',
          runId: 'run6',
          hypothesisId: 'C'
        }) + '\n';
        fs.appendFileSync(logPath, logEntrySubtotal);
      }
      // #endregion
      
      order.status = 'completed';
      order.completedAt = new Date();
      order.palmVerification = {
        verified: true,
        identifiedUserId: user_id,
        bestScore: best_score,
        matchedEnrollId: matched_enroll_id,
        verifiedAt: new Date(),
        flowType: flow_type
      };
      
      // Link user to order if not already linked
      if (!order.userId) {
        order.userId = user_id;
      }
      
      await order.save();
      
      // #region agent log
      const logEntry6 = JSON.stringify({
        location: 'palm.controller.js:palmVerifyAndPay:orderSaved',
        message: 'Order saved successfully',
        data: {
          orderId: order.orderCode,
          orderStatus: order.status,
          userId: user_id
        },
        timestamp: Date.now(),
        sessionId: 'debug-session',
        runId: 'run6',
        hypothesisId: 'C'
      }) + '\n';
      fs.appendFileSync(logPath, logEntry6);
      // #endregion
    } catch (orderSaveError) {
      // Rollback wallet deduction
      user.walletBalance += amountNum;
      await user.save();
      
      // #region agent log
      const logEntrySaveErr = JSON.stringify({
        location: 'palm.controller.js:palmVerifyAndPay:orderSaveError',
        message: 'Failed to save order, rolling back wallet',
        data: {
          orderId: order_id,
          errorMessage: orderSaveError.message,
          errorStack: orderSaveError.stack?.substring(0, 300)
        },
        timestamp: Date.now(),
        sessionId: 'debug-session',
        runId: 'run6',
        hypothesisId: 'C'
      }) + '\n';
      fs.appendFileSync(logPath, logEntrySaveErr);
      // #endregion
      
      throw orderSaveError;
    }
    
    console.log(`[${requestId}] ✅ Order completed: ${order.orderCode}`);
    console.log(`[${requestId}] Transaction ID: ${order._id}`);
    console.log(`[${requestId}] Database: ${process.env.MONGO_DB || 'palm_system'}`);
    console.log('==============================================');

    // Step 7: Return success response
    return res.status(200).json({
      status: 'success',
      order_id: order.orderCode,
      flow_type: flow_type,
      user_id: user_id.toString(),
      best_score: best_score,
      user_name: user.name,
      new_balance: user.walletBalance
    });

  } catch (error) {
    const logPath = 'd:\\Learn Or Win\\PalmPay\\.cursor\\debug.log';
    
    // #region agent log
    const logEntry = JSON.stringify({
      location: 'palm.controller.js:palmVerifyAndPay:error',
      message: 'Palm verification 500 error caught',
      data: {
        errorMessage: error.message,
        errorStack: error.stack?.substring(0, 500),
        errorName: error.name,
        orderId: req.body?.order_id,
        amount: req.body?.amount,
        flowType: req.body?.flow_type,
        hasFile: !!req.file,
        fileSize: req.file?.size,
        fileMimetype: req.file?.mimetype
      },
      timestamp: Date.now(),
      sessionId: 'debug-session',
      runId: 'run6',
      hypothesisId: 'A'
    }) + '\n';
    fs.appendFileSync(logPath, logEntry);
    // #endregion

    console.error('❌ Palm verification error:', error);
    console.error('❌ Error stack:', error.stack);

    // Clear palm image from memory if still present
    if (req.file && req.file.buffer) {
      req.file.buffer = null;
    }

    res.status(500).json({
      status: 'failed',
      reason: 'Internal server error during palm verification',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// @desc    Check palm service health (PLACEHOLDER)
// @route   GET /api/palm/health
// @access  Private
const checkPalmServiceHealth = async (req, res) => {
  try {
    const palmServiceUrl = process.env.PALM_SERVICE_URL || 'http://127.0.0.1:5003';

    const response = await axios.get(`${palmServiceUrl}/health`, {
      timeout: 5000
    });

    res.json({
      success: true,
      message: 'Palm service is operational',
      data: response.data
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Palm service unavailable',
      error: error.message
    });
  }
};

// Export upload middleware for use in routes
module.exports = {
  palmVerifyAndPay,
  checkPalmServiceHealth,
  uploadMiddleware: upload.single('image') // Changed from 'palmImage' to 'image'
};

