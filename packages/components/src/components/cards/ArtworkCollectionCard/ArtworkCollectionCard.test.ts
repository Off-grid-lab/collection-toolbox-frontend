import {
  describe, it, expect, vi,
} from 'vitest';
import { mount } from '@vue/test-utils';
import ArtworkCollectionCard from './ArtworkCollectionCard.vue';
import { type ArtworkCollection } from '../../../types/artwork';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const collection: ArtworkCollection = {
  id: '1',
  type: 'collections',
  attributes: {
    title: 'Collection',
    description: 'About the collection',
    summary: 'Summary',
    author: null,
    published_at: '2024-03-01T12:00:00.000000Z',
    is_featured: false,
    artworks_count: 42,
    images: [{
      name: 'image',
      file_name: '1.jpg',
      human_readable_size: '1 MB',
      mime_type: 'image/jpeg',
      url: 'https://example.com/1.jpg',
      conversions: { thumb: { url: 'https://example.com/1.jpg', width: 900, height: 600 } },
    }],
  },
};

const mountCard = (props: Record<string, unknown> = {}) => mount(ArtworkCollectionCard, {
  props: { collection: collection.attributes, ...props },
});

describe('ArtworkCollectionCard', () => {
  it('renders the name and description', () => {
    const wrapper = mountCard();
    expect(wrapper.get('h3').text()).toBe('Collection');
    expect(wrapper.text()).toContain('About the collection');
  });

  it('renders the thumbnail with the collection name as alt', () => {
    const img = mountCard().get('img');
    expect(img.attributes('src')).toBe('https://example.com/1.jpg');
    expect(img.attributes('alt')).toBe('Collection');
  });

  it('passes the collection to the meta list', () => {
    const meta = mountCard().findComponent({ name: 'ArtworkCollectionMeta' });
    expect(meta.props('attributes')).toEqual(collection.attributes);
  });

  it('uses the vertical layout by default', () => {
    const wrapper = mountCard();
    expect(wrapper.classes()).not.toContain('md:flex-row');
    expect(wrapper.get('img').classes()).toContain('h-[213px]');
  });

  it('switches to a row on desktop in the horizontal layout', () => {
    const wrapper = mountCard({ layout: 'horizontal' });
    expect(wrapper.classes()).toContain('md:flex-row');
    const img = wrapper.get('img');
    expect(img.classes()).toContain('md:w-[300px]');
    expect(img.classes()).not.toContain('h-[213px]');
  });

  it('emits open when the button is clicked', async () => {
    const wrapper = mountCard();
    const button = wrapper.get('button');
    expect(button.text()).toBe('collectionCard.view');

    await button.trigger('click');

    expect(wrapper.emitted('open')).toHaveLength(1);
  });
});
