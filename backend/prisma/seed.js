const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const exercises = [
  // Chest
  { name: 'Bench Press', muscleGroup: 'Chest', equipment: 'Barbell', difficulty: 'Intermediate', description: 'Classic chest exercise using a barbell' },
  { name: 'Incline Dumbbell Press', muscleGroup: 'Chest', equipment: 'Dumbbells', difficulty: 'Intermediate', description: 'Upper chest focused pressing movement' },
  { name: 'Push-ups', muscleGroup: 'Chest', equipment: 'Bodyweight', difficulty: 'Beginner', description: 'Fundamental bodyweight chest exercise' },
  { name: 'Cable Flyes', muscleGroup: 'Chest', equipment: 'Cable Machine', difficulty: 'Intermediate', description: 'Isolation exercise for chest muscles' },
  { name: 'Dips', muscleGroup: 'Chest', equipment: 'Bodyweight', difficulty: 'Intermediate', description: 'Compound movement targeting chest and triceps' },

  // Back
  { name: 'Deadlift', muscleGroup: 'Back', equipment: 'Barbell', difficulty: 'Advanced', description: 'Full body compound exercise emphasizing back' },
  { name: 'Pull-ups', muscleGroup: 'Back', equipment: 'Bodyweight', difficulty: 'Intermediate', description: 'Vertical pulling movement for lats' },
  { name: 'Barbell Rows', muscleGroup: 'Back', equipment: 'Barbell', difficulty: 'Intermediate', description: 'Horizontal pulling movement for back thickness' },
  { name: 'Lat Pulldown', muscleGroup: 'Back', equipment: 'Cable Machine', difficulty: 'Beginner', description: 'Machine variation of pull-ups' },
  { name: 'Seated Cable Row', muscleGroup: 'Back', equipment: 'Cable Machine', difficulty: 'Beginner', description: 'Seated horizontal pulling movement' },

  // Shoulders
  { name: 'Overhead Press', muscleGroup: 'Shoulders', equipment: 'Barbell', difficulty: 'Intermediate', description: 'Standing barbell press for shoulder development' },
  { name: 'Lateral Raises', muscleGroup: 'Shoulders', equipment: 'Dumbbells', difficulty: 'Beginner', description: 'Isolation exercise for lateral deltoids' },
  { name: 'Face Pulls', muscleGroup: 'Shoulders', equipment: 'Cable Machine', difficulty: 'Beginner', description: 'Rear deltoid and rotator cuff exercise' },
  { name: 'Arnold Press', muscleGroup: 'Shoulders', equipment: 'Dumbbells', difficulty: 'Intermediate', description: 'Rotational dumbbell press for shoulders' },
  { name: 'Front Raises', muscleGroup: 'Shoulders', equipment: 'Dumbbells', difficulty: 'Beginner', description: 'Isolation for front deltoids' },

  // Legs
  { name: 'Squats', muscleGroup: 'Legs', equipment: 'Barbell', difficulty: 'Intermediate', description: 'King of leg exercises' },
  { name: 'Leg Press', muscleGroup: 'Legs', equipment: 'Machine', difficulty: 'Beginner', description: 'Machine-based leg compound movement' },
  { name: 'Romanian Deadlift', muscleGroup: 'Legs', equipment: 'Barbell', difficulty: 'Intermediate', description: 'Hip hinge movement for hamstrings' },
  { name: 'Lunges', muscleGroup: 'Legs', equipment: 'Dumbbells', difficulty: 'Beginner', description: 'Unilateral leg exercise' },
  { name: 'Leg Curls', muscleGroup: 'Legs', equipment: 'Machine', difficulty: 'Beginner', description: 'Isolation for hamstrings' },
  { name: 'Leg Extensions', muscleGroup: 'Legs', equipment: 'Machine', difficulty: 'Beginner', description: 'Isolation for quadriceps' },
  { name: 'Calf Raises', muscleGroup: 'Legs', equipment: 'Machine', difficulty: 'Beginner', description: 'Calf muscle isolation' },

  // Arms
  { name: 'Barbell Curls', muscleGroup: 'Arms', equipment: 'Barbell', difficulty: 'Beginner', description: 'Classic bicep exercise' },
  { name: 'Hammer Curls', muscleGroup: 'Arms', equipment: 'Dumbbells', difficulty: 'Beginner', description: 'Neutral grip bicep curls' },
  { name: 'Tricep Pushdowns', muscleGroup: 'Arms', equipment: 'Cable Machine', difficulty: 'Beginner', description: 'Cable tricep isolation' },
  { name: 'Skull Crushers', muscleGroup: 'Arms', equipment: 'Barbell', difficulty: 'Intermediate', description: 'Lying tricep extension' },
  { name: 'Preacher Curls', muscleGroup: 'Arms', equipment: 'Dumbbells', difficulty: 'Beginner', description: 'Isolated bicep curls' },

  // Core
  { name: 'Plank', muscleGroup: 'Core', equipment: 'Bodyweight', difficulty: 'Beginner', description: 'Isometric core stability exercise' },
  { name: 'Crunches', muscleGroup: 'Core', equipment: 'Bodyweight', difficulty: 'Beginner', description: 'Basic abdominal exercise' },
  { name: 'Russian Twists', muscleGroup: 'Core', equipment: 'Bodyweight', difficulty: 'Beginner', description: 'Rotational core exercise' },
  { name: 'Hanging Leg Raises', muscleGroup: 'Core', equipment: 'Bodyweight', difficulty: 'Intermediate', description: 'Advanced lower ab exercise' },
  { name: 'Ab Wheel Rollout', muscleGroup: 'Core', equipment: 'Ab Wheel', difficulty: 'Advanced', description: 'Full core stability exercise' },

  // Cardio
  { name: 'Treadmill Running', muscleGroup: 'Cardio', equipment: 'Treadmill', difficulty: 'Beginner', description: 'Indoor running cardio' },
  { name: 'Cycling', muscleGroup: 'Cardio', equipment: 'Stationary Bike', difficulty: 'Beginner', description: 'Low impact cardio' },
  { name: 'Rowing', muscleGroup: 'Cardio', equipment: 'Rowing Machine', difficulty: 'Intermediate', description: 'Full body cardio workout' },
  { name: 'Jump Rope', muscleGroup: 'Cardio', equipment: 'Jump Rope', difficulty: 'Beginner', description: 'High intensity cardio' },
  { name: 'Burpees', muscleGroup: 'Cardio', equipment: 'Bodyweight', difficulty: 'Intermediate', description: 'Full body cardio exercise' },
];

