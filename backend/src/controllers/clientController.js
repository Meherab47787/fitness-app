const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// Get all clients for a trainer
const getClients = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const user = await prisma.user.findFirst({
      where: {
        id: req.user.id,
      },
    });

    console.log("uykasfgajks");
    
    console.log(user.role);
    

    const where = {
      trainerId: req.user.id,
      role: user.role == 'CLIENT' ? 'ADMIN' : 'CLIENT',
    };

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [clients, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          avatar: true,
          isActive: true,
          createdAt: true,
          subscription: {
            select: {
              status: true,
            },
          },
          _count: {
            select: {
              trainingPlans: true,
              scheduledTrainings: true,
            },
          },
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      clients,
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

// Get single client
const getClient = async (req, res, next) => {
  try {
    const { id } = req.params;

    const client = await prisma.user.findFirst({
      where: {
        id,
        trainerId: req.user.id,
        role: 'CLIENT',
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatar: true,
        isActive: true,
        createdAt: true,
        subscription: true,
        trainingPlans: {
          include: {
            planExercises: {
              include: {
                exercise: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        scheduledTrainings: {
          orderBy: { scheduledAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!client) {
      throw new AppError('Client not found', 404);
    }

    res.json(client);
  } catch (error) {
    next(error);
  }
};

// Add new client
const addClient = async (req, res, next) => {
  try {
    const { email, firstName, lastName, phone, password } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new AppError('Email already registered', 409);
    }

    const hashedPassword = await bcrypt.hash(password || 'tempPassword123!', 12);

    const client = await prisma.user.create({
      data: {
        email,
        firstName,
        lastName,
        phone,
        password: hashedPassword,
        role: 'CLIENT',
        trainerId: req.user.id,
        subscription: {
          create: {
            status: 'INACTIVE',
          },
        },
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        createdAt: true,
      },
    });

    res.status(201).json(client);
  } catch (error) {
    next(error);
  }
};

// Update client
const updateClient = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, phone, isActive } = req.body;

    // Verify client belongs to trainer
    const existingClient = await prisma.user.findFirst({
      where: {
        id,
        trainerId: req.user.id,
        role: 'CLIENT',
      },
    });

    if (!existingClient) {
      throw new AppError('Client not found', 404);
    }

    const client = await prisma.user.update({
      where: { id },
      data: {
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
        ...(phone !== undefined && { phone }),
        ...(isActive !== undefined && { isActive }),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
      },
    });

    res.json(client);
  } catch (error) {
    next(error);
  }
};

// Delete client
const deleteClient = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingClient = await prisma.user.findFirst({
      where: {
        id,
        trainerId: req.user.id,
        role: 'CLIENT',
      },
    });

    if (!existingClient) {
      throw new AppError('Client not found', 404);
    }

    await prisma.user.delete({
      where: { id },
    });

    res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Get client's training calendar
const getClientCalendar = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    // Verify access
    const hasAccess = req.user.id === id || (
      await prisma.user.findFirst({
        where: {
          id,
          trainerId: req.user.id,
        },
      })
    );

    if (!hasAccess && req.user.role !== 'ADMIN') {
      throw new AppError('Access denied', 403);
    }

    const where = { userId: id };

    if (startDate || endDate) {
      where.scheduledAt = {};
      if (startDate) where.scheduledAt.gte = new Date(startDate);
      if (endDate) where.scheduledAt.lte = new Date(endDate);
    }

    const trainings = await prisma.scheduledTraining.findMany({
      where,
      include: {
        plan: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    res.json(trainings);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getClients,
  getClient,
  addClient,
  updateClient,
  deleteClient,
  getClientCalendar,
};
