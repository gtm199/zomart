import { useEffect, useRef } from "react";
import { Linking, StyleProp, View, ViewStyle } from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";

import { MAP_HTML as html, MapState } from "./osmMapHtml";

// The map page lives in ./osmMapHtml (shared with the web version, OsmMap.web.tsx). Phones show it in a WebView.
export type { MapMarker, MapState } from "./osmMapHtml";

export default function OsmMap({ state, onPin, style }: {
  state: MapState;
  onPin?: (p: { lat: number; lng: number }) => void;
  style?: StyleProp<ViewStyle>;
}) {
  // react-native-webview 14.0.1 + TypeScript 6: the library's default type parameter (undefined) turns its props
  // into `never`. Naming an empty extra-props type ({}) keeps the normal WebView props. Type-only, no runtime change.
  const web = useRef<WebView<{}>>(null);
  const ready = useRef(false);
  const latest = useRef(state);
  latest.current = state;

  const push = () => {
    if (ready.current) web.current?.injectJavaScript(`window.update(${JSON.stringify(latest.current)}); true;`);
  };
  const key = JSON.stringify(state);
  useEffect(() => { push(); }, [key]);

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data);
      if (m.type === "ready") { ready.current = true; push(); }
      else if (m.type === "pin") onPin?.({ lat: m.lat, lng: m.lng });
    } catch { /* ignore */ }
  };

  return (
    <View style={[{ flex: 1, overflow: "hidden", backgroundColor: "#e5e7eb" }, style]}>
      <WebView<{}>
        ref={web}
        originWhitelist={["*"]}
        source={{ html }}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        onMessage={onMessage}
        // links on the map (MapTiler logo, credits) open in the phone's browser, never inside the map
        onShouldStartLoadWithRequest={(req) => {
          if (/^https?:/i.test(req.url)) { Linking.openURL(req.url).catch(() => {}); return false; }
          return true;
        }}
        style={{ flex: 1, backgroundColor: "#e5e7eb" }}
      />
    </View>
  );
}