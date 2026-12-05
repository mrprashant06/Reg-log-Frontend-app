import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import LazyImage from '../components/common/LazyImage';
import ScrollReveal from '../components/common/ScrollReveal';
import PageTransition from '../components/common/PageTransition';
import { CategoryCardSkeleton } from '../components/common/Skeletons';
import { getCategories } from '../services/api';
import { ArrowRight, RefreshCw } from 'lucide-react';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [selectedGender, setSelectedGender] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const data = await getCategories();
        setCategories(data || []);
      } catch (err) {
        console.error('Failed to load garment categories:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filteredCategories = categories.filter((cat) => {
    if (selectedGender === 'ALL') return true;
    return cat.gender === selectedGender;
  });

  return (
    <PageTransition>
      <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', color: '#111111' }}>
        <CustomerHeader />

      <main style={{ maxWidth: '1400px', margin: '3rem auto 6rem auto', padding: '0 2rem' }}>
        {/* Header */}
        <div style={{ borderBottom: '1px solid #E5E5E5', paddingBottom: '1.5rem', marginBottom: '3rem' }}>
          <span className="aura-title-sub">VASTRA SARTORIAL ATELIER</span>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.25rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 className="aura-title-section" style={{ margin: 0 }}>
                CLOTHING & GARMENT COLLECTIONS
              </h1>
              <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: '#707070' }}>
                Explore tailored apparel, fluid silhouettes, handcrafted knitwear, and seasonal garments.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '6px', border: '1px solid #E5E5E5', padding: '3px' }}>
                {['ALL', 'WOMEN', 'MEN'].map((g) => (
                  <button
                    key={g}
                    onClick={() => setSelectedGender(g)}
                    style={{
                      border: 'none',
                      backgroundColor: selectedGender === g ? '#000000' : 'transparent',
                      color: selectedGender === g ? '#FFFFFF' : '#444444',
                      padding: '6px 14px',
                      fontSize: '0.75rem',
                      letterSpacing: '0.08em',
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                  >
                    {g === 'ALL' ? 'ALL DEPARTMENTS' : g}
                  </button>
                ))}
              </div>
              <Link to="/products" className="aura-link-editorial">
                VIEW ALL GARMENTS &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Categories Grid */}
        {loading ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '2.5rem 2rem',
            }}
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <CategoryCardSkeleton key={idx} />
            ))}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '2.5rem 2rem',
            }}
          >
            {filteredCategories.map((cat, idx) => (
              <ScrollReveal key={cat.id} animation="fade-up" staggerIndex={idx % 3}>
                <Link
                  to={cat.gender === 'MEN' ? `/men?categorySlug=${cat.slug}` : cat.gender === 'WOMEN' ? `/women?categorySlug=${cat.slug}` : `/products?categorySlug=${cat.slug}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    textDecoration: 'none',
                    color: '#111111',
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                  className="aura-product-card"
                >
                  <div style={{ width: '100%', marginBottom: '1rem', overflow: 'hidden' }}>
                    <LazyImage
                      src={cat.imageUrl || 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=800&auto=format&fit=crop'}
                      alt={cat.name}
                      aspectRatio="3 / 4"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#707070', display: 'block' }}>
                        VASTRA ATELIER
                      </span>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 500, margin: '2px 0 0 0', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                        {cat.name}
                      </h3>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: '#111111', fontWeight: 500 }}>
                      &rarr;
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        )}
      </main>
    </div>
    </PageTransition>
  );
}
