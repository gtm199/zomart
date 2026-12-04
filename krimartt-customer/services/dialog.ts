import { Alert, AlertButton, Platform } from "react-native";

/**
 * Same as Alert.alert, but it also works on the website.
 * React Native Web's Alert.alert does nothing at all, so on the web a confirmation ("Remove shop?") never appeared and
 * the action never ran. Here, on the web:
 *   - with a choice (a Cancel button and an action button): the browser's confirm box; OK runs the action button
 *   - with only a message: the browser's alert box
 * Phones keep the normal Alert.alert.
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== "web") {
    Alert.alert(title, message, buttons);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  const cancel = buttons?.find((b) => b.style === "cancel");
  const action = buttons?.find((b) => b.style !== "cancel");
  if (cancel && action) {
    if (window.confirm(text)) action.onPress?.();
    else cancel.onPress?.();
    return;
  }
  window.alert(text);
  (action ?? cancel)?.onPress?.();
}
