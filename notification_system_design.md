# Campus Notifications Microservice – System Design

## Stage 1: REST API Design

### 1. Get Notifications
**GET /api/notifications**

#### Headers
```http
Authorization: Bearer <token>
Content-Type: application/json
```

#### Query Parameters
- `page` (optional)
- `limit` (optional)
- `isRead` (optional)
- `notificationType` (optional)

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
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 350
  }
}
```

### 2. Mark Notification as Read
**PATCH /api/notifications/{id}/read**

### 3. Get Unread Count
**GET /api/notifications/unread-count**

### 4. Broadcast Notification
**POST /api/notifications/broadcast**

### Real-Time Notification Mechanism
Use WebSockets or Server-Sent Events (SSE) for instant updates.

---

## Stage 2: Database Design

### Database Choice
PostgreSQL

### Schema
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

### Indexes
```sql
CREATE INDEX idx_student_read_created
ON notifications(student_id, is_read, created_at DESC);

CREATE INDEX idx_type_created
ON notifications(notification_type, created_at DESC);
```

### Scaling Solutions
- Composite indexes
- Monthly partitioning
- Redis caching
- Read replicas

---

## Stage 3: Query Optimization

### Original Query
```sql
SELECT *
FROM notifications
WHERE studentID = 1042
  AND isRead = false
ORDER BY createdAt DESC;
```

### Optimized Index
```sql
CREATE INDEX idx_student_read_created
ON notifications(student_id, is_read, created_at DESC);
```

### Placement Notifications in Last 7 Days
```sql
SELECT DISTINCT student_id
FROM notifications
WHERE notification_type = 'Placement'
  AND created_at >= NOW() - INTERVAL '7 days';
```

---

## Stage 4: Performance Improvements

- Redis caching
- Pagination
- Lazy loading
- Read replicas
- Table partitioning

---

## Stage 5: Reliable Bulk Notifications

### Revised Pseudocode
```text
function notify_all(student_ids, message):
    notification_id = save_notification_record(message)

    for student_id in student_ids:
        enqueue('push_queue', { notification_id, student_id })
        enqueue('email_queue', { notification_id, student_id })

worker(job):
    try:
        process(job)
    except TemporaryError:
        retry(job)
    except PermanentError:
        move_to_dead_letter_queue(job)
```

### Recommended Technologies
- RabbitMQ or Kafka
- Worker processes
- Dead Letter Queue

---

## Stage 6: Priority Inbox

### Priority Weights
- Placement = 3
- Result = 2
- Event = 1

### Score Formula
```text
score = typeWeight × 1,000,000,000 + timestamp
```

### Algorithm
1. Fetch notifications
2. Compute score
3. Sort descending
4. Return top 10

### Efficient Maintenance
Use a min-heap of size 10.

---

## Conclusion

This design provides:
- Scalable REST APIs
- Optimized PostgreSQL queries
- Redis-based performance improvements
- Queue-based reliable delivery
- Efficient priority ranking
