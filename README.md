# 🌍 TravelMingle - Travel Companion Tinder

Find your perfect travel companion!

## 🚀 Features

- **Swipe Interface** - Swipe left/right to pass or like travelers
- **Real Matching** - Mutual matches when both users like each other
- **Live Messaging** - Chat with your matches
- **User Profiles** - Complete travel information and preferences
- **Responsive Design** - Works on all devices

## 🛠️ Tech Stack

- **Frontend:** React + Vite
- **Database:** Supabase (PostgreSQL)
- **Authentication:** Supabase Auth
- **Hosting:** Vercel
- **Real-time:** Supabase Realtime

## 📋 Setup

### 1. Environment Variables

Create a `.env` file in the root directory:

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000`

### 4. Build for Production

```bash
npm run build
```

## 📚 Database Schema

- **users** - User profiles and travel preferences
- **matches** - Mutual matches between travelers
- **messages** - Direct messages between matched users
- **likes** - Who liked whom (for matching logic)
- **ratings** - Reviews after trips

## 🌐 Deployment

Deployed on Vercel for free!

1. Push code to GitHub
2. Connect GitHub repo to Vercel
3. Add environment variables
4. Deploy!

## 📝 License

MIT

## 👥 Support

Email: support@budgetbagpackers.com

---

**Built with ❤️ for travel lovers**
