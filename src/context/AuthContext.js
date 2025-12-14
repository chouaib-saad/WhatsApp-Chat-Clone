// Authentication Context - Manages user auth state and Firebase operations
import React, { createContext, useState, useEffect, useContext } from 'react';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    sendEmailVerification,
    sendPasswordResetEmail,
    deleteUser,
    reauthenticateWithCredential,
    EmailAuthProvider,
} from 'firebase/auth';
import { ref, set, get, onValue, remove, onDisconnect } from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, database, DB_PATHS } from '../services/firebase';

// Create the context
const AuthContext = createContext(undefined);

// Action code settings for email links
const actionCodeSettings = {
    // URL to redirect to after email verification (can be your app's deep link)
    url: 'https://profilwhatsapp-b863e.firebaseapp.com',
    handleCodeInApp: false,
};

/**
 * Authentication Provider Component
 * Wraps the app and provides auth state and functions
 */
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [firebaseUser, setFirebaseUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [emailVerified, setEmailVerified] = useState(false);

    useEffect(() => {
        // Listen to auth state changes
        const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
            setFirebaseUser(fbUser);
            setEmailVerified(fbUser?.emailVerified || false);

            if (fbUser) {
                // Fetch user data from Realtime Database
                const userRef = ref(database, `${DB_PATHS.USERS}/${fbUser.uid}`);

                const unsubscribeUser = onValue(userRef, (snapshot) => {
                    if (snapshot.exists()) {
                        const userData = snapshot.val();
                        setUser(userData);
                    }
                    setLoading(false);
                });

                // Set presence to online
                const presenceRef = ref(database, `${DB_PATHS.PRESENCE}/${fbUser.uid}`);
                await set(presenceRef, {
                    status: 'online',
                    lastSeen: Date.now(),
                });

                // Set offline on disconnect
                onDisconnect(presenceRef).set({
                    status: 'offline',
                    lastSeen: Date.now(),
                });

                return () => unsubscribeUser();
            } else {
                setUser(null);
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    /**
     * Register new user with email verification
     */
    const register = async (email, password, userData) => {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const { uid } = userCredential.user;

            // Send email verification with action code settings
            await sendEmailVerification(userCredential.user, actionCodeSettings);

            // Create user profile in Realtime Database
            const newUser = {
                id: uid,
                email,
                name: userData.name || '',
                pseudo: userData.pseudo || '',
                phone: userData.phone || '',
                avatarUrl: userData.avatarUrl || '',
                status: 'Hey there! I am using WhatsApp Chat',
                lastSeen: Date.now(),
                presence: 'online',
                createdAt: Date.now(),
            };

            await set(ref(database, `${DB_PATHS.USERS}/${uid}`), newUser);

            return { success: true, message: 'Verification email sent! Please check your inbox (and spam folder).' };
        } catch (error) {
            console.error('Registration error:', error);
            throw error;
        }
    };

    /**
     * Login with email verification check
     */
    const login = async (email, password) => {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);

            // Check email verification
            if (!userCredential.user.emailVerified) {
                // Resend verification email with action code settings
                await sendEmailVerification(userCredential.user, actionCodeSettings);
                // Sign out the unverified user
                await signOut(auth);
                throw new Error('Please verify your email first. A new verification email has been sent. Check your spam folder too!');
            }

            // Update emailVerified state immediately after successful login
            setEmailVerified(true);
            setFirebaseUser(userCredential.user);

            // Update presence
            const presenceRef = ref(database, `${DB_PATHS.PRESENCE}/${userCredential.user.uid}`);
            await set(presenceRef, {
                status: 'online',
                lastSeen: Date.now(),
            });

            // Fetch user data immediately
            const userRef = ref(database, `${DB_PATHS.USERS}/${userCredential.user.uid}`);
            const snapshot = await get(userRef);
            if (snapshot.exists()) {
                setUser(snapshot.val());
            }

            return { success: true };
        } catch (error) {
            console.error('Login error:', error);
            
            // Provide user-friendly error messages
            let errorMessage = 'Login failed. Please try again.';
            
            if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
                errorMessage = 'Invalid email or password. Please check your credentials and try again.';
            } else if (error.code === 'auth/user-not-found') {
                errorMessage = 'No account found with this email. Please register first.';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'Please enter a valid email address.';
            } else if (error.code === 'auth/user-disabled') {
                errorMessage = 'This account has been disabled. Please contact support.';
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = 'Too many failed attempts. Please try again later or reset your password.';
            } else if (error.code === 'auth/network-request-failed') {
                errorMessage = 'Network error. Please check your internet connection.';
            } else if (error.message) {
                // Use custom error messages (like email verification)
                errorMessage = error.message;
            }
            
            throw new Error(errorMessage);
        }
    };

    /**
     * Logout user
     */
    const logout = async () => {
        try {
            if (firebaseUser) {
                // Set presence to offline
                const presenceRef = ref(database, `${DB_PATHS.PRESENCE}/${firebaseUser.uid}`);
                await set(presenceRef, {
                    status: 'offline',
                    lastSeen: Date.now(),
                });
            }

            await signOut(auth);
            await AsyncStorage.clear();
        } catch (error) {
            console.error('Logout error:', error);
            throw error;
        }
    };

    /**
     * Send password reset email
     */
    const resetPassword = async (email) => {
        try {
            await sendPasswordResetEmail(auth, email, actionCodeSettings);
            return { success: true, message: 'Password reset email sent! Check your inbox and spam folder.' };
        } catch (error) {
            console.error('Password reset error:', error);
            throw error;
        }
    };

    /**
     * Delete user account and all data
     * Requires password for re-authentication
     */
    const deleteAccount = async (password) => {
        try {
            if (!firebaseUser) {
                throw new Error('No user logged in');
            }

            // Re-authenticate user before deletion (required by Firebase)
            const credential = EmailAuthProvider.credential(firebaseUser.email, password);
            await reauthenticateWithCredential(firebaseUser, credential);

            const uid = firebaseUser.uid;

            // Delete user data from database
            await remove(ref(database, `${DB_PATHS.USERS}/${uid}`));
            await remove(ref(database, `${DB_PATHS.PRESENCE}/${uid}`));

            // Delete Firebase Auth user
            await deleteUser(firebaseUser);

            // Clear local storage
            await AsyncStorage.clear();

            return { success: true };
        } catch (error) {
            console.error('Delete account error:', error);
            throw error;
        }
    };

    /**
     * Update user profile
     */
    const updateUserProfile = async (userId, updates) => {
        try {
            const userRef = ref(database, `${DB_PATHS.USERS}/${userId}`);
            const snapshot = await get(userRef);

            if (snapshot.exists()) {
                const currentData = snapshot.val();
                await set(userRef, {
                    ...currentData,
                    ...updates,
                    updatedAt: Date.now(),
                });
            }
        } catch (error) {
            console.error('Update profile error:', error);
            throw error;
        }
    };

    /**
     * Resend verification email
     */
    const resendVerificationEmail = async () => {
        try {
            if (firebaseUser && !firebaseUser.emailVerified) {
                await sendEmailVerification(firebaseUser, actionCodeSettings);
                return { success: true, message: 'Verification email sent! Check your spam folder too.' };
            }
            throw new Error('No unverified user found');
        } catch (error) {
            console.error('Resend verification error:', error);
            throw error;
        }
    };

    /**
     * Refresh user state (check verification status)
     */
    const refreshUser = async () => {
        if (firebaseUser) {
            await firebaseUser.reload();
            setEmailVerified(firebaseUser.emailVerified);
        }
    };

    const value = {
        user,
        firebaseUser,
        loading,
        emailVerified,
        register,
        login,
        logout,
        resetPassword,
        deleteAccount,
        updateUserProfile,
        resendVerificationEmail,
        refreshUser,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Custom hook to use auth context
 */
export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

export default AuthContext;
