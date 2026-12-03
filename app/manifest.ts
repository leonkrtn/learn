import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'learn',
    short_name: 'learn',
    description: 'Exam practice with generated questions, flashcards and worked theory.',
    start_url: '/',
    display: 'standalone',
    background_color: '#eeede8',
    theme_color: '#eeede8',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
