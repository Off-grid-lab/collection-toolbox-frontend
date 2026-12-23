import {
  describe, it, expect, vi,
} from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import ExploreView from './ExploreView.vue';
import { type Artwork, type ArtworkListResponse } from '../../../types/artwork';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/artwork/:id', name: 'ArtworkDetail', component: { template: '<div />' } },
  ],
});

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

// One item per page beyond the first, so `page * data.length` approximates the loaded count
const listResponse = (data: Artwork[], total: number, page = 1): ArtworkListResponse => ({
  data,
  meta: {
    current_page: page,
    from: data.length ? 1 : null,
    last_page: page * data.length >= total ? page : page + 1,
    path: '',
    per_page: data.length,
    to: data.length || null,
    total,
  },
});

const mountView = (getList = vi.fn().mockResolvedValue(listResponse([makeArtwork(1), makeArtwork(2)], 2))) => {
  const wrapper = mount(ExploreView, {
    props: { getList, getAggregations: vi.fn().mockResolvedValue({}) },
    global: { plugins: [router] },
  });
  return { wrapper, getList };
};

const findLoadMoreButton = (wrapper: ReturnType<typeof mount>) => wrapper
  .findAll('button')
  .find((button) => button.text() === 'explore.loadMore');

describe('ExploreView', () => {
  it('calls getList on mount with the default order and first page', () => {
    const { getList } = mountView();
    expect(getList).toHaveBeenCalledWith('id', 1, {}, '');
  });

  it('renders one ArtworkCard per returned item', async () => {
    const { wrapper } = mountView();
    await flushPromises();
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(2);
  });

  it('renders the total artwork count', async () => {
    const getList = vi.fn().mockResolvedValue(listResponse([makeArtwork(1)], 5));
    const { wrapper } = mountView(getList);
    await flushPromises();
    expect(wrapper.findComponent({ name: 'ArtworkCard' }).exists()).toBe(true);
    expect(wrapper.get('.text-heading-2').text()).toBe('artwork.count');
  });

  it('reloads items from page 1 when the order changes', async () => {
    const { wrapper, getList } = mountView();
    await flushPromises();
    getList.mockClear();

    await wrapper.find('select').setValue('-creation_date');
    await flushPromises();

    expect(getList).toHaveBeenCalledWith('-creation_date', 1, {}, '');
  });

  it('ignores a stale response when an earlier query resolves after a newer one', async () => {
    let resolveFirst: (value: ArtworkListResponse) => void = () => {};
    const getList = vi.fn()
      .mockResolvedValueOnce(listResponse([makeArtwork(1)], 2))
      .mockImplementationOnce(() => new Promise<ArtworkListResponse>((resolve) => {
        resolveFirst = resolve;
      }))
      .mockResolvedValueOnce(listResponse([makeArtwork(2)], 5));
    const { wrapper } = mountView(getList);
    await flushPromises();

    await wrapper.find('select').setValue('-creation_date');
    await flushPromises();
    await wrapper.find('select').setValue('id');
    await flushPromises();

    // total is 5 with 1 item loaded, so the "load more" button stays visible
    expect(findLoadMoreButton(wrapper)).toBeDefined();
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(1);

    resolveFirst(listResponse([makeArtwork(1), makeArtwork(3)], 2));
    await flushPromises();

    expect(findLoadMoreButton(wrapper)).toBeDefined();
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(1);
  });

  it('appends the next page of items when the "load more" button is clicked', async () => {
    const getList = vi.fn()
      .mockResolvedValueOnce(listResponse([makeArtwork(1)], 2))
      .mockResolvedValueOnce(listResponse([makeArtwork(2)], 2, 2));
    const { wrapper } = mountView(getList);
    await flushPromises();

    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(1);

    await findLoadMoreButton(wrapper)?.trigger('click');
    await flushPromises();

    expect(getList).toHaveBeenCalledTimes(2);
    expect(getList).toHaveBeenLastCalledWith('id', 2, {}, '');
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(2);
  });

  it('ignores "load more" while a page request is in flight', async () => {
    let resolveSecond: (value: ArtworkListResponse) => void = () => {};
    const getList = vi.fn()
      .mockResolvedValueOnce(listResponse([makeArtwork(1)], 3))
      .mockReturnValueOnce(new Promise((resolve) => { resolveSecond = resolve; }))
      .mockResolvedValueOnce(listResponse([makeArtwork(3)], 3, 3));
    const { wrapper } = mountView(getList);
    await flushPromises();

    const button = findLoadMoreButton(wrapper)!;
    await button.trigger('click');
    await button.trigger('click');
    expect(getList).toHaveBeenCalledTimes(2);

    resolveSecond(listResponse([makeArtwork(2)], 3, 2));
    await flushPromises();

    await findLoadMoreButton(wrapper)!.trigger('click');
    await flushPromises();

    expect(getList).toHaveBeenLastCalledWith('id', 3, {}, '');
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(3);
  });

  it('hides the "load more" button once all items are loaded', async () => {
    const { wrapper } = mountView(vi.fn().mockResolvedValue(listResponse([makeArtwork(1), makeArtwork(2)], 2)));
    await flushPromises();
    expect(findLoadMoreButton(wrapper)).toBeUndefined();
  });

  it('renders an error state instead of getting stuck loading when getList rejects', async () => {
    const { wrapper } = mountView(vi.fn().mockRejectedValue(new Error('Network error')));
    await flushPromises();

    expect(wrapper.findComponent({ name: 'ErrorState' }).exists()).toBe(true);
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(0);
  });

  it('retries loading when the error state action is clicked', async () => {
    const getList = vi.fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(listResponse([makeArtwork(1)], 1));
    const { wrapper } = mountView(getList);
    await flushPromises();
    expect(wrapper.findComponent({ name: 'ErrorState' }).exists()).toBe(true);

    await wrapper.findComponent({ name: 'ErrorState' }).get('button').trigger('click');
    await flushPromises();

    expect(getList).toHaveBeenCalledTimes(2);
    expect(wrapper.findComponent({ name: 'ErrorState' }).exists()).toBe(false);
    expect(wrapper.findAllComponents({ name: 'ArtworkCard' })).toHaveLength(1);
  });
});
