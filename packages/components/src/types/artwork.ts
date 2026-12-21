import { type FuzzyDate } from '@metafori/shared';

/* Helpers */
export type ArtworkDatePrecision = 'day' | 'month' | 'year';

export type ArtworkMediaConversion = {
  url: string;
  width: number;
  height: number;
};

export type ArtworkMedia = {
  name: string;
  file_name: string;
  human_readable_size: string;
  mime_type: string;
  url: string;
  conversions: {
    thumb: ArtworkMediaConversion;
    web?: ArtworkMediaConversion;
  };
};

export type ArtworkOption = {
  value: string;
  label: string;
};

export type ArtworkMeasurement = {
  type: ArtworkOption;
  value: number;
  unit: ArtworkOption;
};

export type ResourceKey = {
  id: string;
  type: string;
};

export type PaginationLink = {
  url: string | null;
  label: string;
  page: number | null;
  active: boolean;
};

export type ListResponseLinks = {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
};

/* List */
export type Artwork = {
  id: string;
  type: 'artworks';
  attributes: {
    identifier?: string;
    slug: string;
    title: string;
    creation_date: FuzzyDate;
    authors?: ArtworkAuthor[];
    thumbnail?: ArtworkMedia | null;
  };
};

export type ArtworkListResponseMeta = {
  current_page: number;
  from: number | null;
  last_page: number;
  links?: PaginationLink[];
  path: string;
  per_page: number;
  to: number | null;
  total: number;
};

export type ArtworkListResponse = {
  data: Artwork[];
  meta: ArtworkListResponseMeta;
  links?: ListResponseLinks;
};

/* Aggregations */
export type ArtworkAggregationOption = {
  value: string;
  label: string;
  count: number;
};

// Keyed by filter field, e.g. `author.label`, `work_types`
export type ArtworkAggregations = Record<string, ArtworkAggregationOption[]>;

// Selected values keyed by filter field, sent as `filter[field][]=value`
export type ArtworkFilter = Record<string, string[]>;

/* Collections */
export type ArtworkCollectionImage = ArtworkMedia;

export type ArtworkDatespanBound = {
  date: string;
  precision: ArtworkDatePrecision;
};

export type ArtworkDatespan = {
  is_range: boolean;
  start: ArtworkDatespanBound;
  end: ArtworkDatespanBound | null;
};

// Shared by list, detail and collections included in artwork detail (which only have title and count)
export type ArtworkCollectionAttributes = {
  title: string;
  artworks_count: number;
  description?: string | null;
  summary?: string | null;
  author?: string | null;
  published_at?: string | null;
  is_featured?: boolean;
  images?: ArtworkCollectionImage[];
  datespan?: ArtworkDatespan | null;
};

export type ArtworkCollection = {
  id: string;
  type: 'collections';
  attributes: ArtworkCollectionAttributes;
};

export type ArtworkCollectionDetail = {
  id: string;
  type: 'collections';
  attributes: ArtworkCollectionAttributes;
};

// Common denominator of list items, detail and collections included in artwork detail
export type ArtworkCollectionPreview = {
  id: string;
  type: 'collections';
  attributes: ArtworkCollectionAttributes;
};

export type ArtworkCollectionListResponse = {
  data: ArtworkCollection[];
  meta: ArtworkListResponseMeta;
  links?: ListResponseLinks;
};

export type ArtworkCollectionDetailResponse = {
  data: ArtworkCollectionDetail;
};

/* Detail */
export type ArtworkDetail = {
  id: string;
  type: 'artworks';
  attributes: {
    identifier: string;
    slug: string;
    title: string;
    description: string | null;
    dating: string | null;
    creation_date: FuzzyDate;
    // Each entry is a hierarchy path, e.g. [applied-art, sculpture]
    work_types: ArtworkOption[][];
    object_types: ArtworkOption[][];
    mediums: ArtworkOption[][];
    techniques: ArtworkOption[][];
    acquisition_method: ArtworkOption | null;
    acquisition_date: FuzzyDate | null;
    measurements: ArtworkMeasurement[];
    authors: ArtworkAuthor[];
  };
  relationships: {
    collections: {
      data: ResourceKey[];
    };
  };
};

export type ArtworkAuthor = {
  label: string;
  person: unknown | null;
};

export type ArtworkDetailCollection = {
  id: string;
  type: 'collections';
  attributes: ArtworkCollectionAttributes;
};

export type ArtworkDetailResponse = {
  data: ArtworkDetail;
  included: ArtworkDetailCollection[];
};
