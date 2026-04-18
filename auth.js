const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./db');

const SECRET = process.env.JWT_SECRET || 'campuspro_secret_key';

async function register(name, email, password, role = 'student') {
    const hashedPassword = await bcrypt.hash(password, 10); // Step 8: Encrypt passwords
    await db.execute({
        sql: 'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        args: [name, email, hashedPassword, role]
    });
}

async function login(email, password) {
    const res = await db.execute({
        sql: 'SELECT * FROM users WHERE email = ?',
        args: [email]
    });
    
    if (res.rows.length === 0) throw new Error('User not found');
    const user = res.rows[0];
    
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) throw new Error('Invalid credentials');
    
    const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, SECRET, { expiresIn: '24h' });
    return { token, user: { id: user.id, name: user.name, role: user.role } };
}

function verifyToken(req, res, next) {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).send('Access denied');
    try {
        const decoded = jwt.verify(token.split(' ')[1], SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        res.status(401).send('Invalid token');
    }
}

module.exports = { register, login, verifyToken };
