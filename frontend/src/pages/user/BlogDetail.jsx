import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage, getImageUrl } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import MarkdownRenderer from '../../components/MarkdownRenderer';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import { getTextStats } from '../../utils/blogConstants';

export default function BlogDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [blog, setBlog] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      try {
        const [blogRes, wishlistRes] = await Promise.all([
          api.get(`/blogs/${id}`),
          api.get('/wishlist'),
        ]);
        if (!active) return;

        const loadedBlog = blogRes.data.data.blog;
        const saved = wishlistRes.data.data.items || [];
        setBlog(loadedBlog);
        setIsWishlisted(saved.some((item) => item.blog._id === loadedBlog._id));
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

    loadDetail();
    return () => {
      active = false;
    };
  }, [id]);

  const canModify =
    blog &&
    user &&
    (blog.authorId === user._id || blog.createBy === user.email || isAdmin);

  async function handleToggleWishlist() {
    if (!blog) return;
    try {
      if (isWishlisted) {
        await api.delete(`/wishlist/${blog._id}`);
        setIsWishlisted(false);
        showToast('Removed from wishlist.', 'info');
      } else {
        await api.post(`/wishlist/${blog._id}`);
        setIsWishlisted(true);
        showToast('Added to wishlist.');
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    }
  }

  async function handleDelete() {
    if (!blog) return;
    setDeleting(true);
    try {
      const response = await api.delete(`/blogs/${blog._id}`);
      showToast(response.data.message);
      navigate('/blogs', { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  }

  const readTime = blog
    ? blog.readTimeMinutes || getTextStats(blog.desc).readTimeMinutes
    : 1;

  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="mb-3">
              <Link to="/blogs" className="btn btn-outline-secondary btn-sm">
                <i className="bi bi-arrow-left me-1" />
                Back to Blogs
              </Link>
            </div>

            <AlertMessage type="danger" message={error} />

            {loading ? (
              <LoadingSpinner label="Loading blog..." />
            ) : (
              blog && (
                <div className="card border-0 shadow-sm overflow-hidden">
                  {blog.coverImage && (
                    <img
                      src={getImageUrl(blog.coverImage)}
                      alt={blog.title}
                      className="blog-detail-cover"
                    />
                  )}

                  <div className="p-4">
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                      {blog.isFeatured && (
                        <span className="badge bg-warning text-dark">
                          <i className="bi bi-pin-angle-fill me-1" />
                          Pinned
                        </span>
                      )}
                      <span className="badge bg-primary-subtle text-primary">
                        {blog.category || 'General'}
                      </span>
                      <span className="badge bg-light text-secondary border">
                        <i className="bi bi-clock me-1" />
                        {readTime} min read
                      </span>
                      {blog.status === 'draft' && (
                        <span className="badge bg-secondary">Draft</span>
                      )}
                    </div>

                    <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                      <h2 className="blog-title-font mb-0">{blog.title}</h2>
                      <button
                        type="button"
                        onClick={handleToggleWishlist}
                        className={`btn btn-sm ${
                          isWishlisted ? 'btn-danger' : 'btn-outline-danger'
                        }`}
                      >
                        <i className={`bi ${isWishlisted ? 'bi-heart-fill' : 'bi-heart'} me-1`} />
                        {isWishlisted ? 'Saved' : 'Save'}
                      </button>
                    </div>

                    <div className="text-muted small mb-4 pb-2 border-bottom d-flex flex-wrap justify-content-between gap-2">
                      <span>
                        <strong>Author:</strong> {blog.createBy}
                      </span>
                      <span>{new Date(blog.createDate).toLocaleString()}</span>
                    </div>

                    <div className="text-secondary mb-4">
                      <MarkdownRenderer content={blog.desc} />
                    </div>

                    {Array.isArray(blog.tags) && blog.tags.length > 0 && (
                      <div className="d-flex flex-wrap gap-2 mb-4">
                        {blog.tags.map((tag) => (
                          <span key={tag} className="badge bg-light text-primary border">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {canModify && (
                      <div className="d-flex gap-2 pt-3 border-top">
                        <Link
                          to={`/manage-blogs/edit/${blog._id}`}
                          className="btn btn-edit btn-sm"
                        >
                          <i className="bi bi-pencil-square" />
                          <span>Edit Blog</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setShowDeleteModal(true)}
                          className="btn btn-danger btn-sm"
                        >
                          Delete Blog
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={showDeleteModal}
        title="Delete Blog"
        message="Are you sure you want to permanently delete this blog?"
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </>
  );
}
