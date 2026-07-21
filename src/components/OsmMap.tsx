import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { DEFAULT_REGION, OSM_ATTRIBUTION, OSM_TILE_URL } from '../services/osmService';

export type MapMarkerKind = 'vehicle' | 'origin' | 'destination' | 'progress' | 'pin' | 'user';

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  color: string;
  selected?: boolean;
  kind?: MapMarkerKind;
};

export type MapRoute = {
  id: string;
  points: { lat: number; lng: number }[];
  color?: string;
};

type OsmMapProps = {
  markers: MapMarker[];
  routes?: MapRoute[];
  selectedId?: string | null;
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
  onMarkerPress?: (id: string) => void;
  fitToken?: number;
  centerOn?: { lat: number; lng: number; zoom?: number } | null;
};

type WebViewComponent = React.ComponentType<{
  ref?: React.Ref<unknown>;
  originWhitelist?: string[];
  source?: { html: string; baseUrl?: string };
  onMessage?: (event: { nativeEvent: { data: string } }) => void;
  style?: StyleProp<ViewStyle>;
  javaScriptEnabled?: boolean;
  domStorageEnabled?: boolean;
  mixedContentMode?: string;
  setSupportMultipleWindows?: boolean;
  androidLayerType?: string;
  allowsInlineMediaPlayback?: boolean;
}>;

function loadWebView(): WebViewComponent | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-webview') as { WebView?: WebViewComponent };
    return mod.WebView ?? null;
  } catch {
    return null;
  }
}

function buildHtml(dark: boolean) {
  const bg = dark ? '#1A1A2E' : '#E8EEF5';
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin:0; padding:0; height:100%; width:100%; background:${bg}; }
    .leaflet-control-attribution {
      font-size: 10px !important;
      background: rgba(255,255,255,0.85) !important;
    }
    .cf-pin {
      width: 32px; height: 32px; border-radius: 999px;
      display: flex; align-items: center; justify-content: center;
      border: 2.5px solid #fff;
      box-shadow: 0 2px 8px rgba(0,0,0,0.28);
      transform: translate(-50%, -50%);
      color: #fff; font: 700 12px/1 system-ui,sans-serif;
    }
    .cf-pin.selected {
      width: 40px; height: 40px;
      box-shadow: 0 0 0 4px rgba(0,69,221,0.35), 0 2px 10px rgba(0,0,0,0.35);
    }
    .cf-pin.kind-origin, .cf-pin.kind-destination {
      border-radius: 10px;
    }
    .cf-pin.kind-user {
      box-shadow: 0 0 0 6px rgba(0,69,221,0.28), 0 2px 8px rgba(0,0,0,0.28);
    }
    .cf-label {
      position: absolute; left: 50%; top: 100%; margin-top: 4px;
      transform: translateX(-50%);
      background: #0F172A; color: #fff; font: 600 10px/1.2 system-ui,sans-serif;
      padding: 3px 6px; border-radius: 4px; white-space: nowrap;
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map', {
      zoomControl: false,
      attributionControl: true,
    }).setView([${DEFAULT_REGION.lat}, ${DEFAULT_REGION.lng}], ${DEFAULT_REGION.zoom});

    L.tileLayer('${OSM_TILE_URL}', {
      maxZoom: 19,
      attribution: '${OSM_ATTRIBUTION}',
    }).addTo(map);

    const markersById = {};
    let markerLayer = L.layerGroup().addTo(map);
    let routeLayer = L.layerGroup().addTo(map);
    let routePoints = [];

    function post(type, payload) {
      const msg = JSON.stringify({ type, payload });
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(msg);
    }

    function truckSvg() {
      return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>';
    }

    function pinInner(m) {
      const kind = m.kind || 'vehicle';
      if (kind === 'origin') return 'A';
      if (kind === 'destination') return 'B';
      if (kind === 'user') {
        return '<span style="width:10px;height:10px;border-radius:999px;background:#fff;display:block"></span>';
      }
      if (kind === 'progress' || kind === 'vehicle') return truckSvg();
      return '';
    }

    function makeIcon(m) {
      const selected = m.selected ? ' selected' : '';
      const kind = m.kind || 'vehicle';
      const label = m.selected || kind === 'origin' || kind === 'destination'
        ? '<div class="cf-label">' + escapeHtml(m.label) + '</div>'
        : '';
      return L.divIcon({
        className: '',
        iconSize: [0, 0],
        html: '<div class="cf-pin kind-' + kind + selected + '" style="background:' + m.color + '">' +
          pinInner(m) + label + '</div>',
      });
    }

    function escapeHtml(s) {
      return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function setMarkers(list) {
      markerLayer.clearLayers();
      Object.keys(markersById).forEach((k) => delete markersById[k]);
      (list || []).forEach(function (m) {
        if (typeof m.lat !== 'number' || typeof m.lng !== 'number') return;
        const marker = L.marker([m.lat, m.lng], { icon: makeIcon(m) });
        marker.on('click', function () { post('markerPress', { id: m.id }); });
        marker.addTo(markerLayer);
        markersById[m.id] = marker;
      });
    }

    function setRoutes(list) {
      routeLayer.clearLayers();
      routePoints = [];
      (list || []).forEach(function (r) {
        const latlngs = (r.points || [])
          .filter(function (p) { return typeof p.lat === 'number' && typeof p.lng === 'number'; })
          .map(function (p) { return [p.lat, p.lng]; });
        if (latlngs.length < 2) return;
        L.polyline(latlngs, {
          color: r.color || '#0045DD',
          weight: 5,
          opacity: 0.9,
          lineJoin: 'round',
          lineCap: 'round',
        }).addTo(routeLayer);
        latlngs.forEach(function (ll) { routePoints.push(L.latLng(ll[0], ll[1])); });
      });
    }

    function fitAll() {
      const pts = Object.values(markersById).map(function (m) { return m.getLatLng(); })
        .concat(routePoints);
      if (!pts.length) {
        map.setView([${DEFAULT_REGION.lat}, ${DEFAULT_REGION.lng}], ${DEFAULT_REGION.zoom});
        return;
      }
      if (pts.length === 1) {
        map.setView(pts[0], 12);
        return;
      }
      map.fitBounds(L.latLngBounds(pts), { padding: [56, 56], maxZoom: 13 });
    }

    function centerOn(lat, lng, zoom) {
      map.setView([lat, lng], zoom || 12, { animate: true });
    }

    function handleMessage(raw) {
      try {
        var data = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!data || !data.type) return;
        if (data.type === 'setMarkers') setMarkers(data.payload);
        if (data.type === 'setRoutes') setRoutes(data.payload);
        if (data.type === 'fitAll') fitAll();
        if (data.type === 'centerOn') centerOn(data.payload.lat, data.payload.lng, data.payload.zoom);
      } catch (e) {}
    }

    document.addEventListener('message', function (e) { handleMessage(e.data); });
    window.addEventListener('message', function (e) { handleMessage(e.data); });

    post('ready', {});
  </script>
