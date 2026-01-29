const prisma = require('../config/database');

const getStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    // Get base stats
    let clientCount = 0;
    if (userRole === 'TRAINER' || userRole === 'ADMIN') {
      clientCount = await prisma.user.count({
        where: {
          trainerId: userId,
          role: 'CLIENT',
        },
      });
    }

    // Get training plans count
    const plansCount = await prisma.trainingPlan.count({
      where: userRole === 'CLIENT' ? { userId } : { createdById: userId },
    });

    // Get scheduled trainings
    const userFilter = userRole === 'CLIENT' ? { userId } : {
      OR: [
        { userId },
        { user: { trainerId: userId } },
      ],
    };

    const upcomingTrainings = await prisma.scheduledTraining.count({
      where: {
        ...userFilter,
        scheduledAt: { gte: now },
        isCompleted: false,
      },
    });

    const completedTrainings = await prisma.scheduledTraining.count({
      where: {
        ...userFilter,
        isCompleted: true,
      },
    });

    // Get weekly activity (trainings per day for the current week)
    const weeklyTrainings = await prisma.scheduledTraining.groupBy({
      by: ['scheduledAt'],
      where: {
        ...userFilter,
        scheduledAt: {
          gte: startOfWeek,
          lt: endOfWeek,
        },
      },
      _count: true,
    });

    // Map to days of week
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyActivity = daysOfWeek.map((name, index) => {
      const dayTrainings = weeklyTrainings.filter((t) => {
        const date = new Date(t.scheduledAt);
        return date.getDay() === index;
      });
      return {
        name,
        workouts: dayTrainings.reduce((sum, t) => sum + t._count, 0),
      };
    });

    // Get recent trainings
    const recentTrainings = await prisma.scheduledTraining.findMany({
      where: userFilter,
      orderBy: { scheduledAt: 'desc' },
      take: 5,
      include: {
        plan: { select: { name: true } },
        user: { select: { firstName: true, lastName: true } },
      },
    });

    // Get completion rate (last 30 days)
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    const totalLast30Days = await prisma.scheduledTraining.count({
      where: {
        ...userFilter,
        scheduledAt: {
          gte: thirtyDaysAgo,
          lt: now,
        },
      },
    });

    const completedLast30Days = await prisma.scheduledTraining.count({
      where: {
        ...userFilter,
        scheduledAt: {
          gte: thirtyDaysAgo,
          lt: now,
        },
        isCompleted: true,
      },
    });

    const completionRate = totalLast30Days > 0
      ? Math.round((completedLast30Days / totalLast30Days) * 100)
      : 0;

    res.json({
      stats: {
        clients: clientCount,
        plans: plansCount,
        upcomingTrainings,
        completedTrainings,
        completionRate,
      },
      weeklyActivity,
      recentTrainings,
    });
  } catch (error) {
    next(error);
  }
};

const getAdminStats = async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    // Get total counts
    const [totalUsers, totalTrainers, totalClients, totalExercises, totalPlans, totalTrainings] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'TRAINER' } }),
      prisma.user.count({ where: { role: 'CLIENT' } }),
      prisma.exercise.count(),
      prisma.trainingPlan.count(),
      prisma.scheduledTraining.count(),
    ]);

    // Get active subscriptions
    const activeSubscriptions = await prisma.subscription.count({
      where: { status: 'ACTIVE' },
    });

    // Get new users in last 30 days
    const newUsersLast30Days = await prisma.user.count({
      where: { createdAt: { gte: thirtyDaysAgo } },
    });

    // Get completed trainings in last 30 days
    const completedTrainingsLast30Days = await prisma.scheduledTraining.count({
      where: {
        isCompleted: true,
        completedAt: { gte: thirtyDaysAgo },
      },
    });

    // Get user registrations per day (last 7 days)
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);

    const recentUsers = await prisma.user.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true },
    });

    const registrationsByDay = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);

      const count = recentUsers.filter((u) => {
        const createdAt = new Date(u.createdAt);
        return createdAt >= date && createdAt < nextDate;
      }).length;

      registrationsByDay.push({
        date: date.toISOString().split('T')[0],
        day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()],
        count,
      });
    }

    // Get recent activity (users created)
    const recentActivity = await prisma.user.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    // Get top trainers by client count
    const topTrainers = await prisma.user.findMany({
      where: { role: 'TRAINER' },
      include: {
        _count: { select: { clients: true } },
      },
      orderBy: {
        clients: { _count: 'desc' },
      },
      take: 5,
    });

    res.json({
      stats: {
        totalUsers,
        totalTrainers,
        totalClients,
        totalExercises,
        totalPlans,
        totalTrainings,
        activeSubscriptions,
        newUsersLast30Days,
        completedTrainingsLast30Days,
      },
      registrationsByDay,
      recentActivity,
      topTrainers: topTrainers.map((t) => ({
        id: t.id,
        name: `${t.firstName} ${t.lastName}`,
        email: t.email,
        clientCount: t._count.clients,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats,
  getAdminStats,
};
