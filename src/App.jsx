import { useState, useReducer, useMemo, useCallback } from 'react';
import { useFetchPhotos } from './hooks/useFetchPhotos';

/**
 * Reducer function for managing user's favorite photos.
 * 
 * Why useReducer is used here instead of useState:
 * useReducer is ideal for state logic that involves multiple sub-values, complex updates,
 * or side effects (like synchronizing with localStorage) that must happen transactionally.
 * Here, we consolidate state updating and localStorage persistence in a single, predictable block.
 */
export function favoritesReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_FAVORITE': {
      const photoId = action.payload;
      const exists = state.includes(photoId);
      const updatedState = exists
        ? state.filter((id) => id !== photoId)
        : [...state, photoId];

      // Save the updated list back to localStorage to persist choices across page refreshes
      localStorage.setItem('gallery_favorites', JSON.stringify(updatedState));
      return updatedState;
    }
    default:
      return state;
  }
}

/**
 * Lazy initializer function for the favorites reducer.
 * Retrieves initial state from localStorage if present, else defaults to an empty array.
 */
const initFavorites = (initialValue) => {
  try {
    const saved = localStorage.getItem('gallery_favorites');
    return saved ? JSON.parse(saved) : initialValue;
  } catch (error) {
    // Graceful fallback if JSON parsing fails or localStorage is disabled
    console.error('Failed to read favorites from localStorage:', error);
    return initialValue;
  }
};

export default function App() {
  // 1. Manage search query with a single useState
  const [searchTerm, setSearchTerm] = useState('');

  // 2. Fetch photo data, loading state, and error message from custom hook
  const { photos, loading, error } = useFetchPhotos();

  // 3. Setup favorites state and dispatch function via useReducer
  const [favorites, dispatch] = useReducer(favoritesReducer, [], initFavorites);

  /**
   * useCallback memoizes the search input handler.
   * This ensures the function instance remains the same between render cycles,
   * preventing unnecessary re-renders of components that depend on this callback.
   */
  const handleSearchChange = useCallback((e) => {
    setSearchTerm(e.target.value);
  }, []);

  /**
   * useMemo filters the fetched photos array in real time by author name (case-insensitive).
   * It stops the filter loop from running during unrelated UI changes (like toggling favorites),
   * only recalculating when the source 'photos' or the user's 'searchTerm' changes.
   */
  const filteredPhotos = useMemo(() => {
    const query = searchTerm.toLowerCase().trim();
    if (!query) return photos;
    return photos.filter((photo) =>
      photo.author.toLowerCase().includes(query)
    );
  }, [photos, searchTerm]);

  /**
   * Dispatch action helper to toggle favorite state.
   */
  const handleToggleFavorite = useCallback((id) => {
    dispatch({ type: 'TOGGLE_FAVORITE', payload: id });
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      {/* Premium modern header with sticky blur effect */}
      <header className="bg-white border-b px-4 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
  Photo Gallery
</h1>
            <p className="text-sm text-slate-400 mt-1">
              Browse and search photos by author
            </p>
          </div>

          {/* Centered search input field with premium look */}
          <div className="relative w-full max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.602 10.602Z" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Search by author..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all"
            />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow max-w-7xl mx-auto px-4 py-8 w-full">
        {/* Loading Spinner Block */}
        {loading && <Spinner />}

        {/* Error Banner Block */}
        {error && <ErrorBanner message={error} />}

        {/* Responsive Photos Grid */}
        {!loading && !error && (
          <>
            {filteredPhotos.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-slate-400 text-lg">No photos found matching "{searchTerm}"</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredPhotos.map((photo) => (
                  <PhotoCard
                    key={photo.id}
                    photo={photo}
                    isFavorite={favorites.includes(photo.id)}
                    onToggle={handleToggleFavorite}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

    </div>
  );
}

/**
 * Sub-Component: PhotoCard
 * Renders individual photo detail elements, a lazy-loaded image, and togglable favorites button.
 */
function PhotoCard({ photo, isFavorite, onToggle }) {
  // Using a optimized, compressed dimensions format from Picsum for lightning-fast loads
  const gridImageUrl = `https://picsum.photos/id/${photo.id}/600/450`;

  return (
    <div className="group bg-slate-900 border border-slate-900 hover:border-slate-800 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
      {/* Thumbnail section */}
      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-950 relative">
        <img
          src={gridImageUrl}
          alt={`Taken by ${photo.author}`}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Interactive Heart Button overlay */}
        <button
          onClick={() => onToggle(photo.id)}
          className="absolute top-3 right-3 p-2 bg-slate-950/60 backdrop-blur-md rounded-full border border-white/10 hover:bg-slate-900 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className={`w-5 h-5 transition-transform active:scale-75 duration-200 ${isFavorite ? 'fill-rose-500 stroke-rose-500' : 'fill-none stroke-white hover:stroke-rose-400'
              }`}
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
          </svg>
        </button>
      </div>

      {/* Info card footer */}
      <div className="p-4 flex items-center justify-between gap-2">
        <div className="truncate">
          <p className="text-[10px] font-bold text-rose-500 uppercase tracking-widest">Artist</p>
          <h3 className="font-semibold text-slate-200 truncate text-sm" title={photo.author}>
            {photo.author}
          </h3>
        </div>
        <a
          href={photo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 text-slate-500 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors flex-shrink-0"
          title="Source page link"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
          </svg>
        </a>
      </div>
    </div>
  );
}

/**
 * Sub-Component: Spinner
 * Renders an inline Tailwind animation spinner for asynchronous fetching.
 */
function Spinner() {
  return (
    <div className="flex flex-col items-center justify-center py-24 space-y-4">
      <div className="w-10 h-10 border-4 border-slate-800 border-t-rose-500 rounded-full animate-spin"></div>
      <p className="text-slate-400 font-medium text-xs tracking-widest animate-pulse">LOADING GALLERY...</p>
    </div>
  );
}

/**
 * Sub-Component: ErrorBanner
 * Renders error alert block in case API retrieval fails.
 */
function ErrorBanner({ message }) {
  return (
    <div className="max-w-xl mx-auto my-12 p-5 bg-rose-950/30 border border-rose-500/20 rounded-2xl flex items-start space-x-3 text-left">
      <span className="p-1.5 bg-rose-500/10 rounded-lg text-rose-400">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
        </svg>
      </span>
      <div>
        <h4 className="font-bold text-rose-200 text-sm">Failed to Load Gallery</h4>
        <p className="text-rose-400/80 text-xs mt-0.5">{message}</p>
      </div>
    </div>
  );
}
