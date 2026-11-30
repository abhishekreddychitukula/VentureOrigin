# IdeaGram - Social Platform for Innovators, Investors & Freelancers

A modern, real-world social platform built with React, Node.js, Express, MongoDB, and Socket.io. Connect innovators with investors and freelancers to bring ideas to life.

## 🚀 Project Overview

**IdeaGram** is a comprehensive platform where:

- **Innovators** can post ideas and build teams
- **Investors** can discover and support promising ideas
- **Freelancers** can find opportunities and collaborate

Features include:

- Real-time chat via Socket.io
- Social actions (follow, like, comment, save)
- User profiles with stats (followers, following, likes, comments)
- Idea creation and management
- Join team requests
- MVP applications
- Professional, modern UI

---

## 📋 Tech Stack

### Backend

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB
- **Real-time**: Socket.io
- **Auth**: JWT (JSON Web Tokens)
- **Password**: bcrypt

### Frontend

- **Framework**: React 19
- **Router**: React Router v7
- **Build**: Vite
- **Real-time**: Socket.io Client
- **Styling**: CSS3 (Glassmorphism, Gradients)

---

## 🛠️ Setup Instructions

### Prerequisites

- Node.js (v18+)
- npm or yarn
- MongoDB (local or Atlas)

### Backend Setup

1. **Navigate to backend directory**

   ```bash
   cd backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Create `.env` file** (copy from `.env.example` or create new)

   ```
   mongodb_url=mongodb://localhost:27017/ost
   port=3000
   inovator_secret_token=your_inovator_secret_key
   investor_secret_token=your_investor_secret_key
   freelancer_secret_token=your_freelancer_secret_key
   ```

4. **Start the server**
   ```bash
   npm run start
   ```
   Backend will run on `http://localhost:3000`

### Frontend Setup

1. **Navigate to frontend directory**

   ```bash
   cd frontend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start the dev server**
   ```bash
   npm run dev
   ```
   Frontend will run on `http://localhost:5173`

---

## 📚 API Documentation

### Authentication Endpoints

#### Signup

- **Innovator**: `POST /inovator/signup`
- **Investor**: `POST /investor/signup`
- **Freelancer**: `POST /freelancer/signup`

Request body:

```json
{
  "firstname": "John",
  "lastname": "Doe",
  "email": "john@example.com",
  "password": "securepassword"
}
```

#### Signin

- **Innovator**: `POST /inovator/signin`
- **Investor**: `POST /investor/signin`
- **Freelancer**: `POST /freelancer/signin`

Request body:

```json
{
  "email": "john@example.com",
  "password": "securepassword"
}
```

### Idea Endpoints

#### Get All Ideas

- `GET /inovator/ideas` (requires auth)
- `GET /investor/ideas` (requires auth)
- `GET /freelancer/ideas` (requires auth)

#### Create Idea (Innovator only)

- `POST /inovator/add_idea` (requires auth)

Request body:

```json
{
  "title": "AI-powered chatbot",
  "idea": "An advanced chatbot using GPT",
  "problem_statment": "Customer support is expensive",
  "description": "Full description here",
  "do_you_have_mvp": true,
  "do_you_have_team": false
}
```

#### Update Idea

- `PUT /inovator/add_update` (requires auth)

#### Delete Idea

- `DELETE /inovator/delete-idea` (requires auth)

### Social Endpoints

#### Follow/Unfollow

- `POST /social/follow` - Follow a user
- `DELETE /social/follow` - Unfollow a user

Request body:

```json
{
  "targetId": "user_mongodb_id"
}
```

#### Like/Unlike

- `POST /social/ideas/:id/like` - Like an idea
- `DELETE /social/ideas/:id/like` - Unlike an idea

#### Add Comment

- `POST /social/ideas/:id/comment` - Add comment to idea

Request body:

```json
{
  "text": "Great idea!"
}
```

#### Save/Unsave

- `POST /social/ideas/:id/save` - Save an idea

#### User Stats

- `GET /social/users/:id/stats` - Get user stats (followers, following, likes, comments)

Response:

```json
{
  "followers": 15,
  "following": 23,
  "likes": 45,
  "comments": 12
}
```

### Chat Endpoints (WebSocket)

#### Join Chat

```javascript
socket.emit("join", userId);
```

#### Send Message

```javascript
socket.emit("private_message", {
  from: userId,
  to: recipientId,
  message: "Hello!",
});
```

#### Receive Message

```javascript
socket.on("private_message", (payload) => {
  console.log(payload);
});
```

---

## 🎨 Design System

### Color Palette

- **Primary Gradient**: Blue → Purple → Cyan
  - `#1e2a78` (Blue)
  - `#8a2be2` (Purple)
  - `#00aaff` (Cyan)
- **Accent Teal**: `#00d1b2`
- **Accent Cyan**: `#00aaff`
- **Dark Background**: `#0a0e27`

### Typography

- **Font Family**: -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto"
- **Font Sizes**: 0.8rem → 2rem (scale based on hierarchy)
- **Font Weights**: 400 (regular), 600 (semibold), 700 (bold), 800 (extra bold)

### Components

