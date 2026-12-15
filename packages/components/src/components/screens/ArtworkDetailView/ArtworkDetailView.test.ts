import {
  describe, it, expect, vi,
} from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import ArtworkDetailView from './ArtworkDetailView.vue';
import { type ArtworkDetailResponse } from '../../../types/artwork';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'Explore', component: { template: '<div />' } },
  ],
});

const artworkDetail: ArtworkDetailResponse = {
  data: {
    id: '1',
    type: 'artworks',
    attributes: {
      identifier: 'INV-001',
      slug: 'guernica',
      title: 'Guernica',
      description: null,
      dating: '1937',
      creation_date: { is_range: false, start: { date: '1937-01-01', precision: 'year' }, end: null },
      work_types: [[{ value: 'painting', label: 'Painting' }]],
      object_types: [],
      mediums: [[{ value: 'oil', label: 'Oil' }]],
      techniques: [[{ value: 'painting', label: 'Painting' }]],
      acquisition_method: { value: 'gift', label: 'Gift' },
      acquisition_date: { is_range: false, start: { date: '1981-01-01', precision: 'year' }, end: null },
      measurements: [
        {
          type: { value: 'height', label: 'Height' },
          value: 349.3,
          unit: { value: 'cm', label: 'cm' },
        },
      ],
    },
    relationships: {
      authors: { data: [{ id: '13', type: 'artwork_authors' }] },
      collections: { data: [{ id: '10', type: 'collections' }] },
    },
  },
  included: [
    {
      id: '13',
      type: 'artwork_authors',
      attributes: { label: 'Pablo Picasso' },
      relationships: { person: { data: null } },
    },
    {
      id: '10',
      type: 'collections',
      attributes: { title: '20th Century Art', artworks_count: 42 },
    },
  ],
};

const mountView = (props: { id?: string, getById?: (id: string) => Promise<ArtworkDetailResponse> } = {}) => mount(ArtworkDetailView, {
  props: {
    id: '1',
    getById: vi.fn().mockResolvedValue(artworkDetail),
    ...props,
  },
  global: { plugins: [router] },
});

describe('ArtworkDetailView', () => {
  it('does not render detail content before loading resolves', () => {
    const wrapper = mountView({ getById: vi.fn(() => new Promise<ArtworkDetailResponse>(() => {})) });
    expect(wrapper.find('h1').exists()).toBe(false);
  });

  it('calls getById with the provided id on mount', () => {
    const getById = vi.fn().mockResolvedValue(artworkDetail);
    mountView({ getById });
    expect(getById).toHaveBeenCalledWith('1');
  });

  it('renders the title and author once loaded', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.find('h1').text()).toBe('Guernica');
    expect(wrapper.text()).toContain('Pablo Picasso');
  });

  it('renders metadata rows once loaded', async () => {
    const wrapper = mountView();
    await flushPromises();
    const text = wrapper.text();
    expect(text).toContain('1937');
    expect(text).toContain('Height: 349.3 cm');
    expect(text).toContain('Oil');
    expect(text).toContain('Gift');
    expect(text).toContain('1981');
  });

  it('renders one ArtworkCollectionCard per collection once loaded', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.findAllComponents({ name: 'ArtworkCollectionCard' })).toHaveLength(1);
  });

  it('reloads the detail when the id prop changes', async () => {
    const getById = vi.fn().mockResolvedValue(artworkDetail);
    const wrapper = mountView({ getById });
    await flushPromises();
    expect(getById).toHaveBeenCalledTimes(1);

    await wrapper.setProps({ id: '2' });
    await flushPromises();
    expect(getById).toHaveBeenCalledTimes(2);
    expect(getById).toHaveBeenLastCalledWith('2');
  });

  it('ignores a stale response when an earlier request resolves after a newer one', async () => {
    const artworkDetail2: ArtworkDetailResponse = {
      ...artworkDetail,
      data: {
        ...artworkDetail.data,
        id: '2',
        attributes: { ...artworkDetail.data.attributes, title: 'Las Meninas' },
      },
    };
    let resolveFirst: (value: ArtworkDetailResponse) => void = () => {};
    const getById = vi.fn()
      .mockImplementationOnce(() => new Promise<ArtworkDetailResponse>((resolve) => {
        resolveFirst = resolve;
      }))
      .mockResolvedValueOnce(artworkDetail2);

    const wrapper = mountView({ id: '1', getById });
    await flushPromises();

    await wrapper.setProps({ id: '2' });
    await flushPromises();

    expect(wrapper.find('h1').text()).toBe('Las Meninas');

    resolveFirst(artworkDetail);
    await flushPromises();

    expect(wrapper.find('h1').text()).toBe('Las Meninas');
  });

  it('renders an error state instead of getting stuck loading when getById rejects', async () => {
    const wrapper = mountView({ getById: vi.fn().mockRejectedValue(new Error('Network error')) });
    await flushPromises();

    expect(wrapper.findComponent({ name: 'ErrorState' }).exists()).toBe(true);
    expect(wrapper.find('h1').exists()).toBe(false);
  });

  it('retries loading when the error state action is clicked', async () => {
    const getById = vi.fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(artworkDetail);
    const wrapper = mountView({ getById });
    await flushPromises();
    expect(wrapper.findComponent({ name: 'ErrorState' }).exists()).toBe(true);

    await wrapper.findComponent({ name: 'ErrorState' }).get('button').trigger('click');
    await flushPromises();

    expect(getById).toHaveBeenCalledTimes(2);
    expect(wrapper.findComponent({ name: 'ErrorState' }).exists()).toBe(false);
    expect(wrapper.find('h1').text()).toBe('Guernica');
  });
});
