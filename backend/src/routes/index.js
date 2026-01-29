const express = require('express');
const authRoutes = require('./auth');
const clientRoutes = require('./clients');
const exerciseRoutes = require('./exercises');
const trainingPlanRoutes = require('./trainingPlans');
const scheduledTrainingRoutes = require('./scheduledTrainings');
const aiRoutes = require('./ai');
const chatRoutes = require('./chat');
const notificationRoutes = require('./notifications');
const stripeRoutes = require('./stripe');
const dashboardRoutes = require('./dashboard');
const uploadRoutes = require('./uploads');

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
router.use('/auth', authRoutes);
router.use('/clients', clientRoutes);
router.use('/exercises', exerciseRoutes);
router.use('/training-plans', trainingPlanRoutes);
router.use('/scheduled-trainings', scheduledTrainingRoutes);
router.use('/ai', aiRoutes);
router.use('/chat', chatRoutes);
router.use('/notifications', notificationRoutes);
router.use('/stripe', stripeRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/uploads', uploadRoutes);

module.exports = router;
