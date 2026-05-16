# Stage 1

## REST API Design

### Get Notifications

**GET /api/notifications**

#### Headers
```http
Authorization: Bearer <token>
Content-Type: application/json
```

#### Response

```json
{
  "notifications": [
    {
      "id": "uuid",
      "studentId": 1042,
      "notificationType": "Placement",
      "message": "CSX Corporation hiring",
      "isRead": false,
      "createdAt": "2026-04-22T17:51:18Z"
    }
  ]
}
```

### Mark Notification as Read

**PATCH /api/notifications/{id}/read**

#### Response

```json
{
  "success": true
}
```

### Get Unread Count

**GET /api/notifications/unread-count**

#### Response

```json
{
  "count": 12
}
```

### Notify All Students

**POST /api/notifications/broadcast**

#### Request

```json
{
  "notificationType": "Placement",
  "message": "CSX Corporation hiring"
}
```

## Real-Time Notification Mechanism

Use WebSockets or Server-Sent Events (SSE) so clients receive new notifications instantly without polling.

---

# Stage 2

## Database Choice

Use PostgreSQL because:

* Strong consistency
* Efficient indexing
* Supports millions of rows
* Easy to query and optimize

## Schema

```sql
CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');

CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  student_id INT NOT NULL,
  notification_type notification_type NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

## Indexes

```sql
CREATE INDEX idx_student_read_created
ON notifications(student_id, is_read, created_at DESC);

CREATE INDEX idx_type_created
ON notifications(notification_type, created_at DESC);
```

## Scaling Challenges and Solutions

### Challenges

* Large table size
* Slow queries
* Heavy read traffic

### Solutions

* Composite indexes
* Table partitioning by month
* Redis caching
* Read replicas

---

# Stage 3

## Original Query

```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC;
```

## Is the Query Correct?

Yes, logically it is correct.

## Why Is It Slow?

Without a composite index, the database scans many rows and sorts them.

## Optimized Index

```sql
CREATE INDEX idx_student_read_created
ON notifications(student_id, is_read, created_at DESC);
```

## Computational Cost

With the composite index, performance improves from roughly O(N) to O(log N + K).

## Should We Add Indexes on Every Column?

No.

Reasons:

* Extra storage
* Slower inserts and updates
* Many indexes are unused

## Placement Notifications in Last 7 Days

```sql
SELECT DISTINCT student_id
FROM notifications
WHERE notification_type = 'Placement'
  AND created_at >= NOW() - INTERVAL '7 days';
```

---

# Stage 4

## Performance Improvements

### Redis Cache

Store unread notifications and unread counts.

### Pagination

Load 20 notifications at a time.

### Lazy Loading

Load only when user opens notification panel.

### Read Replicas

Send read queries to replicas.

### Table Partitioning

Split data by month.

## Tradeoffs

| Strategy      | Benefits           | Tradeoffs                     |
| ------------- | ------------------ | ----------------------------- |
| Redis Cache   | Very fast reads    | Cache invalidation complexity |
| Pagination    | Smaller queries    | More API calls                |
| Read Replicas | Better scalability | Replication lag               |
| Partitioning  | Faster queries     | More operational complexity   |

---

# Stage 5

## Problems in Original Pseudocode

* Sequential processing is slow
* Partial failures cause inconsistent state
* No retry mechanism
* No dead letter queue
* No idempotency

## What if Email Fails for 200 Students?

Those failed jobs are retried automatically. If retries are exhausted, they go to a Dead Letter Queue.

## Should DB Save and Email Send Happen Together?

No.

Save the notification first, then publish jobs to a queue for email and push delivery.

## Revised Pseudocode

```text
function notify_all(student_ids, message):
    notification_id = save_notification_record(message)

    for student_id in student_ids:
        enqueue('push_queue', {
            notification_id,
            student_id
        })

        enqueue('email_queue', {
            notification_id,
            student_id
        })

worker(queue_job):
    try:
        process(queue_job)
        mark_success(queue_job)
    except TemporaryError:
        retry(queue_job)
    except PermanentError:
        move_to_dead_letter_queue(queue_job)
```

---

# Stage 6

## Priority Inbox Logic

Priority is based on:

1. Notification Type Weight

   * Placement = 3
   * Result = 2
   * Event = 1
2. Recency

Notifications are sorted by:

* Type weight descending
* Timestamp descending

## Efficient Maintenance of Top 10

Use a min-heap of size 10.

Each new notification:

* Compute score
* If heap size < 10, insert
* Else replace smallest if score is higher

Time complexity per insertion: O(log 10), effectively constant time.
