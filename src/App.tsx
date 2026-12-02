/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import {
  CatalogData,
  DEFAULT_CATALOG,
  PageRoute,
  PrintService,
} from './data/printCatalog';
import { HomePage } from './pages/HomePage';
import type { OrderTab } from './pages/OrderPage';

const PricingPage = lazy(() =>
  import('./pages/PricingPage').then((m) => ({ default: m.PricingPage }))
);
const OrderPage = lazy(() =>
  import('./pages/OrderPage').then((m) => ({ default: m.OrderPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function parseHashRoute(): PageRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (hash === 'pricing' || hash === 'price') return 'pricing';
  if (hash === 'order') return 'order';
  if (hash === 'admin') return 'admin';
  return 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(() =>
    typeof window !== 'undefined' ? parseHashRoute() : 'home'
  );
  const [catalog, setCatalog] = useState<CatalogData>(DEFAULT_CATALOG);
  const [selectedService, setSelectedService] = useState<PrintService>(
    DEFAULT_CATALOG.services[0]
  );
  const [orderTab, setOrderTab] = useState<OrderTab>('quote');

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPage(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CatalogData | null) => {
        if (active && data && Array.isArray(data.services) && data.services.length > 0) {
          setCatalog(data);
          setSelectedService((prev) => {
            const match = data.services.find((s) => s.id === prev.id);
            return match || data.services[0];
          });
        }
      })
      .catch(() => {
        // Keep DEFAULT_CATALOG fallback cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCatalogUpdated = useCallback((updated: CatalogData) => {
    setCatalog(updated);
    if (updated.services.length > 0) {
      setSelectedService((prev) => {
        const match = updated.services.find((s) => s.id === prev.id);
        return match || updated.services[0];
      });
    }
  }, []);

  const navigateTo = useCallback((page: PageRoute, anchorId?: string) => {
    setCurrentPage(page);
    const targetHash = page === 'home' ? '#home' : `#${page}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }

    if (anchorId) {
      window.setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectServiceForOrder = useCallback(
    (service: PrintService) => {
      setSelectedService(service);
      setOrderTab('quote');
      navigateTo('order');
    },
    [navigateTo]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#EFF3F7] text-[#0B111A]">
      <Navbar
        currentPage={currentPage}
        brandLogoSrc={catalog.brandLogoSrc}
        onNavigate={navigateTo}
      />
      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            services={catalog.services}
            brandLogoSrc={catalog.brandLogoSrc}
            onNavigate={navigateTo}
            onSelectServiceForOrder={handleSelectServiceForOrder}
          />
        )}
        {currentPage !== 'home' && (
          <Suspense
            fallback={
              <div className="mx-auto max-w-6xl px-5 py-20 text-center text-sm text-[#475569]">
                Loading page...
              </div>
            }
          >
            {currentPage === 'pricing' && (
              <PricingPage
                catalog={catalog}
                onNavigate={navigateTo}
                onSelectServiceForOrder={handleSelectServiceForOrder}
              />
            )}
            {currentPage === 'order' && (
              <OrderPage
                catalog={catalog}
                selectedService={selectedService}
                onChangeService={setSelectedService}
                activeTab={orderTab}
                onChangeTab={setOrderTab}
                onNavigate={navigateTo}
              />
            )}
            {currentPage === 'admin' && (
              <AdminPage
                catalog={catalog}
                onCatalogUpdated={handleCatalogUpdated}
                onNavigate={navigateTo}
              />
            )}
          </Suspense>
        )}
      </main>
      <Footer brandLogoSrc={catalog.brandLogoSrc} onNavigate={navigateTo} />
    </div>
  );
}
