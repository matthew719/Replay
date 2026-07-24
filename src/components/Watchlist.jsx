import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { Trash2, Star, Film, Music, Layers } from 'lucide-react';

export default function Watchlist({ userId }) {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'movie' | 'music'

  useEffect(() => {
    if (userId) fetchWatchlist();
  }, [userId]);

  const fetchWatchlist = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('bookmarks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching watchlist:', error);
    } else {
      setBookmarks(data || []);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    // Optimistic UI update
    const previousBookmarks = [...bookmarks];
    setBookmarks((prev) => prev.filter((b) => b.id !== id));

    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting bookmark:', error);
      // Rollback on error
      setBookmarks(previousBookmarks);
    }
  };

  // Filter bookmarks based on active tab
  const filteredBookmarks = bookmarks.filter((item) => {
    const isMusicItem = item.media_type === 'music' || !!item.artist;
    if (activeTab === 'movie') return !isMusicItem;
    if (activeTab === 'music') return isMusicItem;
    return true; // 'all'
  });

  const movieCount = bookmarks.filter(
    (b) => b.media_type !== 'music' && !b.artist
  ).length;
  const musicCount = bookmarks.filter(
    (b) => b.media_type === 'music' || !!b.artist
  ).length;

  if (loading) return <div style={styles.loading}>Loading collection...</div>;

  return (
    <div style={styles.container}>
      {/* Header & Toggle Controls */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>My Collection 📌</h2>
          <p style={styles.subtitle}>
            Your saved movies and bookmarked music tracks
          </p>
        </div>

        {/* Toggle Switch */}
        <div style={styles.toggleContainer}>
          <button
            type="button"
            style={{
              ...styles.toggleBtn,
              ...(activeTab === 'all' ? styles.toggleBtnActive : {}),
            }}
            onClick={() => setActiveTab('all')}
          >
            <Layers size={14} />
            All <span style={styles.badge}>{bookmarks.length}</span>
          </button>

          <button
            type="button"
            style={{
              ...styles.toggleBtn,
              ...(activeTab === 'movie' ? styles.toggleBtnActive : {}),
            }}
            onClick={() => setActiveTab('movie')}
          >
            <Film size={14} />
            Movies <span style={styles.badge}>{movieCount}</span>
          </button>

          <button
            type="button"
            style={{
              ...styles.toggleBtn,
              ...(activeTab === 'music' ? styles.toggleBtnActive : {}),
            }}
            onClick={() => setActiveTab('music')}
          >
            <Music size={14} />
            Music <span style={styles.badge}>{musicCount}</span>
          </button>
        </div>
      </div>

      {/* Grid Display */}
      {filteredBookmarks.length === 0 ? (
        <div style={styles.emptyState}>
          <p>
            No saved{' '}
            {activeTab === 'all'
              ? 'items'
              : activeTab === 'movie'
              ? 'movies'
              : 'music tracks'}{' '}
            yet.
          </p>
          <span style={styles.emptySubtext}>
            Start swiping on Discover to save items!
          </span>
        </div>
      ) : (
        <div style={styles.grid}>
          {filteredBookmarks.map((bm) => {
            const isMusic = bm.media_type === 'music' || !!bm.artist;

            return (
              <div key={bm.id} style={styles.card}>
                <div style={styles.posterWrapper}>
                  <img
                    src={
                      bm.poster_url ||
                      'https://via.placeholder.com/300x450?text=No+Cover'
                    }
                    alt={bm.title}
                    style={styles.poster}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        'https://via.placeholder.com/300x450?text=No+Cover';
                    }}
                  />
                </div>

                <div style={styles.cardDetails}>
                  <h4 style={styles.itemTitle}>{bm.title}</h4>

                  {isMusic ? (
                    <p style={styles.artistName}>
                      {bm.artist || bm.overview || 'Unknown Artist'}
                    </p>
                  ) : (
                    bm.rating && (
                      <div style={styles.rating}>
                        <Star size={14} fill="#f59e0b" color="#f59e0b" />
                        <span style={styles.ratingValue}>
                          {parseFloat(bm.rating).toFixed(1)}
                        </span>
                      </div>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(bm.id)}
                    style={styles.btnDelete}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Built-in Styles
const styles = {
  container: {
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '24px 16px',
    color: '#ffffff',
  },
  header: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '28px',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
    paddingBottom: '16px',
  },
  title: {
    fontSize: '28px',
    fontWeight: '800',
    margin: 0,
    letterSpacing: '-0.5px',
  },
  subtitle: {
    margin: '4px 0 0 0',
    fontSize: '14px',
    color: '#a1a1aa',
  },
  toggleContainer: {
    display: 'inline-flex',
    backgroundColor: '#18181b',
    padding: '4px',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.1)',
  },
  toggleBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#a1a1aa',
    fontSize: '14px',
    fontWeight: '600',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  toggleBtnActive: {
    backgroundColor: '#27272a',
    color: '#ffffff',
    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
  },
  badge: {
    fontSize: '11px',
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: '2px 6px',
    borderRadius: '10px',
  },
  loading: {
    padding: '40px',
    textAlign: 'center',
    color: '#a1a1aa',
  },
  emptyState: {
    textAlign: 'center',
    padding: '60px 20px',
    backgroundColor: '#121214',
    borderRadius: '16px',
    border: '1px dashed rgba(255,255,255,0.1)',
  },
  emptySubtext: {
    fontSize: '13px',
    color: '#71717a',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '20px',
  },
  card: {
    backgroundColor: '#18181b',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '1px solid rgba(255,255,255,0.08)',
    display: 'flex',
    flexDirection: 'column',
    transition: 'transform 0.2s ease',
  },
  posterWrapper: {
    position: 'relative',
    aspectRatio: '2/3',
    backgroundColor: '#09090b',
  },
  poster: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  cardDetails: {
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
  },
  itemTitle: {
    margin: '0 0 4px 0',
    fontSize: '15px',
    fontWeight: '700',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  artistName: {
    margin: '0 0 12px 0',
    fontSize: '13px',
    color: '#a1a1aa',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  rating: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    marginBottom: '12px',
  },
  ratingValue: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#f59e0b',
  },
  btnDelete: {
    marginTop: 'auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '8px',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    color: '#ef4444',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
  },
};