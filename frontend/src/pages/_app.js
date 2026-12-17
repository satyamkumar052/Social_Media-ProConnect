import { store } from "@/config/redux/store";
import "@/styles/globals.css";
import { Provider } from "react-redux";
import BackendWakeUpBanner from "@/Components/BackendWakeUpBanner";
import PendingToast from "@/Components/PendingToast";

export default function App({ Component, pageProps }) {
  return (
    <Provider store={store}>
      <BackendWakeUpBanner />
      <PendingToast />
      <Component {...pageProps} />
    </Provider>
  );
}
