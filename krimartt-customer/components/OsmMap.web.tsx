import { useEffect, useRef } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { MAP_HTML, MapState } from "./osmMapHtml";

// Web version of components/OsmMap.tsx (Expo picks this file on the web; phones use the WebView one).
// react-native-webview does not work in a browser, so the same map page is shown in an <iframe>, and the two talk
// with window.postMessage. Only messages from our own iframe are accepted.
export type { MapMarker, MapState } from "./osmMapHtml";

export default function OsmMap({ state, onPin, style }: {
  state: MapState;
  onPin?: (p: { lat: number; lng: number }) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const ready = useRef(false);
  const latest = useRef(state);
  latest.current = state;
  const pinRef = useRef(onPin);
  pinRef.current = onPin;

  const push = () => {
    if (ready.current) frame.current?.contentWindow?.postMessage({ osmState: latest.current }, "*");
  };
  const key = JSON.stringify(state);
  useEffect(() => { push(); }, [key]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;   // only our map
      try {
        const m = JSON.parse(e.data?.osmMap ?? "");
        if (m.type === "ready") { ready.current = true; push(); }
        else if (m.type === "pin") pinRef.current?.({ lat: m.lat, lng: m.lng });
      } catch { /* ignore other messages */ }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <View style={[{ flex: 1, overflow: "hidden", backgroundColor: "#e5e7eb" }, style]}>
      <iframe
        ref={frame}
        srcDoc={MAP_HTML}
        title="Map"
        // scripts are needed for the map; links (MapTiler logo, credits) may open in a NEW tab. No forms, and the map
        // can never navigate this page.
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        style={{ border: 0, width: "100%", height: "100%", flex: 1, backgroundColor: "#e5e7eb" }}
      />
    </View>
  );
}
