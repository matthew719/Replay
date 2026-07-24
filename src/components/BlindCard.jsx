import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Eye, EyeOff, Bookmark, X, Sparkles, Star, Play, Pause, Film, Music } from 'lucide-react';

export default function BlindCard({
  item,
  movie,
  mediaType,
  onToggleMediaType,
  // Fallbacks for backward compatibility
  mode,
  onModeChange,
  userId,
  onNext,
}) {
  // Support either 'item' or 'movie' prop
  const activeItem = item || movie;

  // Unified mode state matching App.jsx props
  const currentMode = mediaType || mode || activeItem?.media_type || 'movie';
  const handleToggle = onToggleMediaType || onModeChange;

  const [revealed, setRevealed] = useState(false);
  const [playingMedia, setPlayingMedia] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [swipeAction, setSwipeAction] = useState(null);

  const startPos = useRef({ x: 0, y: 0 });
  const audioRef = useRef(null);

  // Dynamic Property Resolution
  const isMusic = currentMode === 'music';

  const title = activeItem?.title || activeItem?.trackName || 'Untitled Mystery';
  const subTitle = activeItem?.artistName || activeItem?.overview || '';
  const rating = activeItem?.vote_average ? activeItem.vote_average.toFixed(1) : null;

  // Artwork / Poster Fallbacks
  const posterUrl = activeItem?.artworkUrl100
    ? activeItem.artworkUrl100.replace('100x100bb', '600x600bb') // High-res iTunes artwork
    : activeItem?.poster_path || activeItem?.backdrop_path
    ? `https://image.tmdb.org/t/p/w500${activeItem.poster_path || activeItem.backdrop_path}`
    : 'https://via.placeholder.com/500x500?text=Mystery+Item';

  // Preview Sources
  const previewAudio = activeItem?.previewUrl;
  const videoKey = activeItem?.trailerKey;

  // Reset internal card state & cleanup media on change or unmount
  useEffect(() => {
    setRevealed(false);
    setPlayingMedia(false);
    setDragOffset({ x: 0, y: 0 });
    setSwipeAction(null);
    setSaving(false);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [activeItem, currentMode]);

  if (!activeItem) {
    return (
      <div className="discover-wrapper">
        <div className="mode-toggle-container">
          <button
            type="button"
            className={`btn-mode ${currentMode === 'movie' ? 'active' : ''}`}
            onClick={() => handleToggle && handleToggle('movie')}
          >
            <Film size={16} /> Movies
          </button>
          <button
            type="button"
            className={`btn-mode ${currentMode === 'music' ? 'active' : ''}`}
            onClick={() => handleToggle && handleToggle('music')}
          >
            <Music size={16} /> Music
          </button>
        </div>
        <div className="blind-card empty-state">
          <p>Finding a new mystery {isMusic ? 'track' : 'title'}...</p>
        </div>
      </div>
    );
  }

  // Pointer Event Handlers for Swiping
  const handlePointerDown = (e) => {
    if (playingMedia) return;
    // Capture pointer so movement outside the card frame is still tracked
    e.currentTarget.setPointerCapture(e.pointerId);
    startPos.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startPos.current.x;
    const dy = e.clientY - startPos.current.y;
    setDragOffset({ x: dx, y: dy });

    if (dx > 80) setSwipeAction('save');
    else if (dx < -80) setSwipeAction('skip');
    else setSwipeAction(null);
  };

  const handlePointerUp = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignored if capture was lost
    }

    if (dragOffset.x > 120) {
      handleSaveAndNext();
    } else if (dragOffset.x < -120) {
      handleSkipAndNext();
    } else {
      setDragOffset({ x: 0, y: 0 });
      setSwipeAction(null);
    }
  };

  // Save Bookmark to Supabase
  const handleSaveAndNext = async () => {
    setSaving(true);
    try {
      if (userId) {
        const itemId = String(activeItem.id || activeItem.trackId || Date.now());
        const { error } = await supabase.from('bookmarks').insert([
          {
            user_id: userId,
            item_id: itemId,
            title: title,
            poster_url: posterUrl,
            rating: rating ? parseFloat(rating) : null,
            overview: isMusic
              ? `Artist: ${activeItem.artistName || 'Unknown'} | Album: ${activeItem.collectionName || 'Single'}`
              : subTitle,
            media_type: isMusic ? 'music' : 'movie',
          },
        ]);

        if (error) console.error('Supabase Insert Error:', error.message);
      }
    } catch (err) {
      console.error('Error saving bookmark:', err);
    } finally {
      resetAndNext();
    }
  };

  const handleSkipAndNext = () => {
    resetAndNext();
  };

  const resetAndNext = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setPlayingMedia(false);
    if (onNext) onNext();
  };

  const rotation = dragOffset.x * 0.08;
  const opacity = Math.max(1 - Math.abs(dragOffset.x) / 500, 0.4);

  return (
    <div className="discover-wrapper">
      {/* Mode Toggle Switcher */}
      <div className="mode-toggle-container">
        <button
          type="button"
          className={`btn-mode ${currentMode === 'movie' ? 'active' : ''}`}
          onClick={() => {
            setPlayingMedia(false);
            if (handleToggle) handleToggle('movie');
          }}
        >
          <Film size={16} /> Movies
        </button>
        <button
          type="button"
          className={`btn-mode ${currentMode === 'music' ? 'active' : ''}`}
          onClick={() => {
            setPlayingMedia(false);
            if (handleToggle) handleToggle('music');
          }}
        >
          <Music size={16} /> Music
        </button>
      </div>

      {/* Container for Relative Swipe Indicator Overlays */}
      <div className="card-outer-wrapper">
        <div className={`swipe-badge save-badge ${swipeAction === 'save' ? 'visible' : ''}`}>
          <Bookmark size={20} /> KEEP
        </div>
        <div className={`swipe-badge skip-badge ${swipeAction === 'skip' ? 'visible' : ''}`}>
          <X size={20} /> PASS
        </div>

        {/* Main Swipeable Card */}
        <div
          className={`blind-card ${isDragging ? 'dragging' : ''}`}
          style={{
            transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${rotation}deg)`,
            opacity: opacity,
            touchAction: 'none',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <div className="card-badge">
            {isMusic ? <Music size={14} /> : <Sparkles size={14} />}
            <span>{isMusic ? 'Mystery Track Preview' : 'Mystery Trailer'}</span>
          </div>

          {/* Media Frame */}
          <div className={`poster-frame ${!revealed && !playingMedia ? 'blurred' : ''}`}>
            {playingMedia ? (
              isMusic && previewAudio ? (
                <div className="audio-preview-container">
                  <img src={posterUrl} alt="Album Cover" className="teaser-image" draggable="false" />
                  <div className="audio-overlay-controls">
                    <audio ref={audioRef} src={previewAudio} autoPlay loop />
                    <button
                      type="button"
                      className="btn-audio-toggle"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        if (audioRef.current?.paused) {
                          audioRef.current.play();
                        } else {
                          audioRef.current?.pause();
                        }
                      }}
                    >
                      <Pause size={28} />
                    </button>
                    <span className="playing-label">Playing Audio Sample...</span>
                  </div>
                </div>
              ) : videoKey ? (
                <iframe
                  className="trailer-video"
                  src={`https://www.youtube-nocookie.com/embed/${videoKey}?autoplay=1&playsinline=1&enablejsapi=1&rel=0`}
                  title="Movie Teaser Preview"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              ) : (
                <img src={posterUrl} alt="Teaser" className="teaser-image" draggable="false" />
              )
            ) : (
              <>
                <img src={posterUrl} alt="Teaser" className="teaser-image" draggable="false" />
                {!revealed && (
                  <div className="blur-overlay">
                    {previewAudio || videoKey ? (
                      <button
                        type="button"
                        className="btn-play-preview"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => setPlayingMedia(true)}
                      >
                        <Play size={24} fill="#ffffff" />
                        <span>{isMusic ? 'Listen to mystery track' : 'Watch Mystery Trailer'}</span>
                      </button>
                    ) : (
                      <p className="hidden-label">Title Hidden</p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Details & Controls */}
          <div className="card-content">
            <div className="title-reveal-box">
              {revealed ? (
                <>
                  <h2 className="movie-title">{title}</h2>
                  {isMusic && activeItem.artistName && (
                    <p className="artist-name">By {activeItem.artistName}</p>
                  )}
                  {!isMusic && rating && (
                    <div className="rating-tag">
                      <Star size={13} fill="#f59e0b" color="#f59e0b" />
                      <span>{rating} / 10</span>
                    </div>
                  )}
                </>
              ) : (
                <h2 className="movie-title redacted">
                  ███████████████
                </h2>
              )}
            </div>

            <p className="movie-overview">
              {isMusic
                ? revealed
                  ? `Genre: ${activeItem.primaryGenreName || 'Music'} • Album: ${activeItem.collectionName || 'Single'}`
                  : `Genre: ${activeItem.primaryGenreName || 'Music'} • Release Year: ${activeItem.releaseDate ? activeItem.releaseDate.substring(0, 4) : 'N/A'}`
                : subTitle}
            </p>

            <div className="card-mid-actions">
              <button
                type="button"
                className={`btn-reveal ${revealed ? 'active' : ''}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setRevealed(!revealed)}
              >
                {revealed ? (
                  <>
                    <EyeOff size={15} /> Hide Identity
                  </>
                ) : (
                  <>
                    <Eye size={15} /> Reveal Title
                  </>
                )}
              </button>

              {playingMedia && (
                <button
                  type="button"
                  className="btn-stop-preview"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    if (audioRef.current) audioRef.current.pause();
                    setPlayingMedia(false);
                  }}
                >
                  <Pause size={15} /> Stop Preview
                </button>
              )}
            </div>
          </div>

          {/* Action Controls */}
          <div className="card-actions">
            <button
              type="button"
              className="btn-action btn-skip"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleSkipAndNext}
            >
              <X size={20} /> Pass
            </button>

            <button
              type="button"
              className="btn-action btn-save"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleSaveAndNext}
              disabled={saving}
            >
              {saving ? (
                <span className="spinner-inline"></span>
              ) : (
                <>
                  <Bookmark size={20} /> Bookmark
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}