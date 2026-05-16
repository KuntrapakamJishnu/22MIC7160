const axios = require('axios');
require('dotenv').config();

const NOTIFICATIONS_URL = 'http://4.224.186.213/evaluation-service/notifications';

// Priority weights: Placement > Result > Event
const TYPE_WEIGHTS = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

async function fetchNotifications() {
  const response = await axios.get(NOTIFICATIONS_URL, {
    headers: {
      Authorization: `Bearer ${process.env.ACCESS_TOKEN}`,
    },
  });

  return response.data.notifications || [];
}

function computeScore(notification) {
  const typeWeight = TYPE_WEIGHTS[notification.Type] || 0;

  // More recent notifications get higher scores.
  // Convert timestamp to seconds and scale down to keep numbers manageable.
  const timestampScore = Math.floor(new Date(notification.Timestamp).getTime() / 1000);

  // Type is the primary factor, recency breaks ties.
  return typeWeight * 1_000_000_000 + timestampScore;
}

function getTopNotifications(notifications, n = 10) {
  return notifications
    .map((notification) => ({
      ...notification,
      score: computeScore(notification),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map(({ score, ...notification }) => notification);
}

async function main() {
  try {
    console.log('Fetching notifications...');

    const notifications = await fetchNotifications();

    console.log(`Total notifications fetched: ${notifications.length}`);

    const top10 = getTopNotifications(notifications, 10);

    console.log('\nTop 10 Priority Notifications:\n');
    console.log(JSON.stringify(top10, null, 2));
  } catch (error) {
    if (error.response) {
      console.error('API Error:', error.response.status);
      console.error(JSON.stringify(error.response.data, null, 2));
    } else {
      console.error('Error:', error.message);
    }
  }
}

main();
