import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import BlogCard from '../../components/BlogCard';
import Navbar from '../../components/Navbar';
import Pagination from '../../components/Pagination';
import { BlogListSkeleton } from '../../components/Skeleton';
import { useToast } from '../../context/toastContextValue';
import { BLOG_CATEGORIES } from '../../utils/blogConstants';

export default function BlogFeed() {
  const { showToast } = useToast();
  const [blogs, setBlogs] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [wishlistBusyIds, setWishlistBusyIds] = useState(new Set());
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
    if (wishlistBusyIds.has(blogId)) return;
    const alreadySaved = wishlistIds.has(blogId);

    setWishlistBusyIds((prev) => new Set(prev).add(blogId));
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
    } finally {
      setWishlistBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(blogId);
        return next;
      });
    }
  }

  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="row justify-content-center">
          <div className="col-lg-9">
            <div className="crm-hero-strip p-4 mb-4 shadow-sm d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <span className="badge bg-white bg-opacity-25 text-white mb-2">
                  <i className="bi bi-journals me-1" />
                  Resources Hub
                </span>
                <h3 className="fw-bold mb-1">Articles &amp; Insights</h3>
                <p className="mb-0 text-white-50 small">
                  Read guides, product updates, and CRM best practices from your team.
                </p>
              </div>
              <Link to="/manage-blogs/new" className="btn btn-light fw-semibold text-dark">
                <i className="bi bi-pencil-square me-2 text-primary" />
                Write Article
              </Link>
            </div>

            <div className="crm-surface-card mb-4">
              <form onSubmit={handleSearchSubmit} className="crm-toolbar border-bottom-0">
                <div className="row g-2 align-items-center">
                  <div className="col-md-5">
                    <div className="input-group">
                      <span className="input-group-text bg-light border-end-0 text-muted">
                        <i className="bi bi-search" />
                      </span>
                      <input
                        type="text"
                        className="form-control bg-light border-start-0"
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
                        Search
                      </button>
                    </div>
                  </div>

                  <div className="col-6 col-md-4">
                    <select className="form-select bg-light" value={category} onChange={handleCategoryChange}>
                      <option value="all">All Categories</option>
                      {BLOG_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-6 col-md-3">
                    <select className="form-select bg-light" value={sort} onChange={handleSortChange}>
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                    </select>
                  </div>
                </div>
              </form>
            </div>

            {selectedTag && (
              <div className="mb-3 d-flex align-items-center gap-2">
                <span className="small text-muted">Filtered by tag:</span>
                <span className="soft-pill soft-pill-admin">
                  #{selectedTag}
                  <button
                    type="button"
                    className="btn-close ms-1"
                    style={{ fontSize: '0.5rem' }}
                    aria-label="Clear tag filter"
                    onClick={() => handleTagClick(selectedTag)}
                  />
                </span>
              </div>
            )}

            <AlertMessage type="danger" message={error} onClose={() => setError('')} />

            {loading ? (
              <BlogListSkeleton count={3} />
            ) : blogs.length === 0 ? (
              <div className="crm-surface-card p-5 text-center text-muted">
                <i className="bi bi-newspaper fs-2 d-block mb-2 opacity-50" />
                No published articles matched your filters.
              </div>
            ) : (
              <>
                {blogs.map((blog) => (
                  <BlogCard
                    key={blog._id}
                    blog={blog}
                    isWishlisted={wishlistIds.has(blog._id)}
                    wishlistBusy={wishlistBusyIds.has(blog._id)}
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
