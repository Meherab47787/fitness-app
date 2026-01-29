const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

// Get all exercises
const getExercises = async (req, res, next) => {
  try {
    const { search, muscleGroup, equipment, difficulty, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = { isPublic: true };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (muscleGroup) {
      where.muscleGroup = { equals: muscleGroup, mode: 'insensitive' };
    }

    if (equipment) {
      where.equipment = { equals: equipment, mode: 'insensitive' };
    }

    if (difficulty) {
      where.difficulty = { equals: difficulty, mode: 'insensitive' };
    }

    const [exercises, total] = await Promise.all([
      prisma.exercise.findMany({
        where,
        include: {
          _count: {
            select: { comments: true },
          },
        },
        skip,
        take: parseInt(limit),
        orderBy: { name: 'asc' },
      }),
      prisma.exercise.count({ where }),
    ]);

    res.json({
      exercises,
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

// Get single exercise
const getExercise = async (req, res, next) => {
  try {
    const { id } = req.params;

    const exercise = await prisma.exercise.findUnique({
      where: { id },
      include: {
        comments: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!exercise) {
      throw new AppError('Exercise not found', 404);
    }

    res.json(exercise);
  } catch (error) {
    next(error);
  }
};

// Create exercise (trainer/admin only)
const createExercise = async (req, res, next) => {
  try {
    const { name, description, muscleGroup, equipment, difficulty, imageUrl, videoUrl, instructions } = req.body;

    const exercise = await prisma.exercise.create({
      data: {
        name,
        description,
        muscleGroup,
        equipment,
        difficulty,
        imageUrl,
        videoUrl,
        instructions,
        isPublic: true,
      },
    });

    res.status(201).json(exercise);
  } catch (error) {
    next(error);
  }
};

// Update exercise
const updateExercise = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, muscleGroup, equipment, difficulty, imageUrl, videoUrl, instructions, isPublic } = req.body;

    const exercise = await prisma.exercise.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(muscleGroup !== undefined && { muscleGroup }),
        ...(equipment !== undefined && { equipment }),
        ...(difficulty !== undefined && { difficulty }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(videoUrl !== undefined && { videoUrl }),
        ...(instructions !== undefined && { instructions }),
        ...(isPublic !== undefined && { isPublic }),
      },
    });

    res.json(exercise);
  } catch (error) {
    next(error);
  }
};

// Delete exercise
const deleteExercise = async (req, res, next) => {
  try {
    const { id } = req.params;

    await prisma.exercise.delete({
      where: { id },
    });

    res.json({ message: 'Exercise deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Get exercise muscle groups for filtering
const getMuscleGroups = async (req, res, next) => {
  try {
    const muscleGroups = await prisma.exercise.findMany({
      where: { isPublic: true, muscleGroup: { not: null } },
      select: { muscleGroup: true },
      distinct: ['muscleGroup'],
    });

    res.json(muscleGroups.map((m) => m.muscleGroup).filter(Boolean));
  } catch (error) {
    next(error);
  }
};

// Add comment to exercise
const addComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    const exercise = await prisma.exercise.findUnique({ where: { id } });
    if (!exercise) {
      throw new AppError('Exercise not found', 404);
    }

    const comment = await prisma.exerciseComment.create({
      data: {
        content,
        exerciseId: id,
        userId: req.user.id,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    res.status(201).json(comment);
  } catch (error) {
    next(error);
  }
};

// Delete comment
const deleteComment = async (req, res, next) => {
  try {
    const { id, commentId } = req.params;

    const comment = await prisma.exerciseComment.findUnique({
      where: { id: commentId },
    });

    if (!comment) {
      throw new AppError('Comment not found', 404);
    }

    // Only comment owner or admin can delete
    if (comment.userId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('Not authorized to delete this comment', 403);
    }

    await prisma.exerciseComment.delete({
      where: { id: commentId },
    });

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getExercises,
  getExercise,
  createExercise,
  updateExercise,
  deleteExercise,
  getMuscleGroups,
  addComment,
  deleteComment,
};
