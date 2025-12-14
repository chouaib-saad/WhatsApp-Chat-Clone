# WhatsApp Chat Clone - Technical Documentation

## 📱 Project Overview

A full-featured WhatsApp clone built with **React Native (Expo)**, **Firebase Realtime Database**, **Firebase Authentication**, and **Supabase Storage**. Supports real-time messaging, typing indicators, reactions, file sharing, and phone verification.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React Native (Expo)                     │
├─────────────────────────────────────────────────────────────┤
│  Screens │ Components │ Context │ Navigation │ Theme       │
├─────────────────────────────────────────────────────────────┤
│                    Firebase Realtime DB                     │
│  (Users, Messages, Threads, Typing, Presence, Blocked)      │
├─────────────────────────────────────────────────────────────┤
│                      Supabase Storage                       │
│  (Images, Voice Messages, Files, Avatars)                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔐 Authentication (Firebase)

### Registration Flow
User registers → Email verification sent → User data stored in Firebase DB.

```javascript
// AuthContext.js - Registration
const register = async (email, password, userData) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const { uid } = userCredential.user;
    
    // Send verification email
    await sendEmailVerification(userCredential.user);
    
    // Store user in Realtime Database
    const newUser = {
        id: uid,
        email,
        name: userData.name,
        phone: userData.phone,
        status: 'Hey there!',
        createdAt: Date.now(),
    };
    await set(ref(database, `users/${uid}`), newUser);
};
```

### Login Flow
Checks email verification before allowing access:

```javascript
const login = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    if (!userCredential.user.emailVerified) {
        await sendEmailVerification(userCredential.user);
        await signOut(auth);
        throw new Error('Please verify your email first.');
    }
    // Update presence to "online"
    await set(ref(database, `presence/${uid}`), { status: 'online', lastSeen: Date.now() });
};
```

### Password Reset
```javascript
const resetPassword = async (email) => {
    await sendPasswordResetEmail(auth, email);
};
```

---

## 💾 Database Structure (Firebase Realtime DB)

```
firebase-db/
├── users/
│   └── {userId}/
│       ├── id, email, name, phone, avatarUrl, status
│       ├── phoneVerified: boolean
│       └── blockedUsers/
│           └── {blockedUserId}: true
│
├── threads/
│   └── {threadId}/
│       ├── participants: [userId1, userId2]
│       ├── lastMessage: { content, timestamp, senderId }
│       ├── background: "gradient_blue" | "wallpaper_1" | "custom"
│       └── customWallpaper: "uri..."
│
├── messages/
│   └── {threadId}/
│       └── {messageId}/
│           ├── id, threadId, senderId, content, type, timestamp
│           ├── reactions/
│           │   └── {emoji}: [userId1, userId2]
│           └── edited: boolean
│
├── typing/
│   └── {threadId}/
│       └── {userId}/
│           ├── isTyping: true
│           └── timestamp
│
└── presence/
    └── {userId}/
        ├── status: "online" | "offline"
        └── lastSeen: timestamp
```

---

## 📦 File Storage (Supabase)

### Buckets
| Bucket | Purpose |
|--------|---------|
| `profileImages` | User avatars |
| `descussions_pictures` | Chat images |
| `voice_messages` | Audio recordings |
| `chat_files` | PDFs, documents |

### Upload Logic
**Mobile**: Uses base64 encoding → ArrayBuffer → Supabase upload  
**Web**: Uses fetch → Blob → Supabase upload

```javascript
// supabase.js - Image Upload
export async function uploadImage(uriOrBase64, bucket, fileName, onProgress, isBase64) {
    let uploadData;
    
    if (isBase64) {
        // Mobile: Convert base64 to ArrayBuffer
        uploadData = decode(uriOrBase64);
    } else {
        // Web: Fetch as blob
        const response = await fetch(uriOrBase64);
        uploadData = await response.blob();
    }
    
    // Upload to Supabase
    await supabase.storage.from(bucket).upload(fileName, uploadData, {
        contentType: 'image/jpeg',
        upsert: true,
    });
    
    // Get public URL
    const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return { url: data.publicUrl };
}
```

