import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import BlogCard from '../../components/BlogCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import Navbar from '../../components/Navbar';
import { useToast } from '../../context/toastContextValue';

export default function Wishlist() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadWishlist() {
      try {
        const response = await api.get('/wishlist');
        if (active) {
          setItems(response.data.data.items || []);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadWishlist();
    return () => {
      active = false;
    };
  }, []);

  async function handleRemove(blogId) {
    try {
      const response = await api.delete(`/wishlist/${blogId}`);
      setItems((prev) => prev.filter((item) => item.blog._id !== blogId));
      showToast(response.data.message, 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    }
  }

  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <h2 className="text-center text-success mb-4">My Wishlist</h2>
            <AlertMessage type="danger" message={error} onClose={() => setError('')} />

            {loading ? (
              <LoadingSpinner label="Loading wishlist..." />
            ) : items.length === 0 ? (
              <div className="card border-0 shadow-sm p-4 text-center text-muted">
                Your wishlist is empty. Click the heart icon on any blog to save it!
              </div>
            ) : (
              items.map((item) => (
                <BlogCard
                  key={item._id}
                  blog={item.blog}
                  actionLabel="Remove"
                  onAction={handleRemove}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
