import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import ProductCard from '../components/ProductCard';
import LazyImage from '../components/common/LazyImage';
import ScrollReveal from '../components/common/ScrollReveal';
import PageTransition from '../components/common/PageTransition';
import VastraLogo from '../components/common/VastraLogo';
import { ProductGridSkeleton } from '../components/common/Skeletons';
import {
  getFeaturedProducts,
  getRecommendations,
  getProducts,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Check } from 'lucide-react';
import vastraHeroCampaignImg from '../assets/vastra-hero-campaign.jpg';
import vastraEditorialCampaignImg from '../assets/vastra-editorial-campaign.jpg';

const WOMEN_QUICK_CATEGORIES = [
  { label: 'Dresses', to: '/women?categorySlug=women-dresses' },
  { label: 'Tops', to: '/women?categorySlug=women-tops' },
  { label: 'Shirts', to: '/women?categorySlug=women-shirts' },
  { label: 'Trousers', to: '/women?categorySlug=women-trousers' },
  { label: 'Jeans', to: '/women?categorySlug=women-jeans' },
  { label: 'Jackets', to: '/women?categorySlug=women-jackets' },
  { label: 'Accessories', to: '/women?categorySlug=women-jewellery-accessories' },
];

const MEN_QUICK_CATEGORIES = [
  { label: 'Shirts', to: '/men?categorySlug=men-shirts' },
  { label: 'T-Shirts', to: '/men?categorySlug=men-t-shirts' },
  { label: 'Trousers', to: '/men?categorySlug=men-trousers' },
  { label: 'Jeans', to: '/men?categorySlug=men-jeans' },
  { label: 'Jackets', to: '/men?categorySlug=men-jackets' },
  { label: 'Accessories', to: '/men?categorySlug=men-bags-accessories' },
];

