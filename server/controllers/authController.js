const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        // Check if user exists
        const userRef = db.collection('users');
        const snapshot = await userRef.where('email', '==', email).get();

        if (!snapshot.empty) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Create user
        const newUser = {
            fullName,
            email,
            passwordHash,
            createdAt: new Date().toISOString(),
            settings: {
                currency: 'USD',
                theme: 'light'
            }
        };

        const docRef = await userRef.add(newUser);

        res.status(201).json({
            _id: docRef.id,
            fullName: newUser.fullName,
            email: newUser.email,
            token: generateToken(docRef.id),
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        const userRef = db.collection('users');
        const snapshot = await userRef.where('email', '==', email).get();

        if (snapshot.empty) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        let userOnly;
        let userId;

        snapshot.forEach(doc => {
            userOnly = doc.data();
            userId = doc.id;
        });

        if (userOnly && (await bcrypt.compare(password, userOnly.passwordHash))) {
            res.json({
                _id: userId,
                fullName: userOnly.fullName,
                email: userOnly.email,
                token: generateToken(userId),
            });
        } else {
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    registerUser,
    loginUser,
};
