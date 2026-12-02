import React, { useState, useEffect } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import {
  MapPin,
  Phone,
  MessageCircle,
  Globe,
  Navigation,
  ShieldCheck,
  Clock,
  Sparkles,
  Calendar,
  Share2,
  ChevronLeft,
  ChevronRight,
  X,
  Tag,
  AlertTriangle,
  Building2,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  Mail,
  ExternalLink,
  CheckCircle2,
  Info,
  FileCheck,
  Send,
  Loader2,
  Eye
} from "lucide-react";
import {
  fetchStoreBySlugOrId,
  submitStoreClaim,
  submitStoreReport
} from "../services/stores.service";
import "./StoreProfile.css";

const isSecVisible = (store, key) =>
  !store?.visibleSections || store.visibleSections[key] !== false;

const StoreProfile = () => {
  const { slugOrId } = useParams();
  const [searchParams] = useSearchParams();
  const previewToken = searchParams.get("preview") || "";
  const [store, setStore] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Gallery lightbox state
  const [activeImageIndex, setActiveImageIndex] = useState(null);

  // Claim modal state
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [claimForm, setClaimForm] = useState({
    claimantName: "",
    claimantPhone: "",
    claimantEmail: "",
    proofType: "GSTIN / Business Registration",
    proofDocUrl: "",
    notes: ""
  });
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false);
  const [claimSuccessMessage, setClaimSuccessMessage] = useState(null);
  const [claimError, setClaimError] = useState(null);

  // Report modal state
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportForm, setReportForm] = useState({
    reportType: "Incorrect Contact / Phone",
    description: "",
    reportedByEmail: ""
  });
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSuccessMessage, setReportSuccessMessage] = useState(null);
  const [reportError, setReportError] = useState(null);

  // Offer terms expand state
  const [expandedOfferId, setExpandedOfferId] = useState(null);

  // Share state
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchStoreBySlugOrId(slugOrId, previewToken);
        if (isMounted) {
          if (data) {
            setStore(data);
          } else {
            setError("Store listing not found or is currently inactive.");
          }
        }
      } catch (err) {
        if (isMounted) setError("Failed to load store profile.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, [slugOrId, previewToken]);

  if (isLoading) {
    return (
      <div className="store-profile-loading">
        <div className="loading-spinner">
          <Loader2 size={36} className="spin-icon" />
          <p>Loading store profile...</p>
        </div>
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="container store-profile-not-found">
        <h2>Store Listing Not Found</h2>
        <p>{error || "The requested jewellery store listing could not be found."}</p>
        <Link to="/stores" className="back-btn">
          <ChevronLeft size={16} /> Back to All Stores
        </Link>
      </div>
    );
  }

  // Visibility flags configured by Admin
  const showDesc = isSecVisible(store, "description");
  const showCats = isSecVisible(store, "categories");
  const showGallery = isSecVisible(store, "gallery");
  const showStoreType = isSecVisible(store, "storeType");
  const showAddress = isSecVisible(store, "address");
  const showPhone = isSecVisible(store, "phone");
  const showEmail = isSecVisible(store, "email");
  const showWhatsapp = isSecVisible(store, "whatsapp");
  const showWebsite = isSecVisible(store, "website");
  const showSocialLinks = isSecVisible(store, "socialLinks");
  const showHours = isSecVisible(store, "hours");
  const showOffers = isSecVisible(store, "offers");

  // Formatting helpers
  const cleanPhone = showPhone ? (store.phone || "").replace(/[^\d+]/g, "") : "";
  const rawWaNumber = showWhatsapp
    ? (store.whatsapp || (showPhone ? store.phone : "") || "")
    : "";
  const whatsappNumber = rawWaNumber.replace(/[^\d]/g, "");
  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        `Hi ${store.storeName}, I saw your ${store.storeType === "ONLINE" ? "online store" : "showroom"} on JewellersParadise and would like to inquire about your collections.`
      )}`
    : null;

  const hasPhoneContact = showPhone && Boolean(store.phone || (store.phones && store.phones.length > 0));
  const hasEmailContact = showEmail && Boolean(store.email || (store.emails && store.emails.length > 0));
  const hasWhatsappContact = showWhatsapp && Boolean(store.whatsapp);
  const hasWebsiteContact = showWebsite && Boolean(store.website);
  const hasSocialContact = showSocialLinks && Boolean(store.socialLinks && Object.values(store.socialLinks).some(Boolean));
  const hasAnyContactCardItem =
    hasPhoneContact || hasEmailContact || hasWhatsappContact || hasWebsiteContact || hasSocialContact;

  const mapsUrl =
    store.googleMapsLink ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${store.storeName} ${store.address || ""} ${store.city || ""}`
    )}`;

    const formatDateDMY = (dateInput) => {
    if (!dateInput) return null;
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return null;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const updatedDateStr = store.updatedAt || store.publishedAt || store.createdAt || store.updated_at || store.created_at;
  const formattedUpdatedDate = formatDateDMY(updatedDateStr);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${store.storeName} - JewellersParadise`,
          text: `Check out ${store.storeName} in ${store.city} on JewellersParadise!`,
          url: window.location.href
        });
      } catch (err) {
        // User cancelled or share failed
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  // Claim submit handler
  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    setClaimError(null);
    setIsSubmittingClaim(true);
    try {
      const res = await submitStoreClaim(store.id, claimForm);
      setClaimSuccessMessage(res.message);
      setClaimForm({
        claimantName: "",
        claimantPhone: "",
        claimantEmail: "",
        proofType: "GSTIN / Business Registration",
        proofDocUrl: "",
        notes: ""
      });
    } catch (err) {
      setClaimError(err.message || "Failed to submit claim request.");
    } finally {
      setIsSubmittingClaim(false);
    }
  };

  // Report submit handler
  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReportError(null);
    setIsSubmittingReport(true);
    try {
      const res = await submitStoreReport(store.id, reportForm);
      setReportSuccessMessage(res.message);
      setReportForm({
        reportType: "Incorrect Contact / Phone",
        description: "",
        reportedByEmail: ""
      });
    } catch (err) {
      setReportError(err.message || "Failed to submit report.");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Lightbox navigation
  const galleryImages = store.gallery || [];
  const handlePrevImage = () => {
    setActiveImageIndex((prev) =>
      prev === 0 ? galleryImages.length - 1 : prev - 1
    );
  };
  const handleNextImage = () => {
    setActiveImageIndex((prev) =>
      prev === galleryImages.length - 1 ? 0 : prev + 1
    );
  };

  return (
    <div className="store-profile-page">
      {/* Draft Preview Banner (Share-only View Mode) */}
      {(store.isPreview || (previewToken && store.status !== "PUBLISHED")) && (
        <div
          style={{
            backgroundColor: "#fffbeb",
            borderBottom: "1px solid #fde68a",
            padding: "10px 16px",
            color: "#92400e",
            fontSize: "13px",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            textAlign: "center",
          }}
        >
          <Eye size={16} style={{ color: "#d97706", flexShrink: 0 }} />
          <span>
            Preview Mode (Draft Listing) — View-only preview shared before publishing on JewellersParadise.
          </span>
        </div>
      )}

      {/* Breadcrumb Bar */}
      <div className="profile-breadcrumb-bar">
        <div className="container breadcrumb-container">
          <Link to="/stores" className="breadcrumb-link">
            <ChevronLeft size={16} /> All Stores
          </Link>
          {showAddress && store.city && store.city !== "Online" && (
            <>
              <span className="breadcrumb-sep">/</span>
              <span className="breadcrumb-item">{store.city}</span>
            </>
          )}
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-current">{store.storeName}</span>
        </div>
      </div>

      {/* Hero Cover Header */}
      <section className="profile-hero-section">
        <div className="profile-cover-wrap">
          <div
            className="profile-cover-ambient"
            style={{
              backgroundImage: `url(${
                store.coverPhotoUrl ||
                "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80"
              })`
            }}
          />
          <img
            src={
              store.coverPhotoUrl ||
              "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80"
            }
            alt={store.storeName}
            className="profile-cover-img"
          />
          <div className="profile-cover-gradient" />
        </div>

        <div className="container profile-header-container">
          <div className="profile-header-card">
            {/* Store Avatar Logo */}
            <div className="profile-logo-wrapper">
              {store.logoUrl ? (
                <img src={store.logoUrl} alt={store.storeName} className="profile-logo-img" />
              ) : (
                <div className="profile-logo-placeholder">
                  {store.storeName.charAt(0)}
                </div>
              )}
            </div>

            {/* Header Main Info */}
            <div className="profile-header-info">
              <div className="profile-badges-row">
                {store.isVerified ? (
                  <span className="profile-verified-badge">
                    <ShieldCheck size={16} /> Verified Jeweller
                  </span>
                ) : store.storeType === "ONLINE" ? (
                  <span
                    className="profile-standard-badge"
                    style={{ backgroundColor: "#eff6ff", color: "#1e40af", borderColor: "#bfdbfe" }}
                  >
                    <Globe size={14} /> Online Store
                  </span>
                ) : (
                  <span className="profile-standard-badge">
                    <Sparkles size={14} /> Listed Showroom
                  </span>
                )}
                <span
                  className="profile-status-badge"
                  style={store.status !== "PUBLISHED" ? { backgroundColor: "#fef3c7", color: "#92400e", borderColor: "#fde68a" } : undefined}
                >
                  {store.status !== "PUBLISHED" ? "Draft Preview" : "Active Listing"}
                </span>
                {formattedUpdatedDate && (
                  <span className="profile-updated-text">
                    <Calendar size={13} /> Listing updated: {formattedUpdatedDate}
                  </span>
                )}
              </div>

              <h1 className="profile-store-title">{store.storeName}</h1>

              {((store.storeType === "ONLINE" && (showStoreType || showAddress)) ||
                (store.storeType !== "ONLINE" && showAddress)) && (
                <div className="profile-locality-row">
                  {store.storeType === "ONLINE" ? (
                    <>
                      <Globe size={16} className="loc-pin" style={{ color: "#2563eb" }} />
                      <span style={{ fontWeight: 600, color: "#1e3a8a" }}>
                        {showStoreType ? "Online Store" : ""}
                        {showAddress &&
                          (store.city && store.city !== "Online"
                            ? `${showStoreType ? " • " : ""}Based in ${store.city}${store.state ? `, ${store.state}` : ""}`
                            : `${showStoreType ? " • " : ""}Pan-${store.country || "India"}`)}
                      </span>
                    </>
                  ) : (
                    <>
                      <MapPin size={16} className="loc-pin" />
                      <span>
                        {[
                          store.address,
                          store.city,
                          store.state,
                          store.country || (store.address || store.city || store.state ? "India" : ""),
                        ]
                          .filter(Boolean)
                          .join(", ")}
                        {store.pincode ? ` - ${store.pincode}` : ""}
                      </span>
                    </>
                  )}
                </div>
              )}

              {showDesc && store.shortDescription && (
                <p className="profile-short-desc">{store.shortDescription}</p>
              )}

              {/* Categories Pills */}
              {showCats && store.categories && store.categories.length > 0 && (
                <div className="profile-categories-row">
                  {store.categories.map((cat, idx) => (
                    <span key={idx} className="profile-cat-pill">
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Top Action Buttons (Visit Website, Directions, Call, WhatsApp) */}
            <div className="profile-header-actions-col">
              <div className="profile-actions-buttons-grid">
                {cleanPhone && (
                  <a
                    href={`tel:${cleanPhone}`}
                    className="profile-action-btn btn-call"
                    title="Call Store"
                  >
                    <Phone size={16} />
                    <span>Call Store</span>
                  </a>
                )}

                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-action-btn btn-whatsapp"
                    title="WhatsApp Store"
                  >
                    <MessageCircle size={16} />
                    <span>WhatsApp</span>
                  </a>
                )}

                {showEmail && (store.email || (store.emails && store.emails.length > 0)) && (
                  <a
                    href={`mailto:${store.email || store.emails[0]}`}
                    className="profile-action-btn btn-email"
                    title="Email Store"
                  >
                    <Mail size={16} />
                    <span>Email</span>
                  </a>
                )}

                {showAddress && store.storeType !== "ONLINE" && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-action-btn btn-directions"
                    title="Get Directions"
                  >
                    <Navigation size={16} />
                    <span>Get Directions</span>
                  </a>
                )}

                {showWebsite && store.website && (
                  <a
                    href={
                      store.website.startsWith("http")
                        ? store.website
                        : `https://${store.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="profile-action-btn btn-website"
                    title="Visit Official Website"
                  >
                    <Globe size={16} />
                    <span>Visit Website</span>
                  </a>
                )}

                <button
                  type="button"
                  className="profile-action-btn btn-share"
                  onClick={handleShare}
                  title="Share Store Profile"
                >
                  <Share2 size={16} />
                  <span>{copiedLink ? "Link Copied!" : "Share Profile"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Body Content Columns */}
      <main className="container profile-body-container">
        <div className="profile-main-grid">
          {/* Left Column: Details, Offers, Gallery */}
          <div className="profile-left-col">
            {/* Exclusive Offers Section */}
            {showOffers && store.offers && store.offers.length > 0 ? (
              <section className="profile-section offers-section">
                <div className="section-header">
                  <div className="section-title-wrap">
                    <Tag size={20} className="section-icon" />
                    <h2>Active Store Offers & Promotions</h2>
                  </div>
                  <span className="offers-count-badge">
                    {store.offers.length}{" "}
                    {store.offers.length === 1 ? "Offer Available" : "Offers Available"}
                  </span>
                </div>

                <div className="profile-offers-grid">
                  {store.offers.map((offer) => {
                    const isExpanded = expandedOfferId === offer.id;
                    const validTill = offer.endDate ? formatDateDMY(offer.endDate) : "Limited Period";

                    return (
                      <div key={offer.id} className="profile-offer-card">
                        {offer.posterUrl && (
                          <div className="offer-poster-wrap">
                            <img
                              src={offer.posterUrl}
                              alt={offer.title}
                              className="offer-poster"
                            />
                            <span className="offer-validity-tag">
                              Valid till {validTill}
                            </span>
                          </div>
                        )}
                        <div className="offer-card-body">
                          <h3 className="offer-card-title">{offer.title}</h3>
                          {offer.description && (
                            <p className="offer-card-desc">{offer.description}</p>
                          )}

                          {offer.terms && (
                            <div className="offer-terms-accordion">
                              <button
                                type="button"
                                className="toggle-terms-btn"
                                onClick={() =>
                                  setExpandedOfferId(isExpanded ? null : offer.id)
                                }
                              >
                                {isExpanded ? "Hide Terms & Conditions" : "View Terms & Conditions"}
                              </button>
                              {isExpanded && (
                                <p className="offer-terms-text">{offer.terms}</p>
                              )}
                            </div>
                          )}

                          <div className="offer-claim-prompt">
                            <span>Claim this offer in-store at {store.storeName}.</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Photo Gallery Section */}
            {showGallery && galleryImages.length > 0 && (
              <section className="profile-section gallery-section">
                <div className="section-header">
                  <div className="section-title-wrap">
                    <Sparkles size={20} className="section-icon" />
                    <h2>Store & Collection Gallery</h2>
                  </div>
                  <span className="gallery-count-text">
                    {galleryImages.length} Photographs
                  </span>
                </div>

                <div className="profile-gallery-grid">
                  {galleryImages.map((img, idx) => (
                    <div
                      key={img.id || idx}
                      className="gallery-thumb-wrap"
                      onClick={() => setActiveImageIndex(idx)}
                      role="button"
                      tabIndex={0}
                      title={img.caption || "Click to view full photo"}
                    >
                      <img
                        src={img.imageUrl}
                        alt={img.caption || `${store.storeName} gallery`}
                        className="gallery-thumb"
                        loading="lazy"
                      />
                      {img.caption && (
                        <div className="gallery-thumb-caption">
                          <span>{img.caption}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Mandatory Listing Disclaimer */}
            <div className="profile-disclaimer-box">
              <div className="disclaimer-header">
                <Info size={18} />
                <h4>Important Listing Disclaimer</h4>
              </div>
              <p className="disclaimer-body">
                {store.disclaimer ||
                  "JewellersParadise is a jewellery offers discovery platform. Purchases and enquiries are handled directly by the jeweller. Please confirm offer availability and terms with the store."}
              </p>
            </div>
          </div>

          {/* Right Column: Store Info Cards & Claim / Report Actions */}
          <div className="profile-right-col">
            {/* Opening Hours & Weekly Holiday Card */}
            {showHours && (
              <div className="info-sidebar-card">
                <h3 className="sidebar-card-title">
                  <Clock size={18} /> Hours & Schedule
                </h3>
                <div className="schedule-list">
                  <div className="schedule-row">
                    <span className="schedule-label">Opening Hours</span>
                    <span className="schedule-val">{store.openingHours || "10:00 AM - 08:30 PM"}</span>
                  </div>
                  <div className="schedule-row">
                    <span className="schedule-label">Weekly Holiday</span>
                    <span className="schedule-val holiday-val">
                      {(store.weeklyHolidays && store.weeklyHolidays.length > 0)
                        ? store.weeklyHolidays.join(", ")
                        : (store.weeklyHoliday || "None (Open 7 Days)")}
                    </span>
                  </div>

                  {/* Daywise Operating Hours Breakdown */}
                  {store.daywiseHours && typeof store.daywiseHours === "object" && (
                    <div className="profile-daywise-wrap">
                      <span className="profile-daywise-heading">Day-by-Day Working Hours</span>
                      <div className="profile-daywise-grid">
                        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((d) => {
                          const sched = store.daywiseHours[d];
                          if (!sched) return null;
                          return (
                            <div key={d} className={`profile-day-item ${sched.is_closed ? "closed" : "open"}`}>
                              <span className="profile-day-name">{d.slice(0, 3)}</span>
                              <span className="profile-day-time">
                                {sched.is_closed ? "Closed" : `${sched.open} - ${sched.close}`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Contact & Social Links Card */}
            {hasAnyContactCardItem && (
              <div className="info-sidebar-card">
                <h3 className="sidebar-card-title">
                  <Building2 size={18} /> Store Contact Details
                </h3>
                <div className="sidebar-contact-list">
                  {/* Phone & Multiple Phones */}
                  {hasPhoneContact && (
                    <div className="contact-item">
                      <Phone size={16} />
                      <div>
                        <span className="item-label">
                          {(store.phones && store.phones.length > 1) ? "Phone Numbers" : "Telephone"}
                        </span>
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          {(store.phones && store.phones.length > 0 ? store.phones : [store.phone]).filter(Boolean).map((ph, idx) => (
                            <a key={idx} href={`tel:${ph ? ph.replace(/[^\d+]/g, "") : ""}`} className="item-val">
                              {ph}
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Email & Multiple Emails */}
                  {hasEmailContact && (
                    <div className="contact-item">
                      <Mail size={16} />
                      <div>
                        <span className="item-label">
                          {(store.emails && store.emails.length > 1) ? "Email Addresses" : "Email"}
                        </span>
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          {(store.emails && store.emails.length > 0 ? store.emails : [store.email]).map((em, idx) => (
                            <a key={idx} href={`mailto:${em}`} className="item-val">
                              {em}
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {hasWhatsappContact && (
                    <div className="contact-item">
                      <MessageCircle size={16} />
                      <div>
                        <span className="item-label">WhatsApp Enquiry</span>
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="item-val"
                        >
                          {store.whatsapp}
                        </a>
                      </div>
                    </div>
                  )}

                  {hasWebsiteContact && (
                    <div className="contact-item">
                      <Globe size={16} />
                      <div>
                        <span className="item-label">Official Website</span>
                        <a
                          href={
                            store.website.startsWith("http")
                              ? store.website
                              : `https://${store.website}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="item-val external"
                        >
                          {store.website.replace(/^https?:\/\//, "")}
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Multiple Social Network Profiles */}
                  {hasSocialContact && (
                    <div className="social-links-row" style={{ flexWrap: "wrap", gap: "8px" }}>
                      {Object.entries(store.socialLinks).map(([platform, url]) => {
                        if (!url) return null;
                        const p = platform.toLowerCase();
                        let icon = <Globe size={18} />;
                        let cls = "social-btn other";
                        if (p.includes("instagram")) { icon = <Instagram size={18} />; cls = "social-btn instagram"; }
                        else if (p.includes("facebook")) { icon = <Facebook size={18} />; cls = "social-btn facebook"; }
                        else if (p.includes("youtube")) { icon = <Youtube size={18} />; cls = "social-btn youtube"; }
                        else if (p.includes("twitter") || p === "x") { icon = <Twitter size={18} />; cls = "social-btn twitter"; }
                        else if (p.includes("telegram")) { icon = <Send size={18} />; cls = "social-btn telegram"; }
                        return (
                          <a
                            key={platform}
                            href={url.startsWith("http") ? url : `https://${url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cls}
                            title={platform.replace(/_/g, ' ')}
                          >
                            {icon}
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Address & Navigation Card */}
            {((store.storeType === "ONLINE" && (showStoreType || showAddress)) ||
              (store.storeType !== "ONLINE" && showAddress)) && (
              <div className="info-sidebar-card">
                <h3 className="sidebar-card-title">
                  {store.storeType === "ONLINE" ? (
                    <>
                      <Globe size={18} style={{ color: "#2563eb" }} /> Store Presence
                    </>
                  ) : (
                    <>
                      <MapPin size={18} /> Location & Address
                    </>
                  )}
                </h3>
                {store.storeType === "ONLINE" ? (
                  <>
                    {showStoreType && (
                      <p className="sidebar-address-text" style={{ fontWeight: 700, color: "#1e3a8a", fontSize: "14px" }}>
                        🌐 Online Store
                      </p>
                    )}
                    {showAddress && (
                      <p className="sidebar-city-text">
                        {store.city && store.city !== "Online" ? `${store.city}, ` : ""}{store.state && store.state !== "Online" ? `${store.state}, ` : ""}{store.country || "India"}
                      </p>
                    )}
                    {showWebsite && store.website && (
                      <a
                        href={store.website.startsWith("http") ? store.website : `https://${store.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="maps-direction-button"
                        style={{ backgroundColor: "#2563eb", color: "#ffffff" }}
                      >
                        <Globe size={15} />
                        Visit Online Store
                      </a>
                    )}
                  </>
                ) : (
                  <>
                    {store.address && <p className="sidebar-address-text">{store.address}</p>}
                    {(store.city || store.state || store.pincode) && (
                      <p className="sidebar-city-text">
                        {[store.city, store.state].filter(Boolean).join(", ")} {store.pincode ? `- ${store.pincode}` : ""}
                      </p>
                    )}
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="maps-direction-button"
                    >
                      <Navigation size={15} />
                      Open in Google Maps
                    </a>
                  </>
                )}
              </div>
            )}

            {/* Claim Listing & Report Detail Links (Required Features) */}
            <div className="store-management-actions-card">
              <div className="management-action-item">
                <FileCheck size={20} className="action-icon claim-icon" />
                <div className="action-text-wrap">
                  <h4>Own this store?</h4>
                  <p>Claim or update this listing to manage store details directly.</p>
                  <button
                    type="button"
                    className="claim-trigger-link"
                    onClick={() => {
                      setClaimSuccessMessage(null);
                      setClaimError(null);
                      setIsClaimModalOpen(true);
                    }}
                  >
                    Claim or update this listing &rarr;
                  </button>
                </div>
              </div>

              <div className="management-action-divider" />

              <div className="management-action-item">
                <AlertTriangle size={20} className="action-icon report-icon" />
                <div className="action-text-wrap">
                  <h4>Found an error?</h4>
                  <p>Help us keep JewellersParadise verified and reliable.</p>
                  <button
                    type="button"
                    className="report-trigger-link"
                    onClick={() => {
                      setReportSuccessMessage(null);
                      setReportError(null);
                      setIsReportModalOpen(true);
                    }}
                  >
                    Report incorrect details &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* --- Lightbox Modal --- */}
      {activeImageIndex !== null && galleryImages[activeImageIndex] && (
        <div className="lightbox-overlay" onClick={() => setActiveImageIndex(null)}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="lightbox-close-btn"
              onClick={() => setActiveImageIndex(null)}
              title="Close"
            >
              <X size={24} />
            </button>
            {galleryImages.length > 1 && (
              <>
                <button
                  className="lightbox-nav-btn prev"
                  onClick={handlePrevImage}
                  title="Previous Photo"
                >
                  <ChevronLeft size={28} />
                </button>
                <button
                  className="lightbox-nav-btn next"
                  onClick={handleNextImage}
                  title="Next Photo"
                >
                  <ChevronRight size={28} />
                </button>
              </>
            )}
            <img
              src={galleryImages[activeImageIndex].imageUrl}
              alt={galleryImages[activeImageIndex].caption || "Jewellery gallery photo"}
              className="lightbox-img"
            />
            {galleryImages[activeImageIndex].caption && (
              <p className="lightbox-caption">
                {galleryImages[activeImageIndex].caption}
              </p>
            )}
          </div>
        </div>
      )}

      {/* --- Claim Store Listing Modal --- */}
      {isClaimModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsClaimModalOpen(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <FileCheck size={22} className="modal-icon" />
                <div>
                  <h3>Claim or Update Listing</h3>
                  <p className="modal-subtitle">{store.storeName}</p>
                </div>
              </div>
              <button
                className="modal-close-btn"
                onClick={() => setIsClaimModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            {claimSuccessMessage ? (
              <div className="modal-success-state">
                <CheckCircle2 size={48} className="success-icon" />
                <h4>Claim Request Received!</h4>
                <p>{claimSuccessMessage}</p>
                <button
                  type="button"
                  className="modal-primary-btn"
                  onClick={() => setIsClaimModalOpen(false)}
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleClaimSubmit} className="modal-form">
                {claimError && <div className="modal-error-alert">{claimError}</div>}

                <p className="modal-instructions">
                  Are you the owner or authorized representative of this showroom? Please provide
                  your credentials. Our verification team will review and contact you.
                </p>

                <div className="form-group">
                  <label>Your Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Chandra (Proprietor)"
                    value={claimForm.claimantName}
                    onChange={(e) =>
                      setClaimForm({ ...claimForm, claimantName: e.target.value })
                    }
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Official Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98450 XXXXX"
                      value={claimForm.claimantPhone}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, claimantPhone: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Official Business Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="owner@store.com"
                      value={claimForm.claimantEmail}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, claimantEmail: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Proof of Business Ownership *</label>
                  <select
                    value={claimForm.proofType}
                    onChange={(e) =>
                      setClaimForm({ ...claimForm, proofType: e.target.value, proofDocUrl: "" })
                    }
                  >
                    <option value="GSTIN / Business Registration">
                      GSTIN / Business Registration Certificate
                    </option>
                    <option value="Visiting Card / Letterhead">
                      Store Visiting Card / Letterhead
                    </option>
                    <option value="BIS Hallmark Registration">
                      BIS Hallmark License Document
                    </option>
                    <option value="Trade License">Municipal Trade License</option>
                  </select>
                </div>

                {/* --- Dynamic Verification Input Field based on Selected Proof --- */}
                {claimForm.proofType === "GSTIN / Business Registration" && (
                  <div className="form-group">
                    <label>15-Digit GSTIN Number *</label>
                    <input
                      type="text"
                      required
                      maxLength={15}
                      placeholder="e.g. 29AAAAA0000A1Z5"
                      value={claimForm.proofDocUrl}
                      onChange={(e) =>
                        setClaimForm({
                          ...claimForm,
                          proofDocUrl: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                        })
                      }
                      style={{
                        textTransform: "uppercase",
                        letterSpacing: "1px",
                        fontFamily: "monospace",
                        fontWeight: 600
                      }}
                    />
                    <div style={{ marginTop: "6px", display: "flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "#065f46", backgroundColor: "#ecfdf5", border: "1px solid #a7f3d0", padding: "6px 10px", borderRadius: "6px" }}>
                      <span>✓ <strong>No document upload needed!</strong> Simply enter your 15-digit GST number. Our verification team will verify it directly on the official Government GST portal.</span>
                    </div>
                  </div>
                )}

                {claimForm.proofType === "Visiting Card / Letterhead" && (
                  <div className="form-group">
                    <label>Visiting Card Photo Link or Document URL *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Google Drive link, Imgur, or cloud link"
                      value={claimForm.proofDocUrl}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, proofDocUrl: e.target.value })
                      }
                    />
                    <span style={{ fontSize: "11.5px", color: "#6b7280", marginTop: "4px", display: "block" }}>
                      Please provide a shareable link to a photo of your showroom business card or company letterhead.
                    </span>
                  </div>
                )}

                {claimForm.proofType === "BIS Hallmark Registration" && (
                  <div className="form-group">
                    <label>BIS Hallmark License Number or Document Link *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. HM/C - 7894561 or Document URL"
                      value={claimForm.proofDocUrl}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, proofDocUrl: e.target.value })
                      }
                    />
                    <span style={{ fontSize: "11.5px", color: "#6b7280", marginTop: "4px", display: "block" }}>
                      Enter your Bureau of Indian Standards (BIS) hallmark center license number or certificate link.
                    </span>
                  </div>
                )}

                {claimForm.proofType === "Trade License" && (
                  <div className="form-group">
                    <label>Municipal Trade License Number or Document Link *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. TL-2024-XXXX or Document link"
                      value={claimForm.proofDocUrl}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, proofDocUrl: e.target.value })
                      }
                    />
                    <span style={{ fontSize: "11.5px", color: "#6b7280", marginTop: "4px", display: "block" }}>
                      Enter your Municipal Trade License / Shop & Establishment Act number or document link.
                    </span>
                  </div>
                )}

                <div className="form-group">
                  <label>Notes or Updates Requested</label>
                  <textarea
                    rows={3}
                    placeholder="Describe changes or additions you would like to make..."
                    value={claimForm.notes}
                    onChange={(e) =>
                      setClaimForm({ ...claimForm, notes: e.target.value })
                    }
                  />
                </div>

                <div className="modal-actions-footer">
                  <button
                    type="button"
                    className="modal-cancel-btn"
                    onClick={() => setIsClaimModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="modal-primary-btn"
                    disabled={isSubmittingClaim}
                  >
                    {isSubmittingClaim ? (
                      <>
                        <Loader2 size={16} className="spin-icon" /> Submitting...
                      </>
                    ) : (
                      <>
                        <Send size={15} /> Submit Claim Request
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* --- Report Incorrect Details Modal --- */}
      {isReportModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsReportModalOpen(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <AlertTriangle size={22} className="modal-icon report-color" />
                <div>
                  <h3>Report Incorrect Details</h3>
                  <p className="modal-subtitle">{store.storeName}</p>
                </div>
              </div>
              <button
                className="modal-close-btn"
                onClick={() => setIsReportModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            {reportSuccessMessage ? (
              <div className="modal-success-state">
                <CheckCircle2 size={48} className="success-icon" />
                <h4>Report Submitted!</h4>
                <p>{reportSuccessMessage}</p>
                <button
                  type="button"
                  className="modal-primary-btn"
                  onClick={() => setIsReportModalOpen(false)}
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="modal-form">
                {reportError && <div className="modal-error-alert">{reportError}</div>}

                <div className="form-group">
                  <label>What needs correction? *</label>
                  <select
                    value={reportForm.reportType}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, reportType: e.target.value })
                    }
                  >
                    <option value="Incorrect Contact / Phone">
                      Wrong Phone Number or WhatsApp
                    </option>
                    <option value="Wrong Address / Pin Code">
                      Incorrect Address or Map Location
                    </option>
                    <option value="Store Permanently Closed">
                      Store Has Closed or Relocated
                    </option>
                    <option value="Expired or Inaccurate Offer">
                      Expired or Inaccurate Offer Listed
                    </option>
                    <option value="Wrong Timings or Holiday">
                      Incorrect Opening Hours / Holiday
                    </option>
                    <option value="Other">Other Issues</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Please describe the correct details *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Provide details about the error and what the correct information should be..."
                    value={reportForm.description}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, description: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Your Email (Optional, if you wish to receive updates)</label>
                  <input
                    type="email"
                    placeholder="your.email@example.com"
                    value={reportForm.reportedByEmail}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, reportedByEmail: e.target.value })
                    }
                  />
                </div>

                <div className="modal-actions-footer">
                  <button
                    type="button"
                    className="modal-cancel-btn"
                    onClick={() => setIsReportModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="modal-primary-btn"
                    disabled={isSubmittingReport}
                  >
                    {isSubmittingReport ? (
                      <>
                        <Loader2 size={16} className="spin-icon" /> Submitting...
                      </>
                    ) : (
                      <>
                        <Send size={15} /> Submit Report
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StoreProfile;
