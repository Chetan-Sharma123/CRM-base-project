import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage, getImageUrl } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import ConfirmModal from '../../components/ConfirmModal';
import FieldError from '../../components/FieldError';
import ImageUploadField from '../../components/ImageUploadField';
import LoadingSpinner from '../../components/LoadingSpinner';
import MarkdownEditor from '../../components/MarkdownEditor';
import Navbar from '../../components/Navbar';
import TagInput from '../../components/TagInput';
import { useToast } from '../../context/toastContextValue';
import {
  BLOG_CATEGORIES,
  TITLE_MAX_LENGTH,
  slugify,
} from '../../utils/blogConstants';
import {
  collectErrors,
  validateImageFile,
  validateRequired,
} from '../../utils/validation';

export default function BlogForm() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [category, setCategory] = useState('General');
  const [tags, setTags] = useState([]);
  const [desc, setDesc] = useState('');
  const [status, setStatus] = useState('published');
  const [isFeatured, setIsFeatured] = useState(false);
  const [coverFile, setCoverFile] = useState(null);
  const [existingCover, setExistingCover] = useState('');
  const [removeCoverImage, setRemoveCoverImage] = useState(false);

  const [isDirty, setIsDirty] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (!isEditing) return;

    let active = true;
    async function loadBlog() {
      try {
        const response = await api.get(`/blogs/${id}`);
        const blog = response.data.data.blog;
        if (active) {
          setTitle(blog.title || '');
          setSlug(blog.slug || slugify(blog.title));
          setSlugEditedManually(Boolean(blog.slug));
          setCategory(blog.category || 'General');
          setTags(Array.isArray(blog.tags) ? blog.tags : []);
          setDesc(blog.desc || '');
          setStatus(blog.status || 'published');
          setIsFeatured(Boolean(blog.isFeatured));
          setExistingCover(blog.coverImage || '');
          setIsDirty(false);
        }
      } catch (err) {
        if (active) {
          setServerError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBlog();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  useEffect(() => {
    if (!isDirty) return;

    function handleBeforeUnload(e) {
      e.preventDefault();
      e.returnValue = '';
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  function clearError(field) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }

  function handleTitleChange(e) {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    if (!slugEditedManually) {
      setSlug(slugify(nextTitle));
    }
    setIsDirty(true);
    clearError('title');
  }

  function handleSlugChange(e) {
    setSlugEditedManually(true);
    setSlug(slugify(e.target.value));
    setIsDirty(true);
  }

  function handleResetSlug() {
    setSlugEditedManually(false);
    setSlug(slugify(title));
    setIsDirty(true);
  }

  async function submitBlog(targetStatus) {
    setServerError('');

    const { isValid, errors } = collectErrors({
      title: validateRequired(title, 'Blog title', TITLE_MAX_LENGTH),
      desc: validateRequired(desc, 'Content'),
      coverImage: validateImageFile(coverFile, { required: false, label: 'Cover image' }),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const finalStatus = targetStatus || status;
    const payload = new FormData();
    payload.append('title', title.trim());
    payload.append('slug', (slug || slugify(title)).trim());
    payload.append('category', category);
    payload.append('tags', JSON.stringify(tags));
    payload.append('desc', desc.trim());
    payload.append('status', finalStatus);
    payload.append('isFeatured', String(isFeatured));

    if (coverFile) {
      payload.append('coverImage', coverFile);
    } else if (isEditing && removeCoverImage) {
      payload.append('removeCoverImage', 'true');
    }

    try {
      const response = isEditing
        ? await api.put(`/blogs/${id}`, payload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        : await api.post('/blogs', payload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
      setIsDirty(false);
      showToast(response.data.message);
      navigate('/manage-blogs');
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function handleCancelClick() {
    if (isDirty) {
      setShowLeaveModal(true);
      return;
    }
    navigate('/manage-blogs');
  }

  const currentCoverUrl = !removeCoverImage ? getImageUrl(existingCover) : '';

  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="row justify-content-center">
          <div className="col-lg-9">
            <div className="card border-0 shadow-sm p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="mb-0">
                  {isEditing ? 'Update Blog' : 'Create New Blog'}
                </h3>
                {isDirty && (
                  <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                    Unsaved changes
                  </span>
                )}
              </div>

              <AlertMessage
                type="danger"
                message={serverError}
                onClose={() => setServerError('')}
              />

              {loading ? (
                <LoadingSpinner label="Loading blog..." />
              ) : (
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitBlog();
                  }}
                >
                  <ImageUploadField
                    id="blog-cover"
                    label="Cover / Banner Image (optional)"
                    variant="banner"
                    file={coverFile}
                    currentImageUrl={currentCoverUrl}
                    error={fieldErrors.coverImage}
                    onChange={(file) => {
                      setCoverFile(file);
                      if (file) setRemoveCoverImage(false);
                      setIsDirty(true);
                      clearError('coverImage');
                    }}
                    onInstantError={(msg) =>
                      setFieldErrors((prev) => ({ ...prev, coverImage: msg }))
                    }
                    onRemoveCurrent={
                      existingCover && !removeCoverImage
                        ? () => {
                            setRemoveCoverImage(true);
                            setIsDirty(true);
                          }
                        : undefined
                    }
                  />

                  <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center">
                      <label htmlFor="blog-title" className="form-label">
                        Blog Title
                      </label>
                      <span
                        className={`small ${
                          title.length > TITLE_MAX_LENGTH ? 'text-danger fw-semibold' : 'text-muted'
                        }`}
                      >
                        {title.length}/{TITLE_MAX_LENGTH}
                      </span>
                    </div>
                    <input
                      id="blog-title"
                      type="text"
                      className={`form-control ${fieldErrors.title ? 'is-invalid' : ''}`}
                      placeholder="Enter an engaging blog title..."
                      value={title}
                      onChange={handleTitleChange}
                    />
                    <FieldError message={fieldErrors.title} />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-7">
                      <label htmlFor="blog-slug" className="form-label">
                        URL Slug
                      </label>
                      <div className="input-group">
                        <span className="input-group-text text-muted small">/blogs/</span>
                        <input
                          id="blog-slug"
                          type="text"
                          className="form-control"
                          placeholder="auto-generated-from-title"
                          value={slug}
                          onChange={handleSlugChange}
                        />
                        {slugEditedManually && (
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={handleResetSlug}
                            title="Sync slug with title"
                          >
                            Auto
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="col-md-5">
                      <label htmlFor="blog-category" className="form-label">
                        Category
                      </label>
                      <select
                        id="blog-category"
                        className="form-select"
                        value={category}
                        onChange={(e) => {
                          setCategory(e.target.value);
                          setIsDirty(true);
                        }}
                      >
                        {BLOG_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <TagInput
                    tags={tags}
                    onChange={(nextTags) => {
                      setTags(nextTags);
                      setIsDirty(true);
                    }}
                  />

                  <MarkdownEditor
                    id="blog-desc"
                    value={desc}
                    error={fieldErrors.desc}
                    onChange={(val) => {
                      setDesc(val);
                      setIsDirty(true);
                      clearError('desc');
                    }}
                  />

                  <div className="row g-3 align-items-center bg-light rounded p-3 mb-4">
                    <div className="col-md-6">
                      <label htmlFor="blog-status" className="form-label mb-1">
                        Publish Status
                      </label>
                      <select
                        id="blog-status"
                        className="form-select"
                        value={status}
                        onChange={(e) => {
                          setStatus(e.target.value);
                          setIsDirty(true);
                        }}
                      >
                        <option value="published">Published (Visible on Blog Feed)</option>
                        <option value="draft">Draft (Only visible to you)</option>
                      </select>
                    </div>

                    <div className="col-md-6">
                      <div className="form-check form-switch mt-md-4">
                        <input
                          id="blog-featured"
                          type="checkbox"
                          className="form-check-input"
                          checked={isFeatured}
                          onChange={(e) => {
                            setIsFeatured(e.target.checked);
                            setIsDirty(true);
                          }}
                        />
                        <label htmlFor="blog-featured" className="form-check-label fw-semibold">
                          Pin / Feature this blog at top of feed
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex flex-wrap gap-2">
                    {isEditing ? (
                      <button
                        type="submit"
                        className="btn btn-success flex-grow-1"
                        disabled={submitting}
                      >
                        {submitting ? 'Saving...' : 'UPDATE BLOG'}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn-success flex-grow-1"
                          disabled={submitting}
                          onClick={() => submitBlog('published')}
                        >
                          {submitting ? 'Publishing...' : 'PUBLISH BLOG'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-primary"
                          disabled={submitting}
                          onClick={() => submitBlog('draft')}
                        >
                          Save as Draft
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleCancelClick}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={showLeaveModal}
        title="Unsaved Changes"
        message="You have unsaved changes. Are you sure you want to leave without saving?"
        confirmText="Discard Changes"
        confirmVariant="warning"
        onConfirm={() => {
          setIsDirty(false);
          navigate('/manage-blogs');
        }}
        onCancel={() => setShowLeaveModal(false)}
      />
    </>
  );
}
