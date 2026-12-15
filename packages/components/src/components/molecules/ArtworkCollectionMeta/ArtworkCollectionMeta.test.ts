import {
  describe, it, expect, vi,
} from 'vitest';
import { mount } from '@vue/test-utils';
import ArtworkCollectionMeta from './ArtworkCollectionMeta.vue';
import { type ArtworkCollection } from '../../../types/artwork';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key}:${JSON.stringify(params)}` : key),
  }),
}));

const collection: ArtworkCollection = {
  id: '1',
  type: 'collections',
  attributes: {
    title: 'Collection',
    description: 'About',
    summary: 'Summary',
    author: 'Jane Doe',
    published_at: '2024-03-01T12:00:00.000000Z',
    is_featured: false,
    artworks_count: 42,
    images: [],
  },
};

const mountMeta = (overrides: Partial<ArtworkCollection['attributes']> = {}) => mount(ArtworkCollectionMeta, {
  props: { attributes: { ...collection.attributes, ...overrides } },
});

const iconNames = (wrapper: ReturnType<typeof mountMeta>) => wrapper
  .findAllComponents({ name: 'BaseIcon' })
  .map((icon) => icon.props('icon'));

describe('ArtworkCollectionMeta', () => {
  it('renders all metadata items when every field is set', () => {
    const wrapper = mountMeta();
    const items = wrapper.findAll('li');
    expect(items).toHaveLength(3);
    expect(items[0]!.text()).toBe('1. 3. 2024');
    expect(items[1]!.text()).toBe('Jane Doe');
    expect(items[2]!.text()).toBe('artwork.count:{"count":42}');
  });

  it('renders the matching icons', () => {
    expect(iconNames(mountMeta())).toEqual(['calendar', 'user', 'image']);
  });

  it('omits the author and its icon when missing', () => {
    const wrapper = mountMeta({ author: null });
    expect(wrapper.text()).not.toContain('Jane Doe');
    expect(iconNames(wrapper)).not.toContain('user');
  });

  it('omits the publish date and its icon when missing', () => {
    const wrapper = mountMeta({ published_at: null });
    expect(iconNames(wrapper)).not.toContain('calendar');
  });

  it('always renders the artwork count', () => {
    const wrapper = mountMeta({ author: null, published_at: null });
    expect(wrapper.findAll('li')).toHaveLength(1);
    expect(wrapper.text()).toContain('artwork.count');
  });
});
