// LeetCode's public profile data. No login: it only returns the latest 20 accepted
// submissions, so regular syncing is what keeps the tracker complete.
const QUERY = `query recent($username: String!, $limit: Int!) {
  matchedUser(username: $username) { username }
  recentAcSubmissionList(username: $username, limit: $limit) { titleSlug timestamp }
}`;

export async function fetchAccepted(username) {
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com/', 'User-Agent': 'Mozilla/5.0 (personal DSA tracker)' },
    body: JSON.stringify({ query: QUERY, variables: { username, limit: 20 } }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`LeetCode answered with status ${res.status}. Will try again later.`);
  const { data } = await res.json();
  if (!data?.matchedUser) throw new Error(`No LeetCode profile called "${username}".`);
  return data.recentAcSubmissionList || [];
}
