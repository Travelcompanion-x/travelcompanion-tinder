import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const TravelCompanionTinder = () => {
  // Auth States
  const [authMode, setAuthMode] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(false);

  // App States
  const [activeTab, setActiveTab] = useState('discover');
  const [travelers, setTravelers] = useState([]);
  const [currentTravelerIndex, setCurrentTravelerIndex] = useState(0);
  const [matches, setMatches] = useState([]);
  const [messages, setMessages] = useState({});
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [showProfileEdit, setShowProfileEdit] = useState(false);

  // Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    bio: '',
    visited_places: '',
    want_to_visit: '',
    travel_frequency: 'monthly',
    budget_level: 'moderate',
    travel_style: 'adventure',
    group_size: 'small',
    emoji: '👤'
  });

  // Initialize App
  useEffect(() => {
    checkAuth();
  }, []);

  // Check Authentication Status
  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setIsAuthenticated(true);
      loadUserProfile(user.id);
    }
  };

  // Load User Profile
  const loadUserProfile = async (userId) => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (data) {
      setCurrentUser(data);
      loadTravelers();
      loadMatches();
    }
  };

  // Load Travelers for Discovery
  const loadTravelers = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .neq('id', currentUser?.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) setTravelers(data);
  };

  // Load Matches
  const loadMatches = async () => {
    const { data, error } = await supabase
      .from('matches')
      .select(`
        *,
        user1:user1_id(id, name, age, emoji, bio),
        user2:user2_id(id, name, age, emoji, bio)
      `)
      .or(`user1_id.eq.${currentUser?.id},user2_id.eq.${currentUser?.id}`);

    if (data) setMatches(data);
  };

  // AUTHENTICATION FUNCTIONS
  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Create auth account
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password
      });

      if (authError) throw authError;

      // Create user profile
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          email,
          name: formData.name,
          age: parseInt(formData.age),
          bio: formData.bio,
          emoji: formData.emoji,
          visited_places: formData.visited_places.split(',').map(s => s.trim()),
          want_to_visit: formData.want_to_visit.split(',').map(s => s.trim()),
          travel_frequency: formData.travel_frequency,
          budget_level: formData.budget_level,
          travel_style: formData.travel_style,
          group_size: formData.group_size
        });

      if (profileError) throw profileError;

      alert('✅ Account created! Check your email to confirm.');
      setAuthMode('login');
    } catch (error) {
      alert(`❌ Error: ${error.message}`);
    }
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      setIsAuthenticated(true);
      loadUserProfile(data.user.id);
    } catch (error) {
      alert(`❌ Login error: ${error.message}`);
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setCurrentUser(null);
    setEmail('');
    setPassword('');
  };

  // SWIPE FUNCTIONS
  const handleLike = async () => {
    const traveler = travelers[currentTravelerIndex];
    if (!traveler) return;

    try {
      // Record like
      await supabase
        .from('likes')
        .insert({
          liker_id: currentUser.id,
          liked_id: traveler.id
        })
        .select();

      // Check if mutual like (match)
      const { data: mutualLike } = await supabase
        .from('likes')
        .select('*')
        .eq('liker_id', traveler.id)
        .eq('liked_id', currentUser.id);

      if (mutualLike && mutualLike.length > 0) {
        // Create match
        await supabase
          .from('matches')
          .insert({
            user1_id: currentUser.id,
            user2_id: traveler.id
          });

        alert(`💕 Matched with ${traveler.name}!`);
        loadMatches();
      } else {
        alert(`❤️ You liked ${traveler.name}!`);
      }

      setCurrentTravelerIndex(currentTravelerIndex + 1);
    } catch (error) {
      console.error('Like error:', error);
    }
  };

  const handlePass = () => {
    setCurrentTravelerIndex(currentTravelerIndex + 1);
  };

  // PROFILE UPDATE
  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({
          name: formData.name,
          age: parseInt(formData.age),
          bio: formData.bio,
          visited_places: formData.visited_places.split(',').map(s => s.trim()),
          want_to_visit: formData.want_to_visit.split(',').map(s => s.trim()),
          travel_frequency: formData.travel_frequency,
          budget_level: formData.budget_level,
          travel_style: formData.travel_style,
          group_size: formData.group_size,
          emoji: formData.emoji
        })
        .eq('id', currentUser.id);

      if (error) throw error;

      alert('✅ Profile updated!');
      loadUserProfile(currentUser.id);
      setShowProfileEdit(false);
    } catch (error) {
      alert(`❌ Error: ${error.message}`);
    }
    setLoading(false);
  };

  // MESSAGE FUNCTIONS
  const sendMessage = async (e) => {
    e.preventDefault();
    const messageText = e.target.message.value;
    if (!messageText.trim()) return;

    try {
      await supabase
        .from('messages')
        .insert({
          sender_id: currentUser.id,
          receiver_id: selectedMatch.id,
          message: messageText
        });

      e.target.message.value = '';
      loadMessages(selectedMatch.id);
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };

  const loadMessages = async (otherUserId) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUser.id})`)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(prev => ({ ...prev, [otherUserId]: data }));
    }
  };

  // RENDER AUTH SCREENS
  if (!isAuthenticated) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #FF6B6B 0%, #FF4757 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'system-ui' }}>
        <div style={{ background: 'white', borderRadius: '20px', padding: '40px', maxWidth: '400px', width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px', textAlign: 'center' }}>🌍 TravelMingle</h1>
          <p style={{ textAlign: 'center', color: '#999', marginBottom: '30px' }}>Find your travel buddy</p>

          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
            <button
              onClick={() => setAuthMode('login')}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                cursor: 'pointer',
                background: authMode === 'login' ? '#FF6B6B' : '#f0f0f0',
                color: authMode === 'login' ? 'white' : '#333'
              }}
            >
              Login
            </button>
            <button
              onClick={() => setAuthMode('signup')}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                cursor: 'pointer',
                background: authMode === 'signup' ? '#FF6B6B' : '#f0f0f0',
                color: authMode === 'signup' ? 'white' : '#333'
              }}
            >
              Sign Up
            </button>
          </div>

          {authMode === 'login' ? (
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#FF6B6B', marginBottom: '6px' }}>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                  required
                />
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#FF6B6B', marginBottom: '6px' }}>Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#FF6B6B',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.6 : 1
                }}
              >
                {loading ? 'Loading...' : 'Login'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignUp}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#FF6B6B', marginBottom: '4px' }}>Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your name"
                  style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                  required
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#FF6B6B', marginBottom: '4px' }}>Age</label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  min="18"
                  max="100"
                  style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                  required
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#FF6B6B', marginBottom: '4px' }}>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                  required
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#FF6B6B', marginBottom: '4px' }}>Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                  required
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#FF6B6B', marginBottom: '4px' }}>Want to Visit</label>
                <input
                  type="text"
                  value={formData.want_to_visit}
                  onChange={(e) => setFormData({ ...formData, want_to_visit: e.target.value })}
                  placeholder="Monsoon Treks, Himachal..."
                  style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#FF6B6B',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.6 : 1
                }}
              >
                {loading ? 'Creating...' : 'Sign Up'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // MAIN APP
  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5', fontFamily: 'system-ui' }}>
      {/* HEADER */}
      <div style={{ background: 'linear-gradient(135deg, #FF6B6B 0%, #FF4757 100%)', color: 'white', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 20px rgba(255,107,107,0.3)' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800 }}>🌍 TravelMingle</h1>
        <button
          onClick={handleLogout}
          style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.4)', color: 'white', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
        >
          Logout
        </button>
      </div>

      {/* TABS */}
      <div style={{ background: 'white', padding: '12px 20px', borderBottom: '1px solid #f0f0f0', display: 'flex', gap: '8px' }}>
        {['discover', 'matches', 'messages', 'profile'].map(tab => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); if (tab === 'matches') loadMatches(); }}
            style={{
              flex: 1,
              padding: '10px',
              border: 'none',
              background: activeTab === tab ? 'white' : 'transparent',
              color: activeTab === tab ? '#FF6B6B' : '#999',
              borderBottom: activeTab === tab ? '3px solid #FF6B6B' : 'none',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '12px'
            }}
          >
            {tab === 'discover' && '🔥 Discover'}
            {tab === 'matches' && '❤️ Matches'}
            {tab === 'messages' && '💬 Messages'}
            {tab === 'profile' && '👤 Profile'}
          </button>
        ))}
      </div>

      {/* DISCOVER TAB */}
      {activeTab === 'discover' && (
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: '600px', justifyContent: 'center' }}>
          {currentTravelerIndex < travelers.length ? (
            <div style={{ background: 'white', borderRadius: '20px', padding: '20px', maxWidth: '400px', width: '100%', boxShadow: '0 10px 40px rgba(0,0,0,0.15)' }}>
              {(() => {
                const t = travelers[currentTravelerIndex];
                return (
                  <>
                    <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', height: '200px', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '80px', marginBottom: '20px' }}>
                      {t.emoji}
                    </div>
                    <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '4px' }}>{t.name}, {t.age}</h2>
                    <p style={{ fontSize: '13px', color: '#999', marginBottom: '12px' }}>
                      📍 {t.want_to_visit?.[0] || 'Adventure seeker'}
                    </p>
                    <p style={{ fontSize: '13px', color: '#666', marginBottom: '16px', fontStyle: 'italic' }}>"{t.bio}"</p>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                      <button
                        onClick={handlePass}
                        style={{ width: '56px', height: '56px', borderRadius: '50%', border: '2px solid #ddd', background: 'white', cursor: 'pointer', fontSize: '24px' }}
                      >
                        👎
                      </button>
                      <button
                        onClick={handleLike}
                        style={{ width: '56px', height: '56px', borderRadius: '50%', border: '2px solid #FF6B6B', background: '#FFF5F5', color: '#FF6B6B', cursor: 'pointer', fontSize: '24px', fontWeight: 700 }}
                      >
                        ❤️
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '40px', marginBottom: '12px' }}>🎉</p>
              <p style={{ fontSize: '16px', fontWeight: 700 }}>No more travelers!</p>
              <p style={{ fontSize: '13px', color: '#999' }}>Check back soon for new matches</p>
            </div>
          )}
        </div>
      )}

      {/* MATCHES TAB */}
      {activeTab === 'matches' && (
        <div style={{ padding: '16px' }}>
          {matches.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <p style={{ fontSize: '40px', marginBottom: '12px' }}>💔</p>
              <p style={{ fontSize: '16px', fontWeight: 700 }}>No matches yet</p>
            </div>
          ) : (
            matches.map((m, i) => {
              const otherUser = m.user1_id === currentUser.id ? m.user2 : m.user1;
              return (
                <div
                  key={i}
                  onClick={() => { setActiveTab('messages'); setSelectedMatch(otherUser); loadMessages(otherUser.id); }}
                  style={{
                    background: 'white',
                    border: '1px solid #f0f0f0',
                    borderRadius: '12px',
                    padding: '12px',
                    display: 'flex',
                    gap: '12px',
                    marginBottom: '12px',
                    cursor: 'pointer',
                    transition: 'all 0.3s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)'}
                  onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
                >
                  <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>
                    {otherUser.emoji}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '2px' }}>{otherUser.name}, {otherUser.age}</div>
                    <div style={{ fontSize: '12px', color: '#FF6B6B', fontWeight: 600 }}>Click to message</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', color: '#FF6B6B', fontSize: '18px' }}>→</div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MESSAGES TAB */}
      {activeTab === 'messages' && (
        <div style={{ padding: '16px', height: 'calc(100vh - 200px)', display: 'flex', flexDirection: 'column' }}>
          {selectedMatch ? (
            <>
              <button
                onClick={() => setSelectedMatch(null)}
                style={{ marginBottom: '12px', padding: '8px 12px', background: '#f0f0f0', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
              >
                ← Back to Matches
              </button>
              <div style={{ flex: 1, overflowY: 'auto', marginBottom: '12px', background: 'white', borderRadius: '12px', padding: '12px' }}>
                {messages[selectedMatch.id]?.map((msg, i) => (
                  <div
                    key={i}
                    style={{
                      marginBottom: '12px',
                      textAlign: msg.sender_id === currentUser.id ? 'right' : 'left'
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-block',
                        maxWidth: '80%',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        background: msg.sender_id === currentUser.id ? '#FF6B6B' : '#f0f0f0',
                        color: msg.sender_id === currentUser.id ? 'white' : '#333',
                        fontSize: '13px'
                      }}
                    >
                      {msg.message}
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={sendMessage} style={{ display: 'flex', gap: '8px' }}>
                <input
                  name="message"
                  type="text"
                  placeholder="Type message..."
                  style={{ flex: 1, padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                />
                <button
                  type="submit"
                  style={{ padding: '10px 20px', background: '#FF6B6B', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}
                >
                  Send
                </button>
              </form>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <p style={{ fontSize: '40px', marginBottom: '12px' }}>📭</p>
              <p style={{ fontSize: '16px', fontWeight: 700 }}>Select a match to message</p>
            </div>
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {activeTab === 'profile' && (
        <div style={{ padding: '20px', maxWidth: '500px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #FF6B6B, #FF4757)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '40px', margin: '0 auto 12px' }}>
              {currentUser?.emoji}
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: 800 }}>{currentUser?.name}, {currentUser?.age}</h2>
            <button
              onClick={() => setShowProfileEdit(!showProfileEdit)}
              style={{ marginTop: '12px', padding: '10px 24px', background: '#FF6B6B', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
            >
              {showProfileEdit ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          {showProfileEdit ? (
            <form onSubmit={handleProfileUpdate} style={{ background: 'white', borderRadius: '12px', padding: '20px' }}>
              {['name', 'age', 'bio', 'visited_places', 'want_to_visit'].map(field => (
                <div key={field} style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#FF6B6B', marginBottom: '6px', textTransform: 'uppercase' }}>
                    {field.replace(/_/g, ' ')}
                  </label>
                  <input
                    type={field === 'age' ? 'number' : 'text'}
                    value={formData[field]}
                    onChange={(e) => setFormData({ ...formData, [field]: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #ddd', borderRadius: '8px', fontSize: '13px' }}
                  />
                </div>
              ))}
              <button
                type="submit"
                style={{ width: '100%', padding: '12px', background: '#FF6B6B', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
              >
                Save Profile
              </button>
            </form>
          ) : (
            <div style={{ background: 'white', borderRadius: '12px', padding: '20px' }}>
              <div style={{ marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#FF6B6B' }}>BIO</span>
                <p style={{ fontSize: '13px', color: '#666' }}>{currentUser?.bio}</p>
              </div>
              <div style={{ marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#FF6B6B' }}>WANT TO VISIT</span>
                <p style={{ fontSize: '13px', color: '#666' }}>{currentUser?.want_to_visit?.join(', ')}</p>
              </div>
              <div style={{ marginBottom: '12px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#FF6B6B' }}>TRAVEL FREQUENCY</span>
                <p style={{ fontSize: '13px', color: '#666' }}>{currentUser?.travel_frequency}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TravelCompanionTinder;
