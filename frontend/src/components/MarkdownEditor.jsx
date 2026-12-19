import { useRef, useState } from 'react';
import { getTextStats } from '../utils/blogConstants';
import FieldError from './FieldError';
import MarkdownRenderer from './MarkdownRenderer';

const TOOLBAR_ACTIONS = [
  { label: 'H2', title: 'Heading', prefix: '## ', suffix: '', placeholder: 'Heading' },
  { label: 'B', title: 'Bold', prefix: '**', suffix: '**', placeholder: 'bold text', bold: true },
  { label: 'I', title: 'Italic', prefix: '*', suffix: '*', placeholder: 'italic text', italic: true },
  { label: 'Quote', title: 'Blockquote', prefix: '> ', suffix: '', placeholder: 'Quote text' },
  { label: 'Code', title: 'Inline Code', prefix: '`', suffix: '`', placeholder: 'code' },
  { label: 'List', title: 'Bullet List', prefix: '- ', suffix: '', placeholder: 'List item' },
  { label: 'Link', title: 'Link', prefix: '[', suffix: '](https://example.com)', placeholder: 'link text' },
];

export default function MarkdownEditor({
  id = 'blog-desc',
  value,
  onChange,
  error = '',
}) {
  const [mode, setMode] = useState('write');
  const textareaRef = useRef(null);
  const { words, characters, readTimeMinutes } = getTextStats(value);

  function applyFormatting({ prefix, suffix, placeholder }) {
    const textarea = textareaRef.current;
    if (!textarea) {
      onChange(`${value}${prefix}${placeholder}${suffix}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const updated =
      value.slice(0, start) + prefix + selected + suffix + value.slice(end);

    onChange(updated);
    setTimeout(() => {
      textarea.focus();
      const cursorStart = start + prefix.length;
      textarea.setSelectionRange(cursorStart, cursorStart + selected.length);
    }, 0);
  }

  return (
    <div className="mb-3">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <label htmlFor={id} className="form-label mb-0">
          Content (Markdown Supported)
        </label>
        <div className="btn-group btn-group-sm" role="group">
          <button
            type="button"
            className={`btn ${mode === 'write' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setMode('write')}
          >
            Write
          </button>
          <button
            type="button"
            className={`btn ${mode === 'preview' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setMode('preview')}
          >
            Preview
          </button>
        </div>
      </div>

      {mode === 'write' ? (
        <div className={`border rounded ${error ? 'border-danger' : ''}`}>
          <div className="bg-light border-bottom px-2 py-1 d-flex flex-wrap gap-1">
            {TOOLBAR_ACTIONS.map((action) => (
              <button
                key={action.label}
                type="button"
                title={action.title}
                onClick={() => applyFormatting(action)}
                className={`btn btn-sm btn-outline-secondary ${
                  action.bold ? 'fw-bold' : ''
                } ${action.italic ? 'fst-italic' : ''}`}
              >
                {action.label}
              </button>
            ))}
          </div>
          <textarea
            ref={textareaRef}
            id={id}
            rows={8}
            className="form-control border-0 rounded-0 rounded-bottom"
            placeholder="Write your blog content here... Use toolbar buttons or Markdown syntax."
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      ) : (
        <div
          className="border rounded p-3 bg-white"
          style={{ minHeight: '220px' }}
        >
          {value.trim() ? (
            <MarkdownRenderer content={value} />
          ) : (
            <p className="text-muted mb-0">Nothing to preview yet.</p>
          )}
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mt-1">
        <div>
          <FieldError message={error} />
        </div>
        <span className="text-muted small">
          {words} {words === 1 ? 'word' : 'words'} · {characters} chars ·{' '}
          <strong>{readTimeMinutes} min read</strong>
        </span>
      </div>
    </div>
  );
}
