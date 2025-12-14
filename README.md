# WhatsApp Chat Clone

A full-featured, real-time messaging application built with React Native (Expo), Firebase, and Supabase. This project replicates the core functionalities of WhatsApp, providing a seamless cross-platform messaging experience with modern security practices and real-time synchronization.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Installation and Setup](#installation-and-setup)
- [Project Structure](#project-structure)
- [Security Features](#security-features)
- [Database Schema](#database-schema)
- [Screenshots](#screenshots)
- [Future Enhancements](#future-enhancements)
- [Contributing](#contributing)
- [License](#license)
- [Contact](#contact)

---

## Project Overview

This academic project demonstrates the implementation of a production-grade messaging application with real-time capabilities. The application supports text messaging, media sharing, voice recordings, user authentication with email verification, phone number verification, typing indicators, message reactions, user blocking, and customizable chat backgrounds.

The project showcases advanced mobile development techniques including state management with React Context, real-time database listeners, secure file storage, and cross-platform compatibility (iOS, Android, and Web).

---

## Key Features

### Authentication and Security
- Email and password authentication with Firebase Auth
- Email verification requirement before account activation
- Password reset functionality via email
- Secure session persistence using AsyncStorage
- Account deletion with re-authentication

### Real-Time Messaging
- Instant message delivery using Firebase Realtime Database
- Message status indicators (sent, delivered, read)
- Support for multiple message types:
  - Text messages
  - Image sharing with gallery picker
  - Voice message recording and playback
  - File attachments (documents, PDFs)
  - Location sharing
- Message editing and deletion capabilities
- Message reactions with emoji support

### User Experience
- Real-time typing indicators
- Online/offline presence status
- Last seen timestamps
- Unread message count badges
- Pull-to-refresh functionality
- Search functionality for chats and contacts

### Profile Management
- Customizable user profiles with avatar upload
- QR code generation for easy contact sharing
- QR code scanner for adding contacts
- Phone number verification with OTP
- Status/bio customization

### Chat Customization
- Multiple chat background themes
- Gradient backgrounds
- Custom wallpaper support from device gallery
- Dark and light mode support

### Privacy and Security
- User blocking functionality
- Blocked users cannot send messages
- Secure file uploads to Supabase Storage
- Data encryption in transit

### Group Features
- Group chat creation
- Group management interface

---

## Technology Stack

### Frontend Framework
| Technology | Version | Purpose |
|------------|---------|---------|
| React Native | 0.81.5 | Cross-platform mobile framework |
| Expo | 54.0.0 | Development and build toolchain |
| React | 19.1.0 | UI component library |

### Backend Services
| Service | Purpose |
|---------|---------|
| Firebase Realtime Database | Real-time data synchronization |
| Firebase Authentication | User authentication and management |
| Supabase Storage | File and media storage |

### Navigation and UI
| Library | Purpose |
|---------|---------|
| React Navigation (Stack, Bottom Tabs) | Screen navigation |
| React Native Paper | Material Design components |
| Expo Linear Gradient | Gradient backgrounds |
| React Native Animatable | UI animations |

### Media and File Handling
| Library | Purpose |
|---------|---------|
| Expo Image Picker | Image selection from gallery |
| Expo Camera | Camera access for photos |
| Expo AV | Audio recording and playback |
| Expo Document Picker | File selection |
| Expo File System | File management |

### Additional Libraries
| Library | Purpose |
|---------|---------|
| React Native QRCode SVG | QR code generation |
| Expo Barcode Scanner | QR code scanning |
| Expo Clipboard | Copy/paste functionality |
| Expo Location | Location sharing |
| Date-fns | Date formatting |
| UUID | Unique identifier generation |

---

## Architecture

```
+----------------------------------------------------------+
|                    React Native (Expo)                    |
|  +----------------------------------------------------+  |
|  |  Screens  |  Components  |  Context  |  Navigation |  |
|  +----------------------------------------------------+  |
+----------------------------------------------------------+
                            |
            +---------------+---------------+
            |                               |
+-----------v-----------+     +-------------v-------------+
|   Firebase Services   |     |    Supabase Storage       |
|  +------------------+ |     |  +---------------------+  |
|  | Authentication   | |     |  | Profile Images      |  |
|  | Realtime DB      | |     |  | Chat Images         |  |
|  | - Users          | |     |  | Voice Messages      |  |
|  | - Messages       | |     |  | File Attachments    |  |
|  | - Threads        | |     |  +---------------------+  |
|  | - Typing         | |     +---------------------------+
|  | - Presence       | |
|  +------------------+ |
+-----------------------+
```

---

## Installation and Setup

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn package manager
- Expo CLI (`npm install -g expo-cli`)
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)
- Firebase account
- Supabase account

### Step 1: Clone the Repository

```bash
git clone https://github.com/chouaib-saad/WhatsApp-Chat-Clone.git
cd WhatsApp-Chat-Clone
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Firebase

1. Create a new Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable Authentication with Email/Password provider
3. Create a Realtime Database
4. Update the Firebase configuration in `src/services/firebase.js`:

```javascript
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    databaseURL: "YOUR_DATABASE_URL",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};
```

### Step 4: Configure Supabase

1. Create a new Supabase project at [Supabase](https://supabase.com)
2. Create storage buckets: `profileImages`, `descussions_pictures`, `voice_messages`, `chat_files`
3. Update the Supabase configuration in `src/services/supabase.js`

### Step 5: Run the Application

```bash
# Start Expo development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run on Web
npm run web
```

---

## Project Structure

```
WhatsApp-Chat-Clone/
|
|-- assets/                    # Static assets (icons, images, wallpapers)
|   |-- adaptive-icon.png
|   |-- icon.png
|   |-- splash-icon.png
|   |-- wallpapers/
|
|-- src/
|   |-- components/            # Reusable UI components
|   |   |-- AddContactDialog.js
|   |   |-- AvatarUploader.js
|   |   |-- BackgroundPicker.js
|   |   |-- ChatBubble.js
|   |   |-- Composer.js
|   |   |-- ConfirmDialog.js
|   |   |-- ContactListItem.js
|   |   |-- DeleteAccountDialog.js
|   |   |-- MessageReactionPicker.js
|   |   |-- QRCodeDisplay.js
|   |   |-- TypingIndicator.js
|   |   |-- VoiceRecorder.js
|   |
|   |-- context/               # React Context providers
|   |   |-- AuthContext.js     # Authentication state management
|   |
|   |-- navigation/            # Navigation configuration
|   |   |-- AppNavigator.js    # Main navigation structure
|   |
|   |-- screens/               # Application screens
|   |   |-- ChatListScreen.js      # Main chat list
|   |   |-- ChatThreadScreen.js    # Individual chat view
|   |   |-- ContactsScreen.js      # Contact list
|   |   |-- CreateGroupScreen.js   # Group creation
|   |   |-- LoginScreen.js         # User login
|   |   |-- RegisterScreen.js      # User registration
|   |   |-- ProfileScreen.js       # User profile
|   |   |-- QRScannerScreen.js     # QR code scanner
|   |   |-- PhoneVerificationScreen.js
|   |   |-- ForgotPasswordScreen.js
|   |   |-- SplashScreen.js
|   |
|   |-- services/              # External service configurations
|   |   |-- firebase.js        # Firebase initialization
|   |   |-- supabase.js        # Supabase initialization
|   |
|   |-- theme/                 # Theming and styling
|       |-- index.js
|       |-- light.js
|       |-- dark.js
|       |-- backgrounds.js
|
|-- android/                   # Android native code
|-- App.js                     # Application entry point
|-- app.json                   # Expo configuration
|-- package.json               # Dependencies
```

---

## Security Features

### Authentication Security
- Firebase Authentication with email verification
- Secure password handling (never stored locally)
- Session persistence with encrypted AsyncStorage
- Re-authentication required for sensitive operations (account deletion)

### Data Protection
- All data transmitted over HTTPS/TLS
- Firebase Security Rules for database access control
- Supabase Row Level Security for storage

### Privacy Controls
- User blocking prevents message sending
- Blocked status checked in real-time
- Users cannot see blocked user's online status

### Input Validation
- Email format validation
- Password strength requirements
- Sanitized user inputs

---

## Database Schema

### Firebase Realtime Database Structure

```
firebase-database/
|
|-- users/
|   |-- {userId}/
|       |-- id: string
|       |-- email: string
|       |-- name: string
|       |-- phone: string
|       |-- avatarUrl: string
|       |-- status: string
|       |-- phoneVerified: boolean
|       |-- createdAt: timestamp
|       |-- blockedUsers/
|           |-- {blockedUserId}: true
|
|-- threads/
|   |-- {threadId}/
|       |-- id: string
|       |-- participants: [userId1, userId2]
|       |-- lastMessage: object
|       |-- background: string
|       |-- customWallpaper: string
|       |-- isGroup: boolean
|
|-- messages/
|   |-- {threadId}/
|       |-- {messageId}/
|           |-- id: string
|           |-- senderId: string
|           |-- content: string
|           |-- type: "text" | "image" | "voice" | "file"
|           |-- timestamp: number
|           |-- status: "sent" | "delivered" | "read"
|           |-- reactions/
|               |-- {emoji}: [userIds]
|           |-- edited: boolean
|
|-- typing/
|   |-- {threadId}/
|       |-- {userId}/
|           |-- isTyping: boolean
|           |-- timestamp: number
|
|-- presence/
    |-- {userId}/
        |-- status: "online" | "offline"
        |-- lastSeen: timestamp
```

---

## Screenshots

Screenshots of the application will be added here showcasing:
- Login and Registration screens
- Chat list with unread badges
- Chat thread with messages
- Profile screen with QR code
- Voice recording interface
- Image sharing
- Typing indicators
- Message reactions

---

## Future Enhancements

- End-to-end encryption implementation
- Push notifications for new messages
- Video calling functionality
- Status/Stories feature
- Message forwarding
- Starred messages
- Chat backup and restore
- Multi-device synchronization
- Desktop application

---

## Contributing

This is an academic project open for collaboration. If you are interested in contributing to enhance this project, please feel free to:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/YourFeature`)
3. Commit your changes (`git commit -m 'Add YourFeature'`)
4. Push to the branch (`git push origin feature/YourFeature`)
5. Open a Pull Request

For major changes, please open an issue first to discuss what you would like to change.

### Areas for Collaboration
- End-to-end encryption implementation
- Performance optimization
- UI/UX improvements
- Additional language support
- Testing and bug fixes

---

## License

This project is developed for academic purposes. All rights reserved.

Copyright (c) 2024 Chouaib Saad

---

## Contact

**Chouaib Saad**

- Email: choiyebsaad2000@gmail.com
- Portfolio: [https://chouaib-saad.vercel.app](https://chouaib-saad.vercel.app)
- GitHub: [https://github.com/chouaib-saad](https://github.com/chouaib-saad)

---

## Acknowledgments

- React Native and Expo teams for the excellent framework
- Firebase for real-time database and authentication services
- Supabase for storage solutions
- React Native Paper for Material Design components
- All open-source contributors whose libraries made this project possible
