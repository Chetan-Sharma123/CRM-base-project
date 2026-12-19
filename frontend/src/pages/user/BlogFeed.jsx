import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import BlogCard from '../../components/BlogCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import Navbar from '../../components/Navbar';
import Pagination from '../../components/Pagination';
import { useToast } from '../../context/toastContextValue';
import { BLOG_CATEGORIES } from '../../utils/blogConstants';

export default function BlogFeed() {
  const { showToast } = useToast();
  const [blogs, setBlogs] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadFeed() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '4',
          sort,
        });
        if (appliedSearch) params.set('search', appliedSearch);
        if (category !== 'all') params.set('category', category);
        if (selectedTag) params.set('tag', selectedTag);

        const [blogsRes, wishlistRes] = await Promise.all([
          api.get(`/blogs?${params.toString()}`),
          api.get('/wishlist'),
        ]);

        if (!active) return;
        const { blogs: list, pagination } = blogsRes.data.data;
        const savedItems = wishlistRes.data.data.items || [];
        setBlogs(list);
        setTotalPages(pagination.totalPages);
        setWishlistIds(new Set(savedItems.map((item) => item.blog._id)));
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

    loadFeed();
    return () => {
      active = false;
    };
  }, [page, appliedSearch, category, selectedTag, sort]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  function handleClearSearch() {
    setSearchInput('');
    if (appliedSearch) {
      setLoading(true);
      setError('');
      setPage(1);
      setAppliedSearch('');
    }
  }

  function handleCategoryChange(e) {
    setLoading(true);
    setError('');
    setPage(1);
    setCategory(e.target.value);
  }

  function handleSortChange(e) {
    setLoading(true);
    setError('');
    setPage(1);
    setSort(e.target.value);
  }

  function handleTagClick(tag) {
    setLoading(true);
    setError('');
    setPage(1);
    setSelectedTag((prev) => (prev === tag ? '' : tag));
  }

  function handlePageChange(nextPage) {
    setLoading(true);
    setError('');
    setPage(nextPage);
  }

  async function handleToggleWishlist(blogId) {
    const alreadySaved = wishlistIds.has(blogId);

    try {
      if (alreadySaved) {
        await api.delete(`/wishlist/${blogId}`);
        setWishlistIds((prev) => {
          const next = new Set(prev);
          next.delete(blogId);
          return next;
        });
        showToast('Removed from wishlist.', 'info');
      } else {
        await api.post(`/wishlist/${blogId}`);
        setWishlistIds((prev) => new Set(prev).add(blogId));
        showToast('Added to wishlist.');
      }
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
            <h2 className="text-center text-success mb-4">Reading Blogs</h2>

            <form onSubmit={handleSearchSubmit} className="row g-2 mb-3">
              <div className="col-md-5">
                <div className="input-group">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search title, tag, or author..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  {searchInput && (
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={handleClearSearch}
                      title="Clear search"
                    >
                      <i className="bi bi-x-lg" />
                    </button>
                  )}
                  <button type="submit" className="btn btn-primary">
                    <i className="bi bi-search" />
                  </button>
                </div>
              </div>

              <div className="col-6 col-md-4">
                <select className="form-select" value={category} onChange={handleCategoryChange}>
                  <option value="all">All Categories</option>
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-md-3">
                <select className="form-select" value={sort} onChange={handleSortChange}>
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                </select>
              </div>
            </form>

            {selectedTag && (
              <div className="mb-3 d-flex align-items-center gap-2">
                <span className="small text-muted">Filtered by tag:</span>
                <span className="badge bg-primary d-inline-flex align-items-center gap-1">
                  #{selectedTag}
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    style={{ fontSize: '0.55rem' }}
                    aria-label="Clear tag filter"
                    onClick={() => handleTagClick(selectedTag)}
                  />
                </span>
              </div>
            )}

            <AlertMessage type="danger" message={error} onClose={() => setError('')} />

            {loading ? (
              <LoadingSpinner label="Loading blogs..." />
            ) : blogs.length === 0 ? (
              <div className="card border-0 shadow-sm p-4 text-center text-muted">
                No published blogs matched your filters.
              </div>
            ) : (
              <>
                {blogs.map((blog) => (
                  <BlogCard
                    key={blog._id}
                    blog={blog}
                    isWishlisted={wishlistIds.has(blog._id)}
                    onToggleWishlist={handleToggleWishlist}
                    onTagClick={handleTagClick}
                  />
                ))}
                <Pagination page={page} totalPages={totalPages} onPageChange={handlePageChange} />
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
