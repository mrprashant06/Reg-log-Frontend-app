import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import CustomerHeader from '../components/CustomerHeader';
import ProductCard from '../components/ProductCard';
import PageTransition from '../components/common/PageTransition';
import ScrollReveal from '../components/common/ScrollReveal';
import { ProductGridSkeleton } from '../components/common/Skeletons';
import { getProducts, getWomenCategories, getFilterOptions } from '../services/api';
import { SlidersHorizontal, X, Grid2X2, Grid3X3, LayoutGrid, ChevronRight, Check } from 'lucide-react';

const WOMEN_CATEGORIES_FALLBACK = [
  { name: 'All Women', slug: '' },
  { name: 'Dresses', slug: 'women-dresses' },
  { name: 'Tops', slug: 'women-tops' },
  { name: 'T-Shirts', slug: 'women-t-shirts' },
  { name: 'Shirts', slug: 'women-shirts' },
  { name: 'Jeans', slug: 'women-jeans' },
  { name: 'Trousers', slug: 'women-trousers' },
  { name: 'Skirts', slug: 'women-skirts' },
  { name: 'Co-ord Sets', slug: 'women-co-ord-sets' },
  { name: 'Jumpsuits', slug: 'women-jumpsuits' },
  { name: 'Kurtis', slug: 'women-kurtis' },
  { name: 'Ethnic Wear', slug: 'women-ethnic-wear' },
  { name: 'Sarees', slug: 'women-sarees' },
  { name: 'Jackets', slug: 'women-jackets' },
  { name: 'Sweaters', slug: 'women-sweaters' },
  { name: 'Hoodies', slug: 'women-hoodies' },
  { name: 'Heels', slug: 'women-heels' },
  { name: 'Sneakers', slug: 'women-sneakers' },
  { name: 'Flats', slug: 'women-flats' },
  { name: 'Handbags', slug: 'women-handbags' },
  { name: 'Jewellery & Accessories', slug: 'women-jewellery-accessories' },
];

