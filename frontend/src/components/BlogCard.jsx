import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../api/axios';
import { getTextStats, stripMarkdown } from '../utils/blogConstants';

const PREVIEW_LIMIT = 300;

export default function BlogCard({
  blog,
  onToggleWishlist,
  isWishlisted = false,
  wishlistBusy = false,
  actionLabel,
  onAction,
  onTagClick,
}) {
  const [expanded, setExpanded] = useState(false);
  const plainDescription = stripMarkdown(blog.desc || '');
  const isLong = plainDescription.length > PREVIEW_LIMIT;
  const readTime = blog.readTimeMinutes || getTextStats(blog.desc).readTimeMinutes;
  const detailPath = `/blogs/${blog.slug || blog._id}`;
  const authorInitials = (blog.createBy || 'U').slice(0, 2).toUpperCase();

  const displayedText =
    expanded || !isLong
      ? plainDescription
      : `${plainDescription.slice(0, PREVIEW_LIMIT)}...`;

  return (
    <div className="blog-surface-card mb-4">
      {blog.coverImage && (
        <Link to={detailPath}>
          <img
            src={getImageUrl(blog.coverImage)}
            alt={blog.title}
            className="blog-card-cover"
          />
        </Link>
      )}

      <div className="p-4">
        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
          {blog.isFeatured && (
            <span className="soft-pill soft-pill-warning">
              <i className="bi bi-pin-angle-fill" />
              Pinned
            </span>
          )}
          <span className="soft-pill soft-pill-admin">
            {blog.category || 'General'}
          </span>
          <span className="soft-pill soft-pill-secondary">
            <i className="bi bi-clock" />
            {readTime} min read
          </span>
          {blog.status === 'draft' && (
            <span className="soft-pill soft-pill-secondary">Draft</span>
          )}
        </div>

        <div className="d-flex justify-content-between align-items-start gap-3">
          <h4 className="blog-title-font mb-2">
            <Link to={detailPath} className="text-decoration-none text-reset">
              {blog.title}
            </Link>
          </h4>
          {onToggleWishlist && (
            <button
              type="button"
              disabled={wishlistBusy}
              onClick={() => onToggleWishlist(blog._id)}
              className={`btn btn-sm rounded-circle flex-shrink-0 ${
                isWishlisted ? 'btn-danger' : 'btn-outline-danger'
              }`}
              style={{ width: '36px', height: '36px' }}
              title={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              {wishlistBusy ? (
                <span
                  className="spinner-border spinner-border-sm"
                  role="status"
                  aria-hidden="true"
                />
              ) : (
                <i className={`bi ${isWishlisted ? 'bi-heart-fill' : 'bi-heart'}`} />
              )}
            </button>
          )}
          {onAction && (
            <button
              type="button"
              onClick={() => onAction(blog._id)}
              className="btn btn-sm btn-outline-danger flex-shrink-0"
            >
              {actionLabel || 'Remove'}
            </button>
          )}
        </div>

        <p className="text-secondary mb-3" style={{ lineHeight: 1.65 }}>
          {displayedText}
        </p>

        {Array.isArray(blog.tags) && blog.tags.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-3">
            {blog.tags.map((tag) =>
              onTagClick ? (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick(tag)}
                  className="btn btn-sm border-0 soft-pill soft-pill-primary"
                >
                  #{tag}
                </button>
              ) : (
                <span key={tag} className="soft-pill soft-pill-primary">
                  #{tag}
                </span>
              )
            )}
          </div>
        )}

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 border-top">
          <div className="d-flex align-items-center gap-2">
            <span className="mini-initials">{authorInitials}</span>
            <div className="small lh-sm">
              <div className="fw-semibold text-dark">{blog.createBy}</div>
              {blog.createDate && (
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {new Date(blog.createDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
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
              Read Article
              <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
