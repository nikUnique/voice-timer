import { registerRootComponent } from "expo";
import "./src/i18n";
import App from "./App";

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately

const loggingEnabled = process.env.EXPO_PUBLIC_LOGGING_ENABLED === "true";

if (!loggingEnabled) {
  console.log = function () {};
  console.warn = function () {};
  console.error = function () {};
  console.info = function () {};
}

registerRootComponent(App);
