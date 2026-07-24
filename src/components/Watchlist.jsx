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
      {/* Embedded CSS for responsive media queries */}
      <style>{`
        .watchlist-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: 14px;
        }

        .watchlist-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 24px;
          border-bottom: 1px solid rgba(255,255,255,0.1);
          padding-bottom: 16px;
        }

        .watchlist-toggle-container {
          display: flex;
          background-color: #18181b;
          padding: 4px;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.1);
          overflow-x: auto;
          max-width: 100%;
        }

        /* Mobile specific adjustments (phones under 480px) */
        @media (max-width: 480px) {
          .watchlist-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
          }

          .watchlist-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
            margin-bottom: 18px;
            padding-bottom: 12px;
          }

          .watchlist-toggle-container {
            width: 100%;
            justify-content: space-between;
          }

          .watchlist-toggle-btn {
            padding: 6px 10px !important;
            font-size: 12px !important;
            flex: 1;
            justify-content: center;
          }

          .watchlist-title {
            font-size: 22px !important;
          }

          .watchlist-subtitle {
            font-size: 12px !important;
          }
        }

        /* Extra small phones (<= 360px) */
        @media (max-width: 360px) {
          .watchlist-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
          }
        }
      `}</style>

      {/* Header & Toggle Controls */}
      <div className="watchlist-header">
        <div>
          <h2 style={styles.title} className="watchlist-title">
            My Collection 📌
          </h2>
          <p style={styles.subtitle} className="watchlist-subtitle">
            Your saved movies and bookmarked music tracks
          </p>
        </div>

        {/* Toggle Switch */}
        <div className="watchlist-toggle-container">
          <button
            type="button"
            className="watchlist-toggle-btn"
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
            className="watchlist-toggle-btn"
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
            className="watchlist-toggle-btn"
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
        <div className="watchlist-grid">
          {filteredBookmarks.map((bm) => {
            const isMusic = bm.media_type === 'music' || !!bm.artist;

            return (
              <div key={bm.id} style={styles.card}>
                <div style={styles.posterWrapper}>
                  <img
                    src={
                      bm.poster_url ||
                      'https://via.placeholder.com/300x200?text=No+Cover'
                    }
                    alt={bm.title}
                    style={styles.poster}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        'https://via.placeholder.com/300x200?text=No+Cover';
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
                        <Star size={12} fill="#f59e0b" color="#f59e0b" />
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
                    <Trash2 size={13} /> Remove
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
    padding: '16px 12px',
    color: '#ffffff',
  },
  title: {
    fontSize: '26px',
    fontWeight: '800',
    margin: 0,
    letterSpacing: '-0.5px',
  },
  subtitle: {
    margin: '4px 0 0 0',
    fontSize: '13px',
    color: '#a1a1aa',
  },
  toggleBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    padding: '7px 14px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#a1a1aa',
    fontSize: '13px',
    fontWeight: '600',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    whiteSpace: 'nowrap',
  },
  toggleBtnActive: {
    backgroundColor: '#27272a',
    color: '#ffffff',
    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
  },
  badge: {
    fontSize: '10px',
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: '1px 5px',
    borderRadius: '10px',
  },
  loading: {
    padding: '40px',
    textAlign: 'center',
    color: '#a1a1aa',
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px 16px',
    backgroundColor: '#121214',
    borderRadius: '16px',
    border: '1px dashed rgba(255,255,255,0.1)',
  },
  emptySubtext: {
    fontSize: '12px',
    color: '#71717a',
  },
  card: {
    backgroundColor: '#18181b',
    borderRadius: '10px',
    overflow: 'hidden',
    border: '1px solid rgba(255,255,255,0.08)',
    display: 'flex',
    flexDirection: 'column',
  },
  posterWrapper: {
    position: 'relative',
    aspectRatio: '16/10', // Changed from 2/3 to 16/10 to significantly reduce vertical card height
    backgroundColor: '#09090b',
  },
  poster: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  cardDetails: {
    padding: '8px 10px 10px 10px',
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
  },
  itemTitle: {
    margin: '0 0 2px 0',
    fontSize: '13px',
    fontWeight: '700',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  artistName: {
    margin: '0 0 6px 0',
    fontSize: '11px',
    color: '#a1a1aa',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  rating: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    marginBottom: '6px',
  },
  ratingValue: {
    fontSize: '11px',
    fontWeight: '600',
    color: '#f59e0b',
  },
  btnDelete: {
    marginTop: 'auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    padding: '6px',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    color: '#fca5a5',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '11px',
    fontWeight: '600',
  },
};