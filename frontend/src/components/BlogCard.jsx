import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../api/axios';
import { getTextStats, stripMarkdown } from '../utils/blogConstants';

const PREVIEW_LIMIT = 300;

export default function BlogCard({
  blog,
  onToggleWishlist,
  isWishlisted = false,
  actionLabel,
  onAction,
  onTagClick,
}) {
  const [expanded, setExpanded] = useState(false);
  const plainDescription = stripMarkdown(blog.desc || '');
  const isLong = plainDescription.length > PREVIEW_LIMIT;
  const readTime = blog.readTimeMinutes || getTextStats(blog.desc).readTimeMinutes;
  const detailPath = `/blogs/${blog.slug || blog._id}`;

  const displayedText =
    expanded || !isLong
      ? plainDescription
      : `${plainDescription.slice(0, PREVIEW_LIMIT)}...`;

  return (
    <div className="card shadow-sm border-0 mb-3 overflow-hidden">
      {blog.coverImage && (
        <Link to={detailPath}>
          <img
            src={getImageUrl(blog.coverImage)}
            alt={blog.title}
            className="blog-card-cover"
          />
        </Link>
      )}

      <div className="card-body">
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

        <div className="d-flex justify-content-between align-items-start gap-2">
          <h5 className="card-title blog-title-font mb-2">
            <Link to={detailPath} className="text-decoration-none text-reset">
              {blog.title}
            </Link>
          </h5>
          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(blog._id)}
              className={`btn btn-sm ${
                isWishlisted ? 'btn-danger' : 'btn-outline-danger'
              }`}
              title={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <i className={`bi ${isWishlisted ? 'bi-heart-fill' : 'bi-heart'}`} />
            </button>
          )}
          {onAction && (
            <button
              type="button"
              onClick={() => onAction(blog._id)}
              className="btn btn-sm btn-outline-danger"
            >
              {actionLabel || 'Remove'}
            </button>
          )}
        </div>

        <p className="card-text text-secondary">{displayedText}</p>

        {Array.isArray(blog.tags) && blog.tags.length > 0 && (
          <div className="d-flex flex-wrap gap-1 mb-3">
            {blog.tags.map((tag) =>
              onTagClick ? (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick(tag)}
                  className="btn btn-sm btn-light border py-0 px-2 text-primary"
                >
                  #{tag}
                </button>
              ) : (
                <span key={tag} className="badge bg-light text-primary border">
                  #{tag}
                </span>
              )
            )}
          </div>
        )}

        <div className="d-flex align-items-center gap-2 mb-2">
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="btn btn-light btn-sm border"
            >
              {expanded ? 'Read less' : 'Read more'}
            </button>
          )}
          <Link to={detailPath} className="btn btn-outline-primary btn-sm">
            View Full Blog
          </Link>
        </div>

        <div className="d-flex justify-content-between align-items-center text-muted small pt-2 border-top">
          <span>
            <strong>Created By:</strong> {blog.createBy}
          </span>
          {blog.createDate && (
            <span>{new Date(blog.createDate).toLocaleDateString()}</span>
          )}
        </div>
      </div>
    </div>
  );
}
