<template>
  <div class="relative">
    <div
      ref="mapContainer"
      class="absolute h-[400px] md:h-[calc(100vh-56px)]"
    />

    <ArcheoMapPopover
      v-if="allowPopover && selectedPoint"
      :id="selectedPoint.id"
      :localization-degree="selectedPoint.localization_degree"
      :style="popoverStyle"
      @close="selectedPoint = null; selectedPointCoordinates = null"
    />

    <div class="absolute left-4 top-4 flex gap-2">
      <BaseButton
        v-if="controls.openMaps"
        variant="secondary"
        size="small"
        @click="openMaps()"
      >
        {{ $t('map.openInMaps') }}
      </BaseButton>
      <BaseButton
        v-if="controls.copyCoordinates"
        variant="secondary"
        size="small"
        @click="copyCoordinates()"
      >
        {{ $t('map.copyCoordinates') }}
      </BaseButton>
    </div>

    <div class="absolute right-4 bottom-4 flex items-end gap-2">
      <div class="flex items-center gap-2">
        <InputSelect
          v-if="controls.tileType"
          v-model="tileType"
          :options="tileTypeOptions"
        />
      </div>
      <div class="flex flex-col gap-2 w-fit">
        <BaseDropdown
          v-if="controls.legend"
          variant="secondary"
          direction="top-left"
        >
          <template #trigger>
            <BaseIcon icon="info" />
          </template>
          <div class="p-4">
            <div class="text-label mb-2">
              {{ $t('map.legend') }}
            </div>
            <ul>
              <li>
                <ActivityLevel
                  :level="1"
                  :label="true"
                />
              </li>
              <li>
                <ActivityLevel
                  :level="2"
                  :label="true"
                />
              </li>
              <li>
                <ActivityLevel
                  :level="3"
                  :label="true"
                />
              </li>
            </ul>
          </div>
        </BaseDropdown>

        <BaseButton
          v-if="controls.zoomIn"
          variant="secondary"
          :aria-label="$t('map.zoomIn')"
          @click="zoomIn()"
        >
          <BaseIcon icon="plus" />
        </BaseButton>
        <BaseButton
          v-if="controls.zoomOut"
          variant="secondary"
          :aria-label="$t('map.zoomOut')"
          @click="zoomOut()"
        >
          <BaseIcon icon="minus" />
        </BaseButton>
        <BaseButton
          v-if="controls.center"
          variant="secondary"
          :aria-label="$t('map.center')"
          @click="center()"
        >
          <BaseIcon icon="gpsFix" />
        </BaseButton>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import mapboxgl, { type CameraOptions } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

import {
  BaseButton,
  BaseDropdown,
  BaseIcon,
  InputSelect,
} from '@metafori/components';
import ActivityLevel from '@/components/ActivityLevel.vue';
import ArcheoMapPopover from './ArcheoMapPopover.vue';

import createWmsStyle from '@/misc/createWmsStyle.ts';
// Inlined as data URIs, so loading them doesn't depend on the network
import pinLevel1 from '@/assets/map/pin-level1.svg?inline';
import pinLevel2 from '@/assets/map/pin-level2.svg?inline';
import pinLevel3 from '@/assets/map/pin-level3.svg?inline';

export type MapPoint = {
  id: string
  latitude: number
  longitude: number
  localization_degree: number
};

export type MapControls = {
  legend?: boolean
  zoomIn?: boolean
  zoomOut?: boolean
  center?: boolean
  tileType?: boolean
  openMaps?: boolean
  copyCoordinates?: boolean
};

const { t } = useI18n();

const {
  mapPoints,
  controls = {
    legend: false,
    zoomIn: true,
    zoomOut: true,
    center: false,
    tileType: true,
    openMaps: false,
    copyCoordinates: false,
  },
  allowPopover = false,
} = defineProps<{
  mapPoints: MapPoint[]
  controls?: MapControls
  allowPopover?: boolean
}>();

// Mapbox
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

const mapContainer = ref<HTMLDivElement | null>(null);

// Converted and clean map points
const toClean = (pts: MapPoint[]): [number, number][] => pts.map((p): [number, number] => [p.longitude, p.latitude]);
const mapPointsClean = computed(() => toClean(mapPoints));

const DEFAULT_CENTER: [number, number] = [19.7, 49.2];
const DEFAULT_ZOOM = 7;
const DEFAULT_SINGLE_POINT_ZOOM = 11;
const FIT_PADDING_DESKTOP: mapboxgl.PaddingOptions = {
  top: 30,
  right: 30,
  bottom: 30,
  left: 320,
};
const FIT_PADDING_MOBILE: mapboxgl.PaddingOptions = {
  top: 20,
  right: 20,
  bottom: 20,
  left: 20,
};