export default function WomenCollection() {
  const [searchParams, setSearchParams] = useSearchParams();
  const routeParams = useParams();

  const [categories, setCategories] = useState(WOMEN_CATEGORIES_FALLBACK);
  const [products, setProducts] = useState([]);
  const [pageData, setPageData] = useState({
    page: 0,
    size: 24,
    totalElements: 0,
    totalPages: 1,
  });
  const [filterOptions, setFilterOptions] = useState({
    brands: [],
    colors: [],
    sizes: [],
    minPrice: 0,
    maxPrice: 35000,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [columnCount, setColumnCount] = useState(4);

  // Active Category: from route param `/women/:categorySlug` or query param `?categorySlug=...`
  const activeCategorySlug = routeParams.categorySlug || searchParams.get('categorySlug') || '';
  const sortBy = searchParams.get('sortBy') || searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const selectedBrand = searchParams.get('brand') || '';
  const selectedSize = searchParams.get('size') || '';
  const selectedColor = searchParams.get('color') || '';
  const currentPage = Math.max(0, Number(searchParams.get('page') || 0));

  // Load Women Categories from backend
  useEffect(() => {
    getWomenCategories()
      .then((data) => {
        if (data && data.length > 0) {
          setCategories([{ name: 'All Women', slug: '' }, ...data]);
        }
      })
      .catch((err) => {
        console.warn('Using fallback women categories:', err);
      });
  }, []);

  const fetchCatalog = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const apiParams = {
        gender: 'WOMEN', // Strictly locked to WOMEN
        categorySlug: activeCategorySlug || undefined,
        sortBy: sortBy,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        brands: selectedBrand || undefined,
        sizes: selectedSize || undefined,
        colors: selectedColor || undefined,
        page: currentPage,
        size: 36,
      };

      const [res, opts] = await Promise.all([
        getProducts(apiParams),
        getFilterOptions().catch(() => null),
      ]);

      const strictWomenProducts = (res.content || []).filter((p) => p.gender === 'WOMEN');
      setProducts(strictWomenProducts);
      setPageData({
        page: res.page || 0,
        size: res.size || 36,
        totalElements: res.totalElements || 0,
        totalPages: res.totalPages || 1,
      });
      if (opts) setFilterOptions(opts);
    } catch (err) {
      console.error('Failed to load women products:', err);
      setError(err.message || 'Unable to retrieve Women\'s collection');
    } finally {
      setLoading(false);
    }
  }, [activeCategorySlug, sortBy, minPrice, maxPrice, selectedBrand, selectedSize, selectedColor, currentPage]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val === undefined || val === null || val === '') {
      next.delete(key);
    } else {
      next.set(key, val);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const selectCategory = (slug) => {
    updateParam('categorySlug', slug);
  };

  const clearAllFilters = () => {
    const next = new URLSearchParams();
    if (activeCategorySlug) next.set('categorySlug', activeCategorySlug);
    setSearchParams(next);
  };

  const activeCategoryObj = categories.find((c) => c.slug === activeCategorySlug);

  return (
    <PageTransition>
      <div className="aura-customer-app">
        <CustomerHeader />

      <main style={{ minHeight: '80vh', paddingBottom: '6rem' }}>
        {/* Editorial Campaign Hero */}
        <section
          style={{
            position: 'relative',
            height: '420px',
            backgroundColor: '#1E1B18',
            backgroundImage:
              'linear-gradient(rgba(15, 15, 15, 0.45), rgba(15, 15, 15, 0.7)), url("https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1800&auto=format&fit=crop")',
            backgroundSize: 'cover',
            backgroundPosition: 'center 25%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            textAlign: 'center',
            padding: '2rem',
          }}
        >
          <ScrollReveal animation="fade-up" duration={700} style={{ maxWidth: '850px' }}>
            <span
              style={{
                fontSize: '0.75rem',
                letterSpacing: '0.3em',
                textTransform: 'uppercase',
                display: 'block',
                marginBottom: '1rem',
                opacity: 0.9,
              }}
            >
              VASTRA FEMME // RUNWAY & ATELIER 2026
            </span>
            <h1
              style={{
                fontFamily: 'serif',
                fontSize: 'clamp(2rem, 5vw, 3.5rem)',
                fontWeight: 400,
                letterSpacing: '0.06em',
                lineHeight: 1.15,
                margin: '0 0 1rem 0',
                textTransform: 'uppercase',
              }}
            >
              {activeCategoryObj && activeCategoryObj.slug ? activeCategoryObj.name : "WOMEN'S COLLECTION"}
            </h1>
            <p
              style={{
                fontSize: '0.95rem',
                letterSpacing: '0.04em',
                lineHeight: 1.6,
                margin: 0,
                opacity: 0.85,
                fontWeight: 300,
                maxWidth: '680px',
                marginLeft: 'auto',
                marginRight: 'auto',
              }}
            >
              {activeCategoryObj && activeCategoryObj.description
                ? activeCategoryObj.description
                : 'Pure mulberry silk dresses, tailored feminine silhouettes, Banarasi handwoven heirlooms, and sculpted footwear curated for effortless modern grace.'}
            </p>
          </ScrollReveal>
        </section>

        {/* 20 Categories Horizontal Scrollable Pills */}
        <section
          style={{
            borderBottom: '1px solid #E5E5E5',
            backgroundColor: '#FFFFFF',
            position: 'sticky',
            top: '64px',
            zIndex: 30,
            overflowX: 'auto',
            whiteSpace: 'nowrap',
            padding: '1rem 2rem',
            scrollbarWidth: 'none',
            display: 'flex',
            gap: '0.65rem',
            alignItems: 'center',
          }}
        >
          {categories.map((cat) => {
            const isSelected = activeCategorySlug === cat.slug;
            return (
              <button
                key={cat.slug}
                onClick={() => selectCategory(cat.slug)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '999px',
                  border: isSelected ? '1px solid #000000' : '1px solid #E5E5E5',
                  backgroundColor: isSelected ? '#000000' : '#FFFFFF',
                  color: isSelected ? '#FFFFFF' : '#333333',
                  fontSize: '0.78rem',
                  fontWeight: isSelected ? 500 : 400,
                  letterSpacing: '0.04em',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  flexShrink: 0,
                  textTransform: 'uppercase',
                }}
              >
                {cat.name}
              </button>
            );
          })}
        </section>

        {/* Filter Toolbar & Counts */}
        <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem 2rem 1rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              borderBottom: '1px solid #EEEEEE',
              paddingBottom: '1rem',
            }}
          >
            {/* Left: Filter Toggle & Counter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'none',
                  border: '1px solid #000000',
                  padding: '8px 16px',
                  fontSize: '0.75rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                <SlidersHorizontal size={14} />
                {isFilterOpen ? 'HIDE FILTERS' : 'FILTERS'}
                {(selectedBrand || selectedSize || selectedColor || minPrice || maxPrice) && (
                  <span
                    style={{
                      background: '#000000',
                      color: '#FFFFFF',
                      borderRadius: '50%',
                      width: '18px',
                      height: '18px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.65rem',
                    }}
                  >
                    !
                  </span>
                )}
              </button>

              <span style={{ fontSize: '0.8rem', color: '#666666', letterSpacing: '0.04em' }}>
                {loading ? 'Updating collection...' : `${pageData.totalElements} Women's Creations`}
              </span>
            </div>

            {/* Right: Grid Layout & Sorting */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {/* Column selector */}
              <div style={{ display: 'flex', gap: '4px', border: '1px solid #E5E5E5', padding: '2px' }}>
                <button
                  onClick={() => setColumnCount(2)}
                  style={{
                    background: columnCount === 2 ? '#000000' : 'transparent',
                    color: columnCount === 2 ? '#FFFFFF' : '#888888',
                    border: 'none',
                    padding: '4px 6px',
                    cursor: 'pointer',
                  }}
                  title="2 Columns"
                >
                  <Grid2X2 size={16} />
                </button>
                <button
                  onClick={() => setColumnCount(3)}
                  style={{
                    background: columnCount === 3 ? '#000000' : 'transparent',
                    color: columnCount === 3 ? '#FFFFFF' : '#888888',
                    border: 'none',
                    padding: '4px 6px',
                    cursor: 'pointer',
                  }}
                  title="3 Columns"
                >
                  <Grid3X3 size={16} />
                </button>
                <button
                  onClick={() => setColumnCount(4)}
                  style={{
                    background: columnCount === 4 ? '#000000' : 'transparent',
                    color: columnCount === 4 ? '#FFFFFF' : '#888888',
                    border: 'none',
                    padding: '4px 6px',
                    cursor: 'pointer',
                  }}
                  title="4 Columns"
                >
                  <LayoutGrid size={16} />
                </button>
              </div>

              {/* Sort Dropdown */}
              <select
                value={sortBy}
                onChange={(e) => updateParam('sortBy', e.target.value)}
                style={{
                  border: '1px solid #E5E5E5',
                  padding: '8px 14px',
                  fontSize: '0.78rem',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  background: '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Customer Rated</option>
                <option value="popularity">Most Popular</option>
              </select>
            </div>
          </div>

          {/* Active Filter Badges */}
          {(selectedBrand || selectedSize || selectedColor || minPrice || maxPrice) && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#777777' }}>
                Active:
              </span>
              {selectedBrand && (
                <span className="aura-filter-chip">
                  Brand: {selectedBrand}
                  <button onClick={() => updateParam('brand', '')}>×</button>
                </span>
              )}
              {selectedSize && (
                <span className="aura-filter-chip">
                  Size: {selectedSize}
                  <button onClick={() => updateParam('size', '')}>×</button>
                </span>
              )}
              {selectedColor && (
                <span className="aura-filter-chip">
                  Color: {selectedColor}
                  <button onClick={() => updateParam('color', '')}>×</button>
                </span>
              )}
              {(minPrice || maxPrice) && (
                <span className="aura-filter-chip">
                  ₹{minPrice || 0} - ₹{maxPrice || 35000}
                  <button
                    onClick={() => {
                      updateParam('minPrice', '');
                      updateParam('maxPrice', '');
                    }}
                  >
                    ×
                  </button>
                </span>
              )}
              <button
                onClick={clearAllFilters}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '0.75rem',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  color: '#000000',
                  marginLeft: '0.5rem',
                }}
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Catalog Body with Collapsible Sidebar */}
        <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '0 2rem', display: 'flex', gap: '2rem' }}>
          {/* Sidebar Filters */}
          {isFilterOpen && (
            <aside
              style={{
                width: '260px',
                flexShrink: 0,
                borderRight: '1px solid #EEEEEE',
                paddingRight: '1.5rem',
              }}
            >
              {/* Brand Filter */}
              <div style={{ marginBottom: '1.75rem' }}>
                <h4 style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', margin: '0 0 0.85rem' }}>
                  Brand
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: '180px', overflowY: 'auto' }}>
                  {['VASTRA Studio', 'VASTRA Atelier', 'VASTRA Black Label', 'VASTRA Denim Co.', 'VASTRA Heritage', 'VASTRA Street', 'VASTRA Footwear', 'VASTRA Jewellery', 'VASTRA Modern'].map((b) => (
                    <label key={b} style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="brandFilter"
                        checked={selectedBrand === b}
                        onChange={() => updateParam('brand', selectedBrand === b ? '' : b)}
                      />
                      {b}
                    </label>
                  ))}
                </div>
              </div>

              {/* Size Filter */}
              <div style={{ marginBottom: '1.75rem' }}>
                <h4 style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', margin: '0 0 0.85rem' }}>
                  Size
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {['XS', 'S', 'M', 'L', 'XL', '26', '28', '30', '32', 'UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8', 'Free Size'].map((s) => {
                    const isSizeSel = selectedSize === s;
                    return (
                      <button
                        key={s}
                        onClick={() => updateParam('size', isSizeSel ? '' : s)}
                        style={{
                          border: isSizeSel ? '1px solid #000000' : '1px solid #E5E5E5',
                          backgroundColor: isSizeSel ? '#000000' : '#FFFFFF',
                          color: isSizeSel ? '#FFFFFF' : '#333333',
                          fontSize: '0.72rem',
                          padding: '4px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Filter */}
              <div style={{ marginBottom: '1.75rem' }}>
                <h4 style={{ fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', margin: '0 0 0.85rem' }}>
                  Price Tier
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.8rem' }}>
                  {[
                    { label: 'Under ₹2,499', min: '', max: '2499' },
                    { label: '₹2,500 - ₹5,999', min: '2500', max: '5999' },
                    { label: '₹6,000 - ₹11,999', min: '6000', max: '11999' },
                    { label: '₹12,000 and Above', min: '12000', max: '' },
                  ].map((p, idx) => (
                    <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="priceTier"
                        checked={minPrice === p.min && maxPrice === p.max}
                        onChange={() => {
                          updateParam('minPrice', p.min);
                          updateParam('maxPrice', p.max);
                        }}
                      />
                      {p.label}
                    </label>
                  ))}
                </div>
              </div>
            </aside>
          )}

          {/* Product Grid Area */}
          <div style={{ flex: 1 }}>
            {loading ? (
              <ProductGridSkeleton count={12} columns={columnCount} />
            ) : error ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
                <p style={{ color: '#DC2626', marginBottom: '1rem' }}>{error}</p>
                <button onClick={fetchCatalog} className="aura-btn-outline">
                  Retry Loading
                </button>
              </div>
            ) : products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '6rem 1rem' }}>
                <h3 style={{ fontFamily: 'serif', fontSize: '1.5rem', fontWeight: 400, marginBottom: '0.5rem' }}>
                  NO GARMENTS FOUND
                </h3>
                <p style={{ color: '#707070', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                  There are currently no items matching your active filter selections.
                </p>
                <button onClick={clearAllFilters} className="aura-btn-primary">
                  CLEAR ALL FILTERS
                </button>
              </div>
            ) : (
              <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
                  gap: '2.5rem 1.5rem',
                }}
              >
                {products.map((product, idx) => (
                  <ScrollReveal key={product.id} animation="fade-up" staggerIndex={idx % columnCount}>
                    <ProductCard product={product} />
                  </ScrollReveal>
                ))}
              </div>
              {pageData.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '3.5rem' }}>
                  <button
                    disabled={currentPage <= 0}
                    onClick={() => updateParam('page', String(currentPage - 1))}
                    className="aura-btn aura-btn-secondary"
                    style={{ opacity: currentPage <= 0 ? 0.4 : 1, padding: '0.6rem 1.25rem', fontSize: '0.75rem' }}
                  >
                    PREVIOUS
                  </button>
                  <span style={{ fontSize: '0.78rem', letterSpacing: '0.08em', color: '#555' }}>
                    PAGE {currentPage + 1} OF {pageData.totalPages}
                  </span>
                  <button
                    disabled={currentPage + 1 >= pageData.totalPages}
                    onClick={() => updateParam('page', String(currentPage + 1))}
                    className="aura-btn aura-btn-secondary"
                    style={{ opacity: currentPage + 1 >= pageData.totalPages ? 0.4 : 1, padding: '0.6rem 1.25rem', fontSize: '0.75rem' }}
                  >
                    NEXT
                  </button>
                </div>
              )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
    </PageTransition>
  );
}