</body>
</html>`;
}

function MissingNativeModule({ dark }: { dark?: boolean }) {
  return (
    <View style={[styles.fallback, { backgroundColor: dark ? '#121212' : '#F0F3FA' }]}>
      <Text style={[styles.fallbackTitle, { color: dark ? '#F1F5F9' : '#0F172A' }]}>
        Map needs a rebuild
      </Text>
      <Text style={[styles.fallbackBody, { color: dark ? '#94A3B8' : '#64748B' }]}>
        OpenStreetMap needs WebView in the native app.
        {'\n\n'}
        Quick fix: in Metro press <Text style={styles.mono}>s</Text> → use Expo Go.
        {'\n\n'}
        Or rebuild the development build:
        {'\n'}
        <Text style={styles.mono}>npx expo run:android</Text>
      </Text>
    </View>
  );
}

class WebViewErrorBoundary extends Component<
  { children: ReactNode; dark?: boolean },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Native module missing — show rebuild instructions
  }

  render() {
    if (this.state.failed) return <MissingNativeModule dark={this.props.dark} />;
    return this.props.children;
  }
}

function OsmMapInner({
  markers,
  routes = [],
  selectedId,
  dark = false,
  style,
  onMarkerPress,
  fitToken = 0,
  centerOn,
  WebView,
}: OsmMapProps & { WebView: WebViewComponent }) {
  const webRef = React.useRef<{ injectJavaScript?: (script: string) => void } | null>(null);
  const readyRef = React.useRef(false);
  const html = React.useMemo(() => buildHtml(dark), [dark]);

  const send = React.useCallback((type: string, payload?: unknown) => {
    const script = `handleMessage(${JSON.stringify({ type, payload })}); true;`;
    webRef.current?.injectJavaScript?.(script);
  }, []);

  const pushMarkers = React.useCallback(() => {
    if (!readyRef.current) return;
    const list = markers.map((m) => ({
      ...m,
      selected: m.id === selectedId || !!m.selected,
    }));
    send('setMarkers', list);
  }, [markers, selectedId, send]);

  const pushRoutes = React.useCallback(() => {
    if (!readyRef.current) return;
    send('setRoutes', routes);
  }, [routes, send]);

  React.useEffect(() => {
    pushMarkers();
  }, [pushMarkers]);

  React.useEffect(() => {
    pushRoutes();
  }, [pushRoutes]);

  React.useEffect(() => {
    if (!readyRef.current || !fitToken) return;
    send('fitAll');
  }, [fitToken, send]);

  React.useEffect(() => {
    if (!readyRef.current || !centerOn) return;
    send('centerOn', centerOn);
  }, [centerOn, send]);

  const onMessage = React.useCallback(
    (event: { nativeEvent: { data: string } }) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as {
          type: string;
          payload?: { id?: string };
        };
        if (data.type === 'ready') {
          readyRef.current = true;
          pushMarkers();
          pushRoutes();
          send('fitAll');
        }
        if (data.type === 'markerPress' && data.payload?.id) {
          onMarkerPress?.(data.payload.id);
        }
      } catch {
        // ignore
      }
    },
    [onMarkerPress, pushMarkers, pushRoutes, send],
  );

  return (
    <View style={[styles.wrap, style]}>
      <WebView
        ref={(ref) => {
          webRef.current = ref as { injectJavaScript?: (script: string) => void } | null;
        }}
        originWhitelist={['*']}
        source={{ html, baseUrl: Platform.OS === 'android' ? 'https://localhost' : undefined }}
        onMessage={onMessage}
        style={styles.web}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        setSupportMultipleWindows={false}
        androidLayerType="hardware"
        allowsInlineMediaPlayback
      />
    </View>
  );
}

export function OsmMap(props: OsmMapProps) {
  const WebView = React.useMemo(() => loadWebView(), []);

  if (!WebView) {
    return (
      <View style={[styles.wrap, props.style]}>
        <MissingNativeModule dark={props.dark} />
      </View>
    );
  }

  return (
    <WebViewErrorBoundary dark={props.dark}>
      <OsmMapInner {...props} WebView={WebView} />
    </WebViewErrorBoundary>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, overflow: 'hidden' },
  web: { flex: 1, backgroundColor: 'transparent' },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  fallbackTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  fallbackBody: { fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 10 },
  mono: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontWeight: '600',
  },
});
