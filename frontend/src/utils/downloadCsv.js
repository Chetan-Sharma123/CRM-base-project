import api from '../api/axios';

/**
 * Download a CSV export endpoint via authenticated Axios request.
 */
export async function downloadCsv(endpoint, filename) {
  const response = await api.get(endpoint, { responseType: 'blob' });
  const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
}
