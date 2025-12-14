// Firebase configuration and initialization
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { Platform } from 'react-native';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Firebase configuration - Using existing API keys from reference project
const firebaseConfig = {
    apiKey: "AIzaSyAYZ8F5VjkK4DDr2n6HSry-hcbuvtTw0Lw",
    authDomain: "profilwhatsapp-b863e.firebaseapp.com",
    databaseURL: "https://profilwhatsapp-b863e-default-rtdb.firebaseio.com",
    projectId: "profilwhatsapp-b863e",
    storageBucket: "profilwhatsapp-b863e.firebasestorage.app",
    messagingSenderId: "694149177802",
    appId: "1:694149177802:web:c91873d2d44c4172eeef33",
    measurementId: "G-PV57QF1VHE"
};

// Initialize Firebase only if not already initialized
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth with persistence for React Native (only once)
let auth;
if (Platform.OS === 'web') {
    auth = getAuth(app);
} else {
    try {
        auth = initializeAuth(app, {
            persistence: getReactNativePersistence(ReactNativeAsyncStorage)
        });
    } catch (error) {
        // If auth is already initialized, just get it
        if (error.code === 'auth/already-initialized') {
            auth = getAuth(app);
        } else {
            throw error;
        }
    }
}

export { auth };
export const database = getDatabase(app);

// Database path constants for consistent reference
export const DB_PATHS = {
    USERS: 'users',
    MESSAGES: 'messages',
    THREADS: 'threads',
    GROUPS: 'groups',
    TYPING: 'typing',
    PRESENCE: 'presence',
    BLOCKED_USERS: 'blockedUsers', // Nested under users/{userId}/blockedUsers/{blockedUserId}
};

export default app;
