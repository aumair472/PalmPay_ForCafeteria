import ServiceToken from '../models/ServiceToken.js';

/**
 * SERVICE TOKEN CONTROLLER
 * Admin-only endpoints for managing API service tokens
 */

/**
 * Create a new service token
 * @route POST /api/admin/service-tokens
 * @access Admin only
 */
export const createServiceToken = async (req, res) => {
  try {
    const { name, description, permissions, expiresInDays } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Token name is required',
      });
    }

    // Check if name already exists
    const existingToken = await ServiceToken.findOne({ name: name.trim() });
    if (existingToken) {
      return res.status(400).json({
        success: false,
        error: 'A token with this name already exists',
      });
    }

    // Generate the token
    const rawToken = ServiceToken.generateToken();
    const tokenHash = ServiceToken.hashToken(rawToken);

    // Calculate expiration date if provided
    let expiresAt = null;
    if (expiresInDays && expiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + expiresInDays);
    }

    // Create the service token record
    const serviceToken = await ServiceToken.create({
      name: name.trim(),
      description: description || '',
      token: rawToken, // Store the raw token (only shown once!)
      tokenHash,
      permissions: permissions || ['read:foods', 'read:orders', 'write:orders', 'read:categories'],
      expiresAt,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Service token created successfully',
      warning: 'Save this token securely! It will only be shown once.',
      serviceToken: {
        id: serviceToken._id,
        name: serviceToken.name,
        description: serviceToken.description,
        token: rawToken, // Only return the raw token on creation!
        permissions: serviceToken.permissions,
        isActive: serviceToken.isActive,
        expiresAt: serviceToken.expiresAt,
        createdAt: serviceToken.createdAt,
      },
    });
  } catch (err) {
    console.error('createServiceToken error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to create service token',
      message: err.message,
    });
  }
};

/**
 * List all service tokens (without exposing the actual tokens)
 * @route GET /api/admin/service-tokens
 * @access Admin only
 */
export const listServiceTokens = async (req, res) => {
  try {
    const tokens = await ServiceToken.find()
      .select('-token -tokenHash')
      .populate('createdBy', 'name email')
      .populate('revokedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: tokens.length,
      serviceTokens: tokens.map((t) => ({
        id: t._id,
        name: t.name,
        description: t.description,
        permissions: t.permissions,
        isActive: t.isActive,
        lastUsedAt: t.lastUsedAt,
        usageCount: t.usageCount,
        expiresAt: t.expiresAt,
        createdBy: t.createdBy,
        createdAt: t.createdAt,
        revokedAt: t.revokedAt,
        revokedBy: t.revokedBy,
        status: t.revokedAt
          ? 'revoked'
          : !t.isActive
            ? 'inactive'
            : t.expiresAt && new Date() > t.expiresAt
              ? 'expired'
              : 'active',
      })),
    });
  } catch (err) {
    console.error('listServiceTokens error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to list service tokens',
      message: err.message,
    });
  }
};

/**
 * Get a single service token details
 * @route GET /api/admin/service-tokens/:id
 * @access Admin only
 */
export const getServiceToken = async (req, res) => {
  try {
    const token = await ServiceToken.findById(req.params.id)
      .select('-token -tokenHash')
      .populate('createdBy', 'name email')
      .populate('revokedBy', 'name email');

    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'Service token not found',
      });
    }

    res.json({
      success: true,
      serviceToken: {
        id: token._id,
        name: token.name,
        description: token.description,
        permissions: token.permissions,
        isActive: token.isActive,
        lastUsedAt: token.lastUsedAt,
        usageCount: token.usageCount,
        expiresAt: token.expiresAt,
        createdBy: token.createdBy,
        createdAt: token.createdAt,
        revokedAt: token.revokedAt,
        revokedBy: token.revokedBy,
      },
    });
  } catch (err) {
    console.error('getServiceToken error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch service token',
      message: err.message,
    });
  }
};

/**
 * Update a service token (name, description, permissions, active status)
 * @route PUT /api/admin/service-tokens/:id
 * @access Admin only
 */
export const updateServiceToken = async (req, res) => {
  try {
    const { name, description, permissions, isActive } = req.body;

    const token = await ServiceToken.findById(req.params.id);
    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'Service token not found',
      });
    }

    // Check if token is revoked
    if (token.revokedAt) {
      return res.status(400).json({
        success: false,
        error: 'Cannot update a revoked token',
      });
    }

    // Update fields
    if (name !== undefined) token.name = name.trim();
    if (description !== undefined) token.description = description;
    if (permissions !== undefined) token.permissions = permissions;
    if (isActive !== undefined) token.isActive = isActive;

    await token.save();

    res.json({
      success: true,
      message: 'Service token updated successfully',
      serviceToken: {
        id: token._id,
        name: token.name,
        description: token.description,
        permissions: token.permissions,
        isActive: token.isActive,
        expiresAt: token.expiresAt,
      },
    });
  } catch (err) {
    console.error('updateServiceToken error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to update service token',
      message: err.message,
    });
  }
};

/**
 * Revoke a service token (permanent)
 * @route POST /api/admin/service-tokens/:id/revoke
 * @access Admin only
 */
export const revokeServiceToken = async (req, res) => {
  try {
    const token = await ServiceToken.findById(req.params.id);
    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'Service token not found',
      });
    }

    if (token.revokedAt) {
      return res.status(400).json({
        success: false,
        error: 'Token is already revoked',
      });
    }

    token.revokedAt = new Date();
    token.revokedBy = req.user._id;
    token.isActive = false;
    await token.save();

    res.json({
      success: true,
      message: 'Service token revoked successfully',
    });
  } catch (err) {
    console.error('revokeServiceToken error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to revoke service token',
      message: err.message,
    });
  }
};

/**
 * Regenerate a service token (creates new token, invalidates old)
 * @route POST /api/admin/service-tokens/:id/regenerate
 * @access Admin only
 */
export const regenerateServiceToken = async (req, res) => {
  try {
    const token = await ServiceToken.findById(req.params.id);
    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'Service token not found',
      });
    }

    if (token.revokedAt) {
      return res.status(400).json({
        success: false,
        error: 'Cannot regenerate a revoked token',
      });
    }

    // Generate new token
    const rawToken = ServiceToken.generateToken();
    const tokenHash = ServiceToken.hashToken(rawToken);

    token.token = rawToken;
    token.tokenHash = tokenHash;
    token.usageCount = 0;
    token.lastUsedAt = null;
    await token.save();

    res.json({
      success: true,
      message: 'Service token regenerated successfully',
      warning: 'Save this new token securely! It will only be shown once.',
      serviceToken: {
        id: token._id,
        name: token.name,
        token: rawToken, // Only return the raw token on regeneration!
      },
    });
  } catch (err) {
    console.error('regenerateServiceToken error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to regenerate service token',
      message: err.message,
    });
  }
};

/**
 * Delete a service token permanently
 * @route DELETE /api/admin/service-tokens/:id
 * @access Admin only
 */
export const deleteServiceToken = async (req, res) => {
  try {
    const token = await ServiceToken.findByIdAndDelete(req.params.id);
    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'Service token not found',
      });
    }

    res.json({
      success: true,
      message: 'Service token deleted successfully',
    });
  } catch (err) {
    console.error('deleteServiceToken error:', err.message);
    res.status(500).json({
      success: false,
      error: 'Failed to delete service token',
      message: err.message,
    });
  }
};

