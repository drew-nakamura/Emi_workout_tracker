// Emi's plan, taken from docs/workout-plan.md. Only content lives here.
// `code` is the plan's own name for the day (Lower A, Upper A...). It is a note for editors and never shown to Emi.
// `short` is the label inside a calendar day, about 8 letters a line.
// Step ids are saved while a workout is under way, so do not rename them.
// Extras: altPer (reps label for the swap), note (shown on the swap's card), why (label above the swap), needs (when there is no swap).
const ex = (id, name, sets, reps, per, rest, alt = null, extra = {}) => ({ id, kind: 'exercise', name, sets, reps, per, rest, alt, altPer: per, ...extra });
const warm = (moves, practice) => ({ id: 'warmup', kind: 'warmup', name: 'Warm-up', moves: [['Easy bike or treadmill walk', '5 min'], ...moves], practice });
const cardio = tired => ({
  id: 'cardio', kind: 'cardio', name: 'Treadmill walk', alt: 'StairMaster',
  note: 'Easy pace: you should be able to chat the whole time. Shorter is fine while you build up.' + (tired ? ' If your legs are tired, pick the treadmill.' : ''),
});

export const PLAN = [
  { id: 'lower-a', name: 'Quads & Hamstrings', short: 'Quads & Hams', code: 'Lower A', steps: [
    warm([['Leg swings, forward and back', '10 per leg'], ['Bodyweight squats', '10'], ['Bodyweight hip hinges', '10'], ['Alternating reverse lunges', '5 per leg'], ['Ankle rocks', '10 per side']],
      'Then 1–2 lighter practice sets before the first weighted exercise, and a light one before Romanian deadlifts if you need it.'),
    ex('leg-press', 'Leg press', 3, '10–12', 'reps', '120', 'Dumbbell goblet squat'),
    ex('rdl', 'Romanian deadlift', 3, '10–12', 'reps', '120', 'Dumbbell Romanian deadlift'),
    ex('split-squat', 'Bulgarian split squat', 2, '8–10', 'per leg', '90', 'Dumbbell stationary split squat'),
    ex('leg-curl', 'Seated leg curl', 3, '12–15', 'reps', '60–90', 'Lying leg curl machine', { why: 'Machine taken? Try this' }),
    ex('leg-extension', 'Leg extension', 3, '12–15', 'reps', '60–90', 'Single-leg leg extension', { altPer: 'per leg', why: 'Or one leg at a time' }),
    cardio(true)] },
  { id: 'upper-a', name: 'Chest, Shoulders & Core', short: 'Chest & Core', code: 'Upper A', steps: [
    warm([['Arm circles', '10 each way'], ['Arm swings across chest', '10'], ['Wall slides', '10'], ['Wall scapular push-ups', '10'], ['Standing thoracic rotations', '8 per side']],
      'Then 1–2 lighter practice sets before chest press, and a light one before shoulder press if you need it.'),
    ex('chest-press', 'Machine chest press', 3, '10–12', 'reps', '90', 'Knee push-ups', { note: 'Do regular push-ups if these feel easy.' }),
    ex('shoulder-press', 'Dumbbell shoulder press', 3, '10–12', 'reps', '90', 'Standing dumbbell shoulder press'),
    ex('lateral-raise', 'Dumbbell lateral raise', 2, '12–15', 'reps', '60', 'Standing dumbbell lateral raise'),
    ex('dead-bug', 'Dead bug', 3, '10', 'per side', '30–60'),
    ex('plank', 'Plank', 3, '20–40', 'seconds', '30–60'),
    cardio(false)] },
  { id: 'lower-b', name: 'Glutes, Abductors & Calves', short: 'Glutes & Calves', code: 'Lower B', steps: [
    warm([['Hip circles', '8 each way per leg'], ['Leg swings, side to side', '10 per leg'], ['Bodyweight glute bridges', '12'], ['Lateral steps or light band walks', '10 each way'], ['Bodyweight calf raises', '12']],
      'Then 1–2 lighter practice sets before hip thrusts, and a light one before any weighted move that is new to you.'),
    ex('hip-thrust', 'Hip thrust machine', 3, '10–12', 'reps', '120', 'Dumbbell glute bridge on mat'),
    ex('reverse-lunge', 'Dumbbell reverse lunge', 3, '10', 'per leg', '90', 'Bodyweight reverse lunge'),
    ex('hip-abduction', 'Hip abduction machine', 3, '12–15', 'reps', '60–90', 'Side-lying hip abduction', { altPer: 'per leg', note: 'Best with a band. Or hold a light plate on your outer thigh.' }),
    ex('hyperextension', 'Glute-focused hyperextension', 2, '12–15', 'reps', '60–90', 'Prone bent-knee hip extension on mat', { altPer: 'per leg' }),
    ex('calf-raise', 'Standing calf raise machine', 3, '12–15', 'reps', '60', 'Standing dumbbell calf raise'),
    cardio(true)] },
  { id: 'upper-b', name: 'Back & Core', short: 'Back & Core', code: 'Upper B', steps: [
    warm([['Arm circles', '10 each way'], ['Shoulder blade squeezes', '10'], ['Light band pull-aparts', '12'], ['Cat-cow', '8'], ['Thoracic open-book rotations', '8 per side']],
      'Then 1–2 lighter practice sets before lat pulldowns, and a light one before rows if you need it.'),
    ex('lat-pulldown', 'Lat pulldown', 3, '10–12', 'reps', '90', 'Pull-up', { note: 'Using assistance is fine. If it is too hard, go back to the pulldown.' }),
    ex('cable-row', 'Seated cable row', 3, '10–12', 'reps', '90', 'Dumbbell row', { altPer: 'per side', note: 'The next exercise is this row too, so use the cable if it is free.' }),
    ex('db-row', 'Dumbbell row', 2, '10–12', 'per side', '90', null, { needs: 'a dumbbell and a bench' }),
    ex('face-pull', 'Cable face pull', 2, '12–15', 'reps', '60', 'Resistance band face pull'),
    ex('reverse-crunch', 'Reverse crunch', 3, '12–15', 'reps', '30–60'),
    ex('side-plank', 'Side plank', 3, '20–30', 'sec per side', '30–60'),
    cardio(false)] },
];

// Exercises and swaps with a weight box, and the unit shown. Anything not listed is bodyweight or a band.
// Weights are saved under these names. Renaming an exercise loses its "last time" unless old workouts are converted too.
const each = 'lb each', lb = 'lb';
export const WEIGHTS = {
  'Leg press': lb, 'Dumbbell goblet squat': lb, 'Romanian deadlift': lb, 'Dumbbell Romanian deadlift': each,
  'Bulgarian split squat': each, 'Dumbbell stationary split squat': each, 'Seated leg curl': lb, 'Lying leg curl machine': lb,
  'Leg extension': lb, 'Single-leg leg extension': lb,
  'Machine chest press': lb, 'Dumbbell shoulder press': each, 'Standing dumbbell shoulder press': each,
  'Dumbbell lateral raise': each, 'Standing dumbbell lateral raise': each,
  'Hip thrust machine': lb, 'Dumbbell glute bridge on mat': lb, 'Dumbbell reverse lunge': each, 'Hip abduction machine': lb,
  'Glute-focused hyperextension': lb, 'Standing calf raise machine': lb, 'Standing dumbbell calf raise': each,
  'Lat pulldown': lb, 'Seated cable row': lb, 'Dumbbell row': lb, 'Cable face pull': lb,
};