- **Cards**: Glassmorphism with blur effect, border radius 16-28px
- **Buttons**: Gradient fill, rounded, with shadow on hover
- **Inputs**: Semi-transparent background, teal accent on focus
- **Avatars**: Gradient backgrounds with shadow effects

---

## 🚀 Usage Guide

### 1. Landing Page

- Navigate to `http://localhost:5173`
- View features and project overview
- Click "Get Started" to proceed

### 2. User Selection

- Choose role: Innovator, Investor, or Freelancer
- Navigate to signup or signin

### 3. Authentication

- **Signup**: Create new account with email and password
- **Signin**: Login with credentials
- Auth token stored in localStorage

### 4. Dashboard

After login, access dashboard with:

- **Home Feed**: Ideas from followed innovators
- **Explore**: All ideas on platform
- **Search**: Find users and ideas
- **Inbox**: Activity and join requests
- **Profile**: View and edit profile, see stats
- **Direct Messages**: Real-time chat with other users

### 5. Core Actions

#### For Innovators

- Create ideas with details
- View applicants and join requests
- Edit/delete your ideas
- Follow other innovators
- Like and comment on ideas

#### For Investors

- Browse all ideas
- Follow innovators
- Like promising ideas
- Save ideas for later

#### For Freelancers

- Browse open opportunities
- Apply to ideas
- Join teams
- Follow innovators

---

## 📊 Database Schema

### Users

- Innovator, Investor, Freelancer collections
- Fields: firstname, lastname, email, password (hashed)
- Freelancer also has: skill_stack, education

### Ideas

- Title, description, problem_statment
- inovatorId (reference)
- do_you_have_mvp, do_you_have_team (boolean)
- createdAt timestamp

### Social Collections

- **Follows**: followerId, followingId
- **Likes**: userId, ideaId
- **Comments**: userId, ideaId, text
- **Saves**: userId, ideaId
- **ChatMessages**: from, to, message, createdAt

### Requests

- **Applications**: freelancer applying to idea
- **JoinTeam**: users requesting to join idea team

---

## ⚙️ Configuration

### Environment Variables

**Backend (.env)**

```
mongodb_url=mongodb://localhost:27017/ost
port=3000
inovator_secret_token=secret_inovator
investor_secret_token=secret_investor
freelancer_secret_token=secret_freelancer
```

**Frontend (if needed)**

```
VITE_BACKEND_URL=http://localhost:3000
```

### CORS Configuration

Currently allows requests from:

- `http://localhost:5173` (frontend dev)
- `http://localhost:3000` (backend)

To add production URLs, update `backend/index.js` cors configuration.

---

## 🧪 Testing Guide

### Manual Testing

1. **Signup & Signin**
   - Create 3 accounts (one per role)
   - Test invalid credentials

2. **Idea Management**
   - Create idea as innovator
   - Edit and delete idea
   - Verify changes persist

3. **Social Actions**
   - Follow/unfollow users
   - Like/unlike ideas
   - Add comments
   - Save ideas
   - Check stats update correctly

4. **Chat**
   - Open two browser windows
   - Login as different users
   - Send messages in real-time
   - Verify message persistence

5. **Profile**
   - Update profile info
   - Verify stats display correctly
   - Check follower/following counts

---

## 🐛 Common Issues & Solutions

### MongoDB Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:27017
```

**Solution**: Start MongoDB or update `mongodb_url` in `.env`

### CORS Error

```
Access to XMLHttpRequest blocked by CORS policy
```

**Solution**: Verify frontend URL is in backend CORS whitelist

### Socket.io Connection Failed

```
Connection refused at http://localhost:3000
```

**Solution**: Ensure backend is running and Socket.io is configured

### Token Invalid Error

```
Invalid token
```

**Solution**: Clear localStorage and re-login with valid credentials

---

## 📈 Performance Optimization

- **Frontend**: Vite for fast builds and HMR
- **Backend**: Nodemon for auto-restart on changes
- **Database**: MongoDB indexes on frequently queried fields
- **Real-time**: Socket.io connection pooling
- **CSS**: Minified and optimized gradients

---

## 🔒 Security Considerations

- JWT tokens for secure authentication
- Passwords hashed with bcrypt (salt rounds: 5)
- Input validation on all endpoints
- CORS restricted to known origins
- Socket.io auth tokens validated

---

## 📝 Future Enhancements

- [ ] Email verification
- [ ] Password reset
- [ ] User notifications
- [ ] Advanced search filters
- [ ] Analytics dashboard
- [ ] Payment integration
- [ ] Video support
- [ ] Recommendation engine
- [ ] AI-powered matching
- [ ] Mobile app

---

## 📞 Support

For issues or questions:

1. Check common issues section
2. Review API documentation
3. Check browser console for errors
4. Verify all services are running

---

## 📄 License

This project is private/educational. All rights reserved.

---

## ✨ Credits

**Built with**:

- React & Vite for modern frontend
- Express & MongoDB for scalable backend
- Socket.io for real-time features
- Professional design system inspired by modern platforms

---

**Version**: 1.0.0  
**Last Updated**: May 2, 2026
