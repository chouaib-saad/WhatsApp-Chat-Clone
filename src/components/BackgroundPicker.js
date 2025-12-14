// Background Picker with Colors, Wallpapers, and Custom tabs
import React, { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal, Dimensions, Image, ScrollView, Platform } from 'react-native';
import { Text, useTheme, IconButton, ActivityIndicator } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { chatBackgrounds, defaultWallpapers } from '../theme/backgrounds';
import { spacing, borderRadius } from '../theme';

const { width } = Dimensions.get('window');
const ITEM_SIZE = (width - 64) / 3;

export function BackgroundPicker({ visible, onDismiss, onSelect, selectedBackground, customWallpaper }) {
    const theme = useTheme();
    const [activeTab, setActiveTab] = useState('colors');
    const [loading, setLoading] = useState(false);

    const handlePickImage = async () => {
        if (Platform.OS === 'web') {
            // Web file picker
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        onSelect('custom', event.target.result);
                    };
                    reader.readAsDataURL(file);
                }
            };
            input.click();
            return;
        }

        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            alert('Permission to access gallery is required!');
            return;
        }

        setLoading(true);
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.8,
            });
            if (!result.canceled && result.assets[0]) {
                onSelect('custom', result.assets[0].uri);
            }
        } catch (error) {
            console.error('Error picking image:', error);
        } finally {
            setLoading(false);
        }
    };

    const TabButton = ({ id, icon, label }) => (
        <TouchableOpacity
            style={[styles.tabBtn, activeTab === id && { borderBottomColor: '#25D366', borderBottomWidth: 2 }]}
            onPress={() => setActiveTab(id)}
        >
            <MaterialCommunityIcons name={icon} size={20} color={activeTab === id ? '#25D366' : theme.colors.outline} />
            <Text style={[styles.tabLabel, { color: activeTab === id ? '#25D366' : theme.colors.outline }]}>{label}</Text>
        </TouchableOpacity>
    );

    const renderColorItem = ({ item }) => (
        <TouchableOpacity style={styles.item} onPress={() => onSelect(item.id)} activeOpacity={0.7}>
            {item.type === 'gradient' ? (
                <LinearGradient colors={theme.dark ? item.darkColors : item.colors} style={styles.preview} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
            ) : (
                <View style={[styles.preview, { backgroundColor: theme.dark ? item.darkValue : item.value }]} />
            )}
            {item.id === selectedBackground && (
                <View style={styles.check}><MaterialCommunityIcons name="check" size={14} color="#FFF" /></View>
            )}
            <Text style={[styles.itemName, { color: theme.colors.onSurface }]} numberOfLines={1}>{item.name}</Text>
        </TouchableOpacity>
    );

    const renderWallpaperItem = ({ item }) => (
        <TouchableOpacity style={styles.item} onPress={() => onSelect(item.id)} activeOpacity={0.7}>
            <Image source={{ uri: item.uri }} style={styles.preview} resizeMode="cover" />
            {item.id === selectedBackground && (
                <View style={styles.check}><MaterialCommunityIcons name="check" size={14} color="#FFF" /></View>
            )}
            <Text style={[styles.itemName, { color: theme.colors.onSurface }]} numberOfLines={1}>{item.name}</Text>
        </TouchableOpacity>
    );

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
            <View style={styles.overlay}>
                <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onDismiss} />
                <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={[styles.title, { color: theme.colors.onSurface }]}>Chat Background</Text>
                        <IconButton icon="close" size={24} iconColor={theme.colors.onSurface} onPress={onDismiss} />
                    </View>

                    {/* Tabs */}
                    <View style={[styles.tabs, { borderBottomColor: theme.colors.outlineVariant }]}>
                        <TabButton id="colors" icon="palette" label="Colors" />
                        <TabButton id="wallpapers" icon="image" label="Wallpapers" />
                        <TabButton id="custom" icon="folder-image" label="Custom" />
                    </View>

                    {/* Content */}
                    <View style={{ flex: 1 }}>
                        {activeTab === 'colors' && (
                            <FlatList data={chatBackgrounds} keyExtractor={i => i.id} renderItem={renderColorItem} numColumns={3} contentContainerStyle={styles.grid} />
                        )}
                        {activeTab === 'wallpapers' && (
                            <FlatList data={defaultWallpapers} keyExtractor={i => i.id} renderItem={renderWallpaperItem} numColumns={3} contentContainerStyle={styles.grid} />
                        )}
                        {activeTab === 'custom' && (
                            <ScrollView contentContainerStyle={styles.customContent}>
                                {customWallpaper && (
                                    <TouchableOpacity
                                        style={[styles.currentWp, selectedBackground === 'custom' && { borderColor: '#25D366', borderWidth: 3 }]}
                                        onPress={() => onSelect('custom', customWallpaper)}
                                    >
                                        <Image source={{ uri: customWallpaper }} style={styles.currentWpImg} resizeMode="cover" />
                                        <Text style={[styles.currentLabel, { color: theme.colors.outline }]}>Current Custom</Text>
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity style={styles.pickBtn} onPress={handlePickImage} disabled={loading}>
                                    {loading ? (
                                        <ActivityIndicator color="#25D366" />
                                    ) : (
                                        <>
                                            <View style={styles.pickIcon}>
                                                <MaterialCommunityIcons name="image-plus" size={36} color="#2E7D32" />
                                            </View>
                                            <Text style={styles.pickTitle}>Choose from Gallery</Text>
                                            <Text style={styles.pickSub}>Select any image from your device</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </ScrollView>
                        )}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '75%', minHeight: 350 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
    title: { fontSize: 20, fontWeight: '700' },
    tabs: { flexDirection: 'row', borderBottomWidth: 1, marginHorizontal: 16 },
    tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, gap: 6 },
    tabLabel: { fontSize: 12, fontWeight: '600' },
    grid: { padding: 16 },
    item: { width: ITEM_SIZE, marginRight: 8, marginBottom: 16, alignItems: 'center' },
    preview: { width: ITEM_SIZE - 8, height: ITEM_SIZE - 8, borderRadius: 12, backgroundColor: '#ddd' },
    check: { position: 'absolute', top: 4, right: 8, width: 22, height: 22, borderRadius: 11, backgroundColor: '#25D366', justifyContent: 'center', alignItems: 'center' },
    itemName: { fontSize: 11, marginTop: 4, textAlign: 'center' },
    customContent: { padding: 16, alignItems: 'center' },
    currentWp: { width: '100%', height: 160, borderRadius: 12, overflow: 'hidden', marginBottom: 16 },
    currentWpImg: { width: '100%', height: '100%' },
    currentLabel: { position: 'absolute', bottom: 8, left: 8, fontSize: 12, backgroundColor: 'rgba(0,0,0,0.5)', color: '#fff', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
    pickBtn: { width: '100%', backgroundColor: '#E8F5E9', padding: 24, borderRadius: 16, alignItems: 'center' },
    pickIcon: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(46,125,50,0.15)', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    pickTitle: { fontSize: 16, fontWeight: '600', color: '#1B5E20' },
    pickSub: { fontSize: 13, color: '#388E3C', marginTop: 4 },
});

export default BackgroundPicker;
