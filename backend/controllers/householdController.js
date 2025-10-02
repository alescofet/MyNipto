const Household = require('../models/Household');
const User = require('../models/User');
const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');

// @desc    Get all households for user
// @route   GET /api/households
// @access  Private
const getHouseholds = async (req, res, next) => {
  try {
    const households = await Household.find({
      'members.user': req.user._id
    }).populate({
      path: 'members.user',
      select: 'username avatar'
    }).populate({
      path: 'owner',
      select: 'username avatar'
    });

    res.status(200).json({
      success: true,
      count: households.length,
      data: { households }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single household
// @route   GET /api/households/:id
// @access  Private
const getHousehold = async (req, res, next) => {
  try {
    const household = await Household.findById(req.params.id)
      .populate({
        path: 'members.user',
        select: 'username avatar totalPoints'
      })
      .populate({
        path: 'owner',
        select: 'username avatar'
      });

    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    // Check if user is a member
    console.log('🔍 getHouseholdMembers: req.user._id =', req.user._id);
    console.log('🔍 getHouseholdMembers: household.members =', household.members);
    const isMember = household.isMember(req.user._id);
    console.log('🔍 getHouseholdMembers: isMember =', isMember);
    
    if (!isMember) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    res.status(200).json({
      success: true,
      data: { household }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create household
// @route   POST /api/households
// @access  Private
const createHousehold = async (req, res, next) => {
  console.log('🔍 createHousehold: Starting household creation');
  console.log('🔍 createHousehold: Request body:', req.body);
  console.log('🔍 createHousehold: User ID:', req.user._id);
  
  try {
    const { name, description, settings } = req.body;
    const userId = req.user._id;
    
    console.log('🔍 createHousehold: Extracted data - name:', name, 'description:', description, 'userId:', userId);

    // Validation
    console.log('🔍 createHousehold: Starting validation');
    if (!name || name.trim().length === 0) {
      console.log('🔍 createHousehold: Validation failed - name is required');
      return res.status(400).json({
        success: false,
        error: { message: 'El nombre del hogar es requerido' }
      });
    }
    console.log('🔍 createHousehold: Validation passed');

    // Validate name length
    if (name.length > 100) {
      return res.status(400).json({
        success: false,
        error: { message: 'El nombre del hogar no puede exceder 100 caracteres' }
      });
    }

    // Create household
    console.log('🔍 createHousehold: About to create household in database');
    const household = await Household.create({
      name: name.trim(),
      description: description?.trim() || '',
      owner: userId,
      members: [{
        user: userId,
        role: 'owner',
        joinedAt: new Date()
      }],
      settings: {
        allowMemberInvites: true,
        requireApprovalForTasks: false,
        weeklyRewardDay: 0, // Sunday
        ...settings
      }
    });
    console.log('🔍 createHousehold: Household created successfully:', household._id);

    if (!household) {
      console.log('🔍 createHousehold: ERROR - Household creation returned null');
      throw new Error('Error al crear el hogar');
    }

    // Add household to user
    console.log('🔍 createHousehold: About to update user with household ID');
    const userUpdate = await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { households: household._id } },
      { new: true }
    );
    console.log('🔍 createHousehold: User updated successfully');

    if (!userUpdate) {
      console.log('🔍 createHousehold: ERROR - User update failed, cleaning up household');
      // If user update fails, clean up the household
      await Household.findByIdAndDelete(household._id);
      throw new Error('Error al actualizar el usuario');
    }

    // Populate the response
    console.log('🔍 createHousehold: About to populate household data');
    await household.populate([
      {
        path: 'members.user',
        select: 'username avatar'
      },
      {
        path: 'owner',
        select: 'username avatar'
      }
    ]);
    console.log('🔍 createHousehold: Population completed, sending response');

    res.status(201).json({
      success: true,
      data: { household }
    });
    console.log('🔍 createHousehold: Response sent successfully');
  } catch (error) {
    // Log error for debugging
    console.error('Error creating household:', {
      error: error.message,
      stack: error.stack,
      userId: req.user._id,
      requestBody: req.body
    });
    
    res.status(400).json({
      success: false,
      error: { message: 'Error al crear el hogar' }
    });
  }
};

// @desc    Update household
// @route   PUT /api/households/:id
// @access  Private (Owner/Admin only)
const updateHousehold = async (req, res, next) => {
  try {
    let household = await Household.findById(req.params.id);

    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    // Check if user is owner or admin
    const userRole = household.getMemberRole(req.user._id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Se requiere rol de propietario o administrador' }
      });
    }

    const { name, description, settings } = req.body;
    const updateFields = {};

    if (name !== undefined) updateFields.name = name;
    if (description !== undefined) updateFields.description = description;
    if (settings !== undefined) updateFields.settings = { ...household.settings, ...settings };

    household = await Household.findByIdAndUpdate(
      req.params.id,
      updateFields,
      {
        new: true,
        runValidators: true
      }
    ).populate([
      {
        path: 'members.user',
        select: 'username avatar'
      },
      {
        path: 'owner',
        select: 'username avatar'
      }
    ]);

    res.status(200).json({
      success: true,
      data: { household }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete household
// @route   DELETE /api/households/:id
// @access  Private (Owner only)
const deleteHousehold = async (req, res, next) => {
  try {
    const household = await Household.findById(req.params.id);

    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    // Check if user is owner
    if (household.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Se requiere rol de propietario' }
      });
    }

    // Delete all related tasks and completions
    await Task.deleteMany({ household: household._id });
    await TaskCompletion.deleteMany({ household: household._id });

    // Remove household from all users
    await User.updateMany(
      { households: household._id },
      { $pull: { households: household._id } }
    );

    // Delete household
    await Household.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      data: { message: 'Hogar eliminado exitosamente' }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get household members
// @route   GET /api/households/:id/members
// @access  Private
const getHouseholdMembers = async (req, res, next) => {
  console.log('🚀 getHouseholdMembers: CONTROLLER STARTED');
  try {
    console.log('🔍 getHouseholdMembers: req.params =', req.params);
    console.log('🔍 getHouseholdMembers: req.params.id =', req.params.id);
    const household = await Household.findById(req.params.id)
      .populate({
        path: 'members.user',
        select: 'username avatar totalPoints isActive'
      });
    console.log('🔍 getHouseholdMembers: household found =', !!household);

    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    // Check if user is a member
    if (!household.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    res.status(200).json({
      success: true,
      data: { members: household.members }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update member role
// @route   PUT /api/households/:id/members/:userId
// @access  Private (Owner/Admin only)
const updateMemberRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const { id: householdId, userId } = req.params;

    if (!['member', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        error: { message: 'Rol inválido. Debe ser miembro o administrador' }
      });
    }

    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    // Check if user is owner or admin
    const userRole = household.getMemberRole(req.user._id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Se requiere rol de propietario o administrador' }
      });
    }

    // Cannot change owner role
    if (household.owner.toString() === userId) {
      return res.status(400).json({
        success: false,
        error: { message: 'No se puede cambiar el rol del propietario' }
      });
    }

    // Find and update member
    const memberIndex = household.members.findIndex(
      member => member.user.toString() === userId
    );

    if (memberIndex === -1) {
      return res.status(404).json({
        success: false,
        error: { message: 'Miembro no encontrado' }
      });
    }

    household.members[memberIndex].role = role;
    await household.save();

    await household.populate({
      path: 'members.user',
      select: 'username avatar'
    });

    res.status(200).json({
      success: true,
      data: { household }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove member from household
// @route   DELETE /api/households/:id/members/:userId
// @access  Private (Owner/Admin only or self)
const removeMember = async (req, res, next) => {
  try {
    const { id: householdId, userId } = req.params;

    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    // Cannot remove owner
    if (household.owner.toString() === userId) {
      return res.status(400).json({
        success: false,
        error: { message: 'No se puede eliminar al propietario del hogar' }
      });
    }

    // Check permissions: owner, admin, or self
    const userRole = household.getMemberRole(req.user._id);
    const isSelf = req.user._id.toString() === userId;
    
    if (!isSelf && (!userRole || (userRole !== 'owner' && userRole !== 'admin'))) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado' }
      });
    }

    // Remove member from household
    household.members = household.members.filter(
      member => member.user.toString() !== userId
    );
    await household.save();

    // Remove household from user
    await User.findByIdAndUpdate(userId, {
      $pull: { households: householdId }
    });

    res.status(200).json({
      success: true,
      data: { message: 'Miembro eliminado exitosamente' }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate new invite code
// @route   POST /api/households/:id/invite
// @access  Private (Owner/Admin only)
const generateInviteCode = async (req, res, next) => {
  try {
    const household = await Household.findById(req.params.id);

    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Hogar no encontrado' }
      });
    }

    // Check if user is owner or admin
    const userRole = household.getMemberRole(req.user._id);
    if (!userRole || (userRole !== 'owner' && userRole !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { message: 'Acceso denegado. Se requiere rol de propietario o administrador' }
      });
    }

    // Generate new invite code
    household.generateInviteCode();
    await household.save();

    res.status(200).json({
      success: true,
      data: { inviteCode: household.inviteCode }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHouseholds,
  getHousehold,
  createHousehold,
  updateHousehold,
  deleteHousehold,
  getHouseholdMembers,
  updateMemberRole,
  removeMember,
  generateInviteCode
};