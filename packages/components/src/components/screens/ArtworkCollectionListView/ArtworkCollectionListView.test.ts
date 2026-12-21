import {
  describe, it, expect, vi,
} from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import ArtworkCollectionListView from './ArtworkCollectionListView.vue';
import {
  type ArtworkCollection,
  type ArtworkCollectionListResponse,
} from '../../../types/artwork';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const makeRouter = () => createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/collections', name: 'CollectionList', component: { template: '<div />' } },
    { path: '/collections/:id', name: 'CollectionDetail', component: { template: '<div />' } },
  ],
});

const makeCollection = (id: number, isFeatured = false): ArtworkCollection => ({
  id: String(id),
  type: 'collections',
  attributes: {
    title: `Collection ${id}`,
    description: 'About',
    summary: 'Summary',
    author: null,
    published_at: '2024-03-01T12:00:00.000000Z',
    is_featured: isFeatured,
    artworks_count: 10,
    images: [{
      name: 'image',
      file_name: '1.jpg',
      human_readable_size: '1 MB',
      mime_type: 'image/jpeg',
      url: 'https://example.com/1.jpg',
      conversions: { thumb: { url: 'https://example.com/1.jpg', width: 900, height: 600 } },
    }],
  },
});

const listResponse = (data: ArtworkCollection[]): ArtworkCollectionListResponse => ({
  data,
  meta: {
    current_page: 1,
    from: 1,
    last_page: 1,
    path: '',
    per_page: 15,
    to: data.length,
    total: data.length,
  },
});

const response = listResponse([makeCollection(2), makeCollection(3)]);
const featuredResponse = listResponse([makeCollection(1, true)]);

const mockGetCollections = () => vi.fn(
  (_orderBy: string, featured?: boolean) => Promise.resolve(featured ? featuredResponse : response),
);

const mountView = (getCollections = mockGetCollections()) => {
  const router = makeRouter();
  const wrapper = mount(ArtworkCollectionListView, {
    props: { getCollections },
    global: { plugins: [router] },
  });
  return { wrapper, getCollections, router };
};

const findCards = (wrapper: ReturnType<typeof mount>) => wrapper
  .findAllComponents({ name: 'ArtworkCollectionCard' });

describe('ArtworkCollectionListView', () => {
  it('loads regular and featured collections on mount with the default order', async () => {
    const { getCollections } = mountView();
    await flushPromises();
    expect(getCollections).toHaveBeenCalledWith('-published_at');
    expect(getCollections).toHaveBeenCalledWith('-published_at', true);
  });

  it('renders featured collections horizontally and the rest vertically', async () => {
    const { wrapper } = mountView();
    await flushPromises();

    const cards = findCards(wrapper);
    expect(cards).toHaveLength(3);
    expect(cards[0]!.props('collection')).toEqual(featuredResponse.data[0]!.attributes);
    expect(cards[0]!.props('layout')).toBe('horizontal');
    expect(cards.slice(1).map((card) => card.props('layout'))).toEqual(['vertical', 'vertical']);
  });

  it('offers the sort options', () => {
    const { wrapper } = mountView();
    const values = wrapper.findAll('option').map((option) => option.attributes('value'));
    expect(values).toEqual(expect.arrayContaining(['-published_at', 'published_at', 'title', 'artworks_count']));
  });

  it('reloads collections when the order changes', async () => {
    const { wrapper, getCollections } = mountView();
    await flushPromises();
    getCollections.mockClear();

    await wrapper.find('select').setValue('title');
    await flushPromises();

    expect(getCollections).toHaveBeenCalledWith('title');
  });

  it('navigates to the collection detail when a card is opened', async () => {
    const { wrapper, router } = mountView();
    await flushPromises();
    const push = vi.spyOn(router, 'push');

    await findCards(wrapper)[1]!.get('button').trigger('click');

    expect(push).toHaveBeenCalledWith({ name: 'CollectionDetail', params: { id: '2' } });
  });
});
