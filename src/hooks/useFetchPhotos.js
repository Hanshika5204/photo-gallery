import { useState, useEffect } from 'react';

/**
 * Custom React hook to handle fetching photos from the Picsum Photos API.
 * Keeps data fetching logic cleanly decoupled from the UI.
 */
export function useFetchPhotos() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Flag to prevent state updates if the component unmounts before fetch finishes
    let isMounted = true;

    async function fetchPhotos() {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch('https://picsum.photos/v2/list?limit=30');
        
        // Check if the response is successful (status code 200-299)
        if (!response.ok) {
          throw new Error(`Failed to fetch photos: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (isMounted) {
          setPhotos(data);
          setLoading(false);
        }
      } catch (err) {
        // If the API call fails or there's a network issue, we catch it here,
        // update our error state with a descriptive message, and stop the loading spinner.
        if (isMounted) {
          setError(err.message || 'An unexpected error occurred while fetching photos.');
          setLoading(false);
        }
      }
    }

    fetchPhotos();

    // Clean up function to set mounted status to false
    return () => {
      isMounted = false;
    };
  }, []);

  // Return the required states object format
  return { photos, loading, error };
}
