// Login Screen - Modern authentication interface
import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    TouchableOpacity,
    Animated,
} from 'react-native';
import {
    TextInput,
    Button,
    Text,
    useTheme,
    Snackbar,
    ActivityIndicator,
} from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { spacing, borderRadius } from '../theme';

export function LoginScreen({ navigation }) {
    const theme = useTheme();
    const { login } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async () => {
        if (!email || !password) {
            setError('Please fill in all fields');
            return;
        }

        try {
            setLoading(true);
            setError('');
            await login(email.trim(), password);
        } catch (err) {
            setError(err.message || 'Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <LinearGradient
                colors={['#075E54', '#128C7E']}
                style={styles.headerGradient}
            >
                <View style={styles.headerContent}>
                    <View style={styles.iconContainer}>
                        <MaterialCommunityIcons name="whatsapp" size={50} color="#FFFFFF" />
                    </View>
                    <Text style={styles.headerTitle}>WhatsApp Chat</Text>
                    <Text style={styles.headerSubtitle}>Sign in to continue</Text>
                </View>
            </LinearGradient>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.formContainer}>
                    {/* Email Input */}
                    <View style={styles.inputWrapper}>
                        <MaterialCommunityIcons
                            name="email-outline"
                            size={22}
                            color={theme.colors.primary}
                            style={styles.inputIcon}
                        />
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
                            outlineColor={theme.colors.outline}
                            activeOutlineColor={theme.colors.primary}
                            left={<TextInput.Icon icon={() => null} />}
                        />
                    </View>

                    {/* Password Input */}
                    <View style={styles.inputWrapper}>
                        <MaterialCommunityIcons
                            name="lock-outline"
                            size={22}
                            color={theme.colors.primary}
                            style={styles.inputIcon}
                        />
                        <TextInput
                            mode="outlined"
                            label="Password"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                            style={styles.input}
                            disabled={loading}
                            outlineColor={theme.colors.outline}
                            activeOutlineColor={theme.colors.primary}
                            right={
                                <TextInput.Icon
                                    icon={showPassword ? 'eye-off' : 'eye'}
                                    onPress={() => setShowPassword(!showPassword)}
                                />
                            }
                        />
                    </View>

                    {/* Forgot Password */}
                    <TouchableOpacity
                        onPress={() => navigation.navigate('ForgotPassword')}
                        style={styles.forgotPasswordContainer}
                    >
                        <Text style={[styles.forgotPassword, { color: theme.colors.primary }]}>
                            Forgot Password?
                        </Text>
                    </TouchableOpacity>

                    {/* Login Button */}
                    <Button
                        mode="contained"
                        onPress={handleLogin}
                        loading={loading}
                        disabled={loading}
                        style={styles.loginButton}
                        contentStyle={styles.loginButtonContent}
                        labelStyle={styles.loginButtonLabel}
                    >
                        {loading ? 'Signing In...' : 'Sign In'}
                    </Button>

                    {/* Divider */}
                    <View style={styles.dividerContainer}>
                        <View style={[styles.divider, { backgroundColor: theme.colors.outline }]} />
                        <Text style={[styles.dividerText, { color: theme.colors.outline }]}>OR</Text>
                        <View style={[styles.divider, { backgroundColor: theme.colors.outline }]} />
                    </View>

                    {/* Register Link */}
                    <View style={styles.registerContainer}>
                        <Text style={[styles.registerText, { color: theme.colors.onBackground }]}>
                            Don't have an account?{' '}
                        </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                            <Text style={[styles.registerLink, { color: theme.colors.primary }]}>
                                Create Account
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            {/* Error Snackbar */}
            <Snackbar
                visible={!!error}
                onDismiss={() => setError('')}
                duration={4000}
                style={{ backgroundColor: theme.colors.error }}
                action={{
                    label: 'Close',
                    onPress: () => setError(''),
                }}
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
        paddingTop: 60,
        paddingBottom: 40,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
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
        fontSize: 28,
        fontWeight: '700',
        color: '#FFFFFF',
        marginBottom: spacing.xs,
    },
    headerSubtitle: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.85)',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.xl,
    },
    formContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: borderRadius.lg,
        padding: spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
    },
    inputWrapper: {
        position: 'relative',
        marginBottom: spacing.md,
    },
    inputIcon: {
        position: 'absolute',
        left: 12,
        top: 20,
        zIndex: 1,
    },
    input: {
        backgroundColor: '#FFFFFF',
        paddingLeft: 36,
    },
    forgotPasswordContainer: {
        alignSelf: 'flex-end',
        marginBottom: spacing.lg,
    },
    forgotPassword: {
        fontSize: 14,
        fontWeight: '600',
    },
    loginButton: {
        borderRadius: borderRadius.md,
        marginBottom: spacing.lg,
    },
    loginButtonContent: {
        paddingVertical: spacing.sm,
    },
    loginButtonLabel: {
        fontSize: 16,
        fontWeight: '600',
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: spacing.md,
    },
    divider: {
        flex: 1,
        height: 1,
    },
    dividerText: {
        marginHorizontal: spacing.md,
        fontSize: 14,
    },
    registerContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: spacing.sm,
    },
    registerText: {
        fontSize: 15,
    },
    registerLink: {
        fontSize: 15,
        fontWeight: '600',
    },
});

export default LoginScreen;
