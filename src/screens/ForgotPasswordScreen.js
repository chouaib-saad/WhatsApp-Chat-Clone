// Forgot Password Screen - Password reset flow
import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    KeyboardAvoidingView,
    Platform,
    TouchableOpacity,
} from 'react-native';
import {
    TextInput,
    Button,
    Text,
    useTheme,
    Snackbar,
} from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { spacing, borderRadius } from '../theme';

export function ForgotPasswordScreen({ navigation }) {
    const theme = useTheme();
    const { resetPassword } = useAuth();

    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleResetPassword = async () => {
        if (!email) {
            setError('Please enter your email address');
            return;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError('Please enter a valid email address');
            return;
        }

        try {
            setLoading(true);
            setError('');
            await resetPassword(email.trim());
            setSuccess(true);
        } catch (err) {
            setError(err.message || 'Failed to send reset email');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <View style={styles.container}>
                <LinearGradient
                    colors={['#075E54', '#128C7E']}
                    style={styles.successContainer}
                >
                    <View style={styles.successIconContainer}>
                        <MaterialCommunityIcons name="email-check" size={80} color="#FFFFFF" />
                    </View>
                    <Text style={styles.successTitle}>Email Sent!</Text>
                    <Text style={styles.successMessage}>
                        We've sent a password reset link to{'\n'}
                        <Text style={styles.emailText}>{email}</Text>
                    </Text>
                    <Text style={styles.successHint}>
                        Check your inbox and follow the instructions to reset your password.
                    </Text>
                    <Button
                        mode="contained"
                        onPress={() => navigation.navigate('Login')}
                        style={styles.backToLoginButton}
                        contentStyle={styles.buttonContent}
                        buttonColor="#FFFFFF"
                        textColor="#075E54"
                    >
                        Back to Sign In
                    </Button>
                </LinearGradient>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <LinearGradient
                colors={['#075E54', '#128C7E']}
                style={styles.headerGradient}
            >
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <View style={styles.headerContent}>
                    <View style={styles.iconContainer}>
                        <MaterialCommunityIcons name="lock-reset" size={50} color="#FFFFFF" />
                    </View>
                    <Text style={styles.headerTitle}>Forgot Password?</Text>
                    <Text style={styles.headerSubtitle}>
                        No worries! Enter your email and we'll send you a reset link.
                    </Text>
                </View>
            </LinearGradient>

            <View style={styles.formContainer}>
                {/* Email Input */}
                <TextInput
                    mode="outlined"
                    label="Email Address"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    style={styles.input}
                    disabled={loading}
                    left={<TextInput.Icon icon="email" />}
                    outlineColor={theme.colors.outline}
                    activeOutlineColor={theme.colors.primary}
                />

                {/* Reset Button */}
                <Button
                    mode="contained"
                    onPress={handleResetPassword}
                    loading={loading}
                    disabled={loading}
                    style={styles.resetButton}
                    contentStyle={styles.buttonContent}
                    labelStyle={styles.buttonLabel}
                >
                    {loading ? 'Sending...' : 'Send Reset Link'}
                </Button>

                {/* Back to Login */}
                <TouchableOpacity
                    style={styles.backToLoginContainer}
                    onPress={() => navigation.navigate('Login')}
                >
                    <MaterialCommunityIcons
                        name="arrow-left"
                        size={18}
                        color={theme.colors.primary}
                    />
                    <Text style={[styles.backToLoginText, { color: theme.colors.primary }]}>
                        Back to Sign In
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Error Snackbar */}
            <Snackbar
                visible={!!error}
                onDismiss={() => setError('')}
                duration={4000}
                style={{ backgroundColor: theme.colors.error }}
            >
                {error}
            </Snackbar>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    headerGradient: {
        paddingTop: 50,
        paddingBottom: 40,
        paddingHorizontal: spacing.lg,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    headerContent: {
        alignItems: 'center',
    },
    iconContainer: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
        borderWidth: 2,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: spacing.sm,
    },
    headerSubtitle: {
        fontSize: 15,
        color: 'rgba(255, 255, 255, 0.85)',
        textAlign: 'center',
        lineHeight: 22,
    },
    formContainer: {
        margin: spacing.lg,
        backgroundColor: '#FFFFFF',
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
    },
    input: {
        backgroundColor: '#FFFFFF',
        marginBottom: spacing.lg,
    },
    resetButton: {
        borderRadius: borderRadius.md,
        marginBottom: spacing.lg,
    },
    buttonContent: {
        paddingVertical: spacing.sm,
    },
    buttonLabel: {
        fontSize: 16,
        fontWeight: '600',
    },
    backToLoginContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    backToLoginText: {
        fontSize: 15,
        fontWeight: '600',
        marginLeft: spacing.xs,
    },
    // Success screen styles
    successContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
    },
    successIconContainer: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.xl,
        borderWidth: 3,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    successTitle: {
        fontSize: 28,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: spacing.md,
    },
    successMessage: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.9)',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: spacing.sm,
    },
    emailText: {
        fontWeight: '600',
    },
    successHint: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.7)',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: spacing.xl,
    },
    backToLoginButton: {
        borderRadius: borderRadius.md,
        marginTop: spacing.md,
    },
});

export default ForgotPasswordScreen;