---

## 💬 Messaging System

### Sending Messages
Creates message in `/messages/{threadId}/` and updates `/threads/{threadId}/lastMessage`.

```javascript
// ChatThreadScreen.js
const sendMessage = async (content, type = 'text', metadata = {}) => {
    const messagesRef = ref(database, `messages/${threadId}`);
    const newMessageRef = push(messagesRef);
    
    const message = {
        id: newMessageRef.key,
        threadId,
        senderId: user.id,
        type,           // 'text', 'image', 'voice', 'file'
        content,        // Text or URL
        timestamp: Date.now(),
        status: 'sent',
        ...metadata,    // duration, fileName, etc.
    };
    
    await set(newMessageRef, message);
    
    // Update thread's lastMessage
    await update(ref(database, `threads/${threadId}`), {
        lastMessage: message,
    });
};
```

### Real-time Message Listening
```javascript
useEffect(() => {
    const messagesRef = ref(database, `messages/${threadId}`);
    const unsubscribe = onValue(messagesRef, (snapshot) => {
        const data = snapshot.val();
        const messageList = data ? Object.values(data).sort((a, b) => a.timestamp - b.timestamp) : [];
        setMessages(messageList);
    });
    return () => unsubscribe();
}, [threadId]);
```

---

## ⌨️ Typing Indicator

### How It Works
1. User starts typing → Write to `/typing/{threadId}/{userId}`
2. Other user listens to `/typing/{threadId}` → Shows "typing..."
3. User stops typing → Remove from `/typing/{threadId}/{userId}`

```javascript
// Start typing
const handleTypingStart = async () => {
    await set(ref(database, `typing/${threadId}/${user.id}`), {
        isTyping: true,
        timestamp: Date.now(),
        userName: user.name,
    });
};

// Stop typing
const handleTypingEnd = async () => {
    await remove(ref(database, `typing/${threadId}/${user.id}`));
};

// Listen for contact typing
useEffect(() => {
    const typingRef = ref(database, `typing/${threadId}`);
    onValue(typingRef, (snapshot) => {
        const typingData = snapshot.val();
        // Check if any other user is typing
        const contactTyping = typingData && Object.keys(typingData).some(id => id !== user.id);
        setIsContactTyping(contactTyping);
    });
}, []);
```

---

## 😀 Message Reactions

### Database Structure
```
messages/{threadId}/{messageId}/reactions/
├── "❤️": [userId1, userId2]
├── "😂": [userId3]
└── "👍": [userId1]
```

### Adding/Removing Reactions
Toggle logic: if user already reacted, remove; otherwise add.

```javascript
const handleReactionSelect = async (emoji) => {
    const messageRef = ref(database, `messages/${threadId}/${selectedMessage.id}/reactions/${emoji}`);
    const currentReactions = selectedMessage.reactions?.[emoji] || [];
    
    if (currentReactions.includes(user.id)) {
        // Remove reaction
        const newReactions = currentReactions.filter(id => id !== user.id);
        if (newReactions.length === 0) {
            await remove(messageRef);
        } else {
            await set(messageRef, newReactions);
        }
    } else {
        // Add reaction
        await set(messageRef, [...currentReactions, user.id]);
    }
};
```

---

## 🚫 Block Feature

### Database Structure
```
users/{userId}/blockedUsers/{blockedUserId}: true
```

### Block Logic
```javascript
const blockContact = async () => {
    await set(
        ref(database, `users/${user.id}/blockedUsers/${contact.id}`),
        true
    );
};

const unblockContact = async () => {
    await remove(
        ref(database, `users/${user.id}/blockedUsers/${contact.id}`)
    );
};
```

### Checking Block Status
```javascript
// In useEffect - Check if current user blocked the contact
const blockedRef = ref(database, `users/${user.id}/blockedUsers/${contact.id}`);
onValue(blockedRef, (snapshot) => {
    setHasBlockedContact(snapshot.exists());
});

// Check if contact blocked current user
const blockedByRef = ref(database, `users/${contact.id}/blockedUsers/${user.id}`);
onValue(blockedByRef, (snapshot) => {
    setIsBlockedByContact(snapshot.exists());
});
```

