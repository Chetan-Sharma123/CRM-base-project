const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function validateEmail(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  return '';
}

export function validateRequired(value, label, maxLength = 0) {
  const trimmed = (value || '').trim();
  if (!trimmed) return `${label} is required.`;
  if (maxLength > 0 && trimmed.length > maxLength) {
    return `${label} must not exceed ${maxLength} characters.`;
  }
  return '';
}

export function validatePassword(value, label = 'Password', minLength = 6) {
  if (!value) return `${label} is required.`;
  if (value.length < minLength) {
    return `${label} must be at least ${minLength} characters.`;
  }
  return '';
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) return 'Confirm password is required.';
  if (password !== confirmPassword) return 'Passwords do not match.';
  return '';
}

export function validateImageFile(
  file,
  { required = false, label = 'Profile image' } = {}
) {
  if (!file) {
    return required ? `${label} is required.` : '';
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Only JPEG, PNG, and WEBP images are allowed.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image size must not exceed 2MB.';
  }
  return '';
}

/**
 * Remove empty error keys and return { isValid, errors }.
 */
export function collectErrors(rawErrors) {
  const errors = {};
  for (const [key, msg] of Object.entries(rawErrors)) {
    if (msg) errors[key] = msg;
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
