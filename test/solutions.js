// Typical solutions with their accepted complexity: [name, language, time, space, code].
// Space leaves out the returned answer. Letters follow the code, then n, m, k as they come up.
export const SOLUTIONS = [
['two sum map', 'java', 'n', 'n', `class Solution { public int[] twoSum(int[] nums, int target) {
  Map<Integer, Integer> map = new HashMap<>();
  for (int i = 0; i < nums.length; i++) {
    int need = target - nums[i];
    if (map.containsKey(need)) return new int[]{map.get(need), i};
    map.put(nums[i], i);
  }
  return new int[]{};
} }`],
['two sum brute', 'java', 'n²', '1', `public int[] twoSum(int[] nums, int target) {
  int n = nums.length;
  for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) if (nums[i] + nums[j] == target) return new int[]{i, j};
  return null;
}`],
['three sum', 'java', 'n²', 'log n', `public List<List<Integer>> threeSum(int[] nums) {
  Arrays.sort(nums);
  List<List<Integer>> res = new ArrayList<>();
  for (int i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] == nums[i - 1]) continue;
    int l = i + 1, r = nums.length - 1;
    while (l < r) {
      int sum = nums[i] + nums[l] + nums[r];
      if (sum < 0) l++;
      else if (sum > 0) r--;
      else {
        res.add(Arrays.asList(nums[i], nums[l], nums[r]));
        l++; r--;
        while (l < r && nums[l] == nums[l - 1]) l++;
        while (l < r && nums[r] == nums[r + 1]) r--;
      }
    }
  }
  return res;
}`],
['binary search', 'java', 'log n', '1', `public int search(int[] nums, int target) {
  int lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (nums[mid] == target) return mid;
    if (nums[mid] < target) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}`],
['recursive binary search', 'cpp', 'log n', 'log n', `int bs(vector<int>& a, int low, int high, int target) {
  if (low > high) return -1;
  int mid = (low + high) / 2;
  if (a[mid] == target) return mid;
  else if (target > a[mid]) return bs(a, mid + 1, high, target);
  return bs(a, low, mid - 1, target);
}
int search(vector<int>& a, int target) { return bs(a, 0, a.size() - 1, target); }`],
['koko bananas', 'java', 'n log M', '1', `class Solution {
  public int minEatingSpeed(int[] piles, int h) {
    int low = 1, high = 0;
    for (int p : piles) high = Math.max(high, p);
    while (low < high) {
      int mid = (low + high) / 2;
      if (hours(piles, mid) <= h) high = mid; else low = mid + 1;
    }
    return low;
  }
  private long hours(int[] piles, int speed) {
    long total = 0;
    for (int p : piles) total += (p + speed - 1) / speed;
    return total;
  }
}`],
['kadane', 'cpp', 'n', '1', `int maxSubArray(vector<int>& nums) {
  int sum = 0, best = INT_MIN;
  for (int x : nums) { sum += x; best = max(best, sum); if (sum < 0) sum = 0; }
  return best;
}`],
['longest substring', 'java', 'n', '1', `public int lengthOfLongestSubstring(String s) {
  Set<Character> set = new HashSet<>();
  int l = 0, best = 0;
  for (int r = 0; r < s.length(); r++) {
    while (set.contains(s.charAt(r))) { set.remove(s.charAt(l)); l++; }
    set.add(s.charAt(r));
    best = Math.max(best, r - l + 1);
  }
  return best;
}`],
['min subarray len', 'python', 'n', '1', `def minSubArrayLen(target, nums):
    left = total = 0
    best = float('inf')
    for right in range(len(nums)):
        total += nums[right]
        while total >= target:
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return 0 if best == float('inf') else best`],
['merge sort', 'java', 'n log n', 'n', `class Solution {
  public static void mergeSort(int[] arr, int l, int r) {
    if (l >= r) return;
    int mid = (l + r) / 2;
    mergeSort(arr, l, mid);
    mergeSort(arr, mid + 1, r);
    merge(arr, l, mid, r);
  }
  static void merge(int[] arr, int low, int mid, int high) {
    ArrayList<Integer> temp = new ArrayList<>();
    int left = low, right = mid + 1;
    while (left <= mid && right <= high) {
      if (arr[left] <= arr[right]) { temp.add(arr[left]); left++; } else { temp.add(arr[right]); right++; }
    }
    while (left <= mid) { temp.add(arr[left]); left++; }
    while (right <= high) { temp.add(arr[right]); right++; }
    for (int i = low; i <= high; i++) arr[i] = temp.get(i - low);
  }
  public int[] sortArray(int[] nums) { mergeSort(nums, 0, nums.length - 1); return nums; }
}`],
['quick sort', 'cpp', 'n log n', 'log n', `int partition(vector<int>& a, int low, int high) {
  int pivot = a[low], i = low, j = high;
  while (i < j) {
    while (a[i] <= pivot && i <= high - 1) i++;
    while (a[j] > pivot && j >= low + 1) j--;
    if (i < j) swap(a[i], a[j]);
  }
  swap(a[low], a[j]);
  return j;
}
void qs(vector<int>& a, int low, int high) {
  if (low < high) { int p = partition(a, low, high); qs(a, low, p - 1); qs(a, p + 1, high); }
}
vector<int> quickSort(vector<int> arr) { qs(arr, 0, arr.size() - 1); return arr; }`],
['bubble sort', 'cpp', 'n²', '1', `void bubble(int arr[], int n) {
  for (int i = n - 1; i >= 0; i--) {
    int didSwap = 0;
    for (int j = 0; j <= i - 1; j++) if (arr[j] > arr[j + 1]) { swap(arr[j], arr[j + 1]); didSwap = 1; }
    if (didSwap == 0) break;
  }
}`],
['insertion sort', 'java', 'n²', '1', `static void insertionSort(int[] arr, int n) {
  for (int i = 0; i <= n - 1; i++) {
    int j = i;
    while (j > 0 && arr[j - 1] > arr[j]) { int t = arr[j - 1]; arr[j - 1] = arr[j]; arr[j] = t; j--; }
  }
}`],
['dutch flag', 'java', 'n', '1', `public void sortColors(int[] nums) {
  int low = 0, mid = 0, high = nums.length - 1;
  while (mid <= high) {
    if (nums[mid] == 0) { swap(nums, low, mid); low++; mid++; }
    else if (nums[mid] == 1) mid++;
    else { swap(nums, mid, high); high--; }
  }
}
void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }`],
['set matrix zeroes', 'java', 'n·m', 'n + m', `public void setZeroes(int[][] matrix) {
  int n = matrix.length, m = matrix[0].length;
  int[] row = new int[n]; int[] col = new int[m];
  for (int i = 0; i < n; i++) for (int j = 0; j < m; j++) if (matrix[i][j] == 0) { row[i] = 1; col[j] = 1; }
  for (int i = 0; i < n; i++) for (int j = 0; j < m; j++) if (row[i] == 1 || col[j] == 1) matrix[i][j] = 0;
}`],
['search 2d matrix', 'java', 'log(n·m)', '1', `public boolean searchMatrix(int[][] matrix, int target) {
  int n = matrix.length, m = matrix[0].length;
  int low = 0, high = n * m - 1;
  while (low <= high) {
    int mid = (low + high) / 2;
    int v = matrix[mid / m][mid % m];
    if (v == target) return true;
    if (v < target) low = mid + 1; else high = mid - 1;
  }
  return false;
}`],
['staircase search', 'python', 'n + m', '1', `def searchMatrix(matrix, target):
    row, col = 0, len(matrix[0]) - 1
    while row < len(matrix) and col >= 0:
        if matrix[row][col] == target:
            return True
        if matrix[row][col] < target:
            row += 1
        else:
            col -= 1
    return False`],
['next greater', 'java', 'n', 'n', `public int[] nextGreater(int[] arr) {
  int n = arr.length;
  int[] res = new int[n];
  Stack<Integer> st = new Stack<>();
  for (int i = n - 1; i >= 0; i--) {
    while (!st.isEmpty() && st.peek() <= arr[i]) st.pop();
    res[i] = st.isEmpty() ? -1 : st.peek();
    st.push(arr[i]);
  }
  return res;
}`],
['largest rectangle', 'cpp', 'n', 'n', `int largestRectangleArea(vector<int>& heights) {
  stack<int> st; int maxA = 0; int n = heights.size();
  for (int i = 0; i <= n; i++) {
    while (!st.empty() && (i == n || heights[st.top()] >= heights[i])) {
      int h = heights[st.top()]; st.pop();
      int w = st.empty() ? i : i - st.top() - 1;
      maxA = max(maxA, w * h);
    }
    st.push(i);
  }
  return maxA;
}`],
['valid parentheses', 'java', 'n', 'n', `public boolean isValid(String s) {
  Stack<Character> st = new Stack<>();
  for (char c : s.toCharArray()) {
    if (c == '(' || c == '{' || c == '[') st.push(c);
    else {
      if (st.isEmpty()) return false;
      char t = st.pop();
      if ((c == ')' && t != '(') || (c == ']' && t != '[') || (c == '}' && t != '{')) return false;
    }
  }
  return st.isEmpty();
}`],
['reverse list', 'java', 'n', '1', `public ListNode reverseList(ListNode head) {
  ListNode prev = null, cur = head;
  while (cur != null) { ListNode next = cur.next; cur.next = prev; prev = cur; cur = next; }
  return prev;
}`],
['reverse list recursive', 'cpp', 'n', 'n', `ListNode* reverseList(ListNode* head) {
  if (head == NULL || head->next == NULL) return head;
  ListNode* newHead = reverseList(head->next);
  head->next->next = head; head->next = NULL;
  return newHead;
}`],
['middle of list', 'python', 'n', '1', `def middleNode(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow`],
['merge k lists', 'java', '(m + n) log m', 'm', `public ListNode mergeKLists(ListNode[] lists) {
  PriorityQueue<ListNode> pq = new PriorityQueue<>((a, b) -> a.val - b.val);
  for (ListNode l : lists) if (l != null) pq.add(l);
  ListNode dummy = new ListNode(0), tail = dummy;
  while (!pq.isEmpty()) {
    ListNode node = pq.poll();
    tail.next = node; tail = node;
    if (node.next != null) pq.add(node.next);
  }
  return dummy.next;
}`],
['inorder recursive', 'java', 'n', 'h', `class Solution {
  public List<Integer> inorderTraversal(TreeNode root) {
    List<Integer> res = new ArrayList<>();
    helper(root, res);
    return res;
  }
  void helper(TreeNode node, List<Integer> res) {
    if (node == null) return;
    helper(node.left, res);
    res.add(node.val);
    helper(node.right, res);
  }
}`],
['max depth', 'python', 'n', 'h', `class Solution:
    def maxDepth(self, root: Optional[TreeNode]) -> int:
        if not root:
            return 0
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))`],
['level order', 'java', 'n', 'n', `public List<List<Integer>> levelOrder(TreeNode root) {
  List<List<Integer>> res = new ArrayList<>();
  if (root == null) return res;
  Queue<TreeNode> q = new LinkedList<>();
  q.offer(root);
  while (!q.isEmpty()) {
    int size = q.size();
    List<Integer> level = new ArrayList<>();
    for (int i = 0; i < size; i++) {
      TreeNode node = q.poll();
      level.add(node.val);
      if (node.left != null) q.offer(node.left);
      if (node.right != null) q.offer(node.right);
    }
    res.add(level);
  }
  return res;
}`],
['bst search', 'cpp', 'h', '1', `TreeNode* searchBST(TreeNode* root, int val) {
  while (root != NULL && root->val != val) root = val < root->val ? root->left : root->right;
  return root;
}`],
['bst insert recursive', 'java', 'h', 'h', `public TreeNode insertIntoBST(TreeNode root, int val) {
  if (root == null) return new TreeNode(val);
  if (val < root.val) root.left = insertIntoBST(root.left, val);
  else root.right = insertIntoBST(root.right, val);
  return root;
}`],
['bfs graph', 'java', 'V + E', 'V', `public ArrayList<Integer> bfsOfGraph(int V, ArrayList<ArrayList<Integer>> adj) {
  ArrayList<Integer> bfs = new ArrayList<>();
  boolean[] vis = new boolean[V];
  Queue<Integer> q = new LinkedList<>();
  q.add(0); vis[0] = true;
  while (!q.isEmpty()) {
    Integer node = q.poll();
    bfs.add(node);
    for (Integer it : adj.get(node)) if (vis[it] == false) { vis[it] = true; q.add(it); }
  }
  return bfs;
}`],
['dfs components', 'cpp', 'V + E', 'V', `class Solution {
  void dfs(int node, vector<int> adj[], vector<int>& vis) {
    vis[node] = 1;
    for (auto it : adj[node]) if (!vis[it]) dfs(it, adj, vis);
  }
public:
  int components(int V, vector<int> adj[]) {
    vector<int> vis(V, 0); int c = 0;
    for (int i = 0; i < V; i++) if (!vis[i]) { c++; dfs(i, adj, vis); }
    return c;
  }
};`],
['number of islands dfs', 'java', 'n·m', 'n·m', `class Solution {
  public int numIslands(char[][] grid) {
    int count = 0;
    for (int i = 0; i < grid.length; i++) for (int j = 0; j < grid[0].length; j++)
      if (grid[i][j] == '1') { count++; dfs(grid, i, j); }
    return count;
  }
  void dfs(char[][] grid, int i, int j) {
    if (i < 0 || j < 0 || i >= grid.length || j >= grid[0].length || grid[i][j] != '1') return;
    grid[i][j] = '0';
    dfs(grid, i + 1, j); dfs(grid, i - 1, j); dfs(grid, i, j + 1); dfs(grid, i, j - 1);
  }
}`],
['rotten oranges', 'java', 'n·m', 'n·m', `public int orangesRotting(int[][] grid) {
  int n = grid.length, m = grid[0].length, fresh = 0, time = 0;
  Queue<int[]> q = new LinkedList<>();
  for (int i = 0; i < n; i++) for (int j = 0; j < m; j++) { if (grid[i][j] == 2) q.offer(new int[]{i, j}); else if (grid[i][j] == 1) fresh++; }
  int[][] dirs = {{0,1},{1,0},{0,-1},{-1,0}};
  while (!q.isEmpty() && fresh > 0) {
    int size = q.size();
    time++;
    for (int k = 0; k < size; k++) {
      int[] cur = q.poll();
      for (int[] d : dirs) {
        int x = cur[0] + d[0], y = cur[1] + d[1];
        if (x < 0 || y < 0 || x >= n || y >= m || grid[x][y] != 1) continue;
        grid[x][y] = 2; fresh--; q.offer(new int[]{x, y});
      }
    }
  }
  return fresh == 0 ? time : -1;
}`],
['course schedule', 'java', 'numCourses + n', 'numCourses + n', `public boolean canFinish(int numCourses, int[][] prerequisites) {
  List<List<Integer>> adj = new ArrayList<>();
  for (int i = 0; i < numCourses; i++) adj.add(new ArrayList<>());
  int[] in = new int[numCourses];
  for (int[] p : prerequisites) { adj.get(p[1]).add(p[0]); in[p[0]]++; }
  Queue<Integer> q = new LinkedList<>();
  for (int i = 0; i < numCourses; i++) if (in[i] == 0) q.add(i);
  int seen = 0;
  while (!q.isEmpty()) {
    int node = q.poll(); seen++;
    for (int nei : adj.get(node)) { in[nei]--; if (in[nei] == 0) q.add(nei); }
  }
  return seen == numCourses;
}`],
['dijkstra', 'cpp', 'V + E log E', 'E', `vector<int> dijkstra(int V, vector<vector<pair<int,int>>> &adj, int S) {
  priority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> pq;
  vector<int> dist(V, 1e9);
  dist[S] = 0; pq.push({0, S});
  while (!pq.empty()) {
    int dis = pq.top().first; int node = pq.top().second; pq.pop();
    for (auto it : adj[node]) {
      int w = it.second, v = it.first;
      if (dis + w < dist[v]) { dist[v] = dis + w; pq.push({dist[v], v}); }
    }
  }
  return dist;
}`],
['floyd warshall', 'java', 'n³', '1', `public void shortestDistance(int[][] mat) {
  int n = mat.length;
  for (int k = 0; k < n; k++) for (int i = 0; i < n; i++) for (int j = 0; j < n; j++)
    mat[i][j] = Math.min(mat[i][j], mat[i][k] + mat[k][j]);
}`],
['bellman ford', 'java', 'n·V', '1', `static int[] bellmanFord(int V, ArrayList<ArrayList<Integer>> edges, int S) {
  int[] dist = new int[V];
  for (int i = 0; i < V; i++) dist[i] = (int) 1e8;
  dist[S] = 0;
  for (int i = 0; i < V - 1; i++) for (ArrayList<Integer> it : edges) {
    int u = it.get(0), v = it.get(1), wt = it.get(2);
    if (dist[u] != 1e8 && dist[u] + wt < dist[v]) dist[v] = dist[u] + wt;
  }
  return dist;
}`],
['fibonacci naive', 'java', '2^n', 'n', `public int fib(int n) { if (n <= 1) return n; return fib(n - 1) + fib(n - 2); }`],
['fibonacci memo', 'java', 'n', 'n', `class Solution {
  public int climbStairs(int n) { int[] dp = new int[n + 1]; Arrays.fill(dp, -1); return go(n, dp); }
  int go(int n, int[] dp) {
    if (n <= 1) return 1;
    if (dp[n] != -1) return dp[n];
    return dp[n] = go(n - 1, dp) + go(n - 2, dp);
  }
}`],
['fib lru', 'python', 'n', 'n', `from functools import lru_cache
class Solution:
    def climbStairs(self, n: int) -> int:
        @lru_cache(None)
        def go(i):
            if i <= 1:
                return 1
            return go(i - 1) + go(i - 2)
        return go(n)`],
['house robber', 'cpp', 'n', '1', `int rob(vector<int>& nums) { int a = 0, b = 0; for (int x : nums) { int t = max(b, a + x); a = b; b = t; } return b; }`],
['coin change', 'java', 'n·amount', 'amount', `public int coinChange(int[] coins, int amount) {
  int[] dp = new int[amount + 1];
  Arrays.fill(dp, amount + 1);
  dp[0] = 0;
  for (int i = 1; i <= amount; i++) for (int c : coins) if (c <= i) dp[i] = Math.min(dp[i], dp[i - c] + 1);
  return dp[amount] > amount ? -1 : dp[amount];
}`],
['lcs table', 'java', 'n·m', 'n·m', `public int longestCommonSubsequence(String text1, String text2) {
  int n = text1.length(), m = text2.length();
  int[][] dp = new int[n + 1][m + 1];
  for (int i = 1; i <= n; i++) for (int j = 1; j <= m; j++)
    dp[i][j] = text1.charAt(i - 1) == text2.charAt(j - 1) ? 1 + dp[i - 1][j - 1] : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[n][m];
}`],
['lcs memo', 'cpp', 'n·m', 'n·m', `class Solution {
  int f(int i, int j, string& s, string& t, vector<vector<int>>& dp) {
    if (i < 0 || j < 0) return 0;
    if (dp[i][j] != -1) return dp[i][j];
    if (s[i] == t[j]) return dp[i][j] = 1 + f(i - 1, j - 1, s, t, dp);
    return dp[i][j] = max(f(i - 1, j, s, t, dp), f(i, j - 1, s, t, dp));
  }
public:
  int longestCommonSubsequence(string s, string t) {
    int n = s.size(), m = t.size();
    vector<vector<int>> dp(n, vector<int>(m, -1));
    return f(n - 1, m - 1, s, t, dp);
  }
};`],
['knapsack', 'cpp', 'n·W', 'n·W', `int knapsack(vector<int> wt, vector<int> val, int n, int W) {
  vector<vector<int>> dp(n, vector<int>(W + 1, 0));
  for (int i = wt[0]; i <= W; i++) dp[0][i] = val[0];
  for (int ind = 1; ind < n; ind++) for (int cap = 0; cap <= W; cap++) {
    int notTaken = dp[ind - 1][cap];
    int taken = INT_MIN;
    if (wt[ind] <= cap) taken = val[ind] + dp[ind - 1][cap - wt[ind]];
    dp[ind][cap] = max(notTaken, taken);
  }
  return dp[n - 1][W];
}`],
['lis binary', 'java', 'n log n', 'n', `public int lengthOfLIS(int[] nums) {
  List<Integer> tails = new ArrayList<>();
  for (int x : nums) {
    int i = Collections.binarySearch(tails, x);
    if (i < 0) i = -(i + 1);
    if (i == tails.size()) tails.add(x); else tails.set(i, x);
  }
  return tails.size();
}`],
['subsets', 'java', 'n·2^n', 'n', `class Solution {
  List<List<Integer>> res = new ArrayList<>();
  public List<List<Integer>> subsets(int[] nums) { back(0, nums, new ArrayList<>()); return res; }
  void back(int i, int[] nums, List<Integer> cur) {
    if (i == nums.length) { res.add(new ArrayList<>(cur)); return; }
    cur.add(nums[i]);
    back(i + 1, nums, cur);
    cur.remove(cur.size() - 1);
    back(i + 1, nums, cur);
  }
}`],
['permutations', 'java', 'n·n!', 'n', `class Solution {
  public List<List<Integer>> permute(int[] nums) {
    List<List<Integer>> ans = new ArrayList<>();
    go(nums, new ArrayList<>(), new boolean[nums.length], ans);
    return ans;
  }
  private void go(int[] nums, List<Integer> ds, boolean[] freq, List<List<Integer>> ans) {
    if (ds.size() == nums.length) { ans.add(new ArrayList<>(ds)); return; }
    for (int i = 0; i < nums.length; i++) {
      if (!freq[i]) { freq[i] = true; ds.add(nums[i]); go(nums, ds, freq, ans); ds.remove(ds.size() - 1); freq[i] = false; }
    }
  }
}`],
['phone letters', 'python', 'n·4^n', 'n', `def letterCombinations(digits):
    phone = {'2': 'abc', '3': 'def', '7': 'pqrs'}
    res = []
    def go(i, cur):
        if i == len(digits):
            res.append(cur)
            return
        for c in 'abcd':
            go(i + 1, cur + c)
    go(0, '')
    return res`],
['pow', 'java', 'log n', '1', `public double myPow(double x, int n) {
  double ans = 1.0; long nn = n; if (nn < 0) nn = -1 * nn;
  while (nn > 0) { if (nn % 2 == 1) { ans = ans * x; nn = nn - 1; } else { x = x * x; nn = nn / 2; } }
  return ans;
}`],
['pow recursive', 'python', 'log n', 'log n', `def myPow(x, n):
    if n == 0:
        return 1
    half = myPow(x, n // 2)
    return half * half if n % 2 == 0 else half * half * x`],
['gcd', 'java', 'log b', '1', `static int gcd(int a, int b) { while (b != 0) { int t = a % b; a = b; b = t; } return a; }`],
['is prime', 'java', '√n', '1', `boolean isPrime(int n) { for (int i = 2; i * i <= n; i++) if (n % i == 0) return false; return n > 1; }`],
['sieve', 'java', 'n log log n', 'n', `public int countPrimes(int n) {
  boolean[] comp = new boolean[n + 1]; int c = 0;
  for (int i = 2; i < n; i++) {
    if (!comp[i]) { c++; for (long j = (long) i * i; j < n; j += i) comp[(int) j] = true; }
  }
  return c;
}`],
['count digits', 'cpp', 'log n', '1', `int countDigits(int n) { int c = 0; while (n > 0) { n = n / 10; c++; } return c; }`],
['kth largest heap', 'java', 'n log k', 'k', `public int findKthLargest(int[] nums, int k) {
  PriorityQueue<Integer> pq = new PriorityQueue<>();
  for (int x : nums) { pq.offer(x); if (pq.size() > k) pq.poll(); }
  return pq.peek();
}`],
['group anagrams', 'java', 'n·k log k', 'n + k', `public List<List<String>> groupAnagrams(String[] strs) {
  Map<String, List<String>> map = new HashMap<>();
  for (String s : strs) {
    char[] a = s.toCharArray();
    Arrays.sort(a);
    String key = new String(a);
    map.computeIfAbsent(key, x -> new ArrayList<>()).add(s);
  }
  return new ArrayList<>(map.values());
}`],
['longest consecutive', 'java', 'n', 'n', `public int longestConsecutive(int[] nums) {
  Set<Integer> set = new HashSet<>();
  for (int x : nums) set.add(x);
  int best = 0;
  for (int x : set) {
    if (!set.contains(x - 1)) { int cur = x, len = 1; while (set.contains(cur + 1)) { cur++; len++; } best = Math.max(best, len); }
  }
  return best;
}`],
['merge intervals', 'java', 'n log n', 'log n', `public int[][] merge(int[][] intervals) {
  Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
  List<int[]> res = new ArrayList<>();
  for (int[] in : intervals) {
    if (res.isEmpty() || res.get(res.size() - 1)[1] < in[0]) res.add(in);
    else res.get(res.size() - 1)[1] = Math.max(res.get(res.size() - 1)[1], in[1]);
  }
  return res.toArray(new int[res.size()][]);
}`],
['merge sorted arrays', 'java', 'n + m', '1', `public void merge(int[] nums1, int m, int[] nums2, int n) {
  int i = m - 1, j = n - 1, k = m + n - 1;
  while (i >= 0 && j >= 0) { if (nums1[i] > nums2[j]) nums1[k--] = nums1[i--]; else nums1[k--] = nums2[j--]; }
  while (j >= 0) nums1[k--] = nums2[j--];
}`],
['js two sum', 'javascript', 'n', 'n', `/** @param {number[]} nums */
var twoSum = function(nums, target) {
  const seen = new Map()
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i]
    if (seen.has(need)) return [seen.get(need), i]
    seen.set(nums[i], i)
  }
};`],
['js sort chain', 'javascript', 'n log n', 'n', `const f = (arr) => {
  const sorted = [...arr].sort((a, b) => a - b);
  let out = 0;
  sorted.forEach((x, i) => { out += x * i; });
  return out;
};`],
['python comprehension grid', 'python', 'n·m', 'n·m', `def uniquePaths(m: int, n: int) -> int:
    dp = [[1] * n for _ in range(m)]
    for i in range(1, m):
        for j in range(1, n):
            dp[i][j] = dp[i-1][j] + dp[i][j-1]
    return dp[m-1][n-1]`],
['python top k', 'python', 'n log k + k', 'n + k', `import heapq
def topKFrequent(nums, k):
    count = {}
    for x in nums:
        count[x] = count.get(x, 0) + 1
    heap = []
    for key, c in count.items():
        heapq.heappush(heap, (c, key))
        if len(heap) > k:
            heapq.heappop(heap)
    return [key for c, key in heap]`],
['n queens', 'python', 'n·n!', 'n', `def totalNQueens(n):
    cols, d1, d2 = set(), set(), set()
    def place(r):
        if r == n:
            return 1
        total = 0
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue
            cols.add(c); d1.add(r - c); d2.add(r + c)
            total += place(r + 1)
            cols.remove(c); d1.remove(r - c); d2.remove(r + c)
        return total
    return place(0)`],
['constant', 'java', '1', '1', `public int xorSwap(int a, int b) { a = a ^ b; b = a ^ b; a = a ^ b; return a - b; }`],
['string concat', 'java', 'n²', 'n', `public String rev(String s) { String r = ""; for (int i = s.length() - 1; i >= 0; i--) r += s.charAt(i); if (r.length() > 3) return s; return "x"; }`],
['pattern print', 'cpp', 'n²', '1', `#include <iostream>
using namespace std;
int main() {
  int n; cin >> n;
  for (int i = 0; i < n; i++) { for (int j = 0; j <= i; j++) { cout << "* "; } cout << endl; }
  return 0;
}`],
  ['trap water', 'java', 'n', '1', `public int trap(int[] height) { int l=0,r=height.length-1,lm=0,rm=0,res=0; while(l<r){ if(height[l]<=height[r]){ if(height[l]>=lm) lm=height[l]; else res+=lm-height[l]; l++; } else { if(height[r]>=rm) rm=height[r]; else res+=rm-height[r]; r--; } } return res; }`],
  ['sliding max', 'java', 'n', 'n', `public int[] maxSlidingWindow(int[] a, int k) { int n = a.length; int[] r = new int[n-k+1]; int ri = 0; Deque<Integer> q = new ArrayDeque<>(); for (int i = 0; i < a.length; i++) { if (!q.isEmpty() && q.peek() == i - k) q.poll(); while (!q.isEmpty() && a[q.peekLast()] < a[i]) q.pollLast(); q.offer(i); if (i >= k - 1) r[ri++] = a[q.peek()]; } return r; }`],
  ['subarray sum k', 'cpp', 'n', 'n', `int subarraySum(vector<int>& nums, int k) { unordered_map<int,int> mp; mp[0]=1; int pre=0,cnt=0; for(int i=0;i<nums.size();i++){ pre+=nums[i]; int rem=pre-k; cnt+=mp[rem]; mp[pre]+=1; } return cnt; }`],
  ['cpp ordered map', 'cpp', 'n log n', 'n', `int f(vector<int>& nums) { map<int,int> mp; for (auto x : nums) mp[x]++; int best = 0; for (auto it : mp) best = max(best, it.second); return best; }`],
  ['rotate matrix', 'java', 'n²', '1', `public void rotate(int[][] matrix) { int n = matrix.length; for (int i=0;i<n;i++) for (int j=i;j<n;j++){ int t=matrix[i][j]; matrix[i][j]=matrix[j][i]; matrix[j][i]=t; } for (int i=0;i<n;i++) for (int j=0;j<n/2;j++){ int t=matrix[i][j]; matrix[i][j]=matrix[i][n-1-j]; matrix[i][n-1-j]=t; } }`],
  ['spiral', 'java', 'n·m', '1', `public List<Integer> spiralOrder(int[][] matrix) { List<Integer> res = new ArrayList<>(); int n = matrix.length, m = matrix[0].length; int top=0,left=0,bottom=n-1,right=m-1; while(top<=bottom && left<=right){ for(int i=left;i<=right;i++) res.add(matrix[top][i]); top++; for(int i=top;i<=bottom;i++) res.add(matrix[i][right]); right--; if(top<=bottom){ for(int i=right;i>=left;i--) res.add(matrix[bottom][i]); bottom--; } if(left<=right){ for(int i=bottom;i>=top;i--) res.add(matrix[i][left]); left++; } } return res; }`],
  ['next permutation', 'java', 'n', '1', `public void nextPermutation(int[] nums) { int i = nums.length - 2; while (i >= 0 && nums[i] >= nums[i+1]) i--; if (i >= 0) { int j = nums.length - 1; while (nums[j] <= nums[i]) j--; swap(nums,i,j); } reverse(nums, i+1); } private void reverse(int[] nums, int start) { int i = start, j = nums.length-1; while (i<j) { swap(nums,i,j); i++; j--; } } private void swap(int[] nums,int i,int j){ int t=nums[i]; nums[i]=nums[j]; nums[j]=t; }`],
  ['majority', 'python', 'n', '1', `class Solution:
    def majorityElement(self, nums: List[int]) -> int:
        cand, cnt = None, 0
        for x in nums:
            if cnt == 0:
                cand = x
            cnt += 1 if x == cand else -1
        return cand`],
  ['pascal', 'java', 'numRows²', 'numRows', `public List<List<Integer>> generate(int numRows) { List<List<Integer>> res = new ArrayList<>(); for (int i=0;i<numRows;i++){ List<Integer> row = new ArrayList<>(); for (int j=0;j<=i;j++){ if(j==0||j==i) row.add(1); else row.add(res.get(i-1).get(j-1)+res.get(i-1).get(j)); } res.add(row); } return res; }`],
  ['count inversions', 'cpp', 'n log n', 'n', `int merge(vector<int>&arr,int low,int mid,int high){ vector<int> temp; int left=low; int right=mid+1; int cnt=0; while(left<=mid&&right<=high){ if(arr[left]<=arr[right]){ temp.push_back(arr[left]); left++; } else { temp.push_back(arr[right]); cnt+=(mid-left+1); right++; } } while(left<=mid){ temp.push_back(arr[left]); left++; } while(right<=high){ temp.push_back(arr[right]); right++; } for(int i=low;i<=high;i++) arr[i]=temp[i-low]; return cnt; } int mergeSort(vector<int>&arr,int low,int high){ int cnt=0; if(low>=high) return cnt; int mid=(low+high)/2; cnt+=mergeSort(arr,low,mid); cnt+=mergeSort(arr,mid+1,high); cnt+=merge(arr,low,mid,high); return cnt; } int numberOfInversions(vector<int>&a,int n){ return mergeSort(a,0,n-1); }`],
  ['selection sort', 'java', 'n²', '1', `void selectionSort(int arr[], int n) { for (int i = 0; i < n - 1; i++) { int mini = i; for (int j = i + 1; j < n; j++) { if (arr[j] < arr[mini]) mini = j; } int temp = arr[mini]; arr[mini] = arr[i]; arr[i] = temp; } }`],
  ['recursive bubble', 'cpp', 'n²', 'n', `void bubble(int arr[], int n) { if (n == 1) return; for (int j = 0; j <= n - 2; j++) { if (arr[j] > arr[j+1]) swap(arr[j], arr[j+1]); } bubble(arr, n-1); }`],
  ['reverse recursive', 'java', 'n', 'n', `static void rev(int i, int[] arr, int n) { if (i >= n / 2) return; int t = arr[i]; arr[i] = arr[n-i-1]; arr[n-i-1] = t; rev(i+1, arr, n); } public static void solve(int[] arr) { rev(0, arr, arr.length); }`],
  ['print n', 'java', 'n', 'n', `public void printNos(int n) { if (n == 0) return; printNos(n-1); System.out.print(n + " "); }`],
  ['floor sqrt', 'java', 'log n', '1', `int floorSqrt(int n) { int low=1, high=n; while(low<=high){ long mid=(low+high)/2; long val=mid*mid; if(val<=(long)n) low=(int)(mid+1); else high=(int)(mid-1); } return high; }`],
  ['aggressive cows', 'cpp', 'n log n + n log M', 'log n', `bool canPlace(vector<int>& stalls, int dist, int cows) { int cnt = 1, last = stalls[0]; for (int i = 1; i < stalls.size(); i++) if (stalls[i]-last >= dist) { cnt++; last = stalls[i]; } return cnt >= cows; } int aggressiveCows(vector<int>& stalls, int k) { int n = stalls.size(); sort(stalls.begin(), stalls.end()); int low = 1, high = stalls[n-1]-stalls[0]; while (low <= high) { int mid = (low+high)/2; if (canPlace(stalls, mid, k)) low = mid+1; else high = mid-1; } return high; }`],
  ['median two sorted', 'java', 'log n1', '1', `public double findMedianSortedArrays(int[] a, int[] b) { int n1=a.length,n2=b.length; if(n1>n2) return findMedianSortedArrays(b,a); int low=0,high=n1,left=(n1+n2+1)/2,n=n1+n2; while(low<=high){ int mid1=(low+high)>>1; int mid2=left-mid1; int l1=Integer.MIN_VALUE,l2=Integer.MIN_VALUE,r1=Integer.MAX_VALUE,r2=Integer.MAX_VALUE; if(mid1<n1) r1=a[mid1]; if(mid2<n2) r2=b[mid2]; if(mid1-1>=0) l1=a[mid1-1]; if(mid2-1>=0) l2=b[mid2-1]; if(l1<=r2&&l2<=r1) return Math.max(l1,l2); else if(l1>r2) high=mid1-1; else low=mid1+1; } return 0; }`],
  ['palindrome substr', 'java', 'n²', '1', `class Solution { int start=0,max=0; public String longestPalindrome(String s) { for(int i=0;i<s.length();i++){ expand(s,i,i); expand(s,i,i+1);} return s.substring(start,start+max); } void expand(String s,int l,int r){ while(l>=0&&r<s.length()&&s.charAt(l)==s.charAt(r)){ l--; r++; } if(r-l-1>max){ max=r-l-1; start=l+1; } } }`],
  ['reverse words', 'python', 'n', '1', `def reverseWords(s):
    words = s.split()
    i, j = 0, len(words) - 1
    while i < j:
        words[i], words[j] = words[j], words[i]
        i += 1
        j -= 1
    return ' '.join(words)`],
  ['anagram', 'java', 'n', '1', `public boolean isAnagram(String s, String t) { if (s.length()!=t.length()) return false; int[] c = new int[26]; for (int i=0;i<s.length();i++){ c[s.charAt(i)-'a']++; c[t.charAt(i)-'a']--; } for (int x : c) if (x!=0) return false; return true; }`],
  ['cycle detect', 'cpp', 'n', '1', `bool hasCycle(ListNode *head) { ListNode *slow = head, *fast = head; while (fast && fast->next) { slow = slow->next; fast = fast->next->next; if (slow == fast) return true; } return false; }`],
  ['add two lists', 'java', 'n', '1', `public ListNode addTwoNumbers(ListNode l1, ListNode l2) { ListNode dummy = new ListNode(-1), cur = dummy; int carry = 0; while (l1 != null || l2 != null || carry != 0) { int sum = carry; if (l1 != null) { sum += l1.val; l1 = l1.next; } if (l2 != null) { sum += l2.val; l2 = l2.next; } carry = sum / 10; cur.next = new ListNode(sum % 10); cur = cur.next; } return dummy.next; }`],
  ['remove nth', 'java', 'n + m', '1', `public ListNode removeNthFromEnd(ListNode head, int n) { ListNode d = new ListNode(0); d.next = head; ListNode f = d, s = d; for (int i = 0; i < n; i++) f = f.next; while (f.next != null) { f = f.next; s = s.next; } s.next = s.next.next; return d.next; }`],
  ['single number bits', 'java', 'n', '1', `public int singleNumber(int[] nums) { int ans = 0; for (int b = 0; b < 32; b++) { int c = 0; for (int x : nums) if ((x >> b & 1) == 1) c++; if (c % 3 == 1) ans |= 1 << b; } return ans; }`],
  ['power set bits', 'cpp', 'n·2^n', 'n', `vector<vector<int>> subsets(vector<int>& nums) { int n = nums.size(); int total = 1 << n; vector<vector<int>> ans; for (int num = 0; num < total; num++) { vector<int> lst; for (int i = 0; i < n; i++) if (num & (1 << i)) lst.push_back(nums[i]); ans.push_back(lst); } return ans; }`],
  ['count set bits', 'java', 'log n', '1', `int bits(int n) { int c = 0; while (n != 0) { n = n & (n - 1); c++; } return c; }`],
  ['preorder iterative', 'java', 'n', 'h', `public List<Integer> preorderTraversal(TreeNode root) { List<Integer> pre = new ArrayList<>(); if (root == null) return pre; Stack<TreeNode> st = new Stack<>(); st.push(root); while (!st.isEmpty()) { root = st.pop(); pre.add(root.val); if (root.right != null) st.push(root.right); if (root.left != null) st.push(root.left); } return pre; }`],
  ['inorder iterative', 'java', 'n', 'h', `public List<Integer> inorder(TreeNode root) { List<Integer> res = new ArrayList<>(); Stack<TreeNode> st = new Stack<>(); TreeNode node = root; while (true) { if (node != null) { st.push(node); node = node.left; } else { if (st.isEmpty()) break; node = st.pop(); res.add(node.val); node = node.right; } } return res; }`],
  ['diameter', 'java', 'n', 'h', `class Solution { public int diameterOfBinaryTree(TreeNode root) { int[] d = new int[1]; height(root, d); return d[0]; } int height(TreeNode node, int[] d) { if (node == null) return 0; int l = height(node.left, d), r = height(node.right, d); d[0] = Math.max(d[0], l + r); return 1 + Math.max(l, r); } }`],
  ['build tree', 'java', 'n + m', 'n + m', `class Solution { public TreeNode buildTree(int[] preorder, int[] inorder) { Map<Integer,Integer> map = new HashMap<>(); for (int i=0;i<inorder.length;i++) map.put(inorder[i], i); return build(preorder,0,preorder.length-1,inorder,0,inorder.length-1,map); } TreeNode build(int[] pre,int ps,int pe,int[] in,int is,int ie,Map<Integer,Integer> map){ if(ps>pe||is>ie) return null; TreeNode root=new TreeNode(pre[ps]); int inRoot=map.get(root.val); int numsLeft=inRoot-is; root.left=build(pre,ps+1,ps+numsLeft,in,is,inRoot-1,map); root.right=build(pre,ps+numsLeft+1,pe,in,inRoot+1,ie,map); return root; } }`],
  ['lca', 'cpp', 'n', 'h', `TreeNode* lca(TreeNode* root, TreeNode* p, TreeNode* q) { if (!root || root == p || root == q) return root; TreeNode* l = lca(root->left,p,q); TreeNode* r = lca(root->right,p,q); if (!l) return r; if (!r) return l; return root; }`],
  ['toposort dfs', 'cpp', 'V + E', 'V', `class Solution { private: void dfs(int node, int vis[], stack<int>& st, vector<int> adj[]) { vis[node] = 1; for (auto it : adj[node]) { if (!vis[it]) dfs(it, vis, st, adj); } st.push(node); } public: vector<int> topoSort(int V, vector<int> adj[]) { int vis[V] = {0}; stack<int> st; for (int i = 0; i < V; i++) if (!vis[i]) dfs(i, vis, st, adj); vector<int> ans; while (!st.empty()) { ans.push_back(st.top()); st.pop(); } return ans; } };`],
  ['flood fill', 'java', 'n·m', 'n·m', `class Solution { public int[][] floodFill(int[][] image, int sr, int sc, int color) { int[][] ans = image; int[] dr = {-1,0,1,0}, dc = {0,1,0,-1}; dfs(sr, sc, ans, image, color, dr, dc, image[sr][sc]); return ans; } void dfs(int row, int col, int[][] ans, int[][] image, int nc, int[] dr, int[] dc, int ini) { ans[row][col] = nc; int n = image.length, m = image[0].length; for (int i = 0; i < 4; i++) { int nr = row + dr[i], ncol = col + dc[i]; if (nr >= 0 && nr < n && ncol >= 0 && ncol < m && image[nr][ncol] == ini && ans[nr][ncol] != nc) dfs(nr, ncol, ans, image, nc, dr, dc, ini); } } }`],
  ['provinces matrix', 'java', 'n²', 'n', `class Solution { public int findCircleNum(int[][] isConnected) { int n = isConnected.length, c = 0; boolean[] vis = new boolean[n]; for (int i=0;i<n;i++) if (!vis[i]) { dfs(isConnected, vis, i); c++; } return c; } void dfs(int[][] m, boolean[] vis, int i) { vis[i] = true; for (int j=0;j<m.length;j++) if (m[i][j]==1 && !vis[j]) dfs(m, vis, j); } }`],
  ['jump game', 'python', 'n', '1', `def canJump(nums):
    reach = 0
    for i, x in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + x)
    return True`],
  ['meetings', 'java', 'n log n', 'n', `public static int maxMeetings(int[] start, int[] end, int n) { List<int[]> l = new ArrayList<>(); for (int i=0;i<n;i++) l.add(new int[]{start[i], end[i]}); Collections.sort(l, (a,b)->a[1]-b[1]); int c=1, last=l.get(0)[1]; for (int i=1;i<n;i++) if (l.get(i)[0] > last) { c++; last = l.get(i)[1]; } return c; }`],
  ['combination sum 2', 'java', 'n·2^n', 'n', `class Solution { public List<List<Integer>> combinationSum2(int[] candidates, int target) { List<List<Integer>> ans = new ArrayList<>(); Arrays.sort(candidates); find(0, candidates, target, ans, new ArrayList<>()); return ans; } void find(int ind, int[] arr, int target, List<List<Integer>> ans, List<Integer> ds) { if (target == 0) { ans.add(new ArrayList<>(ds)); return; } for (int i = ind; i < arr.length; i++) { if (i > ind && arr[i] == arr[i-1]) continue; if (arr[i] > target) break; ds.add(arr[i]); find(i+1, arr, target-arr[i], ans, ds); ds.remove(ds.size()-1); } } }`],
  ['generate parens', 'java', 'n·4^n', 'n', `class Solution { public List<String> generateParenthesis(int n) { List<String> res = new ArrayList<>(); go(res, "", 0, 0, n); return res; } void go(List<String> res, String cur, int open, int close, int max) { if (cur.length() == max*2) { res.add(cur); return; } if (open < max) go(res, cur+"(", open+1, close, max); if (close < open) go(res, cur+")", open, close+1, max); } }`],
  ['word search', 'java', 'n·m·4^k', 'k', `class Solution { public boolean exist(char[][] board, String word) { int m = board.length, n = board[0].length; for (int i=0;i<m;i++) for (int j=0;j<n;j++) if (dfs(board, word, i, j, 0)) return true; return false; } boolean dfs(char[][] b, String w, int i, int j, int k) { if (k == w.length()) return true; if (i<0||j<0||i>=b.length||j>=b[0].length||b[i][j]!=w.charAt(k)) return false; char c = b[i][j]; b[i][j] = '#'; boolean f = dfs(b,w,i+1,j,k+1)||dfs(b,w,i-1,j,k+1)||dfs(b,w,i,j+1,k+1)||dfs(b,w,i,j-1,k+1); b[i][j] = c; return f; } }`],
  ['lis dp', 'java', 'n²', 'n', `public int lengthOfLIS(int[] nums) { int n = nums.length; int[] dp = new int[n]; Arrays.fill(dp, 1); int max = 1; for (int i=0;i<n;i++) { for (int prev=0;prev<i;prev++) if (nums[prev]<nums[i]) dp[i]=Math.max(dp[i],1+dp[prev]); max=Math.max(max,dp[i]); } return max; }`],
  ['mcm memo', 'cpp', 'N³', 'N²', `int f(int i, int j, vector<int>& arr, vector<vector<int>>& dp) { if (i == j) return 0; if (dp[i][j] != -1) return dp[i][j]; int mini = 1e9; for (int k = i; k < j; k++) { int steps = arr[i-1]*arr[k]*arr[j] + f(i,k,arr,dp) + f(k+1,j,arr,dp); mini = min(mini, steps); } return dp[i][j] = mini; } int matrixMultiplication(vector<int>& arr, int N) { vector<vector<int>> dp(N, vector<int>(N, -1)); return f(1, N-1, arr, dp); }`],
  ['edit distance py', 'python', 'n·m', 'n·m', `class Solution:
    def minDistance(self, a: str, b: str) -> int:
        @cache
        def go(i, j):
            if i == len(a):
                return len(b) - j
            if j == len(b):
                return len(a) - i
            if a[i] == b[j]:
                return go(i + 1, j + 1)
            return 1 + min(go(i + 1, j), go(i, j + 1), go(i + 1, j + 1))
        return go(0, 0)`],
  ['subset sum dp', 'java', 'n·S', 'n·S', `class Solution { public boolean canPartition(int[] nums) { int total = 0; int n = nums.length; for (int i=0;i<n;i++) total += nums[i]; if (total % 2 == 1) return false; int k = total/2; boolean[][] dp = new boolean[n][k+1]; for (int i=0;i<n;i++) dp[i][0]=true; for (int ind=1;ind<n;ind++) for (int t=1;t<=k;t++){ boolean nt=dp[ind-1][t]; boolean tk=false; if(nums[ind]<=t) tk=dp[ind-1][t-nums[ind]]; dp[ind][t]=nt||tk; } return dp[n-1][k]; } }`],
  ['union find class', 'cpp', '1', 'n', `class DisjointSet { vector<int> parent, size; public: DisjointSet(int n) { parent.resize(n+1); size.resize(n+1); for (int i=0;i<=n;i++){ parent[i]=i; size[i]=1; } } int findUPar(int node) { if (node == parent[node]) return node; return parent[node] = findUPar(parent[node]); } void unionBySize(int u, int v) { int a = findUPar(u), b = findUPar(v); if (a == b) return; if (size[a] < size[b]) { parent[a]=b; size[b]+=size[a]; } else { parent[b]=a; size[a]+=size[b]; } } };`],
  ['js binary tree paths', 'javascript', 'n', 'h', `var invertTree = function(root) { if (!root) return null; const left = invertTree(root.left); const right = invertTree(root.right); root.left = right; root.right = left; return root; };`],
  ['js max profit', 'javascript', 'n', '1', `function maxProfit(prices) {
  let min = Infinity, best = 0
  for (const p of prices) {
    min = Math.min(min, p)
    best = Math.max(best, p - min)
  }
  return best
}`],
  ['4sum', 'cpp', 'n³', 'log n', `vector<vector<int>> fourSum(vector<int>& nums, int target) { int n = nums.size(); vector<vector<int>> ans; sort(nums.begin(), nums.end()); for (int i=0;i<n;i++){ if(i>0&&nums[i]==nums[i-1]) continue; for(int j=i+1;j<n;j++){ if(j!=i+1&&nums[j]==nums[j-1]) continue; int k=j+1; int l=n-1; while(k<l){ long long sum=nums[i]; sum+=nums[j]; sum+=nums[k]; sum+=nums[l]; if(sum==target){ vector<int> temp={nums[i],nums[j],nums[k],nums[l]}; ans.push_back(temp); k++; l--; while(k<l&&nums[k]==nums[k-1]) k++; while(k<l&&nums[l]==nums[l+1]) l--; } else if(sum<target) k++; else l--; } } } return ans; }`],
  ['find duplicate', 'java', 'n', '1', `public int findDuplicate(int[] nums) { int slow = nums[0], fast = nums[0]; do { slow = nums[slow]; fast = nums[nums[fast]]; } while (slow != fast); fast = nums[0]; while (slow != fast) { slow = nums[slow]; fast = nums[fast]; } return slow; }`],
  ['trie insert', 'java', 'n', 'n', `class Trie { Node root = new Node(); public void insert(String word) { Node cur = root; for (int i=0;i<word.length();i++) { if (!cur.has(word.charAt(i))) cur.put(word.charAt(i), new Node()); cur = cur.get(word.charAt(i)); } cur.end = true; } }`],
  ['task counter while', 'python', 'n', '1', `def candy(n):
    total = 0
    while n > 0:
        total += n
        n -= 1
    return total`],
  ['scanner main', 'java', 'n²', 'n', `import java.util.*; public class Main { public static void main(String[] args) { Scanner sc = new Scanner(System.in); int n = sc.nextInt(); int[] a = new int[n]; for (int i = 0; i < n; i++) a[i] = sc.nextInt(); int c = 0; for (int i = 0; i < n; i++) { for (int j = i; j < n; j++) { if (a[i] > a[j]) c++; } } System.out.println(c); } }`],
  ['main testing solution', 'java', 'n', '1', `public class Main { static int sum(int[] arr) { int s = 0; for (int i = 0; i < arr.length; i++) { s = s + arr[i]; } return s; } public static void main(String[] args) { int[] arr = {1,2,3}; System.out.println(sum(arr)); } }`],
  ['second largest', 'java', 'n', '1', `public int secondLargest(int[] arr) { int largest = arr[0]; int second = -1; for (int i = 1; i < arr.length; i++) { if (arr[i] > largest) { second = largest; largest = arr[i]; } else if (arr[i] < largest && arr[i] > second) { second = arr[i]; } } return second; }`],
  ['remove dup', 'java', 'n', '1', `public int removeDuplicates(int[] nums) { int i = 0; for (int j = 1; j < nums.length; j++) { if (nums[i] != nums[j]) { nums[++i] = nums[j]; } } return i + 1; }`],
  ['rotate k', 'java', 'n', '1', `public void rotate(int[] nums, int k) { k %= nums.length; rev(nums, 0, nums.length-1); rev(nums, 0, k-1); rev(nums, k, nums.length-1); } void rev(int[] a, int s, int e) { while (s < e) { int t = a[s]; a[s++] = a[e]; a[e--] = t; } }`],
  ['union arrays', 'cpp', 'n + m', '1', `vector<int> findUnion(vector<int>& a, vector<int>& b) { int n=a.size(), m=b.size(), i=0, j=0; vector<int> u; while(i<n && j<m) { if(a[i]<=b[j]) { if(u.empty()||u.back()!=a[i]) u.push_back(a[i]); i++; } else { if(u.empty()||u.back()!=b[j]) u.push_back(b[j]); j++; } } while(i<n) { if(u.back()!=a[i]) u.push_back(a[i]); i++; } while(j<m) { if(u.back()!=b[j]) u.push_back(b[j]); j++; } return u; }`],
  ['longest subarray sum k', 'java', 'n', '1', `public int longest(int[] a, long k) { int n = a.length; int left = 0, right = 0; long sum = a[0]; int maxLen = 0; while (right < n) { while (left <= right && sum > k) { sum -= a[left]; left++; } if (sum == k) maxLen = Math.max(maxLen, right-left+1); right++; if (right < n) sum += a[right]; } return maxLen; }`],
  ['subarray brute 3', 'java', 'n³', '1', `int f(int[] a){ int n=a.length, best=0; for(int i=0;i<n;i++) for(int j=i;j<n;j++){ int s=0; for(int k=i;k<=j;k++) s+=a[k]; best=Math.max(best,s);} return best; }`],
  ['leaders', 'cpp', 'n', '1', `vector<int> leaders(vector<int>& a) { vector<int> ans; int mx = INT_MIN; for (int i = a.size()-1; i >= 0; i--) { if (a[i] > mx) { ans.push_back(a[i]); mx = a[i]; } } reverse(ans.begin(), ans.end()); return ans; }`],
  ['list contains', 'java', 'n²', 'n', `public int[] uniq(int[] a) { List<Integer> l = new ArrayList<>(); for (int x : a) if (!l.contains(x)) l.add(x); int c = 0; for (int y : l) c += y; return new int[]{c}; }`],
  ['min stack', 'java', '1', 'n', `class MinStack { Stack<Integer> st = new Stack<>(); Stack<Integer> mn = new Stack<>(); public MinStack() {} public void push(int v) { st.push(v); if (mn.isEmpty() || v <= mn.peek()) mn.push(v); } public void pop() { if (st.pop().equals(mn.peek())) mn.pop(); } public int top() { return st.peek(); } public int getMin() { return mn.peek(); } }`],
  ['queue using stacks', 'python', '1', 'n', `class MyQueue:
    def __init__(self):
        self.a = []
        self.b = []
    def pop(self):
        if not self.b:
            while self.a:
                self.b.append(self.a.pop())
        return self.b.pop()
    def push(self, x):
        self.a.append(x)`],
  ['asteroid', 'java', 'n', 'n', `public int[] asteroidCollision(int[] a) { Stack<Integer> st = new Stack<>(); for (int x : a) { boolean alive = true; while (alive && x < 0 && !st.isEmpty() && st.peek() > 0) { if (st.peek() < -x) { st.pop(); continue; } else if (st.peek() == -x) st.pop(); alive = false; } if (alive) st.push(x); } int[] r = new int[st.size()]; for (int i = r.length-1; i >= 0; i--) r[i] = st.pop(); return r; }`],
  ['celebrity', 'java', 'n', '1', `int celebrity(int[][] M) { int n = M.length; int top = 0, down = n-1; while (top < down) { if (M[top][down]==1) top++; else if (M[down][top]==1) down--; else { top++; down--; } } for (int i=0;i<n;i++) { if (i==top) continue; if (M[top][i]!=0 || M[i][top]!=1) return -1; } return top; }`],
  ['stringbuilder reverse', 'java', 'n', '1', `public String reverseWords(String s) { StringBuilder sb = new StringBuilder(); int i = s.length()-1; while (i >= 0) { while (i >= 0 && s.charAt(i)==' ') i--; int j = i; if (i < 0) break; while (i >= 0 && s.charAt(i) != ' ') i--; if (sb.length()==0) sb.append(s.substring(i+1,j+1)); else sb.append(" " + s.substring(i+1,j+1)); } return sb.toString(); }`],
  ['longest common prefix', 'java', 'n·k log n', 'log n', `public String longestCommonPrefix(String[] strs) { Arrays.sort(strs); String a = strs[0], b = strs[strs.length-1]; int i = 0; while (i < a.length() && i < b.length() && a.charAt(i) == b.charAt(i)) i++; return a.substring(0, i); }`],
  ['zigzag level', 'cpp', 'n', 'n', `vector<vector<int>> zigzag(TreeNode* root) { vector<vector<int>> res; if (!root) return res; queue<TreeNode*> q; q.push(root); bool ltr = true; while (!q.empty()) { int size = q.size(); vector<int> row(size); for (int i = 0; i < size; i++) { TreeNode* node = q.front(); q.pop(); int idx = ltr ? i : size-1-i; row[idx] = node->val; if (node->left) q.push(node->left); if (node->right) q.push(node->right); } ltr = !ltr; res.push_back(row); } return res; }`],
  ['bfs queue pair', 'cpp', 'n', 'n', `int widthOfBinaryTree(TreeNode* root) { if (!root) return 0; int ans = 0; queue<pair<TreeNode*, long long>> q; q.push({root, 0}); while (!q.empty()) { int size = q.size(); int mmin = q.front().second; int first, last; for (int i = 0; i < size; i++) { long long cur = q.front().second - mmin; TreeNode* node = q.front().first; q.pop(); if (i == 0) first = cur; if (i == size-1) last = cur; if (node->left) q.push({node->left, cur*2+1}); if (node->right) q.push({node->right, cur*2+2}); } ans = max(ans, last-first+1); } return ans; }`],
  ['path sum', 'python', 'n', 'h', `class Solution:
    def maxPathSum(self, root):
        self.best = float('-inf')
        def go(node):
            if not node:
                return 0
            l = max(0, go(node.left))
            r = max(0, go(node.right))
            self.best = max(self.best, node.val + l + r)
            return node.val + max(l, r)
        go(root)
        return self.best`],
  ['validate bst', 'java', 'n', 'h', `class Solution { public boolean isValidBST(TreeNode root) { return ok(root, Long.MIN_VALUE, Long.MAX_VALUE); } boolean ok(TreeNode r, long lo, long hi) { if (r == null) return true; if (r.val >= hi || r.val <= lo) return false; return ok(r.left, lo, r.val) && ok(r.right, r.val, hi); } }`],
  ['kth smallest bst', 'python', 'n', 'h', `def kthSmallest(root, k):
    stack = []
    while root or stack:
        while root:
            stack.append(root)
            root = root.left
        root = stack.pop()
        k -= 1
        if k == 0:
            return root.val
        root = root.right`],
  ['adj bfs dict py', 'python', 'n + m', 'n + m', `from collections import deque, defaultdict
def countComponents(n, edges):
    g = defaultdict(list)
    for a, b in edges:
        g[a].append(b)
        g[b].append(a)
    seen = set()
    count = 0
    for i in range(n):
        if i in seen:
            continue
        count += 1
        q = deque([i])
        seen.add(i)
        while q:
            u = q.popleft()
            for v in g[u]:
                if v not in seen:
                    seen.add(v)
                    q.append(v)
    return count`],
  ['islands py nested', 'python', 'n·m', 'n·m', `def numIslands(grid):
    rows, cols = len(grid), len(grid[0])
    def dfs(r, c):
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"
        for dr, dc in [(1,0),(-1,0),(0,1),(0,-1)]:
            dfs(r + dr, c + dc)
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                dfs(r, c)
                count += 1
    return count`],
  ['word ladder', 'java', 'n·m²', 'n + m', `public int ladderLength(String begin, String end, List<String> wordList) { Set<String> set = new HashSet<>(wordList); Queue<String> q = new LinkedList<>(); q.add(begin); int steps = 1; while (!q.isEmpty()) { int size = q.size(); for (int s = 0; s < size; s++) { String w = q.poll(); if (w.equals(end)) return steps; char[] arr = w.toCharArray(); for (int i = 0; i < arr.length; i++) { char orig = arr[i]; for (char c = 'a'; c <= 'z'; c++) { arr[i] = c; String nw = new String(arr); if (set.contains(nw)) { set.remove(nw); q.add(nw); } } arr[i] = orig; } } steps++; } return 0; }`],
  ['dijkstra java class', 'java', 'V + E log E', 'E', `class Pair { int node, dist; Pair(int d, int n) { dist = d; node = n; } } class Solution { public int[] dijkstra(int V, ArrayList<ArrayList<ArrayList<Integer>>> adj, int S) { PriorityQueue<Pair> pq = new PriorityQueue<Pair>((x,y) -> x.dist - y.dist); int[] dist = new int[V]; for (int i=0;i<V;i++) dist[i] = (int)(1e9); dist[S]=0; pq.add(new Pair(0,S)); while (pq.size() != 0) { int dis = pq.peek().dist; int node = pq.peek().node; pq.remove(); for (int i=0;i<adj.get(node).size();i++) { int w = adj.get(node).get(i).get(1); int v = adj.get(node).get(i).get(0); if (dis + w < dist[v]) { dist[v] = dis + w; pq.add(new Pair(dist[v], v)); } } } return dist; } }`],
  ['prims', 'cpp', 'V + E log E', 'V + E', `int spanningTree(int V, vector<vector<int>> adj[]) { priority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> pq; vector<int> vis(V, 0); pq.push({0,0}); int sum = 0; while (!pq.empty()) { auto it = pq.top(); pq.pop(); int node = it.second; int wt = it.first; if (vis[node] == 1) continue; vis[node] = 1; sum += wt; for (auto it : adj[node]) { int adjNode = it[0]; int edW = it[1]; if (!vis[adjNode]) pq.push({edW, adjNode}); } } return sum; }`],
  ['house robber recursion', 'java', '2^n', 'n', `int rob(int[] nums) { return f(nums.length-1, nums); } int f(int i, int[] nums) { if (i == 0) return nums[0]; if (i < 0) return 0; int pick = nums[i] + f(i-2, nums); int not = f(i-1, nums); return Math.max(pick, not); }`],
  ['grid memo java', 'java', 'n·m', 'n·m', `class Solution { public int minPathSum(int[][] grid) { int n = grid.length, m = grid[0].length; Integer[][] dp = new Integer[n][m]; return go(n-1, m-1, grid, dp); } int go(int i, int j, int[][] g, Integer[][] dp) { if (i == 0 && j == 0) return g[0][0]; if (i < 0 || j < 0) return (int)1e9; if (dp[i][j] != null) return dp[i][j]; int up = g[i][j] + go(i-1, j, g, dp); int left = g[i][j] + go(i, j-1, g, dp); return dp[i][j] = Math.min(up, left); } }`],
  ['dict memo py', 'python', 'n', 'n', `def fib(n, memo={}):
    if n in memo:
        return memo[n]
    if n <= 1:
        return n
    memo[n] = fib(n - 1, memo) + fib(n - 2, memo)
    return memo[n]`],
  ['palindrome partition', 'java', 'n·2^n', 'n', `class Solution { public List<List<String>> partition(String s) { List<List<String>> res = new ArrayList<>(); func(0, s, new ArrayList<>(), res); return res; } void func(int index, String s, List<String> path, List<List<String>> res) { if (index == s.length()) { res.add(new ArrayList<>(path)); return; } for (int i = index; i < s.length(); ++i) { if (isPal(s, index, i)) { path.add(s.substring(index, i+1)); func(i+1, s, path, res); path.remove(path.size()-1); } } } boolean isPal(String s, int start, int end) { while (start <= end) { if (s.charAt(start++) != s.charAt(end--)) return false; } return true; } }`],
  ['quickselect', 'python', 'n²', '1', `def findKth(nums, k):
    lo, hi = 0, len(nums) - 1
    k = len(nums) - k
    while lo <= hi:
        p = nums[hi]
        i = lo
        for j in range(lo, hi):
            if nums[j] < p:
                nums[i], nums[j] = nums[j], nums[i]
                i += 1
        nums[i], nums[hi] = nums[hi], nums[i]
        if i == k:
            return nums[i]
        if i < k:
            lo = i + 1
        else:
            hi = i - 1`],
  ['heapify', 'java', 'n log n', 'log n', `class HeapSort { void sort(int[] arr) { int n = arr.length; for (int i = n/2-1; i >= 0; i--) heapify(arr, n, i); for (int i = n-1; i > 0; i--) { int t = arr[0]; arr[0] = arr[i]; arr[i] = t; heapify(arr, i, 0); } } void heapify(int[] arr, int n, int i) { int largest = i; int l = 2*i+1; int r = 2*i+2; if (l < n && arr[l] > arr[largest]) largest = l; if (r < n && arr[r] > arr[largest]) largest = r; if (largest != i) { int s = arr[i]; arr[i] = arr[largest]; arr[largest] = s; heapify(arr, n, largest); } } }`],
  ['divisors', 'cpp', '√n', '1', `int sumDiv(int n) { int s = 0; for (int i = 1; i <= sqrt(n); i++) { if (n % i == 0) { s += i; if (n/i != i) s += n/i; } } return s; }`],
  ['collatz-ish', 'python', 'log n', '1', `def weird(n):
    steps = 0
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        steps += 1
    return steps`],
  ['triplet harmonic', 'java', 'n log n', '1', `long sumOfDivisors(int n) { long s = 0; for (int i = 1; i <= n; i++) for (int j = i; j <= n; j += i) s += i; return s; }`],
  ['matrix multiply', 'python', 'n³', 'n²', `def mul(a, b):
    n = len(a)
    c = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            for k in range(n):
                c[i][j] += a[i][k] * b[k][j]
    t = 0
    for i in range(n):
        t += c[i][i]
    return t`],
  ['js debounce group', 'javascript', 'n·k log k', 'n + k', `function groupAnagrams(strs) {
  const map = {};
  for (const s of strs) {
    const key = s.split('').sort().join('');
    if (!map[key]) map[key] = [];
    map[key].push(s);
  }
  return Object.values(map);
}`],
  ['js reduce', 'javascript', 'n', '1', `const freq = (nums) => nums.reduce((acc, x) => { acc[x] = (acc[x] || 0) + 1; return acc; }, {});`],
  ['log loop nested', 'java', 'n log n', '1', `void f(int n){ for(int i=0;i<n;i++) for(int j=1;j<n;j*=2) System.out.println(i+j); }`],
  ['prefix 2d sum', 'cpp', 'n·m', 'n·m', `int f(vector<vector<int>>& mat, int k){ int m=mat.size(), n=mat[0].size(); vector<vector<int>> p(m+1, vector<int>(n+1)); for(int i=1;i<=m;i++) for(int j=1;j<=n;j++) p[i][j]=mat[i-1][j-1]+p[i-1][j]+p[i][j-1]-p[i-1][j-1]; int best=0; for(int i=k;i<=m;i++) for(int j=k;j<=n;j++) best=max(best,p[i][j]-p[i-k][j]-p[i][j-k]+p[i-k][j-k]); return best; }`],
  ['max consecutive ones', 'java', 'n', '1', `class Solution {
    public int findMaxConsecutiveOnes(int[] nums) {
        int cnt = 0;
        int maxi = 0;
        for (int i = 0; i < nums.length; i++) {
            if (nums[i] == 1) { cnt++; } else { cnt = 0; }
            maxi = Math.max(maxi, cnt);
        }
        return maxi;
    }
}`],
  ['missing number', 'java', 'n', '1', `public int missingNumber(int[] nums) { int n = nums.length; int sum = n*(n+1)/2; int s2 = 0; for (int x : nums) s2 += x; return sum - s2; }`],
  ['missing number hash', 'java', 'n', 'n', `public int missingNumber(int[] nums) { int n = nums.length; int[] hash = new int[n+1]; for (int i=0;i<n;i++) hash[nums[i]]++; for (int i=0;i<=n;i++) if (hash[i]==0) return i; return -1; }`],
  ['sort colors', 'java', 'n', '1', `public void sortColors(int[] nums) { int low=0, mid=0, high=nums.length-1; while (mid<=high) { if (nums[mid]==0) { int t=nums[low]; nums[low]=nums[mid]; nums[mid]=t; low++; mid++; } else if (nums[mid]==1) mid++; else { int t=nums[mid]; nums[mid]=nums[high]; nums[high]=t; high--; } } }`],
  ['rearrange by sign', 'java', 'n', '1', `public int[] rearrangeArray(int[] nums) { int n = nums.length; int[] ans = new int[n]; int p=0, q=1; for (int i=0;i<n;i++) { if (nums[i]<0) { ans[q]=nums[i]; q+=2; } else { ans[p]=nums[i]; p+=2; } } return ans; }`],
  ['longest consecutive set', 'java', 'n', 'n', `public int longestConsecutive(int[] a) { int n = a.length; if (n == 0) return 0; int longest = 1; Set<Integer> set = new HashSet<>(); for (int i = 0; i < n; i++) set.add(a[i]); for (int it : set) { if (!set.contains(it - 1)) { int cnt = 1; int x = it; while (set.contains(x + 1)) { x = x + 1; cnt = cnt + 1; } longest = Math.max(longest, cnt); } } return longest; }`],
  ['set zeroes arrays', 'java', 'n·m', 'n + m', `public void setZeroes(int[][] matrix) { int n = matrix.length; int m = matrix[0].length; int[] row = new int[n]; int[] col = new int[m]; for (int i=0;i<n;i++) for (int j=0;j<m;j++) if (matrix[i][j]==0) { row[i]=1; col[j]=1; } for (int i=0;i<n;i++) for (int j=0;j<m;j++) if (row[i]==1||col[j]==1) matrix[i][j]=0; }`],
  ['3sum hashset', 'java', 'n²', 'n²', `public List<List<Integer>> triplet(int n, int[] arr) { Set<List<Integer>> st = new HashSet<>(); for (int i = 0; i < n; i++) { Set<Integer> hashset = new HashSet<>(); for (int j = i + 1; j < n; j++) { int third = -(arr[i] + arr[j]); if (hashset.contains(third)) { List<Integer> temp = Arrays.asList(arr[i], arr[j], third); temp.sort(null); st.add(temp); } hashset.add(arr[j]); } } List<List<Integer>> ans = new ArrayList<>(st); return ans; }`],
  ['lower bound', 'java', 'log n', '1', `public static int lowerBound(int[] arr, int n, int x) { int low = 0, high = n - 1; int ans = n; while (low <= high) { int mid = low + (high - low) / 2; if (arr[mid] >= x) { ans = mid; high = mid - 1; } else { low = mid + 1; } } return ans; }`],
  ['binary search recursive', 'java', 'log n', 'log n', `class Solution { int bs(int[] nums, int low, int high, int target) { if (low > high) return -1; int mid = (low + high) / 2; if (nums[mid] == target) return mid; else if (target > nums[mid]) return bs(nums, mid + 1, high, target); return bs(nums, low, mid - 1, target); } public int search(int[] nums, int target) { return bs(nums, 0, nums.length - 1, target); } }`],
  ['koko', 'java', 'n log M', '1', `class Solution { public int minEatingSpeed(int[] piles, int h) { int low = 1, high = 0; for (int p : piles) high = Math.max(high, p); while (low <= high) { int mid = (low + high) / 2; long t = hours(piles, mid); if (t <= h) high = mid - 1; else low = mid + 1; } return low; } long hours(int[] v, int hourly) { long total = 0; for (int i = 0; i < v.length; i++) total += Math.ceil((double) v[i] / hourly); return total; } }`],
  ['search 2d staircase', 'java', 'n + m', '1', `public boolean searchMatrix(int[][] matrix, int target) { int n = matrix.length, m = matrix[0].length; int row = 0, col = m - 1; while (row < n && col >= 0) { if (matrix[row][col] == target) return true; else if (matrix[row][col] < target) row++; else col--; } return false; }`],
  ['search 2d flat', 'java', 'log(n·m)', '1', `public boolean searchMatrix(int[][] matrix, int target) { int n = matrix.length, m = matrix[0].length; int low = 0, high = n * m - 1; while (low <= high) { int mid = (low + high) / 2; int row = mid / m, col = mid % m; if (matrix[row][col] == target) return true; else if (matrix[row][col] < target) low = mid + 1; else high = mid - 1; } return false; }`],
  ['merge sort java', 'java', 'n log n', 'n', `class Solution { private static void merge(int[] arr, int low, int mid, int high) { ArrayList<Integer> temp = new ArrayList<>(); int left = low; int right = mid + 1; while (left <= mid && right <= high) { if (arr[left] <= arr[right]) { temp.add(arr[left]); left++; } else { temp.add(arr[right]); right++; } } while (left <= mid) { temp.add(arr[left]); left++; } while (right <= high) { temp.add(arr[right]); right++; } for (int i = low; i <= high; i++) { arr[i] = temp.get(i - low); } } public static void mergeSort(int[] arr, int low, int high) { if (low >= high) return; int mid = (low + high) / 2; mergeSort(arr, low, mid); mergeSort(arr, mid + 1, high); merge(arr, low, mid, high); } }`],
  ['quick sort java', 'java', 'n log n', 'log n', `class Solution { static int partition(List<Integer> arr, int low, int high) { int pivot = arr.get(low); int i = low; int j = high; while (i < j) { while (arr.get(i) <= pivot && i <= high - 1) { i++; } while (arr.get(j) > pivot && j >= low + 1) { j--; } if (i < j) { int temp = arr.get(i); arr.set(i, arr.get(j)); arr.set(j, temp); } } int temp = arr.get(low); arr.set(low, arr.get(j)); arr.set(j, temp); return j; } static void qs(List<Integer> arr, int low, int high) { if (low < high) { int pIndex = partition(arr, low, high); qs(arr, low, pIndex - 1); qs(arr, pIndex + 1, high); } } public static List<Integer> quickSort(List<Integer> arr) { qs(arr, 0, arr.size() - 1); return arr; } }`],
  ['bubble sort flag', 'java', 'n²', '1', `static void bubbleSort(int arr[], int n) { for (int i = n - 1; i >= 0; i--) { int didSwap = 0; for (int j = 0; j <= i - 1; j++) { if (arr[j] > arr[j + 1]) { int temp = arr[j + 1]; arr[j + 1] = arr[j]; arr[j] = temp; didSwap = 1; } } if (didSwap == 0) break; } }`],
  ['reverse list', 'java', 'n', '1', `public ListNode reverseList(ListNode head) { ListNode temp = head; ListNode prev = null; while (temp != null) { ListNode front = temp.next; temp.next = prev; prev = temp; temp = front; } return prev; }`],
  ['reverse list rec', 'java', 'n', 'n', `public ListNode reverseList(ListNode head) { if (head == null || head.next == null) return head; ListNode newHead = reverseList(head.next); ListNode front = head.next; front.next = head; head.next = null; return newHead; }`],
  ['sort list', 'java', 'n log n', 'log n', `class Solution { ListNode mid(ListNode head) { ListNode slow = head, fast = head.next; while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; } return slow; } ListNode merge(ListNode a, ListNode b) { ListNode d = new ListNode(-1), t = d; while (a != null && b != null) { if (a.val < b.val) { t.next = a; a = a.next; } else { t.next = b; b = b.next; } t = t.next; } t.next = a != null ? a : b; return d.next; } public ListNode sortList(ListNode head) { if (head == null || head.next == null) return head; ListNode m = mid(head); ListNode right = m.next; m.next = null; ListNode l = sortList(head); ListNode r = sortList(right); return merge(l, r); } }`],
  ['valid parens', 'java', 'n', 'n', `public boolean isValid(String s) { Stack<Character> st = new Stack<Character>(); for (char it : s.toCharArray()) { if (it == '(' || it == '[' || it == '{') st.push(it); else { if (st.isEmpty()) return false; char ch = st.pop(); if ((it == ')' && ch == '(') || (it == ']' && ch == '[') || (it == '}' && ch == '{')) continue; else return false; } } return st.isEmpty(); }`],
  ['largest rectangle', 'java', 'n', 'n', `public int largestRectangleArea(int[] histo) { Stack<Integer> st = new Stack<>(); int maxA = 0; int n = histo.length; for (int i = 0; i <= n; i++) { while (!st.empty() && (i == n || histo[st.peek()] >= histo[i])) { int height = histo[st.peek()]; st.pop(); int width; if (st.empty()) width = i; else width = i - st.peek() - 1; maxA = Math.max(maxA, width * height); } st.push(i); } return maxA; }`],
  ['longest substring', 'java', 'n', '1', `public int lengthOfLongestSubstring(String s) { HashMap<Character, Integer> mpp = new HashMap<>(); int left = 0, right = 0; int n = s.length(); int len = 0; while (right < n) { if (mpp.containsKey(s.charAt(right))) left = Math.max(mpp.get(s.charAt(right)) + 1, left); mpp.put(s.charAt(right), right); len = Math.max(len, right - left + 1); right++; } return len; }`],
  ['fruits k distinct', 'java', 'n', '1', `public int kDistinct(String s, int k) { int l=0, r=0, best=0; Map<Character,Integer> m = new HashMap<>(); while (r < s.length()) { m.put(s.charAt(r), m.getOrDefault(s.charAt(r), 0) + 1); while (m.size() > k) { char c = s.charAt(l); m.put(c, m.get(c) - 1); if (m.get(c) == 0) m.remove(c); l++; } best = Math.max(best, r - l + 1); r++; } return best; }`],
  ['kth largest', 'java', 'n log k', 'k', `public int findKthLargest(int[] nums, int k) { PriorityQueue<Integer> pq = new PriorityQueue<>(); for (int x : nums) { pq.add(x); if (pq.size() > k) pq.poll(); } return pq.peek(); }`],
  ['level order java', 'java', 'n', 'n', `public List<List<Integer>> levelOrder(TreeNode root) { Queue<TreeNode> queue = new LinkedList<TreeNode>(); List<List<Integer>> wrapList = new LinkedList<List<Integer>>(); if (root == null) return wrapList; queue.offer(root); while (!queue.isEmpty()) { int levelNum = queue.size(); List<Integer> subList = new LinkedList<Integer>(); for (int i = 0; i < levelNum; i++) { if (queue.peek().left != null) queue.offer(queue.peek().left); if (queue.peek().right != null) queue.offer(queue.peek().right); subList.add(queue.poll().val); } wrapList.add(subList); } return wrapList; }`],
  ['max depth', 'java', 'n', 'h', `public int maxDepth(TreeNode root) { if (root == null) return 0; int lh = maxDepth(root.left); int rh = maxDepth(root.right); return 1 + Math.max(lh, rh); }`],
  ['balanced naive', 'java', 'n²', 'h', `class Solution { public boolean isBalanced(TreeNode root) { if (root == null) return true; int l = h(root.left), r = h(root.right); if (Math.abs(l - r) > 1) return false; return isBalanced(root.left) && isBalanced(root.right); } int h(TreeNode n) { if (n == null) return 0; return 1 + Math.max(h(n.left), h(n.right)); } }`],
  ['bst insert', 'java', 'h', '1', `public TreeNode insertIntoBST(TreeNode root, int val) { if (root == null) return new TreeNode(val); TreeNode cur = root; while (true) { if (cur.val <= val) { if (cur.right != null) cur = cur.right; else { cur.right = new TreeNode(val); break; } } else { if (cur.left != null) cur = cur.left; else { cur.left = new TreeNode(val); break; } } } return root; }`],
  ['dfs graph java', 'java', 'V + E', 'V', `class Solution { public static void dfs(int node, boolean vis[], ArrayList<ArrayList<Integer>> adj, ArrayList<Integer> ls) { vis[node] = true; ls.add(node); for (Integer it : adj.get(node)) { if (vis[it] == false) { dfs(it, vis, adj, ls); } } } public ArrayList<Integer> dfsOfGraph(int V, ArrayList<ArrayList<Integer>> adj) { boolean vis[] = new boolean[V+1]; vis[0] = true; ArrayList<Integer> ls = new ArrayList<>(); dfs(0, vis, adj, ls); return ls; } }`],
  ['kahn', 'java', 'V + E', 'V', `static int[] topoSort(int V, ArrayList<ArrayList<Integer>> adj) { int indegree[] = new int[V]; for (int i = 0; i < V; i++) { for (int it : adj.get(i)) { indegree[it]++; } } Queue<Integer> q = new LinkedList<>(); for (int i = 0; i < V; i++) { if (indegree[i] == 0) q.add(i); } int topo[] = new int[V]; int i = 0; while (!q.isEmpty()) { int node = q.peek(); q.remove(); topo[i++] = node; for (int it : adj.get(node)) { indegree[it]--; if (indegree[it] == 0) q.add(it); } } return topo; }`],
  ['floyd warshall', 'java', 'n³', '1', `public void shortestDistance(int[][] matrix) { int n = matrix.length; for (int k = 0; k < n; k++) for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) if (matrix[i][k] != -1 && matrix[k][j] != -1) matrix[i][j] = Math.min(matrix[i][j], matrix[i][k] + matrix[k][j]); }`],
  ['fib naive', 'java', '2^n', 'n', `public int fib(int n) { if (n <= 1) return n; return fib(n - 1) + fib(n - 2); }`],
  ['fib memo', 'java', 'n', 'n', `class Solution { public int fib(int n) { int[] dp = new int[n + 1]; Arrays.fill(dp, -1); return f(n, dp); } int f(int n, int[] dp) { if (n <= 1) return n; if (dp[n] != -1) return dp[n]; return dp[n] = f(n - 1, dp) + f(n - 2, dp); } }`],
  ['subsequences print', 'java', 'n·2^n', 'n', `static void printS(int ind, ArrayList<Integer> ds, int[] arr, int n) { if (ind == n) { for (Integer it : ds) System.out.print(it + " "); System.out.println(); return; } ds.add(arr[ind]); printS(ind + 1, ds, arr, n); ds.remove(ds.size() - 1); printS(ind + 1, ds, arr, n); }`],
  ['permutations swap', 'java', 'n·n!', 'n', `class Solution { public List<List<Integer>> permute(int[] nums) { List<List<Integer>> ans = new ArrayList<>(); recur(0, nums, ans); return ans; } void recur(int index, int[] nums, List<List<Integer>> ans) { if (index == nums.length) { List<Integer> ds = new ArrayList<>(); for (int i = 0; i < nums.length; i++) ds.add(nums[i]); ans.add(new ArrayList<>(ds)); return; } for (int i = index; i < nums.length; i++) { swap(i, index, nums); recur(index + 1, nums, ans); swap(i, index, nums); } } void swap(int i, int j, int[] nums) { int t = nums[i]; nums[i] = nums[j]; nums[j] = t; } }`],
  ['n queens', 'java', 'n²·n!', 'n²', `class Solution { public List<List<String>> solveNQueens(int n) { char[][] board = new char[n][n]; for (int i=0;i<n;i++) for (int j=0;j<n;j++) board[i][j]='.'; List<List<String>> res = new ArrayList<>(); dfs(0, board, res); return res; } boolean validate(char[][] board, int row, int col) { int dr=row, dc=col; while (row>=0&&col>=0) { if (board[row][col]=='Q') return false; row--; col--; } row=dr; col=dc; while (col>=0) { if (board[row][col]=='Q') return false; col--; } row=dr; col=dc; while (col>=0&&row<board.length) { if (board[row][col]=='Q') return false; col--; row++; } return true; } void dfs(int col, char[][] board, List<List<String>> res) { if (col==board.length) { res.add(construct(board)); return; } for (int row=0;row<board.length;row++) { if (validate(board,row,col)) { board[row][col]='Q'; dfs(col+1,board,res); board[row][col]='.'; } } } List<String> construct(char[][] board) { List<String> res = new LinkedList<>(); for (int i=0;i<board.length;i++) { String s = new String(board[i]); res.add(s); } return res; } }`],
  ['knapsack tab', 'java', 'n·W', 'n·W', `static int knapsack(int[] wt, int[] val, int n, int W) { int[][] dp = new int[n][W + 1]; for (int i = wt[0]; i <= W; i++) dp[0][i] = val[0]; for (int ind = 1; ind < n; ind++) { for (int cap = 0; cap <= W; cap++) { int notTaken = dp[ind - 1][cap]; int taken = Integer.MIN_VALUE; if (wt[ind] <= cap) taken = val[ind] + dp[ind - 1][cap - wt[ind]]; dp[ind][cap] = Math.max(notTaken, taken); } } return dp[n - 1][W]; }`],
  ['lcs space opt', 'java', 'n·m', 'm', `public int lcs(String s1, String s2) { int n = s1.length(); int m = s2.length(); int[] prev = new int[m + 1]; int[] cur = new int[m + 1]; for (int i = 1; i <= n; i++) { for (int j = 1; j <= m; j++) { if (s1.charAt(i-1) == s2.charAt(j-1)) cur[j] = 1 + prev[j-1]; else cur[j] = Math.max(prev[j], cur[j-1]); } prev = cur.clone(); } return prev[m]; }`],
  ['kadane', 'java', 'n', '1', `public int maxSubArray(int[] nums) { int sum = 0; int maxi = nums[0]; for (int i = 0; i < nums.length; i++) { sum += nums[i]; maxi = Math.max(sum, maxi); if (sum < 0) sum = 0; } return maxi; }`],
  ['merge intervals', 'java', 'n log n', 'log n', `public int[][] merge(int[][] intervals) { List<int[]> res = new ArrayList<>(); Arrays.sort(intervals, (a,b) -> a[0] - b[0]); int start = intervals[0][0]; int end = intervals[0][1]; for (int[] i : intervals) { if (i[0] <= end) end = Math.max(end, i[1]); else { res.add(new int[]{start,end}); start = i[0]; end = i[1]; } } res.add(new int[]{start,end}); return res.toArray(new int[0][]); }`],
  ['pow fast', 'java', 'log n', 'log n', `class Solution { public double myPow(double x, int n) { if (n == 0) return 1; if (n < 0) return 1 / myPow(x, -n); double half = myPow(x, n / 2); if (n % 2 == 0) return half * half; return half * half * x; } }`],
  ['two sum brute', 'java', 'n²', '1', `class Solution { public int[] twoSum(int[] nums, int target) { for (int i = 0; i < nums.length; i++) { for (int j = i + 1; j < nums.length; j++) { if (nums[i] + nums[j] == target) return new int[]{i, j}; } } return new int[]{}; } }`],
  ['two sum sorted copy', 'java', 'n log n', 'n', `public int[] twoSum(int[] nums, int target) { int n = nums.length; int[][] a = new int[n][2]; for (int i=0;i<n;i++) { a[i][0]=nums[i]; a[i][1]=i; } Arrays.sort(a, (x,y)->x[0]-y[0]); int l=0,r=n-1; while (l<r) { int s=a[l][0]+a[r][0]; if (s==target) return new int[]{a[l][1],a[r][1]}; if (s<target) l++; else r--; } return new int[]{-1,-1}; }`],
  ['xor pairs', 'java', 'n', 'n', `public int solve(int[] A, int k) { int xr = 0; Map<Integer,Integer> mpp = new HashMap<>(); mpp.put(xr, 1); int cnt = 0; for (int i = 0; i < A.length; i++) { xr = xr ^ A[i]; int x = xr ^ k; if (mpp.containsKey(x)) cnt += mpp.get(x); mpp.merge(xr, 1, Integer::sum); } return cnt; }`],
  ['max product', 'java', 'n', '1', `public int maxProduct(int[] nums) { int n = nums.length; int pre = 1, suff = 1; int ans = Integer.MIN_VALUE; for (int i = 0; i < n; i++) { if (pre == 0) pre = 1; if (suff == 0) suff = 1; pre *= nums[i]; suff *= nums[n - i - 1]; ans = Math.max(ans, Math.max(pre, suff)); } return ans; }`],
  ['nth root', 'java', 'n log m', '1', `class Solution { static int func(int mid, int n, int m) { long ans = 1; for (int i = 1; i <= n; i++) { ans = ans * mid; if (ans > m) return 2; } if (ans == m) return 1; return 0; } public static int NthRoot(int n, int m) { int low = 1, high = m; while (low <= high) { int mid = (low + high) / 2; int midN = func(mid, n, m); if (midN == 1) return mid; else if (midN == 0) low = mid + 1; else high = mid - 1; } return -1; } }`],
  ['peak element', 'java', 'log n', '1', `public int findPeakElement(int[] arr) { int n = arr.length; if (n == 1) return 0; if (arr[0] > arr[1]) return 0; if (arr[n-1] > arr[n-2]) return n-1; int low = 1, high = n - 2; while (low <= high) { int mid = (low + high) / 2; if (arr[mid-1] < arr[mid] && arr[mid] > arr[mid+1]) return mid; if (arr[mid] > arr[mid-1]) low = mid + 1; else high = mid - 1; } return -1; }`],
  ['frequency sort', 'java', 'n', '1', `public String frequencySort(String s) { HashMap<Character,Integer> map = new HashMap<>(); for (char c : s.toCharArray()) map.put(c, map.getOrDefault(c,0)+1); PriorityQueue<Character> pq = new PriorityQueue<>((a,b)->map.get(b)-map.get(a)); pq.addAll(map.keySet()); StringBuilder sb = new StringBuilder(); while (!pq.isEmpty()) { char c = pq.poll(); for (int i = 0; i < map.get(c); i++) sb.append(c); } return sb.toString(); }`],
  ['roman', 'java', 'n', '1', `public int romanToInt(String s) { Map<Character,Integer> m = new HashMap<>(); m.put('I',1); m.put('V',5); int res = 0; for (int i = 0; i < s.length(); i++) { if (i + 1 < s.length() && m.get(s.charAt(i)) < m.get(s.charAt(i+1))) res -= m.get(s.charAt(i)); else res += m.get(s.charAt(i)); } return res; }`],
  ['atoi recursive-free', 'java', 'n', '1', `public int myAtoi(String s) { int i = 0, n = s.length(); while (i < n && s.charAt(i) == ' ') i++; int sign = 1; if (i < n && (s.charAt(i) == '-' || s.charAt(i) == '+')) { sign = s.charAt(i) == '-' ? -1 : 1; i++; } long ans = 0; while (i < n && Character.isDigit(s.charAt(i))) { ans = ans * 10 + (s.charAt(i) - '0'); if (ans > Integer.MAX_VALUE) break; i++; } return (int)(sign * ans); }`],
  ['odd even list', 'java', 'n', '1', `public ListNode oddEvenList(ListNode head) { if (head == null) return head; ListNode odd = head, even = head.next, evenHead = even; while (even != null && even.next != null) { odd.next = odd.next.next; even.next = even.next.next; odd = odd.next; even = even.next; } odd.next = evenHead; return head; }`],
  ['copy random list', 'java', 'n', 'n', `public Node copyRandomList(Node head) { Map<Node,Node> map = new HashMap<>(); Node temp = head; while (temp != null) { map.put(temp, new Node(temp.val)); temp = temp.next; } temp = head; while (temp != null) { Node c = map.get(temp); c.next = map.get(temp.next); c.random = map.get(temp.random); temp = temp.next; } return map.get(head); }`],
  ['next greater circular', 'java', 'n', 'n', `public int[] nextGreaterElements(int[] nums) { int n = nums.length; int[] nge = new int[n]; Stack<Integer> st = new Stack<>(); for (int i = 2*n-1; i >= 0; i--) { while (!st.isEmpty() && st.peek() <= nums[i%n]) st.pop(); if (i < n) nge[i] = st.isEmpty() ? -1 : st.peek(); st.push(nums[i%n]); } return nge; }`],
  ['remove k digits', 'java', 'n + k', 'n', `public String removeKdigits(String num, int k) { Stack<Character> st = new Stack<>(); for (int i=0;i<num.length();i++) { while (!st.isEmpty() && k>0 && st.peek()>num.charAt(i)) { st.pop(); k--; } st.push(num.charAt(i)); } while (k>0) { st.pop(); k--; } StringBuilder sb = new StringBuilder(); while (!st.isEmpty()) sb.append(st.pop()); return sb.reverse().toString(); }`],
  ['min window', 'java', 'n + m', '1', `public String minWindow(String s, String t) { int[] h = new int[256]; for (int i=0;i<t.length();i++) h[t.charAt(i)]++; int l=0,r=0,cnt=0,min=Integer.MAX_VALUE,st=-1; while (r<s.length()) { if (h[s.charAt(r)]>0) cnt++; h[s.charAt(r)]--; while (cnt==t.length()) { if (r-l+1<min) { min=r-l+1; st=l; } h[s.charAt(l)]++; if (h[s.charAt(l)]>0) cnt--; l++; } r++; } return st==-1?"":s.substring(st,st+min); }`],
  ['median stream', 'java', 'log n', 'n', `class MedianFinder { PriorityQueue<Integer> lo = new PriorityQueue<>(Collections.reverseOrder()); PriorityQueue<Integer> hi = new PriorityQueue<>(); public void addNum(int num) { lo.add(num); hi.add(lo.poll()); if (hi.size() > lo.size()) lo.add(hi.poll()); } }`],
  ['top view', 'java', 'n log n', 'n', `static ArrayList<Integer> topView(Node root) { ArrayList<Integer> ans = new ArrayList<>(); if (root == null) return ans; Map<Integer,Integer> map = new TreeMap<>(); Queue<Pair> q = new LinkedList<Pair>(); q.add(new Pair(root, 0)); while (!q.isEmpty()) { Pair it = q.remove(); int hd = it.hd; Node temp = it.node; if (map.get(hd) == null) map.put(hd, temp.data); if (temp.left != null) q.add(new Pair(temp.left, hd-1)); if (temp.right != null) q.add(new Pair(temp.right, hd+1)); } for (Map.Entry<Integer,Integer> e : map.entrySet()) ans.add(e.getValue()); return ans; }`],
  ['root to node', 'java', 'n', 'h', `class Solution { boolean getPath(TreeNode root, ArrayList<Integer> arr, int x) { if (root == null) return false; arr.add(root.val); if (root.val == x) return true; if (getPath(root.left, arr, x) || getPath(root.right, arr, x)) return true; arr.remove(arr.size()-1); return false; } }`],
  ['bst to array two sum', 'java', 'n', 'n', `class Solution { public boolean findTarget(TreeNode root, int k) { List<Integer> list = new ArrayList<>(); inorder(root, list); int i=0, j=list.size()-1; while (i<j) { int s=list.get(i)+list.get(j); if (s==k) return true; if (s<k) i++; else j--; } return false; } void inorder(TreeNode r, List<Integer> l) { if (r==null) return; inorder(r.left,l); l.add(r.val); inorder(r.right,l); } }`],
  ['bfs java graph', 'java', 'V + E', 'V', `class Solution { public ArrayList<Integer> bfsOfGraph(int V, ArrayList<ArrayList<Integer>> adj) { ArrayList<Integer> bfs = new ArrayList<>(); boolean vis[] = new boolean[V]; Queue<Integer> q = new LinkedList<>(); q.add(0); vis[0] = true; while (!q.isEmpty()) { Integer node = q.poll(); bfs.add(node); for (Integer it : adj.get(node)) { if (vis[it] == false) { vis[it] = true; q.add(it); } } } return bfs; } }`],
  ['course schedule', 'java', 'n + m', 'n + m', `public boolean canFinish(int n, int[][] pre) { List<List<Integer>> adj = new ArrayList<>(); for (int i=0;i<n;i++) adj.add(new ArrayList<>()); int[] in = new int[n]; for (int[] p : pre) { adj.get(p[1]).add(p[0]); in[p[0]]++; } Queue<Integer> q = new LinkedList<>(); for (int i=0;i<n;i++) if (in[i]==0) q.add(i); int c=0; while (!q.isEmpty()) { int u=q.poll(); c++; for (int v : adj.get(u)) if (--in[v]==0) q.add(v); } return c==n; }`],
  ['01 matrix', 'java', 'n·m', 'n·m', `class Solution { public int[][] nearest(int[][] grid) { int n = grid.length; int m = grid[0].length; int vis[][] = new int[n][m]; int dis[][] = new int[n][m]; Queue<Node> q = new LinkedList<Node>(); for (int i=0;i<n;i++) for (int j=0;j<m;j++) { if (grid[i][j]==1) { q.add(new Node(i,j,0)); vis[i][j]=1; } } int delRow[] = {-1,0,1,0}; int delCol[] = {0,1,0,-1}; while (!q.isEmpty()) { int row=q.peek().first; int col=q.peek().second; int steps=q.peek().third; q.remove(); dis[row][col]=steps; for (int i=0;i<4;i++) { int nrow=row+delRow[i]; int ncol=col+delCol[i]; if (nrow>=0&&nrow<n&&ncol>=0&&ncol<m&&vis[nrow][ncol]==0) { vis[nrow][ncol]=1; q.add(new Node(nrow,ncol,steps+1)); } } } return dis; } }`],
  ['kruskal', 'java', 'n log n + V', 'V + log n', `class Solution { static int spanningTree(int V, int[][] edges) { Arrays.sort(edges, (a,b) -> a[2]-b[2]); int[] parent = new int[V]; for (int i=0;i<V;i++) parent[i]=i; int sum=0; for (int[] e : edges) { int a=find(parent,e[0]), b=find(parent,e[1]); if (a!=b) { parent[a]=b; sum+=e[2]; } } return sum; } static int find(int[] parent, int x) { if (parent[x]==x) return x; return parent[x]=find(parent,parent[x]); } }`],
  ['house robber tab', 'java', 'n', '1', `public int rob(int[] nums) { int n = nums.length; int prev = nums[0]; int prev2 = 0; for (int i=1;i<n;i++) { int pick = nums[i]; if (i>1) pick += prev2; int nonPick = prev; int cur = Math.max(pick, nonPick); prev2 = prev; prev = cur; } return prev; }`],
  ['ninja training', 'java', 'n', 'n', `static int ninjaTraining(int n, int[][] points) { int[][] dp = new int[n][4]; dp[0][0] = Math.max(points[0][1], points[0][2]); for (int day = 1; day < n; day++) { for (int last = 0; last < 4; last++) { dp[day][last] = 0; for (int task = 0; task <= 2; task++) { if (task != last) { int activity = points[day][task] + dp[day-1][task]; dp[day][last] = Math.max(dp[day][last], activity); } } } } return dp[n-1][3]; }`],
  ['lis binary', 'java', 'n log n', 'n', `public int lengthOfLIS(int[] arr) { List<Integer> temp = new ArrayList<>(); temp.add(arr[0]); for (int i=1;i<arr.length;i++) { if (arr[i] > temp.get(temp.size()-1)) temp.add(arr[i]); else { int ind = Collections.binarySearch(temp, arr[i]); if (ind<0) ind = -ind-1; temp.set(ind, arr[i]); } } return temp.size(); }`],
  ['burst balloons', 'java', 'n³', 'n²', `class Solution { public int maxCoins(int[] nums) { int n = nums.length; int[] a = new int[n+2]; a[0]=1; a[n+1]=1; for (int i=1;i<=n;i++) a[i]=nums[i-1]; int[][] dp = new int[n+2][n+2]; for (int i=n;i>=1;i--) for (int j=i;j<=n;j++) { int max=Integer.MIN_VALUE; for (int ind=i;ind<=j;ind++) max=Math.max(max, a[i-1]*a[ind]*a[j+1]+dp[i][ind-1]+dp[ind+1][j]); dp[i][j]=max; } return dp[1][n]; } }`],
  ['coin change rec', 'java', '2^(n + T)', 'n + T', `static int coin(int ind, int T, int[] arr) { if (ind == 0) return T % arr[0] == 0 ? T / arr[0] : (int)1e9; int notTaken = coin(ind-1, T, arr); int taken = (int)1e9; if (arr[ind] <= T) taken = 1 + coin(ind, T - arr[ind], arr); return Math.min(notTaken, taken); }`],
  ['sudoku', 'java', '9^(n·m)', 'n·m', `class Solution { public boolean solve(char[][] board) { for (int i=0;i<9;i++) for (int j=0;j<9;j++) if (board[i][j]=='.') { for (char c='1';c<='9';c++) if (ok(board,i,j,c)) { board[i][j]=c; if (solve(board)) return true; board[i][j]='.'; } return false; } return true; } boolean ok(char[][] b,int r,int c,char ch) { for (int i=0;i<9;i++) { if (b[i][c]==ch) return false; if (b[r][i]==ch) return false; } return true; } }`],
  ['trie search', 'java', 'n', '1', `class Solution { boolean search(Node root, String word) { Node node = root; for (int i = 0; i < word.length(); i++) { if (!node.containsKey(word.charAt(i))) return false; node = node.get(word.charAt(i)); } return node.isEnd(); } }`],
];