export default function Dashboard() {
  const { authToken } = useAuth();

  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [womensProducts, setWomensProducts] = useState([]);
  const [mensProducts, setMensProducts] = useState([]);
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [emailSubscribed, setEmailSubscribed] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function fetchHomeData() {
      try {
        setLoading(true);
        const [feat, rec, womenPage, menPage] = await Promise.all([
          getFeaturedProducts().catch(() => []),
          getRecommendations(8, authToken).catch(() => []),
          getProducts({ gender: 'WOMEN', size: 4, sortBy: 'newest' }, authToken).catch(() => null),
          getProducts({ gender: 'MEN', size: 4, sortBy: 'newest' }, authToken).catch(() => null),
        ]);
        if (cancelled) return;
        setFeaturedProducts(feat || []);
        setRecommendedProducts(rec || []);
        setWomensProducts(womenPage?.content || []);
        setMensProducts(menPage?.content || []);
      } catch (err) {
        console.error('Failed to load homepage data:', err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    fetchHomeData();
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (newsletterEmail) {
      setEmailSubscribed(true);
      setNewsletterEmail('');
      setTimeout(() => setEmailSubscribed(false), 4000);
    }
  };

  return (
    <PageTransition>
      <div style={{ backgroundColor: 'var(--aura-bg)', minHeight: '100vh', color: 'var(--aura-text)' }}>
        {/* 1. Centered Luxury Navigation */}
        <CustomerHeader />

        {/* 2. Luxury Editorial Hero Campaign */}
        <section
          className="aura-hero vastra-dark-band"
          style={{
            backgroundImage: `url(${vastraHeroCampaignImg})`,
          }}
        >
          <div className="aura-hero-overlay" />
          <ScrollReveal animation="fade-up" duration={800} className="aura-hero-content">
            <span className="aura-hero-subtitle">NEW SEASON 2026</span>
            <VastraLogo variant="campaign" tone="light" align="center" />
            <h1 className="aura-hero-title">
              ELEVATE YOUR STYLE.
            </h1>
            <p className="vastra-hero-desc">
              Discover a refined collection of contemporary fashion, timeless silhouettes, and effortless sophistication.
            </p>
            <div className="aura-hero-actions">
              <Link to="/women" className="aura-btn vastra-btn-hero-primary">
                SHOP WOMEN
              </Link>
              <Link to="/men" className="aura-btn vastra-btn-hero-outline">
                SHOP MEN
              </Link>
            </div>
          </ScrollReveal>
        </section>

        {/* 3. Architectural Editorial Department Showcase (Women / Men) */}
        <section className="aura-editorial-grid">
          <ScrollReveal animation="fade-up" delay={50} as="div" style={{ height: '100%' }}>
            <Link to="/women" className="aura-editorial-card">
              <LazyImage
                src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1000&auto=format&fit=crop"
                alt="Women's Luxury Ready-To-Wear"
                aspectRatio="3 / 4"
                style={{ width: '100%', height: '100%' }}
              />
              <div className="aura-editorial-content">
                <span className="aura-title-sub" style={{ color: '#B8A58A' }}>FEMME ATELIER</span>
                <h3>WOMEN</h3>
                <p>Sculpted tailoring, silk separates, and fluid evening silhouettes across 20 curated categories.</p>
                <span className="aura-link-editorial" style={{ color: '#FFFFFF', borderColor: '#B8A58A' }}>
                  DISCOVER WOMEN &rarr;
                </span>
              </div>
            </Link>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={150} as="div" style={{ height: '100%' }}>
            <Link to="/men" className="aura-editorial-card">
              <LazyImage
                src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=1000&auto=format&fit=crop"
                alt="Men's Architectural Tailoring"
                aspectRatio="3 / 4"
                style={{ width: '100%', height: '100%' }}
              />
              <div className="aura-editorial-content">
                <span className="aura-title-sub" style={{ color: '#B8A58A' }}>HOMME ATELIER</span>
                <h3>MEN</h3>
                <p>Structured wool overcoats, Swiss cotton poplin shirts, selvedge denim &amp; handcrafted footwear.</p>
                <span className="aura-link-editorial" style={{ color: '#FFFFFF', borderColor: '#B8A58A' }}>
                  DISCOVER MEN &rarr;
                </span>
              </div>
            </Link>
          </ScrollReveal>
        </section>

        {/* 4. New Collection (Live Backend Featured / Newly Added Products) */}
        <section className="vastra-home-section">
          <ScrollReveal animation="fade-in" className="vastra-section-header">
            <div>
              <span className="aura-title-sub">SEASONAL ARRIVALS</span>
              <h2 className="aura-title-section" style={{ margin: '0.35rem 0 0 0' }}>NEW COLLECTION</h2>
            </div>
            <Link to="/products?sort=newest" className="aura-link-editorial">
              VIEW ALL ARRIVALS ({featuredProducts.length || 'NEW'}) &rarr;
            </Link>
          </ScrollReveal>

          {loading ? (
            <ProductGridSkeleton count={4} columns={4} />
          ) : (
            <div className="vastra-product-grid-responsive">
              {featuredProducts.slice(0, 8).map((product, idx) => (
                <ScrollReveal key={product.id} animation="fade-up" staggerIndex={idx % 4}>
                  <ProductCard product={product} />
                </ScrollReveal>
              ))}
            </div>
          )}
        </section>

        {/* 5. Women's Collection Showcase (Warm Ivory Surface) */}
        <section className="vastra-home-band-ivory">
          <div className="vastra-home-band-inner">
            <ScrollReveal animation="fade-in" className="vastra-section-header">
              <div>
                <span className="aura-title-sub">READY TO WEAR</span>
                <h2 className="aura-title-section" style={{ margin: '0.35rem 0 0 0' }}>
                  WOMEN&rsquo;S COLLECTION
                </h2>
              </div>
              <Link to="/women" className="aura-link-editorial">
                EXPLORE WOMEN &rarr;
              </Link>
            </ScrollReveal>

            <div className="vastra-category-pills" aria-label="Women's Collection Categories">
              {WOMEN_QUICK_CATEGORIES.map((cat) => (
                <Link key={cat.label} to={cat.to} className="vastra-category-pill">
                  {cat.label}
                </Link>
              ))}
            </div>

            {loading ? (
              <ProductGridSkeleton count={4} columns={4} />
            ) : (
              <div className="vastra-product-grid-responsive">
                {womensProducts.slice(0, 4).map((product, idx) => (
                  <ScrollReveal key={product.id} animation="fade-up" staggerIndex={idx}>
                    <ProductCard product={product} />
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 6. Men's Collection Showcase */}
        <section className="vastra-home-section">
          <ScrollReveal animation="fade-in" className="vastra-section-header">
            <div>
              <span className="aura-title-sub">MODERN TAILORING</span>
              <h2 className="aura-title-section" style={{ margin: '0.35rem 0 0 0' }}>
                MEN&rsquo;S COLLECTION
              </h2>
            </div>
            <Link to="/men" className="aura-link-editorial">
              EXPLORE MEN &rarr;
            </Link>
          </ScrollReveal>

          <div className="vastra-category-pills" aria-label="Men's Collection Categories">
            {MEN_QUICK_CATEGORIES.map((cat) => (
              <Link key={cat.label} to={cat.to} className="vastra-category-pill">
                {cat.label}
              </Link>
            ))}
          </div>

          {loading ? (
            <ProductGridSkeleton count={4} columns={4} />
          ) : (
            <div className="vastra-product-grid-responsive">
              {mensProducts.slice(0, 4).map((product, idx) => (
                <ScrollReveal key={product.id} animation="fade-up" staggerIndex={idx}>
                  <ProductCard product={product} />
                </ScrollReveal>
              ))}
            </div>
          )}
        </section>

        {/* 7. Editorial Campaign Banner */}
        <section
          className="vastra-editorial-banner vastra-dark-band"
          style={{
            backgroundImage: `url(${vastraEditorialCampaignImg})`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(8,8,8,0.42) 0%, rgba(8,8,8,0.62) 100%)',
            }}
          />
          <ScrollReveal animation="fade-up" duration={700} style={{ position: 'relative', zIndex: 2, maxWidth: '720px' }}>
            <span className="aura-title-sub" style={{ color: '#B8A58A', marginBottom: '0.9rem', display: 'block' }}>
              EDITORIAL CAMPAIGN · 2026
            </span>
            <h2
              style={{
                fontFamily: 'var(--aura-font-editorial)',
                fontSize: 'clamp(2.2rem, 5vw, 4.1rem)',
                fontWeight: 400,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                margin: '0 0 1.25rem 0',
                lineHeight: 1.05,
                color: '#FFFFFF',
              }}
            >
              THE ARCHITECTURAL SILHOUETTE
            </h2>
            <p style={{ fontSize: '0.95rem', lineHeight: 1.7, color: 'rgba(245, 242, 237, 0.9)', marginBottom: '2.25rem', fontWeight: 300 }}>
              Understated garments cut with discipline of line, fluid motion, and quiet luxury across natural wools, silk, and combed cotton.
            </p>
            <Link to="/products" className="aura-btn vastra-btn-hero-primary">
              EXPLORE THE CAMPAIGN
            </Link>
          </ScrollReveal>
        </section>

        {/* 8. Trending Now (Live Popular & Recommended Backend Selection) */}
        <section className="vastra-home-section">
          <ScrollReveal animation="fade-in" className="vastra-section-header">
            <div>
              <span className="aura-title-sub">CURATED EDIT</span>
              <h2 className="aura-title-section" style={{ margin: '0.35rem 0 0 0' }}>TRENDING NOW</h2>
            </div>
            <Link to="/products?sort=popularity" className="aura-link-editorial">
              VIEW POPULAR PIECES &rarr;
            </Link>
          </ScrollReveal>

          {loading ? (
            <ProductGridSkeleton count={4} columns={4} />
          ) : (
            <div className="vastra-product-grid-responsive">
              {recommendedProducts.slice(0, 4).map((product, idx) => (
                <ScrollReveal key={product.id} animation="fade-up" staggerIndex={idx}>
                  <ProductCard product={product} />
                </ScrollReveal>
              ))}
            </div>
          )}
        </section>

        {/* 9. Brand Story (Deep Black Luxury Maison Identity) */}
        <section className="vastra-brand-story vastra-dark-band">
          <div className="vastra-brand-story-inner">
            <ScrollReveal animation="fade-up">
              <span className="aura-title-sub" style={{ color: '#B8A58A', display: 'block', marginBottom: '0.85rem' }}>
                OUR HOUSE &amp; PHILOSOPHY
              </span>
              <h2
                style={{
                  fontFamily: 'var(--aura-font-editorial)',
                  fontSize: 'clamp(2rem, 3.6vw, 3rem)',
                  fontWeight: 400,
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  lineHeight: 1.1,
                  margin: '0 0 1.25rem 0',
                  color: '#FFFFFF',
                }}
              >
                VASTRA ATELIER: BUILT FOR ENDURING PRESENCE.
              </h2>
              <p style={{ fontSize: '0.92rem', lineHeight: 1.75, color: 'rgba(245, 242, 237, 0.82)', margin: 0 }}>
                Founded as a modern fashion house bridging architectural minimalism and artisanal textile heritage, VASTRA Atelier crafts garments intended to outlast fleeting trends. Every collar roll, trouser pleat, and silk seam is balanced for effortless confidence.
              </p>
            </ScrollReveal>

            <ScrollReveal animation="fade-up" delay={120}>
              <div style={{ border: '1px solid #222222', padding: '2.5rem', backgroundColor: '#111111' }}>
                <VastraLogo variant="standalone" tone="light" align="left" showTagline={true} />
                <div className="vastra-story-pillars">
                  <div className="vastra-story-pillar">
                    <h4>01 / TEXTILES</h4>
                    <p>Long-staple cottons, Super 130s wools, and breathable pure linens.</p>
                  </div>
                  <div className="vastra-story-pillar">
                    <h4>02 / TAILORING</h4>
                    <p>Precision silhouettes proportioned for comfort from studio to evening.</p>
                  </div>
                  <div className="vastra-story-pillar">
                    <h4>03 / LONGEVITY</h4>
                    <p>Reinforced seams, natural palette restraint, and enduring construction.</p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* 10. Private Dispatch Newsletter (Warm Ivory) */}
        <section className="vastra-home-band-ivory" style={{ textAlign: 'center' }}>
          <ScrollReveal animation="fade-up" style={{ maxWidth: '580px', margin: '0 auto' }}>
            <span className="aura-title-sub">PRIVATE DISPATCH</span>
            <h2
              style={{
                fontFamily: 'var(--aura-font-editorial)',
                fontSize: 'clamp(1.6rem, 2.8vw, 2.15rem)',
                fontWeight: 500,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                margin: '0.6rem 0 0.85rem 0',
              }}
            >
              ENTER THE ATELIER CIRCLE
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--aura-text-muted)', lineHeight: 1.65, marginBottom: '2rem' }}>
              Receive seasonal campaign previews, private trunk-show invitations, and capsule releases directly from VASTRA Atelier.
            </p>

            {emailSubscribed ? (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--aura-success)', fontWeight: 600, fontSize: '0.84rem' }}>
                <Check size={18} /> THANK YOU. YOU ARE ON THE ATELIER LIST.
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '0', maxWidth: '460px', margin: '0 auto' }}>
                <input
                  type="email"
                  required
                  placeholder="YOUR EMAIL ADDRESS"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '0.85rem 1rem',
                    fontSize: '0.75rem',
                    letterSpacing: '0.08em',
                    border: '1px solid #111111',
                    borderRight: 'none',
                    backgroundColor: '#FFFFFF',
                    color: '#111111',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  className="aura-btn aura-btn-primary"
                  style={{ padding: '0 1.6rem', fontSize: '0.72rem', letterSpacing: '0.14em' }}
                >
                  SUBSCRIBE
                </button>
              </form>
            )}
          </ScrollReveal>
        </section>

        {/* 11. Deep Obsidian Luxury Footer */}
        <footer className="aura-footer vastra-luxury-footer">
          <div className="aura-footer-container">
            <div className="aura-footer-grid">
              <div className="aura-footer-brand">
                <VastraLogo variant="footer" tone="light" align="left" showTagline={true} />
                <p>
                  Contemporary luxury fashion crafted with architectural restraint, pure natural fibers, and refined Indian sartorial discipline.
                </p>
              </div>

              <div className="aura-footer-col">
                <h5>COLLECTIONS</h5>
                <ul>
                  <li><Link to="/women">Woman</Link></li>
                  <li><Link to="/men">Man</Link></li>
                  <li><Link to="/products?sort=newest">New Collection</Link></li>
                  <li><Link to="/products?onSale=true">Sale</Link></li>
                  <li><Link to="/categories">All Categories</Link></li>
                </ul>
              </div>

              <div className="aura-footer-col">
                <h5>CLIENT SERVICES</h5>
                <ul>
                  <li><Link to="/orders">Order Tracking</Link></li>
                  <li><Link to="/cart">Shopping Bag &amp; Delivery</Link></li>
                  <li><Link to="/profile">Returns &amp; Exchanges</Link></li>
                  <li><Link to="/profile">Payment Options</Link></li>
                  <li><Link to="/profile">Client Concierge</Link></li>
                </ul>
              </div>

              <div className="aura-footer-col">
                <h5>CRAFTSMANSHIP</h5>
                <ul>
                  <li><Link to="/products?keyword=Cotton">Organic Cotton</Link></li>
                  <li><Link to="/products?keyword=Wool">Italian Merino</Link></li>
                  <li><Link to="/products?keyword=Silk">Pure Silk</Link></li>
                  <li><Link to="/products?keyword=Linen">Architectural Linen</Link></li>
                </ul>
              </div>

              <div className="aura-footer-col">
                <h5>MAISON</h5>
                <ul>
                  <li><Link to="/products">The Atelier Edit</Link></li>
                  <li><Link to="/wishlist">Saved Wardrobe</Link></li>
                  <li><Link to="/profile">My Account</Link></li>
                  <li><Link to="/categories">Season Index</Link></li>
                </ul>
              </div>
            </div>

            <div className="aura-footer-bottom">
              <span>&copy; {new Date().getFullYear()} VASTRA ATELIER. ELEVATE YOUR STYLE.</span>
              <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <Link to="/profile" style={{ color: 'inherit', textDecoration: 'none' }}>PRIVACY</Link>
                <Link to="/profile" style={{ color: 'inherit', textDecoration: 'none' }}>TERMS OF SALE</Link>
                <Link to="/orders" style={{ color: 'inherit', textDecoration: 'none' }}>SHIPPING &amp; RETURNS</Link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
}
