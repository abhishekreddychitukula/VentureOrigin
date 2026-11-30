# 🎨 Modern Social App - UI Components Guide

## Overview
A professional, Instagram-inspired social networking UI designed for startup founders, developers, and idea sharing.

**Design Philosophy:**
- Minimal & premium (not flashy)
- Smooth micro-interactions
- Glassmorphism with soft shadows
- Purple-blue accent gradient
- Professional dark theme

---

## 📦 Component Files

### Core
- **`design-system.css`** - Design tokens, layout grid, utilities
- **`ModernSocialApp.jsx`** - Main app wrapper with state management

### Pages/Views
- **`LeftSidebar.jsx`** - Fixed navigation (Home, Explore, Search, Messages, Profile)
- **`HomeFeed.jsx`** - Feed of posts from followed users
- **`ExploreView.jsx`** - Vertical scrolling explore feed (Instagram Reels-like)
- **`SearchPage.jsx`** - Search users & ideas with real-time suggestions
- **`MessagesView.jsx`** - Chat interface with conversations list
- **`ProfilePage.jsx`** - User profile with stats, posts grid, edit button

### Reusable Components
- **`PostCard.jsx`** - Individual post with actions (like, comment, share)

---

## 🚀 Quick Start

### 1. Import into your app
```jsx
import ModernSocialApp from './components/ui/ModernSocialApp';

function App() {
  return <ModernSocialApp user={{ firstname: 'Abhishek', lastname: 'Reddy' }} />;
}
```

### 2. Or use individual components
```jsx
import LeftSidebar from './components/ui/LeftSidebar';
import HomeFeed from './components/ui/HomeFeed';
import SearchPage from './components/ui/SearchPage';

export default function CustomApp() {
  const [active, setActive] = useState('home');
  
  return (
    <div className="app-shell">
      <LeftSidebar active={active} onNavigate={setActive} user={currentUser} />
      {active === 'home' && <HomeFeed posts={posts} />}
      {active === 'search' && <SearchPage />}
    </div>
  );
}
```

---

## 🎯 Features

### ✅ Design System (`design-system.css`)
- CSS variables for colors, spacing, shadows, transitions
- Responsive grid (desktop → mobile)
- Utility classes (`.row`, `.col`, `.hint`, `.skeleton`)

### ✅ LeftSidebar
- Fixed navigation with 6 main sections
- Active indicator
- User avatar quick access
- Smooth hover animations

### ✅ HomeFeed
- PostCard grid layout
- Header with search
- Mock posts with like/comment buttons
- Responsive 3-column grid (down to 1 on mobile)

### ✅ ExploreView
- Full-screen vertical snap scrolling (like TikTok/Reels)
- Overlay action buttons (like, comment, share)
- Username & caption at bottom
- Video or image support

### ✅ SearchPage
- Real-time search suggestions
- User results with role & email
- Idea results
- Click to view profile

### ✅ MessagesView
- Left conversations panel
- Right chat window
- Message bubbles (self vs others)
- Input field with send button

### ✅ ProfilePage
- Gradient banner
- Large avatar + name + stats
- Follow/Message buttons
- Edit profile button (own profile)
- Tabs (Posts, Projects, Activity)
- Posts grid

---

## 🎨 Design System Colors

```css
--bg: #0f1724 (dark bg)
--surface: #0b1220 (cards)
--muted: #9aa7c7 (secondary text)
--text: #e6eef8 (primary text)
--accent: #6c5ce7 (purple)
--accent-2: #4f8cff (blue)
```

---

## 📱 Responsive Breakpoints

- **Desktop**: Full 3-column posts grid
- **Tablet** (max-width: 1000px): 2-column grid, smaller search
- **Mobile** (max-width: 700px): 1-column, collapsed sidebar (64px)

---

## 💡 Integration Steps

1. Copy all component files to `frontend/src/components/ui/`
2. Import `design-system.css` globally (or in ModernSocialApp.jsx)
3. Replace your current dashboard with ModernSocialApp or integrate pieces
4. Connect to your backend API endpoints:
   - `POST /social/follow` - follow user
   - `GET /social/users/:id/stats` - fetch user stats
   - `POST /social/ideas/:id/like` - like idea
   - (etc.)

---

## 🔧 Customization

### Change accent color
Update in `design-system.css`:
```css
--accent: #your-color;
--accent-2: #your-secondary;
```

### Adjust spacing
```css
--spacing-lg: 32px; /* increase padding */
```

### Modify transitions
```css
--transition: 500ms cubic-bezier(.2,.9,.2,1); /* slower animations */
```

---

## 🎬 Next Steps

1. Connect backend APIs to search, follow, like endpoints
2. Add toast notifications for actions
3. Implement infinite scroll on feed
4. Add image upload for profile & posts
5. Add notifications bell with real-time updates
6. Implement dark/light theme toggle

---

**Status**: ✅ Ready to integrate
**Last Updated**: May 2, 2026
