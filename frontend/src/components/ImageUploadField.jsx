import { useEffect, useRef, useState } from 'react';
import { validateImageFile } from '../utils/validation';
import FieldError from './FieldError';

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImageUploadField({
  id = 'image-upload',
  label = 'Profile Image',
  variant = 'avatar',
  file,
  currentImageUrl = '',
  error = '',
  onChange,
  onInstantError,
  onRemoveCurrent,
}) {
  const [previewUrl, setPreviewUrl] = useState('');
  const inputRef = useRef(null);
  const previewRef = useRef('');

  useEffect(() => {
    return () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }
    };
  }, []);

  function setSafePreview(nextFile) {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = '';
    }
    if (!nextFile) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(nextFile);
    previewRef.current = url;
    setPreviewUrl(url);
  }

  function handleFileChange(e) {
    const selected = e.target.files?.[0] || null;
    if (!selected) {
      handleClear();
      return;
    }

    const validationMsg = validateImageFile(selected, { required: false, label });
    if (validationMsg) {
      setSafePreview(null);
      onChange(null);
      if (onInstantError) onInstantError(validationMsg);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setSafePreview(selected);
    onChange(selected);
  }

  function handleClear() {
    setSafePreview(null);
    onChange(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  const activePreview = file ? previewUrl : '';
  const displaySrc = activePreview || currentImageUrl;
  const isBanner = variant === 'banner';

  return (
    <div className="mb-3">
      {displaySrc && (
        <div className="text-center mb-2">
          <div className="position-relative d-inline-block w-100">
            <img
              src={displaySrc}
              alt="Upload preview"
              className={isBanner ? 'blog-cover-preview rounded border' : 'profile-avatar'}
            />
            <span
              className={`badge position-absolute bottom-0 start-50 translate-middle-x mb-1 ${
                activePreview ? 'bg-success' : 'bg-secondary'
              }`}
            >
              {activePreview ? 'New Preview' : 'Current'}
            </span>
          </div>
        </div>
      )}

      <label htmlFor={id} className="form-label">
        {label}
      </label>

      <div className="input-group">
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={`form-control ${error ? 'is-invalid' : ''}`}
          onChange={handleFileChange}
        />
        {file && (
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={handleClear}
            title="Remove selected image"
          >
            Clear
          </button>
        )}
        {!file && currentImageUrl && onRemoveCurrent && (
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={onRemoveCurrent}
          >
            Remove Cover
          </button>
        )}
      </div>

      {file && !error && (
        <span className="text-muted small d-block mt-1">
          Selected: <strong>{file.name}</strong> ({formatFileSize(file.size)})
        </span>
      )}

      <FieldError message={error} />
    </div>
  );
}
