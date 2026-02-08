/**
 * LeetCode-style coding problems for Firestore seed.
 */
import type { CodingProblem } from "@/types/problem";

export const PROBLEMS: Omit<CodingProblem, "createdAt" | "updatedAt">[] = [
  {
    problemId: "two-sum",
    title: "Two Sum",
    slug: "two-sum",
    difficulty: "easy",
    description: `Given an array of integers \`nums\` and an integer \`target\`, return indices of the two numbers such that they add up to \`target\`.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice.

You can return the answer in any order.`,
    examples: [
      {
        input: "nums = [2,7,11,15], target = 9",
        output: "[0,1]",
        explanation: "Because nums[0] + nums[1] == 9, we return [0, 1].",
      },
      {
        input: "nums = [3,2,4], target = 6",
        output: "[1,2]",
      },
      {
        input: "nums = [3,3], target = 6",
        output: "[0,1]",
      },
    ],
    constraints: [
      "2 <= nums.length <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "-10^9 <= target <= 10^9",
      "Only one valid answer exists.",
    ],
    starterCode: {
      python: `class Solution(object):
    def twoSum(self, nums, target):
        """
        :type nums: List[int]
        :type target: int
        :rtype: List[int]
        """
        ...`,
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        ...
    }
}`,
    },
    tags: ["array", "hash-table"],
    solutionMethod: "twoSum",
    firstExampleArgs: { nums: [2, 7, 11, 15], target: 9 },
    editorial: "Use a hash map to store each number and its index. For each element, check if (target - num) is already in the map; if so, return the two indices. One pass, O(n) time and O(n) space.",
    solutionCode: {
      python: `class Solution(object):
    def twoSum(self, nums, target):
        seen = {}
        for i, n in enumerate(nums):
            need = target - n
            if need in seen:
                return [seen[need], i]
            seen[n] = i
        return []`,
      java: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need))
                return new int[]{seen.get(need), i};
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}`,
    },
  },
  {
    problemId: "reverse-string",
    title: "Reverse String",
    slug: "reverse-string",
    difficulty: "easy",
    description: `Write a function that reverses a string. The input string is given as an array of characters \`s\`.

You must do this by modifying the input array in-place with \`O(1)\` extra memory.`,
    examples: [
      {
        input: "s = [\"h\",\"e\",\"l\",\"l\",\"o\"]",
        output: "[\"o\",\"l\",\"l\",\"e\",\"h\"]",
      },
      {
        input: "s = [\"H\",\"a\",\"n\",\"n\",\"a\",\"h\"]",
        output: "[\"h\",\"a\",\"n\",\"n\",\"a\",\"H\"]",
      },
    ],
    constraints: [
      "1 <= s.length <= 10^5",
      "s[i] is a printable ascii character.",
    ],
    starterCode: {
      python: `class Solution(object):
    def reverseString(self, s):
        """
        :type s: List[str]
        :rtype: None Do not return anything, modify s in-place instead.
        """
        ...`,
      java: `class Solution {
    public void reverseString(char[] s) {
        ...
    }
}`,
    },
    tags: ["two-pointers", "string"],
    solutionMethod: "reverseString",
    firstExampleArgs: { s: ["h", "e", "l", "l", "o"] },
  },
  {
    problemId: "valid-parentheses",
    title: "Valid Parentheses",
    slug: "valid-parentheses",
    difficulty: "easy",
    description: `Given a string \`s\` containing just the characters \`'('\`, \`')'\`, \`'{'\`, \`'}'\`, \`'['\` and \`']'\`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.`,
    examples: [
      { input: "s = \"()\"", output: "true" },
      { input: "s = \"()[]{}\"", output: "true" },
      { input: "s = \"(]\"", output: "false" },
    ],
    constraints: [
      "1 <= s.length <= 10^4",
      "s consists of parentheses only '()[]{}'.",
    ],
    starterCode: {
      python: `class Solution(object):
    def isValid(self, s):
        """
        :type s: str
        :rtype: bool
        """
        ...`,
      java: `class Solution {
    public boolean isValid(String s) {
        ...
    }
}`,
    },
    tags: ["string", "stack"],
    solutionMethod: "isValid",
    firstExampleArgs: { s: "()" },
  },
  {
    problemId: "max-subarray",
    title: "Maximum Subarray",
    slug: "maximum-subarray",
    difficulty: "medium",
    description: `Given an integer array \`nums\`, find the subarray with the largest sum, and return its sum.`,
    examples: [
      {
        input: "nums = [-2,1,-3,4,-1,2,1,-5,4]",
        output: "6",
        explanation: "The subarray [4,-1,2,1] has the largest sum 6.",
      },
      { input: "nums = [1]", output: "1" },
      { input: "nums = [5,4,-1,7,8]", output: "23", explanation: "The subarray [5,4,-1,7,8] has the largest sum 23." },
    ],
    constraints: [
      "1 <= nums.length <= 10^5",
      "-10^4 <= nums[i] <= 10^4",
    ],
    starterCode: {
      python: `class Solution(object):
    def maxSubArray(self, nums):
        """
        :type nums: List[int]
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int maxSubArray(int[] nums) {
        ...
    }
}`,
    },
    tags: ["array", "dynamic-programming", "divide-and-conquer"],
    solutionMethod: "maxSubArray",
    firstExampleArgs: { nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] },
  },
  {
    problemId: "binary-search",
    title: "Binary Search",
    slug: "binary-search",
    difficulty: "easy",
    description: `Given an array of integers \`nums\` which is sorted in ascending order, and an integer \`target\`, write a function to search \`target\` in \`nums\`. If \`target\` exists, then return its index. Otherwise, return \`-1\`.

You must write an algorithm with \`O(log n)\` runtime complexity.`,
    examples: [
      { input: "nums = [-1,0,3,5,9,12], target = 9", output: "4" },
      { input: "nums = [-1,0,3,5,9,12], target = 2", output: "-1" },
    ],
    constraints: [
      "1 <= nums.length <= 10^4",
      "-10^4 < nums[i], target < 10^4",
      "All the integers in nums are unique.",
      "nums is sorted in ascending order.",
    ],
    starterCode: {
      python: `class Solution(object):
    def search(self, nums, target):
        """
        :type nums: List[int]
        :type target: int
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int search(int[] nums, int target) {
        ...
    }
}`,
    },
    tags: ["array", "binary-search"],
    solutionMethod: "search",
    firstExampleArgs: { nums: [-1, 0, 3, 5, 9, 12], target: 9 },
  },
  // --- More problems ---
  {
    problemId: "climbing-stairs",
    title: "Climbing Stairs",
    slug: "climbing-stairs",
    difficulty: "easy",
    description: `You are climbing a staircase. It takes \`n\` steps to reach the top. Each time you can either climb \`1\` or \`2\` steps. In how many distinct ways can you climb to the top?`,
    examples: [
      { input: "n = 2", output: "2", explanation: "Two ways: 1+1, 2." },
      { input: "n = 3", output: "3", explanation: "Three ways: 1+1+1, 1+2, 2+1." },
    ],
    constraints: ["1 <= n <= 45"],
    starterCode: {
      python: `class Solution(object):
    def climbStairs(self, n):
        """
        :type n: int
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int climbStairs(int n) {
        ...
    }
}`,
    },
    tags: ["dynamic-programming", "math", "memoization"],
    solutionMethod: "climbStairs",
    firstExampleArgs: { n: 2 },
  },
  {
    problemId: "merge-sorted-array",
    title: "Merge Sorted Array",
    slug: "merge-sorted-array",
    difficulty: "easy",
    description: `You are given two integer arrays \`nums1\` and \`nums2\`, sorted in non-decreasing order, and two integers \`m\` and \`n\`, representing the number of elements in \`nums1\` and \`nums2\` respectively. Merge \`nums2\` into \`nums1\` in-place such that the merged array is also sorted.`,
    examples: [
      {
        input: "nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3",
        output: "[1,2,2,3,5,6]",
      },
    ],
    constraints: [
      "nums1.length == m + n",
      "nums2.length == n",
      "0 <= m, n <= 200",
      "1 <= m + n <= 200",
    ],
    starterCode: {
      python: `class Solution(object):
    def merge(self, nums1, m, nums2, n):
        """
        :type nums1: List[int]
        :type m: int
        :type nums2: List[int]
        :type n: int
        :rtype: None Do not return anything, modify nums1 in-place instead.
        """
        ...`,
      java: `class Solution {
    public void merge(int[] nums1, int m, int[] nums2, int n) {
        ...
    }
}`,
    },
    tags: ["array", "two-pointers", "sorting"],
    solutionMethod: "merge",
    firstExampleArgs: { nums1: [1, 2, 3, 0, 0, 0], m: 3, nums2: [2, 5, 6], n: 3 },
  },
  {
    problemId: "linked-list-cycle",
    title: "Linked List Cycle",
    slug: "linked-list-cycle",
    difficulty: "easy",
    description: `Given \`head\`, the head of a linked list, determine if the linked list has a cycle. A cycle exists if some node can be reached again by continuously following the \`next\` pointer.`,
    examples: [
      { input: "head = [3,2,0,-4], pos = 1", output: "true" },
      { input: "head = [1,2], pos = 0", output: "true" },
      { input: "head = [1], pos = -1", output: "false" },
    ],
    constraints: ["The number of nodes is in the range [0, 10^4]."],
    starterCode: {
      python: `# Definition for singly-linked list.
# class ListNode(object):
#     def __init__(self, x):
#         self.val = x
#         self.next = None

class Solution(object):
    def hasCycle(self, head):
        """
        :type head: ListNode
        :rtype: bool
        """
        ...`,
      java: `/**
 * Definition for singly-linked list.
 * class ListNode {
 *     int val;
 *     ListNode next;
 *     ListNode(int x) { val = x; next = null; }
 * }
 */
class Solution {
    public boolean hasCycle(ListNode head) {
        ...
    }
}`,
    },
    tags: ["linked-list", "hash-table", "two-pointers"],
  },
  {
    problemId: "best-time-to-buy-sell-stock",
    title: "Best Time to Buy and Sell Stock",
    slug: "best-time-to-buy-sell-stock",
    difficulty: "easy",
    description: `You are given an array \`prices\` where \`prices[i]\` is the price of a given stock on the \`i\`th day. You want to maximize your profit by choosing a single day to buy one stock and choosing a different day in the future to sell that stock. Return the maximum profit. If you cannot achieve any profit, return \`0\`.`,
    examples: [
      { input: "prices = [7,1,5,3,6,4]", output: "5", explanation: "Buy on day 2 (1), sell on day 5 (6)." },
      { input: "prices = [7,6,4,3,1]", output: "0" },
    ],
    constraints: ["1 <= prices.length <= 10^5", "0 <= prices[i] <= 10^4"],
    starterCode: {
      python: `class Solution(object):
    def maxProfit(self, prices):
        """
        :type prices: List[int]
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int maxProfit(int[] prices) {
        ...
    }
}`,
    },
    tags: ["array", "dynamic-programming"],
    solutionMethod: "maxProfit",
    firstExampleArgs: { prices: [7, 1, 5, 3, 6, 4] },
  },
  {
    problemId: "single-number",
    title: "Single Number",
    slug: "single-number",
    difficulty: "easy",
    description: `Given a non-empty array of integers \`nums\`, every element appears twice except for one. Find that single one. You must implement a solution with linear runtime and use only constant extra space.`,
    examples: [
      { input: "nums = [2,2,1]", output: "1" },
      { input: "nums = [4,1,2,1,2]", output: "4" },
    ],
    constraints: ["1 <= nums.length <= 3 * 10^4", "-3 * 10^4 <= nums[i] <= 3 * 10^4"],
    starterCode: {
      python: `class Solution(object):
    def singleNumber(self, nums):
        """
        :type nums: List[int]
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int singleNumber(int[] nums) {
        ...
    }
}`,
    },
    tags: ["array", "bit-manipulation"],
    solutionMethod: "singleNumber",
    firstExampleArgs: { nums: [2, 2, 1] },
  },
  {
    problemId: "intersection-of-two-arrays-ii",
    title: "Intersection of Two Arrays II",
    slug: "intersection-of-two-arrays-ii",
    difficulty: "easy",
    description: `Given two integer arrays \`nums1\` and \`nums2\`, return an array of their intersection. Each element in the result must appear as many times as it shows in both arrays and you may return the result in any order.`,
    examples: [
      { input: "nums1 = [1,2,2,1], nums2 = [2,2]", output: "[2,2]" },
      { input: "nums1 = [4,9,5], nums2 = [9,4,9,8,4]", output: "[4,9]" },
    ],
    constraints: ["1 <= nums1.length, nums2.length <= 1000", "0 <= nums1[i], nums2[i] <= 1000"],
    starterCode: {
      python: `class Solution(object):
    def intersect(self, nums1, nums2):
        """
        :type nums1: List[int]
        :type nums2: List[int]
        :rtype: List[int]
        """
        ...`,
      java: `class Solution {
    public int[] intersect(int[] nums1, int[] nums2) {
        ...
    }
}`,
    },
    tags: ["array", "hash-table", "two-pointers", "sorting"],
    solutionMethod: "intersect",
    firstExampleArgs: { nums1: [1, 2, 2, 1], nums2: [2, 2] },
  },
  {
    problemId: "first-bad-version",
    title: "First Bad Version",
    slug: "first-bad-version",
    difficulty: "easy",
    description: `You are a product manager and currently leading a team to develop a new product. Unfortunately, the latest version of your product fails the quality check. You are given an API \`isBadVersion(version)\` which returns whether the version is bad. Find the first bad version.`,
    examples: [
      { input: "n = 5, bad = 4", output: "4" },
      { input: "n = 1, bad = 1", output: "1" },
    ],
    constraints: ["1 <= bad <= n <= 2^31 - 1"],
    starterCode: {
      python: `# The isBadVersion API is already defined for you.
# def isBadVersion(version: int) -> bool:

class Solution(object):
    def firstBadVersion(self, n):
        """
        :type n: int
        :rtype: int
        """
        ...`,
      java: `/* The isBadVersion API is defined in the parent class VersionControl.
      boolean isBadVersion(int version); */

public class Solution extends VersionControl {
    public int firstBadVersion(int n) {
        ...
    }
}`,
    },
    tags: ["binary-search", "interactive"],
  },
  {
    problemId: "move-zeroes",
    title: "Move Zeroes",
    slug: "move-zeroes",
    difficulty: "easy",
    description: `Given an integer array \`nums\`, move all \`0\`'s to the end while maintaining the relative order of the non-zero elements. Do this in-place without making a copy of the array.`,
    examples: [
      { input: "nums = [0,1,0,3,12]", output: "[1,3,12,0,0]" },
      { input: "nums = [0]", output: "[0]" },
    ],
    constraints: ["1 <= nums.length <= 10^4", "-2^31 <= nums[i] <= 2^31 - 1"],
    starterCode: {
      python: `class Solution(object):
    def moveZeroes(self, nums):
        """
        :type nums: List[int]
        :rtype: None Do not return anything, modify nums in-place instead.
        """
        ...`,
      java: `class Solution {
    public void moveZeroes(int[] nums) {
        ...
    }
}`,
    },
    tags: ["array", "two-pointers"],
    solutionMethod: "moveZeroes",
    firstExampleArgs: { nums: [0, 1, 0, 3, 12] },
  },
  {
    problemId: "symmetric-tree",
    title: "Symmetric Tree",
    slug: "symmetric-tree",
    difficulty: "easy",
    description: `Given the \`root\` of a binary tree, check whether it is a mirror of itself (i.e., symmetric around its center).`,
    examples: [
      { input: "root = [1,2,2,3,4,4,3]", output: "true" },
      { input: "root = [1,2,2,null,3,null,3]", output: "false" },
    ],
    constraints: ["The number of nodes is in the range [1, 1000]."],
    starterCode: {
      python: `# Definition for a binary tree node.
# class TreeNode(object):
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right

class Solution(object):
    def isSymmetric(self, root):
        """
        :type root: TreeNode
        :rtype: bool
        """
        ...`,
      java: `/**
 * Definition for a binary tree node.
 * public class TreeNode {
 *     int val; TreeNode left; TreeNode right;
 *     TreeNode(int val) { this.val = val; }
 * }
 */
class Solution {
    public boolean isSymmetric(TreeNode root) {
        ...
    }
}`,
    },
    tags: ["tree", "depth-first-search", "breadth-first-search"],
  },
  {
    problemId: "maximum-depth-of-binary-tree",
    title: "Maximum Depth of Binary Tree",
    slug: "maximum-depth-of-binary-tree",
    difficulty: "easy",
    description: `Given the \`root\` of a binary tree, return its maximum depth. Maximum depth is the number of nodes along the longest path from the root down to the farthest leaf node.`,
    examples: [
      { input: "root = [3,9,20,null,null,15,7]", output: "3" },
      { input: "root = [1,null,2]", output: "2" },
    ],
    constraints: ["The number of nodes is in the range [0, 10^4]."],
    starterCode: {
      python: `# Definition for a binary tree node.
# class TreeNode(object):
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right

class Solution(object):
    def maxDepth(self, root):
        """
        :type root: TreeNode
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int maxDepth(TreeNode root) {
        ...
    }
}`,
    },
    tags: ["tree", "depth-first-search", "breadth-first-search"],
  },
  {
    problemId: "pascal-triangle",
    title: "Pascal's Triangle",
    slug: "pascals-triangle",
    difficulty: "easy",
    description: `Given an integer \`numRows\`, return the first \`numRows\` of Pascal's triangle.`,
    examples: [
      { input: "numRows = 5", output: "[[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1]]" },
      { input: "numRows = 1", output: "[[1]]" },
    ],
    constraints: ["1 <= numRows <= 30"],
    starterCode: {
      python: `class Solution(object):
    def generate(self, numRows):
        """
        :type numRows: int
        :rtype: List[List[int]]
        """
        ...`,
      java: `class Solution {
    public List<List<Integer>> generate(int numRows) {
        ...
    }
}`,
    },
    tags: ["array", "dynamic-programming"],
    solutionMethod: "generate",
    firstExampleArgs: { numRows: 5 },
  },
  {
    problemId: "missing-number",
    title: "Missing Number",
    slug: "missing-number",
    difficulty: "easy",
    description: `Given an array \`nums\` containing \`n\` distinct numbers in the range \`[0, n]\`, return the only number in the range that is missing from the array.`,
    examples: [
      { input: "nums = [3,0,1]", output: "2" },
      { input: "nums = [0,1]", output: "2" },
      { input: "nums = [9,6,4,2,3,5,7,0,1]", output: "8" },
    ],
    constraints: ["n == nums.length", "1 <= n <= 10^4", "0 <= nums[i] <= n"],
    starterCode: {
      python: `class Solution(object):
    def missingNumber(self, nums):
        """
        :type nums: List[int]
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int missingNumber(int[] nums) {
        ...
    }
}`,
    },
    tags: ["array", "hash-table", "math", "bit-manipulation"],
    solutionMethod: "missingNumber",
    firstExampleArgs: { nums: [3, 0, 1] },
  },
  {
    problemId: "number-of-1-bits",
    title: "Number of 1 Bits",
    slug: "number-of-1-bits",
    difficulty: "easy",
    description: `Write a function that takes the binary representation of an unsigned integer and returns the number of '1' bits it has (also known as the Hamming weight).`,
    examples: [
      { input: "n = 11 (binary 1011)", output: "3" },
      { input: "n = 128 (binary 10000000)", output: "1" },
    ],
    constraints: ["The input must be a binary string of length 32."],
    starterCode: {
      python: `class Solution(object):
    def hammingWeight(self, n):
        """
        :type n: int
        :rtype: int
        """
        ...`,
      java: `public class Solution {
    public int hammingWeight(int n) {
        ...
    }
}`,
    },
    tags: ["divide-and-conquer", "bit-manipulation"],
    solutionMethod: "hammingWeight",
    firstExampleArgs: { n: 11 },
  },
  {
    problemId: "reverse-bits",
    title: "Reverse Bits",
    slug: "reverse-bits",
    difficulty: "easy",
    description: `Reverse bits of a given 32 bits unsigned integer.`,
    examples: [
      { input: "n = 00000010100101000001111010011100", output: "00111001011110000010100101000000" },
    ],
    constraints: ["The input must be a binary string of length 32."],
    starterCode: {
      python: `class Solution(object):
    def reverseBits(self, n):
        """
        :type n: int
        :rtype: int
        """
        ...`,
      java: `public class Solution {
    public int reverseBits(int n) {
        ...
    }
}`,
    },
    tags: ["divide-and-conquer", "bit-manipulation"],
  },
  {
    problemId: "merge-two-sorted-lists",
    title: "Merge Two Sorted Lists",
    slug: "merge-two-sorted-lists",
    difficulty: "easy",
    description: `You are given the heads of two sorted linked lists \`list1\` and \`list2\`. Merge the two lists into one sorted list and return the head of the merged list.`,
    examples: [
      { input: "list1 = [1,2,4], list2 = [1,3,4]", output: "[1,1,2,3,4,4]" },
      { input: "list1 = [], list2 = []", output: "[]" },
    ],
    constraints: ["The number of nodes in both lists is in the range [0, 50]."],
    starterCode: {
      python: `# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next

class Solution(object):
    def mergeTwoLists(self, list1, list2):
        """
        :type list1: Optional[ListNode]
        :type list2: Optional[ListNode]
        :rtype: Optional[ListNode]
        """
        ...`,
      java: `class Solution {
    public ListNode mergeTwoLists(ListNode list1, ListNode list2) {
        ...
    }
}`,
    },
    tags: ["linked-list", "recursion"],
  },
  {
    problemId: "plus-one",
    title: "Plus One",
    slug: "plus-one",
    difficulty: "easy",
    description: `You are given a large integer represented as an integer array \`digits\`, where each \`digits[i]\` is the \`i\`th digit. The digits are ordered from most significant to least significant. Increment the large integer by one and return the resulting array of digits.`,
    examples: [
      { input: "digits = [1,2,3]", output: "[1,2,4]" },
      { input: "digits = [4,3,2,1]", output: "[4,3,2,2]" },
      { input: "digits = [9]", output: "[1,0]" },
    ],
    constraints: ["1 <= digits.length <= 100", "0 <= digits[i] <= 9"],
    starterCode: {
      python: `class Solution(object):
    def plusOne(self, digits):
        """
        :type digits: List[int]
        :rtype: List[int]
        """
        ...`,
      java: `class Solution {
    public int[] plusOne(int[] digits) {
        ...
    }
}`,
    },
    tags: ["array", "math"],
    solutionMethod: "plusOne",
    firstExampleArgs: { digits: [1, 2, 3] },
  },
  {
    problemId: "sqrtx",
    title: "Sqrt(x)",
    slug: "sqrtx",
    difficulty: "easy",
    description: `Given a non-negative integer \`x\`, return the square root of \`x\` rounded down to the nearest integer. The returned integer should be non-negative as well. You must not use any built-in exponent function or operator.`,
    examples: [
      { input: "x = 4", output: "2" },
      { input: "x = 8", output: "2", explanation: "Square root of 8 is 2.828..., so we return 2." },
    ],
    constraints: ["0 <= x <= 2^31 - 1"],
    starterCode: {
      python: `class Solution(object):
    def mySqrt(self, x):
        """
        :type x: int
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int mySqrt(int x) {
        ...
    }
}`,
    },
    tags: ["math", "binary-search"],
    solutionMethod: "mySqrt",
    firstExampleArgs: { x: 4 },
  },
  {
    problemId: "add-binary",
    title: "Add Binary",
    slug: "add-binary",
    difficulty: "easy",
    description: `Given two binary strings \`a\` and \`b\`, return their sum as a binary string.`,
    examples: [
      { input: "a = \"11\", b = \"1\"", output: "\"100\"" },
      { input: "a = \"1010\", b = \"1011\"", output: "\"10101\"" },
    ],
    constraints: ["1 <= a.length, b.length <= 10^4", "a and b consist only of '0' or '1' characters."],
    starterCode: {
      python: `class Solution(object):
    def addBinary(self, a, b):
        """
        :type a: str
        :type b: str
        :rtype: str
        """
        ...`,
      java: `class Solution {
    public String addBinary(String a, String b) {
        ...
    }
}`,
    },
    tags: ["math", "string", "bit-manipulation"],
    solutionMethod: "addBinary",
    firstExampleArgs: { a: "11", b: "1" },
  },
  {
    problemId: "longest-common-prefix",
    title: "Longest Common Prefix",
    slug: "longest-common-prefix",
    difficulty: "easy",
    description: `Write a function to find the longest common prefix string amongst an array of strings. If there is no common prefix, return an empty string \`""\`.`,
    examples: [
      { input: "strs = [\"flower\",\"flow\",\"flight\"]", output: "\"fl\"" },
      { input: "strs = [\"dog\",\"racecar\",\"car\"]", output: "\"\"" },
    ],
    constraints: ["1 <= strs.length <= 200", "0 <= strs[i].length <= 200"],
    starterCode: {
      python: `class Solution(object):
    def longestCommonPrefix(self, strs):
        """
        :type strs: List[str]
        :rtype: str
        """
        ...`,
      java: `class Solution {
    public String longestCommonPrefix(String[] strs) {
        ...
    }
}`,
    },
    tags: ["string", "trie"],
    solutionMethod: "longestCommonPrefix",
    firstExampleArgs: { strs: ["flower", "flow", "flight"] },
  },
  {
    problemId: "remove-duplicates-from-sorted-array",
    title: "Remove Duplicates from Sorted Array",
    slug: "remove-duplicates-from-sorted-array",
    difficulty: "easy",
    description: `Given an integer array \`nums\` sorted in non-decreasing order, remove the duplicates in-place such that each unique element appears only once. Return the number of unique elements. The relative order of the elements should be kept the same.`,
    examples: [
      { input: "nums = [1,1,2]", output: "2, nums = [1,2,_]" },
      { input: "nums = [0,0,1,1,1,2,2,3,3,4]", output: "5, nums = [0,1,2,3,4,_,_,_,_,_]" },
    ],
    constraints: ["1 <= nums.length <= 3 * 10^4", "-100 <= nums[i] <= 100"],
    starterCode: {
      python: `class Solution(object):
    def removeDuplicates(self, nums):
        """
        :type nums: List[int]
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int removeDuplicates(int[] nums) {
        ...
    }
}`,
    },
    tags: ["array", "two-pointers"],
    solutionMethod: "removeDuplicates",
    firstExampleArgs: { nums: [1, 1, 2] },
  },
  {
    problemId: "implement-strstr",
    title: "Implement strStr()",
    slug: "implement-strstr",
    difficulty: "easy",
    description: `Return the index of the first occurrence of \`needle\` in \`haystack\`, or \`-1\` if \`needle\` is not part of \`haystack\`.`,
    examples: [
      { input: "haystack = \"sadbutsad\", needle = \"sad\"", output: "0" },
      { input: "haystack = \"leetcode\", needle = \"leeto\"", output: "-1" },
    ],
    constraints: ["1 <= haystack.length, needle.length <= 10^4"],
    starterCode: {
      python: `class Solution(object):
    def strStr(self, haystack, needle):
        """
        :type haystack: str
        :type needle: str
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int strStr(String haystack, String needle) {
        ...
    }
}`,
    },
    tags: ["string", "two-pointers", "string-matching"],
    solutionMethod: "strStr",
    firstExampleArgs: { haystack: "sadbutsad", needle: "sad" },
  },
  {
    problemId: "search-insert-position",
    title: "Search Insert Position",
    slug: "search-insert-position",
    difficulty: "easy",
    description: `Given a sorted array of distinct integers and a target value, return the index if the target is found. If not, return the index where it would be if it were inserted in order.`,
    examples: [
      { input: "nums = [1,3,5,6], target = 5", output: "2" },
      { input: "nums = [1,3,5,6], target = 2", output: "1" },
      { input: "nums = [1,3,5,6], target = 7", output: "4" },
    ],
    constraints: ["1 <= nums.length <= 10^4", "-10^4 <= nums[i], target <= 10^4"],
    starterCode: {
      python: `class Solution(object):
    def searchInsert(self, nums, target):
        """
        :type nums: List[int]
        :type target: int
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int searchInsert(int[] nums, int target) {
        ...
    }
}`,
    },
    tags: ["array", "binary-search"],
    solutionMethod: "searchInsert",
    firstExampleArgs: { nums: [1, 3, 5, 6], target: 5 },
  },
  {
    problemId: "length-of-last-word",
    title: "Length of Last Word",
    slug: "length-of-last-word",
    difficulty: "easy",
    description: `Given a string \`s\` consisting of words and spaces, return the length of the last word in the string. A word is a maximal substring consisting of non-space characters only.`,
    examples: [
      { input: "s = \"Hello World\"", output: "5" },
      { input: "s = \"   fly me   to   the moon  \"", output: "4" },
    ],
    constraints: ["1 <= s.length <= 10^4"],
    starterCode: {
      python: `class Solution(object):
    def lengthOfLastWord(self, s):
        """
        :type s: str
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int lengthOfLastWord(String s) {
        ...
    }
}`,
    },
    tags: ["string"],
    solutionMethod: "lengthOfLastWord",
    firstExampleArgs: { s: "Hello World" },
  },
  {
    problemId: "3sum",
    title: "3Sum",
    slug: "3sum",
    difficulty: "medium",
    description: `Given an integer array \`nums\`, return all the triplets \`[nums[i], nums[j], nums[k]]\` such that \`i != j\`, \`i != k\`, and \`j != k\`, and \`nums[i] + nums[j] + nums[k] == 0\`. Notice that the solution set must not contain duplicate triplets.`,
    examples: [
      { input: "nums = [-1,0,1,2,-1,-4]", output: "[[-1,-1,2],[-1,0,1]]" },
      { input: "nums = [0,1,1]", output: "[]" },
    ],
    constraints: ["3 <= nums.length <= 3000", "-10^5 <= nums[i] <= 10^5"],
    starterCode: {
      python: `class Solution(object):
    def threeSum(self, nums):
        """
        :type nums: List[int]
        :rtype: List[List[int]]
        """
        ...`,
      java: `class Solution {
    public List<List<Integer>> threeSum(int[] nums) {
        ...
    }
}`,
    },
    tags: ["array", "two-pointers", "sorting"],
  },
  {
    problemId: "container-with-most-water",
    title: "Container With Most Water",
    slug: "container-with-most-water",
    difficulty: "medium",
    description: `You are given an integer array \`height\` of length \`n\`. There are \`n\` vertical lines drawn such that the two endpoints of the \`i\`th line are \`(i, 0)\` and \`(i, height[i])\`. Find two lines that together with the x-axis form a container that holds the most water. Return the maximum amount of water.`,
    examples: [
      { input: "height = [1,8,6,2,5,4,8,3,7]", output: "49" },
      { input: "height = [1,1]", output: "1" },
    ],
    constraints: ["n == height.length", "2 <= n <= 10^5", "0 <= height[i] <= 10^4"],
    starterCode: {
      python: `class Solution(object):
    def maxArea(self, height):
        """
        :type height: List[int]
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int maxArea(int[] height) {
        ...
    }
}`,
    },
    tags: ["array", "two-pointers", "greedy"],
    solutionMethod: "maxArea",
    firstExampleArgs: { height: [1, 8, 6, 2, 5, 4, 8, 3, 7] },
  },
  {
    problemId: "longest-substring-without-repeating",
    title: "Longest Substring Without Repeating Characters",
    slug: "longest-substring-without-repeating",
    difficulty: "medium",
    description: `Given a string \`s\`, find the length of the longest substring without repeating characters.`,
    examples: [
      { input: "s = \"abcabcbb\"", output: "3", explanation: "The answer is \"abc\"." },
      { input: "s = \"bbbbb\"", output: "1" },
      { input: "s = \"pwwkew\"", output: "3", explanation: "The answer is \"wke\"." },
    ],
    constraints: ["0 <= s.length <= 5 * 10^4"],
    starterCode: {
      python: `class Solution(object):
    def lengthOfLongestSubstring(self, s):
        """
        :type s: str
        :rtype: int
        """
        ...`,
      java: `class Solution {
    public int lengthOfLongestSubstring(String s) {
        ...
    }
}`,
    },
    tags: ["hash-table", "string", "sliding-window"],
    solutionMethod: "lengthOfLongestSubstring",
    firstExampleArgs: { s: "abcabcbb" },
  },
  {
    problemId: "add-two-numbers",
    title: "Add Two Numbers",
    slug: "add-two-numbers",
    difficulty: "medium",
    description: `You are given two non-empty linked lists representing two non-negative integers. The digits are stored in reverse order, and each of their nodes contains a single digit. Add the two numbers and return the sum as a linked list.`,
    examples: [
      { input: "l1 = [2,4,3], l2 = [5,6,4]", output: "[7,0,8]" },
      { input: "l1 = [0], l2 = [0]", output: "[0]" },
    ],
    constraints: ["The number of nodes in each linked list is in the range [1, 100]."],
    starterCode: {
      python: `# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next

class Solution(object):
    def addTwoNumbers(self, l1, l2):
        """
        :type l1: ListNode
        :type l2: ListNode
        :rtype: ListNode
        """
        ...`,
      java: `class Solution {
    public ListNode addTwoNumbers(ListNode l1, ListNode l2) {
        ...
    }
}`,
    },
    tags: ["linked-list", "math", "recursion"],
  },
  {
    problemId: "longest-palindromic-substring",
    title: "Longest Palindromic Substring",
    slug: "longest-palindromic-substring",
    difficulty: "medium",
    description: `Given a string \`s\`, return the longest palindromic substring in \`s\`.`,
    examples: [
      { input: "s = \"babad\"", output: "\"bab\" or \"aba\"" },
      { input: "s = \"cbbd\"", output: "\"bb\"" },
    ],
    constraints: ["1 <= s.length <= 1000", "s consist of only digits and English letters."],
    starterCode: {
      python: `class Solution(object):
    def longestPalindrome(self, s):
        """
        :type s: str
        :rtype: str
        """
        ...`,
      java: `class Solution {
    public String longestPalindrome(String s) {
        ...
    }
}`,
    },
    tags: ["string", "dynamic-programming"],
    solutionMethod: "longestPalindrome",
    firstExampleArgs: { s: "babad" },
  },
];
