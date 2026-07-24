const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';
const ITUNES_BASE_URL = 'https://itunes.apple.com/search';

/// Add or keep a list of reliable search terms
const MUSIC_SEARCH_TERMS = [
  'pop', 'rock', 'hip hop', 'jazz', 'afrobeats', 'indie', 
  'r&b', 'dance', 'electronic', 'reggae', 'latin', '80s', '90s'
];

// Fallback track in case iTunes API is unreachable or rate-limited
const FALLBACK_TRACK = {
  id: '1440841349',
  trackId: 1440841349,
  title: 'Blinding Lights',
  trackName: 'Blinding Lights',
  artistName: 'The Weeknd',
  collectionName: 'After Hours',
  primaryGenreName: 'R&B/Soul',
  releaseDate: '2019-11-29T08:00:00Z',
  artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bf/12/30/bf12301a-6401-eb47-ef92-0b0c27f32997/19UMGIM98284.rgb.jpg/100x100bb.jpg',
  previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/a9/32/30/a93230b4-eb20-9276-f331-b45cb0635467/mzaf_10926716075677590209.plus.aac.p.m4a',
  media_type: 'music',
};

/**
 * Fetch a random TMDB movie with YouTube trailer
 */
export async function fetchRandomMovie() {
  try {
    const randomPage = Math.floor(Math.random() * 10) + 1;
    const response = await fetch(
      `${BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}&page=${randomPage}`
    );
    
    if (!response.ok) throw new Error('Failed to fetch movies');

    const data = await response.json();
    const movies = data.results.filter(m => m.overview && (m.backdrop_path || m.poster_path));
    
    if (movies.length === 0) return null;

    const selectedMovie = movies[Math.floor(Math.random() * movies.length)];

    // Fetch official video trailers for the selected movie
    const videoResponse = await fetch(
      `${BASE_URL}/movie/${selectedMovie.id}/videos?api_key=${TMDB_API_KEY}`
    );

    let trailerKey = null;
    if (videoResponse.ok) {
      const videoData = await videoResponse.json();
      // Find official YouTube Trailer or Teaser
      const trailer = videoData.results.find(
        v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
      );
      if (trailer) {
        trailerKey = trailer.key;
      }
    }

    return {
      ...selectedMovie,
      media_type: 'movie',
      trailerKey, // YouTube video ID key (e.g. "dQw4w9WgXcQ")
    };
  } catch (error) {
    console.error('TMDB API Error:', error);
    return null;
  }
}

export async function fetchRandomMusicTrack(attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      const randomTerm = MUSIC_SEARCH_TERMS[Math.floor(Math.random() * MUSIC_SEARCH_TERMS.length)];
      
      // Include media=music&entity=song for reliable results
      const response = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(randomTerm)}&media=music&entity=song&limit=50`
      );

      if (!response.ok) throw new Error('Failed to fetch music from iTunes');

      const data = await response.json();

      // Filter tracks with preview URLs and artwork
      const tracks = (data.results || []).filter(
        track => track.previewUrl && track.artworkUrl100
      );

      if (tracks.length > 0) {
        const selectedTrack = tracks[Math.floor(Math.random() * tracks.length)];
        return {
          id: String(selectedTrack.trackId),
          trackId: selectedTrack.trackId,
          title: selectedTrack.trackName,
          trackName: selectedTrack.trackName,
          artistName: selectedTrack.artistName,
          collectionName: selectedTrack.collectionName,
          primaryGenreName: selectedTrack.primaryGenreName,
          releaseDate: selectedTrack.releaseDate,
          artworkUrl100: selectedTrack.artworkUrl100,
          previewUrl: selectedTrack.previewUrl,
          media_type: 'music',
        };
      }
    } catch (error) {
      console.warn(`iTunes API attempt ${i + 1} failed:`, error);
    }
  }

  // Fallback if all retry attempts fail
  console.warn('Returning fallback music track after failed retries.');
  return FALLBACK_TRACK;
}

/**
 * Unified helper function to fetch either Movie or Music based on the current mode
 * @param {'movie' | 'music'} mode 
 */
export async function fetchMysteryItem(mode = 'movie') {
  if (mode === 'music') {
    return await fetchRandomMusicTrack();
  }
  return await fetchRandomMovie();
}