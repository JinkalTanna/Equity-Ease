require('dotenv').config();

const fs = require('fs');
const { cert, getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require("firebase-admin/firestore");

const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
const firebaseEnvironment = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY,
};
let credential;

if (firebaseEnvironment.projectId && firebaseEnvironment.clientEmail && firebaseEnvironment.privateKey) {
  credential = cert({
    projectId: firebaseEnvironment.projectId,
    clientEmail: firebaseEnvironment.clientEmail,
    privateKey: firebaseEnvironment.privateKey.replace(/\\n/g, '\n'),
  });
} else if (serviceAccountPath) {
  if (!fs.existsSync(serviceAccountPath)) {
    throw new Error(`Firebase service-account file was not found: ${serviceAccountPath}`);
  }
  credential = cert(JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8')));
} else {
  const requiredVariables = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'];
  const missingVariables = requiredVariables.filter((name) => !process.env[name]);
  if (missingVariables.length > 0) {
    throw new Error(`Missing Firebase configuration: ${missingVariables.join(', ')}`);
  }
}

if (getApps().length === 0) {
  initializeApp({
    credential,
  });
}

const db = getFirestore();

module.exports = db;
