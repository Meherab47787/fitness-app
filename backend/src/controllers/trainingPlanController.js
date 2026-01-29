const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// Get all training plans
const getTrainingPlans = async (req, res, next) => {
  try {
    const { userId, isTemplate, page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};

    if (userId) {
      where.userId = userId;
    }

    if (isTemplate !== undefined) {
      where.isTemplate = isTemplate === 'true';
    }

    // Trainers can see their created plans and their clients' plans
    if (req.user.role === 'TRAINER') {
      where.OR = [
        { createdById: req.user.id },
        { isTemplate: true },
        { user: { trainerId: req.user.id } },
      ];
    } else if (req.user.role === 'CLIENT') {
      where.OR = [
        { userId: req.user.id },
        { isTemplate: true },
      ];
    }

    const [plans, total] = await Promise.all([
      prisma.trainingPlan.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          _count: {
            select: {
              planExercises: true,
              scheduledTrainings: true,
            },
          },
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.trainingPlan.count({ where }),
    ]);

    res.json({
      plans,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get single training plan
const getTrainingPlan = async (req, res, next) => {
  try {
    const { id } = req.params;

    const plan = await prisma.trainingPlan.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        planExercises: {
          include: {
            exercise: true,
          },
          orderBy: [{ weekNumber: 'asc' }, { dayOfWeek: 'asc' }, { orderIndex: 'asc' }],
        },
      },
    });

    if (!plan) {
      throw new AppError('Training plan not found', 404);
    }

    // Check access
    const hasAccess =
      plan.isTemplate ||
      plan.userId === req.user.id ||
      plan.createdById === req.user.id ||
      req.user.role === 'ADMIN';

    if (!hasAccess) {
      throw new AppError('Access denied', 403);
    }

    res.json(plan);
  } catch (error) {
    next(error);
  }
};

// Create training plan
const createTrainingPlan = async (req, res, next) => {
  try {
    const { name, description, duration, goal, userId, isTemplate, exercises } = req.body;

    // If assigning to a user, verify trainer has access to that user
    if (userId && req.user.role === 'TRAINER') {
      const client = await prisma.user.findFirst({
        where: {
          id: userId,
          trainerId: req.user.id,
        },
      });

      if (!client) {
        throw new AppError('Client not found', 404);
      }
    }

    const plan = await prisma.trainingPlan.create({
      data: {
        name,
        description,
        duration,
        goal,
        isTemplate: isTemplate || false,
        userId: userId || null,
        createdById: req.user.id,
        planExercises: exercises?.length
          ? {
              create: exercises.map((ex, index) => ({
                exerciseId: ex.exerciseId,
                dayOfWeek: ex.dayOfWeek,
                weekNumber: ex.weekNumber || 1,
                orderIndex: ex.orderIndex ?? index,
                sets: ex.sets,
                reps: ex.reps,
                weight: ex.weight,
                restSeconds: ex.restSeconds,
                duration: ex.duration,
                notes: ex.notes,
              })),
            }
          : undefined,
      },
      include: {
        planExercises: {
          include: {
            exercise: true,
          },
        },
      },
    });

    res.status(201).json(plan);
  } catch (error) {
    next(error);
  }
};

// Update training plan
const updateTrainingPlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, duration, goal, isTemplate } = req.body;

    const existingPlan = await prisma.trainingPlan.findUnique({ where: { id } });

    if (!existingPlan) {
      throw new AppError('Training plan not found', 404);
    }

    // Check permission
    if (existingPlan.createdById !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized to update this plan', 403);
    }

    const plan = await prisma.trainingPlan.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(duration !== undefined && { duration }),
        ...(goal !== undefined && { goal }),
        ...(isTemplate !== undefined && { isTemplate }),
      },
      include: {
        planExercises: {
          include: {
            exercise: true,
          },
        },
      },
    });

    res.json(plan);
  } catch (error) {
    next(error);
  }
};

// Delete training plan
const deleteTrainingPlan = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingPlan = await prisma.trainingPlan.findUnique({ where: { id } });

    if (!existingPlan) {
      throw new AppError('Training plan not found', 404);
    }

    if (existingPlan.createdById !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized to delete this plan', 403);
    }

    await prisma.trainingPlan.delete({ where: { id } });

    res.json({ message: 'Training plan deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Add exercise to plan
const addExerciseToPlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { exerciseId, dayOfWeek, weekNumber, orderIndex, sets, reps, weight, restSeconds, duration, notes } = req.body;

    const plan = await prisma.trainingPlan.findUnique({ where: { id } });

    if (!plan) {
      throw new AppError('Training plan not found', 404);
    }

    if (plan.createdById !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized', 403);
    }

    const planExercise = await prisma.planExercise.create({
      data: {
        planId: id,
        exerciseId,
        dayOfWeek,
        weekNumber: weekNumber || 1,
        orderIndex: orderIndex || 0,
        sets,
        reps,
        weight,
        restSeconds,
        duration,
        notes,
      },
      include: {
        exercise: true,
      },
    });

    res.status(201).json(planExercise);
  } catch (error) {
    next(error);
  }
};

// Remove exercise from plan
const removeExerciseFromPlan = async (req, res, next) => {
  try {
    const { id, exerciseId } = req.params;

    const plan = await prisma.trainingPlan.findUnique({ where: { id } });

    if (!plan) {
      throw new AppError('Training plan not found', 404);
    }

    if (plan.createdById !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized', 403);
    }

    await prisma.planExercise.delete({
      where: { id: exerciseId },
    });

    res.json({ message: 'Exercise removed from plan' });
  } catch (error) {
    next(error);
  }
};

// Assign plan to client
const assignPlanToClient = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { clientId } = req.body;

    const plan = await prisma.trainingPlan.findUnique({
      where: { id },
      include: {
        planExercises: true,
      },
    });

    if (!plan) {
      throw new AppError('Training plan not found', 404);
    }

    // Verify trainer has access to client
    const client = await prisma.user.findFirst({
      where: {
        id: clientId,
        trainerId: req.user.id,
      },
    });

    if (!client) {
      throw new AppError('Client not found', 404);
    }

    // Create a copy of the plan for the client
    const newPlan = await prisma.trainingPlan.create({
      data: {
        name: plan.name,
        description: plan.description,
        duration: plan.duration,
        goal: plan.goal,
        isAiGenerated: plan.isAiGenerated,
        isTemplate: false,
        userId: clientId,
        createdById: req.user.id,
        planExercises: {
          create: plan.planExercises.map((ex) => ({
            exerciseId: ex.exerciseId,
            dayOfWeek: ex.dayOfWeek,
            weekNumber: ex.weekNumber,
            orderIndex: ex.orderIndex,
            sets: ex.sets,
            reps: ex.reps,
            weight: ex.weight,
            restSeconds: ex.restSeconds,
            duration: ex.duration,
            notes: ex.notes,
          })),
        },
      },
      include: {
        planExercises: {
          include: {
            exercise: true,
          },
        },
      },
    });

    res.status(201).json(newPlan);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTrainingPlans,
  getTrainingPlan,
  createTrainingPlan,
  updateTrainingPlan,
  deleteTrainingPlan,
  addExerciseToPlan,
  removeExerciseFromPlan,
  assignPlanToClient,
};
