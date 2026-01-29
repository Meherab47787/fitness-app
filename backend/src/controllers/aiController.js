const { GoogleGenerativeAI } = require('@google/generative-ai');
const prisma = require('../config/database');
const config = require('../config');
const { AppError } = require('../middleware/errorHandler');

const genAI = config.gemini.apiKey ? new GoogleGenerativeAI(config.gemini.apiKey) : null;

// Generate AI training plan
const generateTrainingPlan = async (req, res, next) => {
  try {
    if (!genAI) {
      throw new AppError('AI service not configured', 503);
    }

    const {
      goal,
      fitnessLevel,
      daysPerWeek,
      duration,
      equipment,
      restrictions,
      clientId
    } = req.body;

    // Get available exercises from database
    const exercises = await prisma.exercise.findMany({
      where: { isPublic: true },
      select: {
        id: true,
        name: true,
        muscleGroup: true,
        equipment: true,
        difficulty: true,
      },
    });

    const exerciseList = exercises.map(e =>
      `- ${e.name} (Muscle: ${e.muscleGroup || 'Various'}, Equipment: ${e.equipment || 'None'}, Difficulty: ${e.difficulty || 'Intermediate'})`
    ).join('\n');

    const prompt = `You are an expert fitness trainer. Create a personalized training plan based on the following criteria:

Goal: ${goal}
Fitness Level: ${fitnessLevel}
Training Days Per Week: ${daysPerWeek}
Program Duration: ${duration} weeks
Available Equipment: ${equipment || 'Full gym'}
Restrictions/Injuries: ${restrictions || 'None'}

Available exercises in our database:
${exerciseList}

Create a detailed training plan. Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks, just pure JSON):
{
  "name": "Plan name based on goal",
  "description": "Brief description of the plan",
  "goal": "${goal}",
  "duration": ${duration},
  "weeklySchedule": [
    {
      "dayOfWeek": 1,
      "dayName": "Monday",
      "focus": "Muscle group focus",
      "exercises": [
        {
          "exerciseName": "Exercise name from the list above",
          "sets": 3,
          "reps": "8-12",
          "restSeconds": 60,
          "notes": "Any specific notes"
        }
      ]
    }
  ],
  "tips": ["Tip 1", "Tip 2", "Tip 3"]
}

Use ONLY exercises from the provided list. Match exercise names exactly. Include ${daysPerWeek} training days spread throughout the week.`;

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse the JSON response
    let planData;
    try {
      // Remove any markdown code blocks if present
      const cleanedText = text.replace(/```json\n?|\n?```/g, '').trim();
      planData = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('Failed to parse AI response:', text);
      throw new AppError('Failed to parse AI response', 500);
    }

    // Create the plan in the database
    const exerciseMap = new Map(exercises.map(e => [e.name.toLowerCase(), e.id]));

    const planExercises = [];
    for (const day of planData.weeklySchedule) {
      for (let i = 0; i < day.exercises.length; i++) {
        const ex = day.exercises[i];
        const exerciseId = exerciseMap.get(ex.exerciseName?.toLowerCase());

        if (exerciseId) {
          planExercises.push({
            exerciseId,
            dayOfWeek: day.dayOfWeek,
            weekNumber: 1,
            orderIndex: i,
            sets: ex.sets,
            reps: ex.reps?.toString(),
            restSeconds: ex.restSeconds,
            notes: ex.notes,
          });
        }
      }
    }

    const targetUserId = clientId || (req.user.role === 'CLIENT' ? req.user.id : null);

    const plan = await prisma.trainingPlan.create({
      data: {
        name: planData.name,
        description: planData.description,
        duration: planData.duration,
        goal: planData.goal,
        isAiGenerated: true,
        isTemplate: !targetUserId,
        userId: targetUserId,
        createdById: req.user.id,
        planExercises: {
          create: planExercises,
        },
      },
      include: {
        planExercises: {
          include: {
            exercise: true,
          },
          orderBy: [{ dayOfWeek: 'asc' }, { orderIndex: 'asc' }],
        },
      },
    });

    res.status(201).json({
      plan,
      tips: planData.tips,
      weeklySchedule: planData.weeklySchedule,
    });
  } catch (error) {
    next(error);
  }
};

// Get AI exercise recommendations
const getExerciseRecommendations = async (req, res, next) => {
  try {
    if (!genAI) {
      throw new AppError('AI service not configured', 503);
    }

    const { muscleGroup, equipment, goal, currentExercises } = req.body;

    const exercises = await prisma.exercise.findMany({
      where: { isPublic: true },
      select: {
        name: true,
        muscleGroup: true,
        equipment: true,
        difficulty: true,
      },
    });

    const prompt = `You are a fitness expert. Recommend 5 exercises based on:

Target Muscle Group: ${muscleGroup || 'Full body'}
Available Equipment: ${equipment || 'Full gym'}
Goal: ${goal || 'General fitness'}
Current exercises in plan: ${currentExercises?.join(', ') || 'None'}

Available exercises:
${exercises.map(e => `- ${e.name} (${e.muscleGroup}, ${e.equipment})`).join('\n')}

Return ONLY a valid JSON array (no markdown, no code blocks) with exactly 5 exercise recommendations:
[
  {
    "name": "Exercise name from list",
    "reason": "Why this exercise is recommended",
    "sets": 3,
    "reps": "10-12"
  }
]`;

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    let recommendations;
    try {
      const cleanedText = text.replace(/```json\n?|\n?```/g, '').trim();
      recommendations = JSON.parse(cleanedText);
    } catch {
      console.error('Failed to parse AI response:', text);
      throw new AppError('Failed to parse AI response', 500);
    }

    res.json({ recommendations });
  } catch (error) {
    next(error);
  }
};

// Chat with AI trainer
const chatWithAI = async (req, res, next) => {
  try {
    if (!genAI) {
      throw new AppError('AI service not configured', 503);
    }

    const { message, conversationHistory = [] } = req.body;

    const systemPrompt = `You are a helpful and knowledgeable fitness trainer assistant. You help users with:
- Exercise form and technique
- Training program advice
- Nutrition tips
- Recovery strategies
- Motivation and goal setting

Keep responses concise, friendly, and actionable. If asked about medical conditions, recommend consulting a healthcare professional.`;

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const chat = model.startChat({
      history: [
        { role: 'user', parts: [{ text: systemPrompt }] },
        { role: 'model', parts: [{ text: 'I understand. I\'m ready to help as a fitness trainer assistant.' }] },
        ...conversationHistory.map((msg) => ({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }],
        })),
      ],
    });

    const result = await chat.sendMessage(message);
    const response = await result.response;
    const aiMessage = response.text();

    res.json({
      message: aiMessage,
      role: 'assistant',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  generateTrainingPlan,
  getExerciseRecommendations,
  chatWithAI,
};
