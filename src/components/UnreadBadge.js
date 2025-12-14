import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';

export const UnreadBadge = ({ count, size = 20 }) => {
    const theme = useTheme();

    if (!count || count <= 0) return null;

    return (
        <View style={[
            styles.container,
            {
                backgroundColor: theme.colors.secondary,
                minWidth: size,
                height: size,
                borderRadius: size / 2,
            }
        ]}>
            <Text style={[styles.text, { fontSize: size * 0.6 }]}>
                {count > 99 ? '99+' : count}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 4,
    },
    text: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        textAlign: 'center',
    },
});

export default UnreadBadge;
