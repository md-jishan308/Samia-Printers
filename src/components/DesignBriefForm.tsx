import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Paperclip,
  Phone,
} from 'lucide-react';
import {
  BUSINESS_ADDRESS,
  BUSINESS_EMAIL,
  BUSINESS_HOURS,
  DISPLAY_PHONE,
  PrintService,
  buildWhatsAppUrl,
} from '../data/printCatalog';

interface DesignBriefFormProps {
  services: PrintService[];
}

interface BriefSubmission {
  ticketId: string;
  name: string;
  phone: string;
  serviceTitle: string;
  artworkStatus: string;
  delivery: string;
  attachmentName: string;
  brief: string;
}

const ARTWORK_STATUSES = [
  'Need custom graphic design from scratch',
  'I have a rough sketch or reference image',
  'I have print-ready PDF / AI / CDR files',
];

const WORKFLOW_STEPS = [
  {
    num: '01.',
    title: 'Share brief or artwork',
    desc: 'Send your text, logo concept, or print-ready file with quantity and paper preference.',
  },
  {
    num: '02.',
    title: 'Digital proof on WhatsApp',
    desc: 'Review layout, Bangla/English typography, and bleed margins before plates go to press.',
  },
  {
    num: '03.',
    title: 'Precision press & finishing',
    desc: 'Printed on calibrated offset or digital presses with clean lamination, foil, or binding.',
  },
  {
    num: '04.',
    title: 'Pickup or Chattogram delivery',
    desc: 'Collect from Andarkilla or receive fast courier delivery anywhere in Chattogram & Bangladesh.',
  },
];

