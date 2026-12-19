import { useState } from 'react';

const MAX_TAGS = 10;

export default function TagInput({ tags = [], onChange }) {
  const [input, setInput] = useState('');

  function addTag(raw) {
    const cleaned = raw.trim().toLowerCase().replace(/^#/, '');
    if (!cleaned || tags.includes(cleaned) || tags.length >= MAX_TAGS) {
      setInput('');
      return;
    }
    onChange([...tags, cleaned]);
    setInput('');
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(input);
    } else if (e.key === 'Backspace' && !input && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  }

  function removeTag(tagToRemove) {
    onChange(tags.filter((t) => t !== tagToRemove));
  }

  return (
    <div className="mb-3">
      <label htmlFor="blog-tags" className="form-label">
        Tags / Keywords <span className="text-muted small">(optional, max {MAX_TAGS})</span>
      </label>

      <div className="input-group">
        <input
          id="blog-tags"
          type="text"
          className="form-control"
          placeholder="Type tag and press Enter or comma (e.g. react, crm)"
          value={input}
          disabled={tags.length >= MAX_TAGS}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          className="btn btn-outline-secondary"
          disabled={!input.trim() || tags.length >= MAX_TAGS}
          onClick={() => addTag(input)}
        >
          Add
        </button>
      </div>

      {tags.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mt-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="badge bg-primary-subtle text-primary border border-primary-subtle d-inline-flex align-items-center gap-1 px-2 py-1"
            >
              #{tag}
              <button
                type="button"
                className="btn-close"
                style={{ fontSize: '0.55rem' }}
                aria-label={`Remove ${tag}`}
                onClick={() => removeTag(tag)}
              />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
