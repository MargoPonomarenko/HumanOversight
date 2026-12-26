import type { V3QuestionItem } from '../V3DialogReview';

export const codingQuestions: V3QuestionItem[] = [
  {
    title: 'Two Sum (Hash Map)',
    problem: 'Given an integer array nums and an integer target, return the indices of two different elements that add up to target in O(n) time.',
    student: 'I wrote a nested loop to check every pair, which works, but it is O(n²). How can I make it O(n) in Python?',
    tutor: 'Instead of scanning the rest of the array for each number x, you can store numbers you have already seen in a dictionary. What value do you need to look up in the dictionary?',
    answer: 'For each number x, I need to look up target - x in the dictionary.',
    followUps: [
      ['Right! Should you check if target - x is in the dictionary before or after inserting x?', 'If I insert x first and target = 6 with x = 3, I might match 3 with itself. So I should check before inserting x.'],
      ['Good catch. What should the dictionary store as keys and values so you can return the indices?', 'The number as the key and its index as the value: seen[x] = i.'],
      ['Now trace nums = [2, 7, 11, 15], target = 9. What happens at index 1?', 'At i = 0, seen becomes {2: 0}. At i = 1, x = 7, complement = 2 is in seen, so I return [0, 1].'],
    ],
  },
  {
    title: 'Binary Search',
    problem: 'Write a function binary_search(arr, target) that returns the index of target in a sorted list arr, or -1 if it is not present.',
    student: 'My loop gets stuck in an infinite loop when target is not in the list. I used while left < right and set left = mid.',
    tutor: 'Look closely at left = mid when right = left + 1. If mid = (left + right) // 2, what does mid evaluate to, and why does the search range stop shrinking?',
    answer: 'When right = left + 1, mid equals left. Setting left = mid leaves left unchanged forever.',
    followUps: [
      ['Exactly. Since you already checked arr[mid] != target, how should you update left and right?', 'I should exclude mid by setting left = mid + 1 and right = mid - 1, and use while left <= right.'],
      ['You can test that with arr = [1, 3, 5], target = 4. What are left, right, and mid on each iteration?', 'Start: left=0, right=2, mid=1 (arr[1]=3 < 4), so left=2. Next: left=2, right=2, mid=2 (arr[2]=5 > 4), so right=1. Now left > right, loop ends and returns -1.'],
      ['Just remember: mid = left + (right - left) // 2 also avoids integer overflow in languages like C++ or Java.', 'Got it, I will keep that habit too.'],
    ],
  },
  {
    title: 'Recursion Base Case',
    problem: 'Write a recursive Python function factorial(n) for a non-negative integer n.',
    student: 'I wrote def factorial(n): return n * factorial(n - 1), but Python throws RecursionError: maximum recursion depth exceeded.',
    tutor: 'You need a base case to stop the recursion: add if n <= 1: return 1 at the top of factorial(n). What does factorial(3) return then?',
    answer: 'With if n <= 1: return 1, factorial(3) calls 3 * factorial(2), then 2 * factorial(1), which returns 1, giving 6.',
    followUps: [
      ['What happens if someone passes a negative number like factorial(-2) with n <= 1?', 'It would return 1 instead of raising an error, even though factorial is not defined for negative integers.'],
      ['Good observation. How could you handle negative inputs cleanly?', 'I can check if n < 0: raise ValueError("n must be non-negative") before the base case if n == 0 or n == 1: return 1.'],
    ],
  },
  {
    title: 'Valid Parentheses (Stack)',
    problem: 'Given a string s containing only "(", ")", "{", "}", "[" and "]", determine if the input string has valid, properly nested brackets.',
    student: 'I tried counting how many "(" and ")" there are, but it fails on "([)]" where the counts match even though the order is wrong.',
    tutor: 'Counts alone miss nesting order because the most recently opened bracket must close first. Which data structure follows Last-In, First-Out order?',
    answer: 'A stack! I can push opening brackets onto a stack and check the top of the stack when I see a closing bracket.',
    followUps: [
      ['Nice. When you read a closing bracket like ")", what should you check before popping from the stack?', 'First check that the stack is not empty, and then check that the top element matches "(".'],
      ['What if you finish scanning the entire string, e.g. s = "(((", without seeing any mismatch?', 'If the stack is still non-empty at the end, there are unclosed brackets, so I must return len(stack) == 0.'],
    ],
  },
  {
    title: 'Merge Two Sorted Lists',
    problem: 'Given two sorted lists a and b, merge them into a single sorted list in O(n + m) time.',
    student: 'I put both lists together and called sort(), which works, but the prompt says to do it in linear time without sort().',
    tutor: 'Since a and b are already sorted, their smallest remaining elements are always at the front. If you keep two indices i and j, how do you pick the next element?',
    answer: 'I compare a[i] and b[j], append the smaller one to result, and advance that list’s index by 1.',
    followUps: [
      ['What happens when one list runs out of elements before the other?', 'The while i < len(a) and j < len(b) loop stops, and I still have leftover elements in the other list.'],
      ['How do you handle those leftover elements cleanly?', 'After the loop, I can extend result with a[i:] and b[j:], since whichever list finished already slices to empty.'],
    ],
  },
  {
    title: 'Palindrome Check (Two Pointers)',
    problem: 'Return True if a string s is a palindrome, considering only alphanumeric characters and ignoring letter case.',
    student: 'I know I can reverse the string with s[::-1], but how do I skip spaces and punctuation like "A man, a plan, a canal: Panama"?',
    tutor: 'You can use two pointers, left = 0 and right = len(s) - 1, and move them inward. Write while left < right: skip non-alphanumeric characters with s[left].isalnum(), then compare s[left].lower() == s[right].lower().',
    answer: 'So if s[left] is a space or comma, I just do left += 1 and continue without comparing yet.',
    followUps: [
      ['Right, and same for right -= 1 when s[right] is not alphanumeric. What should happen when both characters match?', 'Move both pointers inward: left += 1 and right -= 1.'],
      ['What should the function return for an empty string "" or a single punctuation mark ","?', 'In both cases left >= right immediately, so the loop finishes and returns True.'],
    ],
  },
  {
    title: 'Fibonacci (Memoization)',
    problem: 'Compute the nth Fibonacci number F(n) efficiently for n up to 50 without exponential recursion.',
    student: 'My recursive fib(n) works for n = 10, but for n = 40 it takes forever to finish.',
    tutor: 'Draw the call tree for fib(5): how many times does your function compute fib(2) from scratch?',
    answer: 'fib(5) calls fib(4) and fib(3), and both of those end up calling fib(2) multiple times—three times in total.',
    followUps: [
      ['Exactly—that is overlapping subproblems. How can a dictionary memo prevent recomputing fib(k)?', 'Before recursing, I check if n in memo and return memo[n]; otherwise I store memo[n] = fib(n - 1) + fib(n - 2) before returning.'],
      ['With memoization, how many unique states from 0 to n actually get computed?', 'Only n + 1 states, so the time complexity drops from O(2^n) down to O(n).'],
    ],
  },
  {
    title: 'Linked List Cycle Detection',
    problem: 'Given the head of a singly linked list, determine whether the list contains a cycle using O(1) extra memory.',
    student: 'I solved it with a visited set, which is O(n) space. How is it even possible to detect a cycle in O(1) space?',
    tutor: 'Think of two runners on a circular track: one moves 1 step at a time (slow) and the other moves 2 steps at a time (fast). What must happen if there is a cycle?',
    answer: 'Inside the loop, fast catches up to slow by 1 step per turn, so fast == slow eventually.',
    followUps: [
      ['Could fast accidentally jump right over slow without ever landing on the same node?', 'No, because their relative speed is 2 - 1 = 1 node per step, so the gap shrinks by 1 each iteration until it hits 0.'],
      ['What condition should your while loop check so fast.next.next never raises AttributeError when there is no cycle?', 'while fast is not None and fast.next is not None: if fast reaches the end, return False.'],
    ],
  },
  {
    title: 'BFS Shortest Path (Grid)',
    problem: 'Given an m x n binary grid of 0s (open) and 1s (wall), find the shortest path length from (0, 0) to (m - 1, n - 1).',
    student: 'I used DFS and took the minimum path length, but it is timing out on larger grids.',
    tutor: 'DFS explores one branch all the way down before trying shorter paths. Why does Breadth-First Search (BFS) with a queue guarantee the shortest path in an unweighted grid?',
    answer: 'Because BFS explores cells in order of distance: all distance-1 cells, then distance-2 cells, so the first time it reaches the target is the shortest path.',
    followUps: [
      ['Should you mark a neighbor cell as visited when you push it onto the queue, or when you pop it?', 'If I wait until popping it, multiple neighbors can push the same cell into the queue before it gets popped, causing duplicate work.'],
      ['Good! Marking visited at push time keeps each cell entering the queue at most once.', 'Got it—I will add (nr, nc) to visited right when I append it to the deque.'],
    ],
  },
  {
    title: 'Sliding Window Max Sum',
    problem: 'Given an array of integers nums and an integer k, find the maximum sum of any contiguous subarray of size k in O(n) time.',
    student: 'Right now I slice sum(nums[i:i+k]) at every index i, which takes O(n * k) time.',
    tutor: 'Compare two adjacent windows: nums[0..k-1] and nums[1..k]. How many elements actually change when the window slides right by 1?',
    answer: 'Only two elements change! nums[0] leaves the window and nums[k] enters it.',
    followUps: [
      ['So how do you update window_sum in O(1) time at index i >= k?', 'window_sum += nums[i] - nums[i - k], then update max_sum = max(max_sum, window_sum).'],
      ['What edge case should you check before starting the loop?', 'If len(nums) < k or k <= 0, no valid window of size k exists.'],
    ],
  },
];

export const codingV3Mode = {
  id: 'v3',
  title: 'Coding Questions + Phrase & Voice Feedback',
  description: '10 coding dialogues with inline ratings, phrase highlighting, voice feedback, transcripts, and jump-to-conversation Dashboard.',
  questions: codingQuestions,
  showDashboard: true,
  showLocalReviews: true,
  showFeedbackToast: true,
} as const;
