import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppProvider as PolarisProvider } from '@shopify/polaris';
import { Provider as AppBridgeProvider } from '@shopify/app-bridge-react';
import { BrowserRouter } from 'react-router-dom';
import translations from '@shopify/polaris/locales/en.json';
import '@shopify/polaris/build/esm/styles.css';
import App from './App';

const apiKey = import.meta.env.VITE_SHOPIFY_API_KEY || '';
const shopOrigin = new URLSearchParams(window.location.search).get('shop') || '';

const appBridgeConfig = {
  apiKey,
  shopOrigin,
  forceRedirect: true,
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppBridgeProvider config={appBridgeConfig}>
      <PolarisProvider i18n={translations}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </PolarisProvider>
    </AppBridgeProvider>
  </React.StrictMode>
);