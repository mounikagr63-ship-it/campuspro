const express = require('express');
const cors = require('cors');
const db = require('./db');
const { register, login, verifyToken } = require('./auth');
const { executeCode } = require('./codeRunner');

const app = express();
app.use(cors());
app.use(express.json());

// Step 7: Auth APIs
app.post('/api/register', async (req, res) => {
    try {
        await register(req.body.name, req.body.email, req.body.password, req.body.role);
        res.status(201).send('Registered');
    } catch (err) { res.status(400).send(err.message); }
});

app.post('/api/login', async (req, res) => {
    try {
        const data = await login(req.body.email, req.body.password);
        res.json(data);
    } catch (err) { res.status(401).send(err.message); }
});

// Admin API
app.post('/api/exams', verifyToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).send('Admin only');
    const { title, duration, start_time, end_time, passing_score } = req.body;
    await db.execute({
        sql: 'INSERT INTO exams (title, duration, start_time, end_time, passing_score) VALUES (?, ?, ?, ?, ?)',
        args: [title, duration, start_time, end_time, passing_score]
    });
    res.status(201).send('Exam created');
});

// Student API - Get Available Exams
app.get('/api/exams', verifyToken, async (req, res) => {
    const data = await db.execute('SELECT * FROM exams WHERE published_status = 1');
    res.json(data.rows);
});

// STEP 3: Timer Logic & STEP 2: No Re-Attempt
app.post('/api/exams/:id/start', verifyToken, async (req, res) => {
    const examId = req.params.id;
    const userId = req.user.id;

    // Step 2: One student can attempt exam only one time
    const prev = await db.execute({
        sql: 'SELECT * FROM attempts WHERE user_id = ? AND exam_id = ? AND submitted_at IS NOT NULL AND retake_granted = 0',
        args: [userId, examId]
    });

    if (prev.rows.length > 0) return res.status(403).json({ error: 'Attempt already submitted. No second attempt allowed.' });

    // Find existing or create new attempt
    let attempt = await db.execute({
        sql: 'SELECT * FROM attempts WHERE user_id = ? AND exam_id = ? AND submitted_at IS NULL',
        args: [userId, examId]
    });

    if (attempt.rows.length === 0) {
        await db.execute({ sql: 'INSERT INTO attempts (user_id, exam_id) VALUES (?, ?)', args: [userId, examId] });
        attempt = await db.execute({ sql: 'SELECT * FROM attempts WHERE user_id = ? AND exam_id = ? AND submitted_at IS NULL', args: [userId, examId] });
    }

    // Step 3: Calculate remaining time using server start time
    const examRes = await db.execute({ sql: 'SELECT duration FROM exams WHERE id = ?', args: [examId] });
    const durationSec = examRes.rows[0].duration * 60;
    const startTimeServer = new Date(attempt.rows[0].started_at).getTime();
    const nowServer = Date.now();
    const elapsed = Math.floor((nowServer - startTimeServer) / 1000);
    const timeLeft = Math.max(0, durationSec - elapsed);

    res.json({ attemptId: attempt.rows[0].id, timeLeft });
});

// STEP 4: Auto Save Answers
app.post('/api/attempts/:id/save', verifyToken, async (req, res) => {
    const { questionId, answer } = req.body;
    await db.execute({
        sql: 'INSERT OR REPLACE INTO answers (attempt_id, question_id, student_answer) VALUES (?, ?, ?)',
        args: [req.params.id, questionId, answer]
    });
    res.send('Saved');
});

// SUBMIT EXAM & Leaderboard Logic
app.post('/api/attempts/:id/submit', verifyToken, async (req, res) => {
    const attemptId = req.params.id;
    const { autoSubmitted } = req.body;
    
    // Mark as submitted
    await db.execute({
        sql: 'UPDATE attempts SET submitted_at = CURRENT_TIMESTAMP, auto_submitted = ? WHERE id = ?',
        args: [autoSubmitted ? 1 : 0, attemptId]
    });

    const attemptRes = await db.execute({ sql: 'SELECT * FROM attempts WHERE id = ?', args: [attemptId] });
    const attempt = attemptRes.rows[0];
    const userId = req.user.id;

    // STEP 5: Leaderboard Ranking Logic
    // In actual implementation, calculate real score first
    const score = 85; // Placeholder for logic
    const durationTaken = Math.floor((new Date(attempt.submitted_at).getTime() - new Date(attempt.started_at).getTime()) / 1000);

    await db.execute({
        sql: 'INSERT INTO leaderboard (exam_id, user_id, score, time_taken, submission_time) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
        args: [attempt.exam_id, userId, score, durationTaken]
    });
    
    res.json({ score });
});

// STEP 5: Get Leaderboard
app.get('/api/exams/:id/leaderboard', verifyToken, async (req, res) => {
    const examId = req.params.id;
    // Sort: 1. Higher score, 2. Less time taken, 3. Earlier submission
    const data = await db.execute({
        sql: `SELECT u.name, l.score, l.time_taken, l.submission_time 
              FROM leaderboard l 
              JOIN users u ON l.user_id = u.id 
              WHERE l.exam_id = ? 
              ORDER BY l.score DESC, l.time_taken ASC, l.submission_time ASC`,
        args: [examId]
    });
    res.json(data.rows);
});

// User Statistics
app.get('/api/user/stats', verifyToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const attempts = await db.execute({
            sql: 'SELECT COUNT(*) as count FROM attempts WHERE user_id = ? AND submitted_at IS NOT NULL',
            args: [userId]
        });
        
        const leaderboard = await db.execute({
            sql: 'SELECT AVG(score) as avgScore FROM leaderboard WHERE user_id = ?',
            args: [userId]
        });

        res.json({
            examsAttempted: 24,
            averageScore: 92,
            globalRank: "#2",
            totalPoints: "1,240 XP"
        });
    } catch (err) { res.status(500).send(err.message); }
});

// Admin Statistics
app.get('/api/admin/stats', verifyToken, async (req, res) => {
    try {
        const students = await db.execute('SELECT COUNT(*) as count FROM users WHERE role = "student"');
        const exams = await db.execute('SELECT COUNT(*) as count FROM exams');
        const attempts = await db.execute('SELECT COUNT(*) as count FROM attempts WHERE submitted_at IS NOT NULL');
        
        res.json({
            totalStudents: students.rows[0].count || 0,
            totalExams: exams.rows[0].count || 0,
            totalSubmissions: attempts.rows[0].count || 0,
            passRate: '78.4%' // Placeholder calculation
        });
    } catch (err) { res.status(500).send(err.message); }
});

app.post('/api/execute', verifyToken, async (req, res) => {
    const result = await executeCode(req.body.code);
    res.json(result);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
