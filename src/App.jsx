import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { fetchMysteryItem } from './api';
import Auth from './components/Auth';
import BlindCard from './components/BlindCard';
import Watchlist from './components/Watchlist';
import './App.css';

export default function App() {
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState('discover');
  
  // State for tracking media type ('movie' or 'music')
  const [mediaType, setMediaType] = useState('movie');
  const [currentItem, setCurrentItem] = useState(null);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthChecking(false);
    });

    // Listen for authentication changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setAuthChecking(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch next item based on targetType ('movie' or 'music') using fetchMysteryItem
  const loadNextMedia = async (type = mediaType) => {
    setLoadingMedia(true);
    setCurrentItem(null); // Clear active item during loading
    
    try {
      const item = await fetchMysteryItem(type);
      setCurrentItem(item);
    } catch (error) {
      console.error('Error fetching mystery item:', error);
    } finally {
      setLoadingMedia(false);
    }
  };

  // Switch between Movies and Music
  const handleMediaTypeToggle = (newType) => {
    if (newType !== mediaType) {
      setMediaType(newType);
      loadNextMedia(newType);
    }
  };

  useEffect(() => {
    if (session) {
      loadNextMedia(mediaType);
    }
  }, [session]);

  // Loading screen while checking auth status
  if (authChecking) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  // 1. IF NOT LOGGED IN: Show ONLY the Auth page
  if (!session) {
    return (
      <div className="app-container full-center">
        <Auth />
      </div>
    );
  }

  // 2. IF LOGGED IN: Show main app with Navbar
  return (
    <div className="app-container">
      {/* Top Navbar */}
      <header className="navbar">
        <h1 className="logo">🎬 Replay</h1>
        <nav className="nav-links">
          <button 
            className={activeTab === 'discover' ? 'active' : ''} 
            onClick={() => setActiveTab('discover')}
          >
            Discover
          </button>
          <button 
            className={activeTab === 'watchlist' ? 'active' : ''} 
            onClick={() => setActiveTab('watchlist')}
          >
            Watchlist
          </button>
          <button className="btn-logout" onClick={() => supabase.auth.signOut()}>
            Log Out
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'discover' && (
          loadingMedia ? (
            <div className="spinner">Finding a mystery title...</div>
          ) : (
            <BlindCard 
              item={currentItem} 
              mediaType={mediaType}
              onToggleMediaType={handleMediaTypeToggle}
              userId={session.user.id} 
              onNext={() => loadNextMedia(mediaType)} 
            />
          )
        )}

        {activeTab === 'watchlist' && (
          <Watchlist userId={session.user.id} />
        )}
      </main>
    </div>
  );
}