const isDesktop = () => window.innerWidth >= 768;

// Camera fitting all current points into view; computed on demand, because points may arrive after mount
function calculateDefaultCamera(): CameraOptions {
  const points = mapPointsClean.value;

  if (!points.length) return {
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
  };

  if (points.length === 1) return {
    center: points[0],
    zoom: DEFAULT_SINGLE_POINT_ZOOM,
  };

  const lngs = points.map(([lng]) => lng);
  const lats = points.map(([, lat]) => lat);

  // Bounding box of the most extreme points, fitted into the map with padding.
  // Mapbox v3 averages opposite paddings (they only affect zoom), so the asymmetry is applied as a center offset.
  // (`offset` is read at runtime, but missing in mapbox-gl's CameraOptions type)
  const padding = isDesktop() ? FIT_PADDING_DESKTOP : FIT_PADDING_MOBILE;
  const { top = 0, right = 0, bottom = 0, left = 0 } = padding;
  const fitOptions: CameraOptions & { offset: [number, number] } = {
    padding,
    offset: [(left - right) / 2, (top - bottom) / 2],
    maxZoom: DEFAULT_SINGLE_POINT_ZOOM,
  };
  const camera = map?.cameraForBounds(
    [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
    fitOptions,
  );
  // Includes bearing and pitch the fit was calculated for, so a rotated/tilted map gets reset
  if (camera) return {
    center: camera.center,
    zoom: camera.zoom,
    bearing: camera.bearing,
    pitch: camera.pitch,
  };

  // Map not created yet, or padding doesn't fit the container – fall back to default
  return {
    center: DEFAULT_CENTER,
    zoom: DEFAULT_ZOOM,
  };
}

type SelectedPoint = { id: string; localization_degree: 1 | 2 | 3 };
const selectedPoint = ref<SelectedPoint | null>(null);
const selectedPointCoordinates = ref<[number, number] | null>(null);
const popoverPosition = ref({ x: 0, y: 0 });

const POPOVER_OFFSET_Y = 44;
function updatePopoverPosition() {
  if (!map || !selectedPointCoordinates.value) return;
  const { x, y } = map.project(selectedPointCoordinates.value);
  popoverPosition.value = { x, y: y - POPOVER_OFFSET_Y };
}

const popoverStyle = computed(() => ({
  left: `${popoverPosition.value.x}px`,
  top: `${popoverPosition.value.y}px`,
  transform: 'translate(-50%, -100%)',
}));

const pointsGeoJSON = (): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features: mapPoints.map((p, i) => ({
    type: 'Feature' as const,
    geometry: {
      type: 'Point' as const,
      coordinates: mapPointsClean.value[i]!,
    },
    properties: { id: p.id, localization_degree: p.localization_degree },
  })),
});

// Pin images are decoded once and re-added to every new style.
const pinImagesPromise = Promise.all(
  ([
    ['pin-level1', pinLevel1],
    ['pin-level2', pinLevel2],
    ['pin-level3', pinLevel3],
  ] as const).map(([name, src]) => new Promise<[string, HTMLImageElement] | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve([name, img]);
    img.onerror = () => resolve(null);
    img.src = src;
  })),
);

// Incremented on every style load, so a stale (superseded) style load is ignored
let styleGeneration = 0;

async function addPoints() {
  const generation = ++styleGeneration;
  const pinImages = await pinImagesPromise;
  if (!map || generation !== styleGeneration) return;

  for (const pinImage of pinImages) {
    if (!pinImage) continue;
    const [name, img] = pinImage;
    if (!map.hasImage(name)) map.addImage(name, img);
  }

  if (map.getSource('points')) return;

  map.addSource('points', {
    type: 'geojson',
    data: pointsGeoJSON(),
    cluster: true,
    clusterMaxZoom: 14,
    clusterRadius: 50,
  });

  map.addLayer({
    id: 'clusters',
    type: 'circle',
    source: 'points',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': '#171717',
      'circle-radius': 16,
      'circle-stroke-width': 2,
      'circle-stroke-color': '#FFF',
    },
  });

  map.addLayer({
    id: 'cluster-count',
    type: 'symbol',
    source: 'points',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': '{point_count_abbreviated}',
      'text-size': 14,
    },
    paint: {
      'text-color': '#fff',
    },
  });

  map.addLayer({
    id: 'points',
    type: 'symbol',
    source: 'points',
    filter: ['!', ['has', 'point_count']],
    layout: {
      'icon-image': ['match', ['get', 'localization_degree'], 2, 'pin-level2', 3, 'pin-level3', 'pin-level1'],
      'icon-allow-overlap': true,
      'icon-anchor': 'bottom',
    },
  });
}

