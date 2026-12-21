import axios from 'axios';
import type {
  Artwork,
  ArtworkAggregations,
  ArtworkCollectionDetail,
  ArtworkCollectionDetailResponse,
  ArtworkCollectionListResponse,
  ArtworkDetailResponse,
  ArtworkFilter,
  ArtworkListResponse,
} from '@metafori/components';
import { normalizeString } from '@metafori/shared';
import mockIndex from './mock/index.json';
import mockDetail from './mock/detail.json';
import mockCollections from './mock/collections.json';
import mockCollectionDetail from './mock/collection-detail.json';
import mockAggregations from './mock/aggregations.json';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE,
  timeout: 10_000,
});

const PER_PAGE = 12;

const paginateMock = (all: Artwork[], page: number): ArtworkListResponse => {
  const start = (page - 1) * PER_PAGE;
  const data = all.slice(start, start + PER_PAGE);
  const lastPage = Math.max(1, Math.ceil(all.length / PER_PAGE));
  return {
    data,
    meta: {
      current_page: page,
      from: data.length ? start + 1 : null,
      last_page: lastPage,
      path: '',
      per_page: PER_PAGE,
      to: data.length ? start + data.length : null,
      total: all.length,
    },
  };
};

const mockArtworks = mockIndex as unknown as ArtworkListResponse;

const appendFilterParams = (params: URLSearchParams, filter: ArtworkFilter) => {
  Object.entries(filter).forEach(([key, values]) => {
    values.forEach((value) => params.append(`filter[${key}][]`, value));
  });
};

const getList = async (
  orderBy: string = 'id',
  page: number = 1,
  filter: ArtworkFilter = {},
  query: string = '',
): Promise<ArtworkListResponse> => {
  if (USE_MOCK) {
    const normalizedQuery = normalizeString(query);
    const artworks = normalizedQuery
      ? mockArtworks.data.filter(({ attributes }) => normalizeString(attributes.title).includes(normalizedQuery))
      : mockArtworks.data;
    return paginateMock(artworks, page);
  }

  const params = new URLSearchParams({
    sort: orderBy,
    per_page: PER_PAGE.toString(),
    page: page.toString(),
  });
  appendFilterParams(params, filter);

  // A non-empty query switches to the full-text search endpoint
  if (query) {
    params.append('q', query);
    const { data } = await api.get<ArtworkListResponse>(`/artworks/search?${params.toString()}`);
    return data;
  }

  const { data } = await api.get<ArtworkListResponse>(`/artworks?${params.toString()}`);
  return data;
};

const getAggregations = async (filter: ArtworkFilter = {}): Promise<ArtworkAggregations> => {
  if (USE_MOCK) {
    return mockAggregations.data as ArtworkAggregations;
  }

  const params = new URLSearchParams();
  appendFilterParams(params, filter);

  const { data } = await api.get<{ data: ArtworkAggregations }>(`/artworks/aggregations?${params.toString()}`);
  return data.data;
};

const getById = async (id: string): Promise<ArtworkDetailResponse> => {
  if (USE_MOCK) {
    return mockDetail as ArtworkDetailResponse;
  }
  const { data } = await api.get<ArtworkDetailResponse>(
    `/artworks/${id}?include=collections,media`,
  );
  return data;
};

const getCollections = async (
  orderBy: string = 'title',
  featured: boolean = false,
): Promise<ArtworkCollectionListResponse> => {
  if (USE_MOCK) {
    return mockCollections as ArtworkCollectionListResponse;
  }

  const baseUrl = featured ? '/collections/featured' : '/collections';

  const { data } = await api.get<ArtworkCollectionListResponse>(
    `${baseUrl}?sort=${orderBy}`,
  );
  return data;
};

const getCollectionById = async (id: string): Promise<ArtworkCollectionDetail> => {
  if (USE_MOCK) {
    return (mockCollectionDetail as ArtworkCollectionDetailResponse).data;
  }

  const { data } = await api.get<ArtworkCollectionDetailResponse>(`/collections/${id}`);
  return data.data;
};

const getCollectionArtworks = async (
  id: string,
  page: number = 1,
): Promise<ArtworkListResponse> => {
  if (USE_MOCK) {
    return paginateMock(mockArtworks.data, page);
  }

  const { data } = await api.get<ArtworkListResponse>(
    `/collections/${id}/artworks?per_page=${PER_PAGE}&page=${page}`,
  );
  return data;
};

export {
  getList,
  getAggregations,
  getById,
  getCollections,
  getCollectionById,
  getCollectionArtworks,
};
