import {
  describe, it, expect, vi,
} from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import ArtworkCollectionDetailView from './ArtworkCollectionDetailView.vue';
import {
  type Artwork,
  type ArtworkCollectionDetail,
  type ArtworkListResponse,
} from '../../../types/artwork';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/collections', name: 'CollectionList', component: { template: '<div />' } },
    { path: '/artwork/:id', name: 'ArtworkDetail', component: { template: '<div />' } },
  ],
});

const collection: ArtworkCollectionDetail = {
  id: '10',
  type: 'collections',
  attributes: {
    title: '20th Century Art',
    description: 'A collection of 20th century artworks.',
    summary: 'Selected works of the 20th century.',
    author: null,
    datespan: null,
    published_at: '2020-01-01T12:00:00.000000Z',
    is_featured: false,
    artworks_count: 42,
  },
};

const makeArtwork = (id: number): Artwork => ({
  id: String(id),
  type: 'artworks',
  attributes: {
    slug: `artwork-${id}`,
    title: `Artwork ${id}`,
    creation_date: { is_range: false, start: { date: '1937-01-01', precision: 'year' }, end: null },
    authors: [{ label: 'Pablo Picasso', person: null }],
    thumbnail: {
      name: 'image',
      file_name: 'image.jpg',
      human_readable_size: '1 MB',
      mime_type: 'image/jpeg',
      url: 'https://example.com/image.jpg',
      conversions: { thumb: { url: 'https://example.com/image-thumb.jpg', width: 900, height: 600 } },
    },
  },
});

const listResponse = (data: Artwork[], total: number): ArtworkListResponse => ({
  data,
  meta: {
    current_page: 1,
    from: data.length ? 1 : null,
    last_page: 1,
    path: '',
    per_page: data.length,
    to: data.length || null,
    total,
  },
});

const mountView = ({
  id = '10',
  getCollectionById = vi.fn().mockResolvedValue(collection),
  getCollectionArtworks = vi.fn().mockResolvedValue(listResponse([makeArtwork(1), makeArtwork(2)], 2)),
} = {}) => {
  const wrapper = mount(ArtworkCollectionDetailView, {
    props: { id, getCollectionById, getCollectionArtworks },
    global: { plugins: [router] },
  });
  return { wrapper, getCollectionById, getCollectionArtworks };
};

const findButton = (wrapper: ReturnType<typeof mount>, text: string) => wrapper
  .findAll('button')
  .find((button) => button.text() === text);

describe('ArtworkCollectionDetailView', () => {
  it('loads the collection and the first page of artworks on mount', () => {
    const { getCollectionById, getCollectionArtworks } = mountView();
    expect(getCollectionById).toHaveBeenCalledWith('10');
    expect(getCollectionArtworks).toHaveBeenCalledWith('10', 1);
  });

  it('renders the title and summary', async () => {
    const { wrapper } = mountView();
    await flushPromises();
    expect(wrapper.get('h1').text()).toBe('20th Century Art');
    expect(wrapper.text()).toContain('Selected works of the 20th century.');
  });

  it('renders a breadcrumb back to the collection list', async () => {
    const { wrapper } = mountView();
    await flushPromises();
    const breadcrumb = wrapper.findComponent({ name: 'BreadcrumbList' });
    expect(breadcrumb.props('items')).toEqual([
      { label: 'collectionDetail.breadcrumbCollections', to: { name: 'CollectionList' } },
      { label: '20th Century Art' },
    ]);
  });

  it('passes the collection to the meta list', async () => {
    const { wrapper } = mountView();
    await flushPromises();
    expect(wrapper.findComponent({ name: 'ArtworkCollectionMeta' }).props('attributes')).toEqual(collection.attributes);
  });

  it('renders one ArtworkCard per returned artwork', async () => {
    const { wrapper } = mountView();
    await flushPromises();
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(2);
  });

  it('does not render a sort select', async () => {
    const { wrapper } = mountView();
    await flushPromises();
    expect(wrapper.find('select').exists()).toBe(false);
  });

  it('hides load more when all artworks are shown', async () => {
    const { wrapper } = mountView();
    await flushPromises();
    expect(findButton(wrapper, 'explore.loadMore')).toBeUndefined();
  });

  it('loads the next page and appends artworks on load more', async () => {
    const getCollectionArtworks = vi.fn()
      .mockResolvedValueOnce(listResponse([makeArtwork(1)], 2))
      .mockResolvedValueOnce(listResponse([makeArtwork(2)], 2));
    const { wrapper } = mountView({ getCollectionArtworks });
    await flushPromises();

    await findButton(wrapper, 'explore.loadMore')!.trigger('click');
    await flushPromises();

    expect(getCollectionArtworks).toHaveBeenLastCalledWith('10', 2);
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(2);
    expect(findButton(wrapper, 'explore.loadMore')).toBeUndefined();
  });

  it('ignores load more while a page request is in flight', async () => {
    let resolveSecond: (value: ArtworkListResponse) => void = () => {};
    const getCollectionArtworks = vi.fn()
      .mockResolvedValueOnce(listResponse([makeArtwork(1)], 3))
      .mockReturnValueOnce(new Promise((resolve) => { resolveSecond = resolve; }))
      .mockResolvedValueOnce(listResponse([makeArtwork(3)], 3));
    const { wrapper } = mountView({ getCollectionArtworks });
    await flushPromises();

    const button = findButton(wrapper, 'explore.loadMore')!;
    await button.trigger('click');
    await button.trigger('click');
    expect(getCollectionArtworks).toHaveBeenCalledTimes(2);

    resolveSecond(listResponse([makeArtwork(2)], 3));
    await flushPromises();

    await findButton(wrapper, 'explore.loadMore')!.trigger('click');
    await flushPromises();

    expect(getCollectionArtworks).toHaveBeenLastCalledWith('10', 3);
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(3);
  });

  it('shows an error state and retries when the collection fails to load', async () => {
    const getCollectionById = vi.fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce(collection);
    const { wrapper } = mountView({ getCollectionById });
    await flushPromises();

    expect(wrapper.findComponent({ name: 'ErrorState' }).props('title')).toBe('collectionDetail.error.title');

    await findButton(wrapper, 'common.retry')!.trigger('click');
    await flushPromises();

    expect(getCollectionById).toHaveBeenCalledTimes(2);
    expect(wrapper.get('h1').text()).toBe('20th Century Art');
  });

  it('shows an error state and retries when artworks fail to load', async () => {
    const getCollectionArtworks = vi.fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce(listResponse([makeArtwork(1)], 1));
    const { wrapper } = mountView({ getCollectionArtworks });
    await flushPromises();

    expect(wrapper.findComponent({ name: 'ErrorState' }).props('title')).toBe('explore.error.title');

    await findButton(wrapper, 'common.retry')!.trigger('click');
    await flushPromises();

    expect(getCollectionArtworks).toHaveBeenCalledTimes(2);
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(1);
  });

  it('reloads everything when the id changes', async () => {
    const { wrapper, getCollectionById, getCollectionArtworks } = mountView();
    await flushPromises();

    await wrapper.setProps({ id: '11' });
    await flushPromises();

    expect(getCollectionById).toHaveBeenLastCalledWith('11');
    expect(getCollectionArtworks).toHaveBeenLastCalledWith('11', 1);
  });
});