export function DesignBriefForm({ services }: DesignBriefFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceTitle, setServiceTitle] = useState(
    services[0]?.title || 'Custom Print & Design'
  );
  const [artworkStatus, setArtworkStatus] = useState(ARTWORK_STATUSES[0]);
  const [delivery, setDelivery] = useState('Andarkilla Press Pickup');
  const [attachmentName, setAttachmentName] = useState('');
  const [brief, setBrief] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState<BriefSubmission | null>(null);

  useEffect(() => {
    if (services.length > 0 && !services.some((s) => s.title === serviceTitle)) {
      setServiceTitle(services[0].title);
    }
  }, [services, serviceTitle]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.replace(/\s+/g, '');
    const trimmedBrief = brief.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your name or business name.');
      return;
    }

    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(trimmedPhone)) {
      setErrorMsg(
        'Please enter a valid 11-digit Bangladesh mobile number (e.g., 018XXXXXXXX).'
      );
      return;
    }

    if (trimmedBrief.length < 10) {
      setErrorMsg(
        'Please describe your design or printing requirement (at least 10 characters).'
      );
      return;
    }

    setErrorMsg('');
    const ticketNumber = Math.floor(1000 + Math.random() * 9000);
    setSubmitted({
      ticketId: `SCP-${ticketNumber}`,
      name: trimmedName,
      phone: trimmedPhone,
      serviceTitle,
      artworkStatus,
      delivery,
      attachmentName,
      brief: trimmedBrief,
    });
  };

  const handleReset = () => {
    setSubmitted(null);
    setName('');
    setPhone('');
    setBrief('');
    setAttachmentName('');
    setErrorMsg('');
  };

  const whatsappBriefMessage = submitted
    ? [
        `Assalamu Alaikum Samia Computer & Printers (Ref: ${submitted.ticketId}),`,
        `Name: ${submitted.name}`,
        `Phone: ${submitted.phone}`,
        `Category: ${submitted.serviceTitle}`,
        `Artwork Status: ${submitted.artworkStatus}`,
        `Delivery: ${submitted.delivery}`,
        ...(submitted.attachmentName
          ? [
              `Attached Reference File: ${submitted.attachmentName} (will send file here)`,
            ]
          : []),
        `Brief: ${submitted.brief}`,
      ].join('\n')
    : '';

  return (
    <div id="design-brief" className="grid grid-cols-1 gap-10 lg:grid-cols-12">
      {/* Left Workflow & Studio Location Column */}
      <div className="flex flex-col justify-between lg:col-span-5">
        <div>
          <p className="text-xs font-semibold text-[#1D4ED8]">
            Studio Workflow &amp; Pre-Press Desk
          </p>
          <h2
            className="mt-2 font-sans text-2xl font-bold tracking-tight text-[#0B111A] sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            Need a logo, poster layout, or file check?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Send us your project details. Our in-house designers in Andarkilla
            handle bilingual Bangla and English typography, brand kits, and
            press-ready pre-flighting.
          </p>

          <ol className="mt-8 space-y-5 border-t border-[#D5DFE9] pt-7">
            {WORKFLOW_STEPS.map((step) => (
              <li key={step.num} className="flex gap-4">
                <span className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                  {step.num}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#0B111A]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    {step.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 rounded-xl border border-[#D5DFE9] bg-white p-5">
          <p className="text-base font-bold text-[#0B111A]">
            Samia Computer &amp; Printers
          </p>
          <div className="mt-3 space-y-2 text-xs text-[#475569]">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <span>{BUSINESS_ADDRESS}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <a
                href={`tel:${DISPLAY_PHONE}`}
                className="font-mono font-semibold text-[#0B111A] tabular-nums hover:text-[#1D4ED8] hover:underline"
              >
                {DISPLAY_PHONE}
              </a>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <span>{BUSINESS_HOURS} · {BUSINESS_EMAIL}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Right Brief Form / Ticket Confirmation */}
      <div className="lg:col-span-7">
        <div className="rounded-xl border border-[#D5DFE9] bg-white p-6 shadow-xs sm:p-8">
          {submitted ? (
            <div className="space-y-6">
              <div className="flex items-start gap-3 border-b border-[#E2E8F0] pb-5">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[#16A34A]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                    Inquiry Reference · {submitted.ticketId}
                  </p>
                  <h3 className="mt-1 text-2xl font-bold text-[#0B111A]">
                    Design &amp; Print Brief Prepared
                  </h3>
                  <p className="mt-1 text-sm text-[#475569]">
                    Your brief is formatted and ready. Click below to send it
                    directly to our WhatsApp press desk so we can share your
                    digital proof or quote.
                  </p>
                </div>
              </div>

              <dl className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#64748B]">Customer</dt>
                  <dd className="font-semibold text-[#0B111A]">
                    {submitted.name} ({submitted.phone})
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#64748B]">Service</dt>
                  <dd className="font-semibold text-[#0B111A]">
                    {submitted.serviceTitle}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#64748B]">Artwork</dt>
                  <dd className="text-right text-[#0B111A]">
                    {submitted.artworkStatus}
                  </dd>
                </div>
                {submitted.attachmentName && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#64748B]">File Selected</dt>
                    <dd className="font-mono text-xs text-[#1D4ED8]">
                      {submitted.attachmentName}
                    </dd>
                  </div>
                )}
                <div className="border-t border-[#E2E8F0] pt-3">
                  <dt className="text-xs font-semibold text-[#64748B]">
                    Project Notes
                  </dt>
                  <dd className="mt-1 text-sm leading-relaxed text-[#0B111A]">
                    {submitted.brief}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={buildWhatsAppUrl(whatsappBriefMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Send Brief on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-5 py-3 text-xs font-semibold text-[#0B111A] transition-colors hover:border-[#94A3B8] whitespace-nowrap"
                >
                  Submit Another Inquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="brief-name"
                    className="block text-xs font-semibold text-[#0B111A]"
                  >
                    Your Name / Business Name
                  </label>
                  <input
                    id="brief-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Rahman Traders"
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brief-phone"
                    className="block text-xs font-semibold text-[#0B111A]"
                  >
                    Phone / WhatsApp Number
                  </label>
                  <input
                    id="brief-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="018XXXXXXXX"
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-sm text-[#0B111A] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="brief-service"
                    className="block text-xs font-semibold text-[#0B111A]"
                  >
                    Design / Print Category
                  </label>
                  <select
                    id="brief-service"
                    value={serviceTitle}
                    onChange={(e) => setServiceTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  >
                    {services.map((item) => (
                      <option key={item.id} value={item.title}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="brief-delivery"
                    className="block text-xs font-semibold text-[#0B111A]"
                  >
                    Delivery Preference
                  </label>
                  <select
                    id="brief-delivery"
                    value={delivery}
                    onChange={(e) => setDelivery(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                  >
                    <option value="Andarkilla Press Pickup">
                      Andarkilla Press Pickup
                    </option>
                    <option value="Chattogram City Delivery">
                      Chattogram City Delivery
                    </option>
                    <option value="Outside Chattogram Courier">
                      Outside Chattogram Courier
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#0B111A]">
                  Artwork Status
                </span>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {ARTWORK_STATUSES.map((status) => {
                    const selected = artworkStatus === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setArtworkStatus(status)}
                        className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] font-semibold text-[#0B111A]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#475569] hover:border-[#94A3B8]'
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="brief-file"
                  className="block text-xs font-semibold text-[#0B111A]"
                >
                  Reference Sketch or Print File (Optional)
                </label>
                <label
                  htmlFor="brief-file"
                  className="mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 text-xs text-[#475569] transition-colors hover:border-[#1D4ED8]"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Paperclip
                      className="h-4 w-4 shrink-0 text-[#1D4ED8]"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {attachmentName ||
                        'Attach PDF, AI, CDR, PNG, or JPG reference'}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold text-[#1D4ED8]">
                    Browse
                  </span>
                  <input
                    id="brief-file"
                    type="file"
                    accept=".pdf,.ai,.cdr,.eps,.png,.jpg,.jpeg,.svg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      setAttachmentName(file ? file.name : '');
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label
                  htmlFor="brief-notes"
                  className="block text-xs font-semibold text-[#0B111A]"
                >
                  Project Brief, Dimensions &amp; Quantity
                </label>
                <textarea
                  id="brief-notes"
                  rows={4}
                  required
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="Describe brand colors, text to include, size (e.g., A3 poster or 3.5×2 card), quantity, and target deadline..."
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0B111A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
                >
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-[#0B111A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-[#1E293B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                Create Brief &amp; Prepare WhatsApp Dispatch
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
