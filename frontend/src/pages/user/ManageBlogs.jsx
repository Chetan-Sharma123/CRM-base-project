import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage, getImageUrl } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import Navbar from '../../components/Navbar';
import Pagination from '../../components/Pagination';
import { useToast } from '../../context/toastContextValue';
import { BLOG_CATEGORIES, stripMarkdown } from '../../utils/blogConstants';

export default function ManageBlogs() {
  const { showToast } = useToast();
  const [blogs, setBlogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadMyBlogs() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '5',
          status: statusFilter,
          category: categoryFilter,
        });
        if (appliedSearch) {
          params.set('search', appliedSearch);
        }

        const response = await api.get(`/blogs/my?${params.toString()}`);
        if (active) {
          const { blogs: list, pagination } = response.data.data;
          setBlogs(list || []);
          setTotalPages(pagination?.totalPages || 1);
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

    loadMyBlogs();
    return () => {
      active = false;
    };
  }, [page, appliedSearch, statusFilter, categoryFilter]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  function handleClearSearch() {
    setSearchInput('');
    if (appliedSearch) {
      setLoading(true);
      setPage(1);
      setAppliedSearch('');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const response = await api.delete(`/blogs/${deleteTarget._id}`);
      setBlogs((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      showToast(response.data.message);
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 className="mb-0">Blog Management</h3>
          <Link to="/manage-blogs/new" className="btn btn-success">
            <i className="bi bi-plus-lg me-1" />
            Add New Blog
          </Link>
        </div>

        <form onSubmit={handleSearchSubmit} className="row g-2 mb-3">
          <div className="col-md-5">
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Search your blogs or tags..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={handleClearSearch}
                >
                  <i className="bi bi-x-lg" />
                </button>
              )}
              <button type="submit" className="btn btn-primary">
                <i className="bi bi-search" />
              </button>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="col-6 col-md-4">
            <select
              className="form-select"
              value={categoryFilter}
              onChange={(e) => {
                setLoading(true);
                setPage(1);
                setCategoryFilter(e.target.value);
              }}
            >
              <option value="all">All Categories</option>
              {BLOG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </form>

        <AlertMessage type="danger" message={error} onClose={() => setError('')} />

        {loading ? (
          <LoadingSpinner label="Loading your blogs..." />
        ) : (
          <>
            <div className="card border-0 shadow-sm">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>S.NO.</th>
                      <th>Cover</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Read Time</th>
                      <th>Created Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {blogs.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-4 text-muted">
                          No records found.
                        </td>
                      </tr>
                    ) : (
                      blogs.map((blog, index) => {
                        const plainPreview = stripMarkdown(blog.desc);
                        return (
                          <tr key={blog._id}>
                            <td>{(page - 1) * 5 + index + 1}</td>
                            <td>
                              {blog.coverImage ? (
                                <img
                                  src={getImageUrl(blog.coverImage)}
                                  alt={blog.title}
                                  className="blog-table-thumb"
                                />
                              ) : (
                                <span className="text-muted small">—</span>
                              )}
                            </td>
                            <td style={{ maxWidth: '280px' }}>
                              <div className="fw-semibold d-flex align-items-center gap-1">
                                {blog.isFeatured && (
                                  <i
                                    className="bi bi-pin-angle-fill text-warning"
                                    title="Pinned"
                                  />
                                )}
                                <Link
                                  to={`/blogs/${blog.slug || blog._id}`}
                                  className="text-decoration-none"
                                >
                                  {blog.title}
                                </Link>
                              </div>
                              <div className="text-muted small text-truncate">
                                {plainPreview}
                              </div>
                            </td>
                            <td>
                              <span className="badge bg-primary-subtle text-primary">
                                {blog.category || 'General'}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  blog.status === 'draft' ? 'bg-secondary' : 'bg-success'
                                }`}
                              >
                                {blog.status || 'published'}
                              </span>
                            </td>
                            <td className="small text-muted">
                              {blog.readTimeMinutes || 1} min
                            </td>
                            <td>{new Date(blog.createDate).toLocaleDateString()}</td>
                            <td>
                              <div className="d-flex gap-2">
                                <Link
                                  to={`/manage-blogs/edit/${blog._id}`}
                                  className="btn btn-sm btn-edit"
                                >
                                  <i className="bi bi-pencil-square" />
                                  <span>Edit</span>
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(blog)}
                                  className="btn btn-sm btn-danger"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => {
                setLoading(true);
                setPage(nextPage);
              }}
            />
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Blog"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"?`
            : ''
        }
        confirmText="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