async function main() {
  console.log('🌱 Starting seed...');

  // Create demo trainer
  const hashedPassword = await bcrypt.hash('Password123!', 12);

  const trainer = await prisma.user.upsert({
    where: { email: 'trainer@demo.com' },
    update: {},
    create: {
      email: 'trainer@demo.com',
      password: hashedPassword,
      firstName: 'Demo',
      lastName: 'Trainer',
      role: 'TRAINER',
      subscription: {
        create: {
          status: 'ACTIVE',
        },
      },
    },
  });

  console.log(`✅ Created trainer: ${trainer.email}`);

  // Create demo client
  const client = await prisma.user.upsert({
    where: { email: 'client@demo.com' },
    update: {},
    create: {
      email: 'client@demo.com',
      password: hashedPassword,
      firstName: 'Demo',
      lastName: 'Client',
      role: 'CLIENT',
      trainerId: trainer.id,
      subscription: {
        create: {
          status: 'ACTIVE',
        },
      },
    },
  });

  console.log(`✅ Created client: ${client.email}`);

  // Create exercises
  console.log('📦 Creating exercises...');

  for (const exercise of exercises) {
    await prisma.exercise.upsert({
      where: {
        id: exercise.name.toLowerCase().replace(/\s+/g, '-'),
      },
      update: exercise,
      create: {
        ...exercise,
        isPublic: true,
      },
    });
  }

  console.log(`✅ Created ${exercises.length} exercises`);

  // Create a sample training plan
  const plan = await prisma.trainingPlan.create({
    data: {
      name: 'Beginner Full Body Program',
      description: 'A 3-day full body workout program perfect for beginners',
      duration: 8,
      goal: 'Build muscle and strength foundation',
      isTemplate: true,
      createdById: trainer.id,
    },
  });

  console.log(`✅ Created sample training plan: ${plan.name}`);

  // Get some exercises for the plan
  const pushups = await prisma.exercise.findFirst({ where: { name: 'Push-ups' } });
  const squats = await prisma.exercise.findFirst({ where: { name: 'Squats' } });
  const rows = await prisma.exercise.findFirst({ where: { name: 'Barbell Rows' } });
  const plank = await prisma.exercise.findFirst({ where: { name: 'Plank' } });

  if (pushups && squats && rows && plank) {
    await prisma.planExercise.createMany({
      data: [
        { planId: plan.id, exerciseId: squats.id, dayOfWeek: 1, orderIndex: 0, sets: 3, reps: '8-10', restSeconds: 90 },
        { planId: plan.id, exerciseId: pushups.id, dayOfWeek: 1, orderIndex: 1, sets: 3, reps: '10-15', restSeconds: 60 },
        { planId: plan.id, exerciseId: rows.id, dayOfWeek: 1, orderIndex: 2, sets: 3, reps: '8-10', restSeconds: 90 },
        { planId: plan.id, exerciseId: plank.id, dayOfWeek: 1, orderIndex: 3, sets: 3, reps: '30-60s', restSeconds: 60 },
      ],
    });

    console.log('✅ Added exercises to training plan');
  }

  console.log('🎉 Seed completed successfully!');
  console.log('\n📝 Demo Credentials:');
  console.log('   Trainer: trainer@demo.com / Password123!');
  console.log('   Client: client@demo.com / Password123!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
