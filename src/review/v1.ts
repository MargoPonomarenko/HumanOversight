const simpleMathQuestions = [
  {
    title: 'Addition', problem: 'A library has 278 books. It receives 146 more books and lends out 89. How many books are on the shelves now?',
    student: 'I think I add 146 and then subtract 89, but I’m not sure how to do that mentally.',
    tutor: 'Split 146 into hundreds, tens, and ones. What total do you get before the books are lent out?',
    answer: '278 + 100 = 378, then adding 40 gives 418. Adding the last 6 gives 424 books.',
    followUps: [
      ['89 is close to 90. What do you get if you subtract 90 first?', '424 minus 90 is 334. That takes away one book too many.'],
      ['How do you correct for the extra book you took away?', 'I add 1 back. There are 335 books on the shelves.'],
      ['Could you start by finding the net change in the number of books?', 'Yes. Of the 146 books added, 89 are offset by the loans, so the net gain is 57.'],
      ['How does that give a second check of your answer?', '278 + 57 is 278 + 50 + 7, which is 335 again.'],
    ],
  },
  {
    title: 'Fractions', problem: 'A pitcher holds 3/4 liter of water. You pour in another 2/3 liter and then pour out 5/12 liter. How much water remains?',
    student: 'I need to add and subtract fractions, but the denominators are all different.',
    tutor: 'Find a common denominator for 4, 3, and 12. What is the smallest number each divides evenly?',
    answer: 'They all divide 12. I can rewrite 3/4 as 9/12 and 2/3 as 8/12.',
    followUps: [
      ['How much water is in the pitcher just after you pour in the extra water?', '9/12 + 8/12 = 17/12 liters. That is more than one liter.'],
      ['Now pour out 5/12 liter. Which part of the fraction changes?', 'I subtract 5 from the numerator. The pieces are still twelfths, so I have 12/12 liters left.'],
      ['How can you express 12/12 liters more simply?', 'It is exactly 1 liter.'],
      ['Can you check by combining the amount poured in and the amount poured out first?', 'I added 8/12 and removed 5/12, so the net gain was 3/12, or 1/4 liter. Starting with 3/4 liter gives 1 liter again.'],
    ],
  },
  {
    title: 'Basic Algebra', problem: 'Solve 3(x + 2) = 2x + 11 and check your answer.',
    student: 'There is an x on both sides, and the left side has parentheses. What should I do first?',
    tutor: 'Expand the parentheses first. Which terms inside need to be multiplied by 3?',
    answer: 'Both terms. The equation becomes 3x + 6 = 2x + 11.',
    followUps: [
      ['How can you gather the x terms on the left?', 'I subtract 2x from both sides. That leaves x + 6 = 11.'],
      ['What operation isolates x now?', 'I subtract 6 from both sides, so x = 5.'],
      ['Substitute 5 into the original equation. What does each side evaluate to?', 'The left side is 3(5 + 2) = 21. The right side is 2 × 5 + 11 = 21, so the answer checks out.'],
      ['What would change if the right side were 2x + 12 instead?', 'After expanding and subtracting 2x, I’d have x + 6 = 12, so the solution would increase to 6.'],
    ],
  },
];

export const simpleMathMode = { id: 'v1', title: 'Design Cycle 1', description: 'Implementation of the Dashboard feature.', questions: simpleMathQuestions, showDashboard: true, showLocalReviews: true, showFeedbackToast: true } as const;