When blocked: Message composer is hidden, blocked banner is shown.

---

## 🎨 Chat Background/Theme

### Storage
```
threads/{threadId}/
├── background: "gradient_blue" | "wallpaper_1" | "custom"
└── customWallpaper: "https://..." (if custom)
```

### Changing Background
```javascript
const handleBackgroundChange = async (backgroundId, customUri = null) => {
    const updateData = { background: backgroundId };
    
    if (backgroundId === 'custom' && customUri) {
        updateData.customWallpaper = customUri;
    }
    
    await update(ref(database, `threads/${threadId}`), updateData);
};
```

### Rendering Background
```javascript
const backgroundStyle = getBackgroundStyle(background, theme.dark, customWallpaper);

const ChatBackground = backgroundStyle.type === 'gradient' 
    ? <LinearGradient colors={backgroundStyle.colors} />
    : backgroundStyle.type === 'wallpaper'
    ? <Image source={{ uri: backgroundStyle.uri }} />
    : <View style={{ backgroundColor: backgroundStyle.backgroundColor }} />;
```

---

## 📱 Phone Verification (SMS OTP)

### Flow
1. User taps "Verify" button in Profile
2. Navigate to PhoneVerificationScreen
3. User enters 6-digit OTP code
4. Code verified → Update `phoneVerified: true` in database

### Database Update
```javascript
// PhoneVerificationScreen.js
const verifyCode = async (fullCode) => {
    // In production: verify with Firebase Phone Auth
    await update(ref(database, `users/${user.id}`), {
        phoneVerified: true,
        phoneVerifiedAt: Date.now(),
    });
};
```

### Verified Badge Display
```javascript
// ProfileScreen.js
{user?.phoneVerified && (
    <MaterialCommunityIcons name="check-decagram" size={22} color="#25D366" />
)}
```

---

## 🖼️ Image/File Sharing in Chat

### Send Image Flow
1. User picks image via ImagePicker
2. Upload to Supabase `descussions_pictures` bucket
3. Get public URL
4. Send message with `type: 'image'` and URL as content

```javascript
// Composer.js
const handleImageSend = async (imageUri, base64) => {
    const fileName = `${threadId}_${Date.now()}.jpg`;
    const { url } = await uploadImage(base64, BUCKETS.CHAT_IMAGES, fileName, null, true);
    
    await sendMessage(url, 'image');
};
```

### Display Image in Chat
```javascript
// ChatBubble.js
{message.type === 'image' && (
    <Image source={{ uri: message.content }} style={styles.image} />
)}
```

---

## 🎤 Voice Messages

### Recording & Upload
```javascript
const handleVoiceSend = async (recordingUri, duration) => {
    const fileName = `voice_${Date.now()}.m4a`;
    const { url } = await uploadVoiceMessage(recordingUri, fileName);
    
    await sendMessage(url, 'voice', { duration });
};
```

---

## 🔑 Key Functions Summary

| Feature | Key Function | Database Path |
|---------|--------------|---------------|
| Send Message | `sendMessage()` | `messages/{threadId}/` |
| Typing | `handleTypingStart/End()` | `typing/{threadId}/{userId}` |
| Reactions | `handleReactionSelect()` | `messages/.../reactions/{emoji}` |
| Block | `blockContact()` | `users/{userId}/blockedUsers/` |
| Background | `handleBackgroundChange()` | `threads/{threadId}/background` |
| Phone Verify | `verifyCode()` | `users/{userId}/phoneVerified` |
| File Upload | `uploadImage()` | Supabase bucket |

---

## 🧪 Testing Tips

1. **Auth**: Test email verification, password reset
2. **Messaging**: Send text, image, voice; check real-time sync
3. **Typing**: Open 2 devices, verify typing indicator appears
4. **Reactions**: Long-press message, add emoji, verify toggle
5. **Block**: Block user, verify message composer hidden
6. **Background**: Change theme, verify persists after reload
