import { CatalogId, ContactConfig } from '../types/catalog';
import { getVisitorSessionId } from './analytics';

export async function downloadCatalogPdf(
  catalogId: CatalogId,
  _contact: ContactConfig,
  recipientName?: string,
): Promise<string> {
  const response = await fetch('/api/catalog-pdf', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      catalogId,
      recipientName: recipientName?.trim() || '',
      sessionId: getVisitorSessionId(),
      path: window.location.hash || '#/catalogs',
    }),
  });

  if (!response.ok) {
    throw new Error('Could not generate protected PDF catalog.');
  }

  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : `Mayrova-Industries-${catalogId}-Catalog.pdf`;

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}