// Layer-scoped handlers survive style changes, so they are registered only once
function registerPointHandlers(m: mapboxgl.Map) {
  m.on('click', 'clusters', (e) => {
    const features = m.queryRenderedFeatures(e.point, { layers: ['clusters'] });
    const feature = features[0];
    if (!feature) return;
    const clusterId = feature.properties!.cluster_id;
    (m.getSource('points') as mapboxgl.GeoJSONSource).getClusterExpansionZoom(clusterId, (err, zoom) => {
      if (err || zoom == null) return;
      m.easeTo({ center: (feature.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
    });
  });

  m.on('click', 'points', (e) => {
    const feature = e.features?.[0];
    if (!feature) return;
    const { id, localization_degree } = feature.properties as SelectedPoint;
    selectedPoint.value = { id, localization_degree };
    selectedPointCoordinates.value = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
    updatePopoverPosition();
  });

  m.on('mouseenter', 'clusters', () => { m.getCanvas().style.cursor = 'pointer'; });
  m.on('mouseleave', 'clusters', () => { m.getCanvas().style.cursor = ''; });
  m.on('mouseenter', 'points', () => { m.getCanvas().style.cursor = 'pointer'; });
  m.on('mouseleave', 'points', () => { m.getCanvas().style.cursor = ''; });
}

let map: mapboxgl.Map | null = null;
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  if (!mapContainer.value) return;
  map = new mapboxgl.Map({
    cooperativeGestures: true,
    locale: {
      'ScrollZoomBlocker.CtrlMessage': t('map.scrollZoomCtrl'),
      'ScrollZoomBlocker.CmdMessage': t('map.scrollZoomCmd'),
      'TouchPanBlocker.Message': t('map.touchPan'),
    },
    container: mapContainer.value,
    style: 'mapbox://styles/mapbox/satellite-v9',
    ...calculateDefaultCamera(),
    scrollZoom: { around: 'center' },
    attributionControl: false,
  });
  // Fitting the bounds needs the map (its container size), so it's applied right after creation
  map.jumpTo(calculateDefaultCamera());

  map.on('style.load', addPoints);
  map.on('move', updatePopoverPosition);
  registerPointHandlers(map);

  resizeObserver = new ResizeObserver(() => {
    map?.resize();
    updatePopoverPosition();
  });
  resizeObserver.observe(mapContainer.value);
});

onUnmounted(() => {
  resizeObserver?.disconnect();
  map?.remove();
});

// Custom map controls
const tileStyles: Record<string, string | mapboxgl.StyleSpecification> = {
  orto: 'mapbox://styles/mapbox/satellite-v9',
  standard: 'mapbox://styles/mapbox/streets-v12',
  historical: createWmsStyle('https://gis.geocloud.gov.sk/geoserver/mzpsr/wms', 'vm_II', '© MŽP SR'), // II. vojenské mapovanie
  terrain: createWmsStyle('https://zbgisws.skgeodesy.sk/zbgis_dmr_wms/service.svc/get', '0', '© ÚGKK SR'), // Terénny model 5.0
};

const tileType = ref('orto');
const tileTypeOptions = computed(() => [
  { value: 'orto', label: t('map.tileTypes.orto') },
  { value: 'standard', label: t('map.tileTypes.standard') },
  { value: 'historical', label: t('map.tileTypes.historical') },
  { value: 'terrain', label: t('map.tileTypes.terrain') },
]);

watch(() => mapPoints, () => {
  const source = map?.getSource('points') as mapboxgl.GeoJSONSource | undefined;
  source?.setData(pointsGeoJSON());
  map?.jumpTo(calculateDefaultCamera());
}, { deep: true });

watch(tileType, (key) => {
  const style = tileStyles[key];
  if (style) {
    // diff: false forces a full reload, so 'style.load' always fires and points get re-added
    // (the font options are typed as required by mapbox-gl, undefined keeps the defaults)
    map?.setStyle(style, { diff: false, localFontFamily: undefined, localIdeographFontFamily: undefined });
  }
});

const zoomIn = () => map?.zoomIn();
const zoomOut = () => map?.zoomOut();
const center = () => map?.flyTo(calculateDefaultCamera());
const copyCoordinates = () => {
  const text = mapPointsClean.value
    .map(([lng, lat]: [number, number]) => `${lat}, ${lng}`)
    .join('\n');
  navigator.clipboard.writeText(text);
};
const openMaps = () => {
  if (!mapPointsClean.value.length) return;
  const [lng, lat] = mapPointsClean.value[0]!;
  window.open(`https://www.google.com/maps?q=${lat},${lng}`);
};
</script>
