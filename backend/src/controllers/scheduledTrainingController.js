const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// Get scheduled trainings
const getScheduledTrainings = async (req, res, next) => {
  try {
    const { userId, startDate, endDate, isCompleted, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};

    // Determine which user's trainings to fetch
    if (userId) {
      // Verify access
      if (req.user.role === 'TRAINER') {
        const client = await prisma.user.findFirst({
          where: { id: userId, trainerId: req.user.id },
        });
        if (!client && userId !== req.user.id) {
          throw new AppError('Access denied', 403);
        }
      } else if (req.user.role === 'CLIENT' && userId !== req.user.id) {
        throw new AppError('Access denied', 403);
      }
      where.userId = userId;
    } else {
      where.userId = req.user.id;
    }

    if (startDate || endDate) {
      where.scheduledAt = {};
      if (startDate) where.scheduledAt.gte = new Date(startDate);
      if (endDate) where.scheduledAt.lte = new Date(endDate);
    }

    if (isCompleted !== undefined) {
      where.isCompleted = isCompleted === 'true';
    }

    const [trainings, total] = await Promise.all([
      prisma.scheduledTraining.findMany({
        where,
        include: {
          plan: {
            select: {
              id: true,
              name: true,
            },
          },
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        skip,
        take: parseInt(limit),
        orderBy: { scheduledAt: 'asc' },
      }),
      prisma.scheduledTraining.count({ where }),
    ]);

    res.json({
      trainings,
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

// Get single scheduled training
const getScheduledTraining = async (req, res, next) => {
  try {
    const { id } = req.params;

    const training = await prisma.scheduledTraining.findUnique({
      where: { id },
      include: {
        plan: {
          include: {
            planExercises: {
              include: {
                exercise: true,
              },
              orderBy: { orderIndex: 'asc' },
            },
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            trainerId: true,
          },
        },
      },
    });

    if (!training) {
      throw new AppError('Scheduled training not found', 404);
    }

    // Check access
    const hasAccess =
      training.userId === req.user.id ||
      training.user.trainerId === req.user.id ||
      req.user.role === 'ADMIN';

    if (!hasAccess) {
      throw new AppError('Access denied', 403);
    }

    res.json(training);
  } catch (error) {
    next(error);
  }
};

// Create scheduled training
const createScheduledTraining = async (req, res, next) => {
  try {
    const { userId, planId, title, description, scheduledAt, duration, notes } = req.body;

    const targetUserId = userId || req.user.id;

    // Verify access if scheduling for someone else
    if (targetUserId !== req.user.id && req.user.role === 'TRAINER') {
      const client = await prisma.user.findFirst({
        where: { id: targetUserId, trainerId: req.user.id },
      });
      if (!client) {
        throw new AppError('Client not found', 404);
      }
    } else if (targetUserId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Access denied', 403);
    }

    const training = await prisma.scheduledTraining.create({
      data: {
        userId: targetUserId,
        planId,
        title,
        description,
        scheduledAt: new Date(scheduledAt),
        duration,
        notes,
      },
      include: {
        plan: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Create notification for the user
    if (targetUserId !== req.user.id) {
      await prisma.notification.create({
        data: {
          userId: targetUserId,
          type: 'TRAINING_REMINDER',
          title: 'New Training Scheduled',
          message: `A new training "${title}" has been scheduled for ${new Date(scheduledAt).toLocaleDateString()}`,
          data: { trainingId: training.id },
        },
      });
    }

    res.status(201).json(training);
  } catch (error) {
    next(error);
  }
};

// Update scheduled training
const updateScheduledTraining = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, scheduledAt, duration, notes, isCompleted } = req.body;

    const existing = await prisma.scheduledTraining.findUnique({
      where: { id },
      include: {
        user: {
          select: { trainerId: true },
        },
      },
    });

    if (!existing) {
      throw new AppError('Scheduled training not found', 404);
    }

    const hasAccess =
      existing.userId === req.user.id ||
      existing.user.trainerId === req.user.id ||
      req.user.role === 'ADMIN';

    if (!hasAccess) {
      throw new AppError('Access denied', 403);
    }

    const training = await prisma.scheduledTraining.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(scheduledAt && { scheduledAt: new Date(scheduledAt) }),
        ...(duration !== undefined && { duration }),
        ...(notes !== undefined && { notes }),
        ...(isCompleted !== undefined && {
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
        }),
      },
      include: {
        plan: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.json(training);
  } catch (error) {
    next(error);
  }
};

// Delete scheduled training
const deleteScheduledTraining = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await prisma.scheduledTraining.findUnique({
      where: { id },
      include: {
        user: {
          select: { trainerId: true },
        },
      },
    });

    if (!existing) {
      throw new AppError('Scheduled training not found', 404);
    }

    const hasAccess =
      existing.userId === req.user.id ||
      existing.user.trainerId === req.user.id ||
      req.user.role === 'ADMIN';

    if (!hasAccess) {
      throw new AppError('Access denied', 403);
    }

    await prisma.scheduledTraining.delete({ where: { id } });

    res.json({ message: 'Scheduled training deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Mark training as completed
const completeTraining = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const existing = await prisma.scheduledTraining.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError('Scheduled training not found', 404);
    }

    if (existing.userId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Access denied', 403);
    }

    const training = await prisma.scheduledTraining.update({
      where: { id },
      data: {
        isCompleted: true,
        completedAt: new Date(),
        ...(notes && { notes }),
      },
    });

    res.json(training);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getScheduledTrainings,
  getScheduledTraining,
  createScheduledTraining,
  updateScheduledTraining,
  deleteScheduledTraining,
  completeTraining,
};
