import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Layers,
  Lock,
  LogOut,
  PackageCheck,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BUSINESS_NAME,
  CatalogData,
  DEFAULT_BRAND_LOGO,
  FinishingOption,
  OWNER_NAME,
  OWNER_NAME_BN,
  PageRoute,
  PaperStock,
  PrintService,
} from '../data/printCatalog';

interface AdminPageProps {
  catalog: CatalogData;
  onCatalogUpdated: (updated: CatalogData) => void;
  onNavigate: (page: PageRoute) => void;
}

interface AuthState {
  loading: boolean;
  setupRequired: boolean;
  envPasscodeActive: boolean;
}

interface AdminOrderRow {
  orderId: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  deliveryZone: string;
  deliveryAddress: string;
  serviceTitle: string;
  quantity: number;
  grandTotalBdt: number;
  paymentMethod: 'bkash' | 'cod';
  paymentStatus: string;
  pathaoStatus: string;
  pathaoConsignmentId?: string;
}

type AdminSectionTab = 'services' | 'papers' | 'finishes' | 'orders';

const BUILTIN_IMAGES = [
  {
    label: 'Visiting Cards Studio',
    src: '/src/assets/images/print_visiting_cards_1796197753093.jpg',
  },
  {
    label: 'Posters & Flyers',
    src: '/src/assets/images/print_posters_flyers_1796197753721.jpg',
  },
  {
    label: 'Logo & Stationery',
    src: '/src/assets/images/design_logo_branding_1796197753261.jpg',
  },
  {
    label: 'Banners & Standees',
    src: '/src/assets/images/print_banners_signage_1796197757061.jpg',
  },
  {
    label: 'Books & Catalogs',
    src: '/src/assets/images/print_books_catalogs_1796197752578.jpg',
  },
  {
    label: 'Packaging & Stickers',
    src: '/src/assets/images/print_packaging_stickers_1796197806639.jpg',
  },
];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxW = 640;
        const maxH = 480;
        let { width, height } = img;
        const ratio = Math.min(maxW / width, maxH / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function compressLogoPngToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read logo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid logo image file.'));
      img.onload = () => {
        const maxW = 480;
        const maxH = 220;
        let { width, height } = img;
        const ratio = Math.min(maxW / width, maxH / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/png');
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function createBlankService(papers: PaperStock[], finishes: FinishingOption[]): PrintService {
  const defaultPaperId = papers[0]?.id || 'art-card-350';
  return {
    id: `custom-${Date.now().toString(36)}`,
    category: 'custom-category',
    categoryLabel: 'Custom Print',
    title: '',
    tagline: '',
    startingPriceBdt: 500,
    unitLabel: 'per 100 pcs',
    turnaround: '2–3 days',
    imageSrc: BUILTIN_IMAGES[0].src,
    defaultPaperId,
    defaultSize: 'Standard Size',
    sizeOptions: ['Standard Size'],
    allowedPaperIds: papers.slice(0, 2).map((p) => p.id),
    allowedFinishIds: finishes.slice(0, 2).map((f) => f.id),
    defaultFinishes: [],
    quantityPresets: [100, 250, 500],
    baseUnitRateBdt: 5,
    designFeeBdt: 400,
    isDesignOnly: false,
    highlights: ['Custom print quality', 'Fast Chattogram delivery'],
  };
}

export function AdminPage({
  catalog,
  onCatalogUpdated,
  onNavigate,
}: AdminPageProps) {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authState, setAuthState] = useState<AuthState>({
    loading: true,
    setupRequired: false,
    envPasscodeActive: false,
  });
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Admin Workspace States
  const [activeTab, setActiveTab] = useState<AdminSectionTab>('services');
  const [draftCatalog, setDraftCatalog] = useState<CatalogData>(catalog);
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Service Editor State
  const [editingService, setEditingService] = useState<PrintService | null>(null);
  const [isNewService, setIsNewService] = useState(false);
  const [qtyText, setQtyText] = useState('');
  const [sizesText, setSizesText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [inlinePaperName, setInlinePaperName] = useState('');
  const [inlineFinishName, setInlineFinishName] = useState('');

  // Paper & Finish Quick-Add States
  const [newPaperName, setNewPaperName] = useState('');
  const [newPaperGsm, setNewPaperGsm] = useState('300 GSM');
  const [newPaperFeel, setNewPaperFeel] = useState('Smooth coated finish');
  const [newPaperMult, setNewPaperMult] = useState('1.0');

  const [newFinishLabel, setNewFinishLabel] = useState('');
  const [newFinishSummary, setNewFinishSummary] = useState('');
  const [newFinishGsm, setNewFinishGsm] = useState('All GSM');
  const [newFinishFlat, setNewFinishFlat] = useState('200');
  const [newFinishUnit, setNewFinishUnit] = useState('1.5');

  // Orders Log
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    setDraftCatalog(catalog);
  }, [catalog]);

  useEffect(() => {
    fetch('/api/admin/auth-state')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Failed to check admin auth state');
        }
        return (await res.json()) as {
          setupRequired?: boolean;
          envPasscodeActive?: boolean;
        };
      })
      .then((data) => {
        setAuthState({
          loading: false,
          setupRequired: Boolean(data.setupRequired),
          envPasscodeActive: Boolean(data.envPasscodeActive),
        });
      })
      .catch(() => {
        setAuthState({
          loading: false,
          setupRequired: false,
          envPasscodeActive: false,
        });
      });
  }, []);

  const fetchOrders = useCallback(async (token: string) => {
    setOrdersLoading(true);
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { orders?: AdminOrderRow[] };
        setOrders(data.orders || []);
      }
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken && activeTab === 'orders') {
      void fetchOrders(adminToken);
    }
  }, [adminToken, activeTab, fetchOrders]);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcodeInput.trim().length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscodeInput) {
      setAuthError('Passcodes do not match.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const text = await res.text();
      let data: { token?: string; error?: string } = {};
      try {
        data = text ? (JSON.parse(text) as { token?: string; error?: string }) : {};
      } catch {
        setAuthError(
          `Admin API returned an unexpected response (${res.status}). Ensure Worker API and D1 are connected.`
        );
        return;
      }
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not claim passcode.');
        return;
      }
      setAdminToken(data.token);
      setAuthState((prev) => ({ ...prev, setupRequired: false }));
      setPasscodeInput('');
      setConfirmPasscodeInput('');
    } catch {
      setAuthError('Network error while setting up passcode.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passcodeInput.trim()) {
      setAuthError('Please enter your owner passcode.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const text = await res.text();
      let data: { token?: string; error?: string } = {};
      try {
        data = text ? (JSON.parse(text) as { token?: string; error?: string }) : {};
      } catch {
        setAuthError(
          `Admin API returned an unexpected response (${res.status}). Ensure Worker API and D1 are connected.`
        );
        return;
      }
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid owner passcode.');
        return;
      }
      setAdminToken(data.token);
      setPasscodeInput('');
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const persistCatalog = async (nextCatalog: CatalogData) => {
    if (!adminToken) return;
    setErrorBanner('');
    setStatusBanner('');

    if (nextCatalog.services.length === 0) {
      setErrorBanner(
        'Please add at least 1 product category before saving and publishing.'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/catalog', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(nextCatalog),
      });
      const data = (await res.json()) as CatalogData & { error?: string };
      if (res.status === 401) {
        setAdminToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to save catalog.');
        return;
      }
      setDraftCatalog(data);
      onCatalogUpdated(data);
      setStatusBanner('Catalog changes saved and published live!');
      window.setTimeout(() => setStatusBanner(''), 3500);
    } catch {
      setErrorBanner('Network error while saving catalog.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = async () => {
    if (!adminToken) return;
    setSaving(true);
    setErrorBanner('');
    try {
      const res = await fetch('/api/admin/reset-catalog', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as CatalogData & { error?: string };
      if (res.ok) {
        setDraftCatalog(data);
        onCatalogUpdated(data);
        setEditingService(null);
        setStatusBanner('Restored default Samia Computer & Printers catalog.');
      } else {
        setErrorBanner(data.error || 'Unable to reset catalog.');
      }
    } finally {
      setSaving(false);
    }
  };

  const openEditor = (service: PrintService | null) => {
    setInlinePaperName('');
    setInlineFinishName('');
    if (service) {
      setIsNewService(false);
      setEditingService({ ...service });
      setQtyText(service.quantityPresets.join(', '));
      setSizesText(
        (service.sizeOptions?.length ? service.sizeOptions : [service.defaultSize]).join(', ')
      );
      setHighlightsText(service.highlights.join('\n'));
    } else {
      const blank = createBlankService(draftCatalog.papers, draftCatalog.finishes);
      setIsNewService(true);
      setEditingService(blank);
      setQtyText(blank.quantityPresets.join(', '));
      setSizesText(blank.sizeOptions.join(', '));
      setHighlightsText(blank.highlights.join('\n'));
    }
  };

  const handleCloseEditor = () => {
    setEditingService(null);
    setDraftCatalog(catalog);
  };

  const handleInlineAddPaper = () => {
    const cleanName = inlinePaperName.trim();
    if (!cleanName || !editingService) return;
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const id = `${slug || 'paper'}-${Date.now().toString(36).slice(-3)}`;
    const gsmMatch = cleanName.match(/\b(\d{2,4}\s*GSM)\b/i);
    const nextPaper: PaperStock = {
      id,
      name: cleanName.slice(0, 80),
      gsmOrWeight: gsmMatch ? gsmMatch[1].toUpperCase() : 'Custom',
      finishFeel: 'Custom paper stock',
      recommendedFor: editingService.title || 'Custom orders',
      multiplier: 1.0,
    };
    setDraftCatalog((prev) => ({
      ...prev,
      papers: [...prev.papers, nextPaper],
    }));
    setEditingService((prev) =>
      prev
        ? {
            ...prev,
            allowedPaperIds: [...prev.allowedPaperIds, id],
            defaultPaperId: prev.defaultPaperId || id,
          }
        : prev
    );
    setInlinePaperName('');
  };

  const handleInlineRemovePaper = (paperId: string) => {
    if (!editingService || draftCatalog.papers.length <= 1) return;
    const remainingPapers = draftCatalog.papers.filter((p) => p.id !== paperId);
    setDraftCatalog((prev) => ({
      ...prev,
      papers: remainingPapers,
    }));
    setEditingService((prev) => {
      if (!prev) return prev;
      const nextAllowed = prev.allowedPaperIds.filter((id) => id !== paperId);
      return {
        ...prev,
        allowedPaperIds: nextAllowed,
        defaultPaperId:
          prev.defaultPaperId === paperId
            ? nextAllowed[0] || remainingPapers[0]?.id || ''
            : prev.defaultPaperId,
      };
    });
  };

  const handleInlineAddFinish = () => {
    const cleanLabel = inlineFinishName.trim();
    if (!cleanLabel || !editingService) return;
    const slug = cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const id = `${slug || 'finish'}-${Date.now().toString(36).slice(-3)}`;
    const nextFinish: FinishingOption = {
      id,
      label: cleanLabel.slice(0, 60),
      summary: 'Custom finishing option',
      recommendedGsm: 'All stocks',
      adderFlatBdt: 150,
      adderPerUnitBdt: 1.5,
    };
    setDraftCatalog((prev) => ({
      ...prev,
      finishes: [...prev.finishes, nextFinish],
    }));
    setEditingService((prev) =>
      prev
        ? {
            ...prev,
            allowedFinishIds: [...prev.allowedFinishIds, id],
          }
        : prev
    );
    setInlineFinishName('');
  };

  const handleInlineRemoveFinish = (finishId: string) => {
    if (!editingService) return;
    setDraftCatalog((prev) => ({
      ...prev,
      finishes: prev.finishes.filter((f) => f.id !== finishId),
    }));
    setEditingService((prev) =>
      prev
        ? {
            ...prev,
            allowedFinishIds: prev.allowedFinishIds.filter(
              (id) => id !== finishId
            ),
            defaultFinishes: prev.defaultFinishes.filter(
              (id) => id !== finishId
            ),
          }
        : prev
    );
  };

  const handleSaveServiceModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingService) return;

    const parsedQtys = qtyText
      .split(',')
      .map((v) => parseInt(v.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    const parsedSizes = sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedHighlights = highlightsText
      .split('\n')
      .map((h) => h.trim())
      .filter(Boolean);

    const cleanCategoryLabel =
      editingService.categoryLabel.trim() || editingService.title.trim() || 'Custom';
    const cleanSlug = cleanCategoryLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const finalized: PrintService = {
      ...editingService,
      title: editingService.title.trim() || 'Untitled Product',
      categoryLabel: cleanCategoryLabel,
      category: cleanSlug || 'custom',
      imageSrc: editingService.imageSrc?.trim() || undefined,
      quantityPresets: parsedQtys.length > 0 ? parsedQtys : [100, 250, 500],
      sizeOptions: parsedSizes.length > 0 ? parsedSizes : ['Standard Size'],
      defaultSize: parsedSizes[0] || editingService.defaultSize || 'Standard Size',
      defaultPaperId:
        editingService.allowedPaperIds[0] ||
        draftCatalog.papers[0]?.id ||
        editingService.defaultPaperId,
      highlights:
        parsedHighlights.length > 0
          ? parsedHighlights
          : ['Custom tailored print specification'],
    };

    const nextServices = isNewService
      ? [...draftCatalog.services, finalized]
      : draftCatalog.services.map((s) => (s.id === finalized.id ? finalized : s));

    const nextCatalog = { ...draftCatalog, services: nextServices };
    setEditingService(null);
    await persistCatalog(nextCatalog);
  };

  const handleDeleteService = async (id: string) => {
    const nextServices = draftCatalog.services.filter((s) => s.id !== id);
    const nextCatalog = { ...draftCatalog, services: nextServices };
    setDraftCatalog(nextCatalog);
    if (nextServices.length > 0) {
      await persistCatalog(nextCatalog);
    } else {
      setErrorBanner(
        'All categories removed from draft. Add your new custom category before publishing.'
      );
    }
  };

  const handleImageFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingService) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setEditingService({ ...editingService, imageSrc: compressed });
    } catch {
      setErrorBanner('Could not process the selected image file.');
    }
  };

  const handleBrandLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const pngLogo = await compressLogoPngToDataUrl(file);
      if (pngLogo.length > 250_000) {
        setErrorBanner(
          'PNG logo file is too detailed. Please use a simpler or smaller PNG.'
        );
        return;
      }
      const nextCatalog = { ...draftCatalog, brandLogoSrc: pngLogo };
      await persistCatalog(nextCatalog);
    } catch {
      setErrorBanner('Could not process the uploaded PNG logo.');
    }
  };

  const handleResetBrandLogo = async () => {
    const nextCatalog = {
      ...draftCatalog,
      brandLogoSrc: DEFAULT_BRAND_LOGO,
    };
    await persistCatalog(nextCatalog);
  };

  const handleAddPaper = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPaperName.trim()) return;
    const id = newPaperName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const nextPaper: PaperStock = {
      id: `${id}-${Date.now().toString(36).slice(-3)}`,
      name: newPaperName.trim(),
      gsmOrWeight: newPaperGsm.trim() || '300 GSM',
      finishFeel: newPaperFeel.trim() || 'Smooth finish',
      recommendedFor: 'Custom orders',
      multiplier: Math.max(0.5, Math.min(5, parseFloat(newPaperMult) || 1)),
    };
    const nextCatalog = {
      ...draftCatalog,
      papers: [...draftCatalog.papers, nextPaper],
    };
    setNewPaperName('');
    await persistCatalog(nextCatalog);
  };

  const handleDeletePaper = async (id: string) => {
    if (draftCatalog.papers.length <= 1) {
      setErrorBanner('Keep at least 1 paper stock in the catalog.');
      return;
    }
    const nextCatalog = {
      ...draftCatalog,
      papers: draftCatalog.papers.filter((p) => p.id !== id),
    };
    await persistCatalog(nextCatalog);
  };

  const handleAddFinish = async (e: FormEvent) => {
    e.preventDefault();
    if (!newFinishLabel.trim()) return;
    const id = newFinishLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const nextFinish: FinishingOption = {
      id: `${id}-${Date.now().toString(36).slice(-3)}`,
      label: newFinishLabel.trim(),
      summary: newFinishSummary.trim() || 'Custom finishing treatment',
      recommendedGsm: newFinishGsm.trim() || 'All stocks',
      adderFlatBdt: Math.max(0, parseFloat(newFinishFlat) || 0),
      adderPerUnitBdt: Math.max(0, parseFloat(newFinishUnit) || 0),
    };
    const nextCatalog = {
      ...draftCatalog,
      finishes: [...draftCatalog.finishes, nextFinish],
    };
    setNewFinishLabel('');
    setNewFinishSummary('');
    await persistCatalog(nextCatalog);
  };

  const handleDeleteFinish = async (id: string) => {
    const nextCatalog = {
      ...draftCatalog,
      finishes: draftCatalog.finishes.filter((f) => f.id !== id),
    };
    await persistCatalog(nextCatalog);
  };

  if (authState.loading) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center text-sm text-[#475569]">
        Checking owner access...
      </div>
    );
  }

  if (!adminToken) {
    return (
      <section className="mx-auto max-w-md px-5 py-16 sm:py-24">
        <div className="rounded-xl border border-[#D5DFE9] bg-white p-7 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] text-[#1D4ED8]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8]">
                {BUSINESS_NAME} · Owner Access
              </p>
              <h1 className="text-xl font-bold text-[#0B111A]">
                {authState.setupRequired
                  ? 'Set Up Owner Passcode'
                  : 'Admin Panel Sign In'}
              </h1>
            </div>
          </div>

          {authState.setupRequired ? (
            <form onSubmit={handleSetupSubmit} className="mt-6 space-y-4">
              <p className="text-xs leading-relaxed text-[#475569]">
                Claim your Owner Admin Panel by creating a private passcode (at
                least 6 characters). Once claimed, only you can edit categories,
                papers, finishes, and view orders.
              </p>
              <div>
                <label
                  htmlFor="setup-passcode"
                  className="block text-xs font-semibold text-[#0B111A]"
                >
                  Create Owner Passcode
                </label>
                <input
                  id="setup-passcode"
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="setup-confirm"
                  className="block text-xs font-semibold text-[#0B111A]"
                >
                  Confirm Passcode
                </label>
                <input
                  id="setup-confirm"
                  type="password"
                  required
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>
              {authError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-lg bg-[#0B111A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {authBusy ? 'Saving...' : 'Claim Admin Panel'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <p className="text-xs leading-relaxed text-[#475569]">
                Enter your owner passcode to manage product categories, custom
                quantities, sizes, paper stocks, finishing options, and orders.
              </p>
              <div>
                <label
                  htmlFor="login-passcode"
                  className="block text-xs font-semibold text-[#0B111A]"
                >
                  Owner Passcode
                </label>
                <input
                  id="login-passcode"
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter passcode"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>
              {authError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                >
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-lg bg-[#0B111A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {authBusy ? 'Signing In...' : 'Open Admin Dashboard'}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="bg-[#EFF3F7] pb-20">
      {/* Admin Top Header */}
      <section className="border-b border-[#D5DFE9] bg-gradient-to-b from-white to-[#EFF3F7] py-10">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8]">
                Owner Studio Manager · {OWNER_NAME_BN} ({OWNER_NAME})
              </p>
              <h1 className="mt-1 text-2xl font-bold text-[#0B111A] sm:text-3xl">
                Catalog, Requirements &amp; Orders Admin
              </h1>
              <p className="mt-1.5 text-sm text-[#475569]">
                Delete default categories, add your own products, and customize
                quantity, size, paper, and finishing rules for customers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0B111A] hover:border-[#94A3B8]"
              >
                Preview Order Form
              </button>
              <button
                type="button"
                onClick={handleResetToDefault}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:text-[#0B111A]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={() => setAdminToken(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:border-red-300 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Admin Section Tabs */}
          <div
            role="tablist"
            className="mt-7 inline-flex flex-wrap gap-1.5 rounded-xl border border-[#D5DFE9] bg-white p-1.5"
          >
            {[
              {
                key: 'services' as const,
                label: `Categories & Products (${draftCatalog.services.length})`,
                icon: Layers,
              },
              {
                key: 'papers' as const,
                label: `Paper Stocks (${draftCatalog.papers.length})`,
                icon: Sparkles,
              },
              {
                key: 'finishes' as const,
                label: `Finishing Options (${draftCatalog.finishes.length})`,
                icon: Edit3,
              },
              {
                key: 'orders' as const,
                label: 'Confirmed Orders',
                icon: PackageCheck,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0B111A] text-white'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B111A]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto mt-8 max-w-6xl px-5 sm:px-8">
        {statusBanner && (
          <div className="mb-6 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusBanner}</span>
          </div>
        )}

        {errorBanner && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          >
            {errorBanner}
          </div>
        )}

        {/* TAB 1: CATEGORIES & PRODUCTS + BRAND PNG LOGO */}
        {activeTab === 'services' && (
          <div className="space-y-6">
            {/* Brand PNG Logo Manager */}
            <div className="flex flex-col gap-4 rounded-xl border border-[#D5DFE9] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <span className="inline-flex h-14 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5">
                  <img
                    src={draftCatalog.brandLogoSrc || DEFAULT_BRAND_LOGO}
                    alt={`${BUSINESS_NAME} Brand Logo`}
                    className="h-10 w-auto object-contain"
                  />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#0B111A]">
                    Brand Logo (PNG)
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Upload your transparent PNG logo anytime to update Navbar,
                    Home &amp; Footer.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B111A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload PNG Logo</span>
                  <input
                    type="file"
                    accept="image/png,image/webp,image/jpeg"
                    onChange={handleBrandLogoUpload}
                    className="sr-only"
                  />
                </label>
                {draftCatalog.brandLogoSrc !== DEFAULT_BRAND_LOGO && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleResetBrandLogo}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:text-[#0B111A]"
                  >
                    Reset Default PNG Logo
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#475569]">
                Manage every item shown on your Home, Price List, and Order
                pages.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {draftCatalog.services.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftCatalog({ ...draftCatalog, services: [] });
                      setErrorBanner(
                        'Draft cleared. Add at least 1 custom category below and save.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove All Categories
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEditor(null)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B111A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add New Category / Product
                </button>
              </div>
            </div>

            {/* Product Editor Modal / Panel */}
            {editingService && (
              <form
                onSubmit={handleSaveServiceModal}
                className="space-y-5 rounded-xl border border-[#94A3B8] bg-white p-6 shadow-md"
              >
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                  <h2 className="text-lg font-bold text-[#0B111A]">
                    {isNewService
                      ? 'Add Custom Category & Requirements'
                      : `Edit: ${editingService.title}`}
                  </h2>
                  <button
                    type="button"
                    onClick={handleCloseEditor}
                    className="text-xs font-semibold text-[#64748B] hover:text-[#0B111A]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Product / Item Title
                    </label>
                    <input
                      type="text"
                      required
                      value={editingService.title}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          title: e.target.value,
                        })
                      }
                      placeholder="e.g., Luxury Gold Foil Visiting Card"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Category Tab Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editingService.categoryLabel}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          categoryLabel: e.target.value,
                        })
                      }
                      placeholder="e.g., Visiting Cards / Invitations"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B111A]">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={editingService.tagline}
                    onChange={(e) =>
                      setEditingService({
                        ...editingService,
                        tagline: e.target.value,
                      })
                    }
                    placeholder="Describe quality, ink, and best use..."
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Starting Price (৳)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={editingService.startingPriceBdt}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          startingPriceBdt: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Per-Unit Rate (৳)
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="0.5"
                      required
                      value={editingService.baseUnitRateBdt}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          baseUnitRateBdt: Number(e.target.value) || 1,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Unit Label
                    </label>
                    <input
                      type="text"
                      value={editingService.unitLabel}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          unitLabel: e.target.value,
                        })
                      }
                      placeholder="per 100 pcs"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Delivery Time
                    </label>
                    <input
                      type="text"
                      value={editingService.turnaround}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          turnaround: e.target.value,
                        })
                      }
                      placeholder="24–48 hrs"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Custom Quantity & Size Options */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Quantity Presets (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={qtyText}
                      onChange={(e) => setQtyText(e.target.value)}
                      placeholder="100, 250, 500, 1000"
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Size Options (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={sizesText}
                      onChange={(e) => setSizesText(e.target.value)}
                      placeholder='3.5" × 2.0" Standard, A4, A3'
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Design Fee & Design-Only Toggle */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Graphic Design Fee (৳ if customer needs design)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingService.designFeeBdt}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          designFeeBdt: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 font-mono text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-3 self-end rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-xs font-medium text-[#0B111A]">
                    <input
                      type="checkbox"
                      checked={Boolean(editingService.isDesignOnly)}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          isDesignOnly: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#0B111A]"
                    />
                    <span>Design-Only Service (hide paper &amp; finishing)</span>
                  </label>
                </div>

                {/* Allowed Paper Stocks & Finishes with inline Add & Remove */}
                {!editingService.isDesignOnly && (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <span className="block text-xs font-semibold text-[#0B111A]">
                        Allowed Paper Stocks for This Item
                      </span>
                      <div className="mt-2 space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                        <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                          {draftCatalog.papers.map((p) => {
                            const checked =
                              editingService.allowedPaperIds.includes(p.id);
                            return (
                              <div
                                key={p.id}
                                className="flex items-center justify-between gap-2"
                              >
                                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-xs text-[#334155]">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                      const next = checked
                                        ? editingService.allowedPaperIds.filter(
                                            (id) => id !== p.id
                                          )
                                        : [
                                            ...editingService.allowedPaperIds,
                                            p.id,
                                          ];
                                      setEditingService({
                                        ...editingService,
                                        allowedPaperIds: next,
                                      });
                                    }}
                                    className="h-3.5 w-3.5 shrink-0 accent-[#0B111A]"
                                  />
                                  <span className="truncate">{p.name}</span>
                                </label>
                                {draftCatalog.papers.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleInlineRemovePaper(p.id)}
                                    title={`Remove ${p.name}`}
                                    aria-label={`Remove ${p.name}`}
                                    className="shrink-0 rounded p-1 text-[#64748B] hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-2 border-t border-[#E2E8F0] pt-2.5">
                          <input
                            type="text"
                            value={inlinePaperName}
                            onChange={(e) => setInlinePaperName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleInlineAddPaper();
                              }
                            }}
                            placeholder="Add paper (e.g., 170 GSM Art Paper)"
                            className="min-w-0 flex-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B111A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleInlineAddPaper}
                            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0B111A] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                          >
                            <Plus className="h-3 w-3" />
                            Add
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#0B111A]">
                        Allowed Finishing Options for This Item
                      </span>
                      <div className="mt-2 space-y-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                        <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                          {draftCatalog.finishes.map((f) => {
                            const checked =
                              editingService.allowedFinishIds.includes(f.id);
                            return (
                              <div
                                key={f.id}
                                className="flex items-center justify-between gap-2"
                              >
                                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-xs text-[#334155]">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                      const next = checked
                                        ? editingService.allowedFinishIds.filter(
                                            (id) => id !== f.id
                                          )
                                        : [
                                            ...editingService.allowedFinishIds,
                                            f.id,
                                          ];
                                      setEditingService({
                                        ...editingService,
                                        allowedFinishIds: next,
                                      });
                                    }}
                                    className="h-3.5 w-3.5 shrink-0 accent-[#0B111A]"
                                  />
                                  <span className="truncate">{f.label}</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() => handleInlineRemoveFinish(f.id)}
                                  title={`Remove ${f.label}`}
                                  aria-label={`Remove ${f.label}`}
                                  className="shrink-0 rounded p-1 text-[#64748B] hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-2 border-t border-[#E2E8F0] pt-2.5">
                          <input
                            type="text"
                            value={inlineFinishName}
                            onChange={(e) => setInlineFinishName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleInlineAddFinish();
                              }
                            }}
                            placeholder="Add finish (e.g., Emboss Seal)"
                            className="min-w-0 flex-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0B111A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleInlineAddFinish}
                            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0B111A] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                          >
                            <Plus className="h-3 w-3" />
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Product Image Selector, Editable URL & Upload */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Choose Studio Photo or Paste / Edit HTTPS URL
                    </label>
                    <select
                      value={
                        BUILTIN_IMAGES.some(
                          (img) => img.src === editingService.imageSrc
                        )
                          ? editingService.imageSrc
                          : ''
                      }
                      onChange={(e) => {
                        setEditingService({
                          ...editingService,
                          imageSrc: e.target.value || undefined,
                        });
                      }}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    >
                      <option value="">Custom URL / Uploaded / None</option>
                      {BUILTIN_IMAGES.map((img) => (
                        <option key={img.src} value={img.src}>
                          {img.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={editingService.imageSrc || ''}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          imageSrc: e.target.value,
                        })
                      }
                      placeholder="https://example.com/photo.jpg or /src/assets/..."
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#0B111A] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[#0B111A]">
                      Or Upload Photo (auto-compressed for mobile)
                    </label>
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#1D4ED8] hover:border-[#1D4ED8]">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload JPG / PNG / WebP</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageFileUpload}
                        className="sr-only"
                      />
                    </label>

                    {editingService.imageSrc && (
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src={editingService.imageSrc}
                            alt="Selected product preview"
                            className="h-9 w-12 shrink-0 rounded border border-[#E2E8F0] object-cover"
                          />
                          <span className="truncate text-[11px] text-[#64748B]">
                            Active photo preview
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingService({
                              ...editingService,
                              imageSrc: undefined,
                            })
                          }
                          className="shrink-0 text-[11px] font-semibold text-red-600 hover:text-red-700"
                        >
                          Remove Photo
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B111A]">
                    Bullet Highlights (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCloseEditor}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0B111A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0B111A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    {saving ? 'Publishing...' : 'Save & Publish Item'}
                  </button>
                </div>
              </form>
            )}

            {/* Existing Products Grid */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {draftCatalog.services.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-[#D5DFE9] bg-white p-4"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    {item.imageSrc && (
                      <img
                        src={item.imageSrc}
                        alt={item.title}
                        width={80}
                        height={60}
                        loading="lazy"
                        className="h-14 w-18 shrink-0 rounded-md border border-[#E2E8F0] object-cover"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#1D4ED8]">
                        {item.categoryLabel} ·{' '}
                        <span className="font-mono">
                          From ৳{item.startingPriceBdt}
                        </span>
                      </p>
                      <h3 className="truncate text-sm font-bold text-[#0B111A]">
                        {item.title}
                      </h3>
                      <p className="mt-1 truncate text-xs text-[#64748B]">
                        Qty: {item.quantityPresets.join(', ')} · Sizes:{' '}
                        {(item.sizeOptions || [item.defaultSize]).length}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditor(item)}
                      aria-label={`Edit ${item.title}`}
                      className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2 text-[#334155] hover:border-[#1D4ED8] hover:text-[#0B111A]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteService(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2 text-red-600 hover:border-red-300 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: PAPER STOCKS */}
        {activeTab === 'papers' && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddPaper}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#D5DFE9] bg-white p-5 sm:grid-cols-5"
            >
              <input
                type="text"
                required
                value={newPaperName}
                onChange={(e) => setNewPaperName(e.target.value)}
                placeholder="Paper Name (e.g., 400 GSM Velvet Card)"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B111A] sm:col-span-2"
              />
              <input
                type="text"
                value={newPaperGsm}
                onChange={(e) => setNewPaperGsm(e.target.value)}
                placeholder="GSM (e.g., 400 GSM)"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B111A]"
              />
              <input
                type="number"
                step="0.05"
                min="0.5"
                max="5"
                value={newPaperMult}
                onChange={(e) => setNewPaperMult(e.target.value)}
                placeholder="Multiplier (1.2)"
                title="Price multiplier (e.g. 1.25 = +25%)"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#0B111A]"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B111A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Paper
              </button>
              <input
                type="text"
                value={newPaperFeel}
                onChange={(e) => setNewPaperFeel(e.target.value)}
                placeholder="Surface & Feel (e.g., Smooth matte rigid board)"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B111A] sm:col-span-5"
              />
            </form>

            <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#D5DFE9] bg-white">
              {draftCatalog.papers.map((paper) => (
                <div
                  key={paper.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0B111A]">
                      {paper.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {paper.gsmOrWeight} · {paper.finishFeel} · Rate{' '}
                      <span className="font-mono font-semibold text-[#1D4ED8]">
                        ×{paper.multiplier}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePaper(paper.id)}
                    aria-label={`Delete ${paper.name}`}
                    className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2 text-red-600 hover:border-red-300 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: FINISHING OPTIONS */}
        {activeTab === 'finishes' && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddFinish}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#D5DFE9] bg-white p-5 sm:grid-cols-5"
            >
              <input
                type="text"
                required
                value={newFinishLabel}
                onChange={(e) => setNewFinishLabel(e.target.value)}
                placeholder="Finishing Name (e.g., Velvet Lamination)"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B111A] sm:col-span-2"
              />
              <input
                type="number"
                min="0"
                value={newFinishFlat}
                onChange={(e) => setNewFinishFlat(e.target.value)}
                placeholder="Setup Flat ৳"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#0B111A]"
              />
              <input
                type="number"
                step="0.5"
                min="0"
                value={newFinishUnit}
                onChange={(e) => setNewFinishUnit(e.target.value)}
                placeholder="Per Unit ৳"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#0B111A]"
              />
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B111A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Finish
              </button>
              <input
                type="text"
                value={newFinishSummary}
                onChange={(e) => setNewFinishSummary(e.target.value)}
                placeholder="Short description"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B111A] sm:col-span-3"
              />
              <input
                type="text"
                value={newFinishGsm}
                onChange={(e) => setNewFinishGsm(e.target.value)}
                placeholder="Recommended GSM"
                className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0B111A] sm:col-span-2"
              />
            </form>

            <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#D5DFE9] bg-white">
              {draftCatalog.finishes.map((finish) => (
                <div
                  key={finish.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0B111A]">
                      {finish.label}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {finish.summary} ·{' '}
                      <span className="font-mono font-semibold text-[#1D4ED8]">
                        +৳{finish.adderFlatBdt} setup / +৳{finish.adderPerUnitBdt}{' '}
                        unit
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteFinish(finish.id)}
                    aria-label={`Delete ${finish.label}`}
                    className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2 text-red-600 hover:border-red-300 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: CONFIRMED ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#475569]">
                Customer orders confirmed through WhatsApp Memo, Pathao &amp; bKash.
              </p>
              <button
                type="button"
                onClick={() => adminToken && fetchOrders(adminToken)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B111A]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${ordersLoading ? 'animate-spin' : ''}`}
                />
                Refresh
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-xl border border-[#D5DFE9] bg-white p-10 text-center text-sm text-[#64748B]">
                No orders confirmed yet. Orders submitted from the Order page
                will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#D5DFE9] bg-white">
                <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#0B111A]">
                      <th className="px-4 py-3">Order ID</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Item &amp; Qty</th>
                      <th className="px-4 py-3">Delivery / Pathao</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Total (BDT)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {orders.map((ord) => (
                      <tr key={ord.orderId} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3.5 font-mono font-semibold text-[#1D4ED8]">
                          {ord.orderId}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#0B111A]">
                            {ord.customerName}
                          </p>
                          <p className="font-mono text-[#64748B]">
                            {ord.customerPhone}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-[#334155]">
                          {ord.serviceTitle} ({ord.quantity})
                        </td>
                        <td className="px-4 py-3.5 text-[#475569]">
                          <p>{ord.pathaoStatus}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {ord.deliveryAddress}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-[#334155]">
                          {ord.paymentStatus}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-[#0B111A] tabular-nums">
                          ৳{ord.grandTotalBdt.toLocaleString('en-US')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
