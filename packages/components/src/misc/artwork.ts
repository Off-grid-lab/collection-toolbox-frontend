import type { ArtworkAuthor } from '../types/artwork';

export const formatAuthors = (authors?: ArtworkAuthor[] | null): string | undefined => (
  authors?.length ? authors.map(({ label }) => label).join(', ') : undefined
);
