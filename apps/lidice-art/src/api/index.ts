import axios from 'axios';
import type {
  Artwork,
  ArtworkCollectionDetail,
  ArtworkCollectionDetailResponse,
  ArtworkCollectionListResponse,
  ArtworkDetailResponse,
  ArtworkListResponse,
} from '@metafori/components';
import mockIndex from './mock/index.json';
import mockDetail from './mock/detail.json';
import mockCollections from './mock/collections.json';
import mockCollectionDetail from './mock/collection-detail.json';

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

const getList = async (
  orderBy: string = 'id',
  page: number = 1,
): Promise<ArtworkListResponse> => {
  if (USE_MOCK) {
    return paginateMock(mockArtworks.data, page);
  }

  const { data } = await api.get<ArtworkListResponse>(
    `/artworks?sort=${orderBy}&per_page=${PER_PAGE}&page=${page}`,
  );
  return data;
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
  getById,
  getCollections,
  getCollectionById,
  getCollectionArtworks,
};
