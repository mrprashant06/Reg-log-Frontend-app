import React from 'react';
import { Link } from 'react-router-dom';
import LazyImage from './common/LazyImage';

const MEGA_MENUS = {
  WOMAN: {
    columns: [
      {
        title: 'Ready To Wear',
        links: [
          { label: 'Dresses', to: '/women?categorySlug=women-dresses' },
          { label: 'Tops', to: '/women?categorySlug=women-tops' },
          { label: 'T-Shirts', to: '/women?categorySlug=women-t-shirts' },
          { label: 'Shirts & Blouses', to: '/women?categorySlug=women-shirts' },
        ]
      },
      {
        title: 'Bottoms & Co-ords',
        links: [
          { label: 'Jeans & Denim', to: '/women?categorySlug=women-jeans' },
          { label: 'Trousers & Palazzos', to: '/women?categorySlug=women-trousers' },
          { label: 'Skirts', to: '/women?categorySlug=women-skirts' },
          { label: 'Co-ord Sets', to: '/women?categorySlug=women-co-ord-sets' },
          { label: 'Jumpsuits', to: '/women?categorySlug=women-jumpsuits' },
        ]
      },
      {
        title: 'Indian & Festive',
        links: [
          { label: 'Kurtis & Tunics', to: '/women?categorySlug=women-kurtis' },
          { label: 'Ethnic Sets & Lehengas', to: '/women?categorySlug=women-ethnic-wear' },
          { label: 'Handcrafted Sarees', to: '/women?categorySlug=women-sarees' },
        ]
      },
      {
        title: 'Outerwear & Knit',
        links: [
          { label: 'Jackets & Trench Coats', to: '/women?categorySlug=women-jackets' },
          { label: 'Sweaters & Cardigans', to: '/women?categorySlug=women-sweaters' },
          { label: 'Hoodies & Fleece', to: '/women?categorySlug=women-hoodies' },
        ]
      },
      {
        title: 'Shoes & Bags',
        links: [
          { label: 'Sculptural Heels', to: '/women?categorySlug=women-heels' },
          { label: 'Court Sneakers', to: '/women?categorySlug=women-sneakers' },
          { label: 'Ballerina Flats & Mules', to: '/women?categorySlug=women-flats' },
          { label: 'Leather Handbags', to: '/women?categorySlug=women-handbags' },
          { label: 'Jewellery & Accessories', to: '/women?categorySlug=women-jewellery-accessories' },
        ]
      }
    ],
    spotlight: {
      image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop',
      title: 'FEMME COLLECTION 2026',
      subtitle: 'EXPLORE ALL 20 CATEGORIES',
      link: '/women'
    }
  },
  MAN: {
    columns: [
      {
        title: 'Tops & Knits',
        links: [
          { label: 'T-Shirts', to: '/men?categorySlug=men-t-shirts' },
          { label: 'Shirts & Overshirts', to: '/men?categorySlug=men-shirts' },
          { label: 'Polo T-Shirts', to: '/men?categorySlug=men-polo-t-shirts' },
          { label: 'Hoodies & Sweatshirts', to: '/men?categorySlug=men-hoodies-sweatshirts' },
        ]
      },
      {
        title: 'Trousers & Denim',
        links: [
          { label: 'Selvedge Jeans', to: '/men?categorySlug=men-jeans' },
          { label: 'Tailored Trousers', to: '/men?categorySlug=men-trousers' },
          { label: 'Cargo Pants', to: '/men?categorySlug=men-cargo-pants' },
          { label: 'Resort Shorts', to: '/men?categorySlug=men-shorts' },
        ]
      },
      {
        title: 'Tailoring & Outerwear',
        links: [
          { label: 'Italian Blazers', to: '/men?categorySlug=men-blazers' },
          { label: 'Two-Piece Suits', to: '/men?categorySlug=men-suits' },
          { label: 'Leather & Trench Jackets', to: '/men?categorySlug=men-jackets' },
          { label: 'Ethnic Kurtas & Bandhgalas', to: '/men?categorySlug=men-ethnic-wear' },
        ]
      },
      {
        title: 'Footwear Collection',
        links: [
          { label: 'Calfskin Sneakers', to: '/men?categorySlug=men-sneakers' },
          { label: 'Goodyear Formal Shoes', to: '/men?categorySlug=men-formal-shoes' },
          { label: 'Suede Casual Loafers', to: '/men?categorySlug=men-casual-shoes' },
          { label: 'Leather Slide Sandals', to: '/men?categorySlug=men-sandals' },
        ]
      },
      {
        title: 'Luxury Accessories',
        links: [
          { label: 'Automatic Watches', to: '/men?categorySlug=men-watches' },
          { label: 'Bridle Leather Belts', to: '/men?categorySlug=men-belts' },
          { label: 'RFID Slim Wallets', to: '/men?categorySlug=men-wallets' },
          { label: 'Leather Bags & Eyewear', to: '/men?categorySlug=men-bags-accessories' },
        ]
      }
    ],
    spotlight: {
      image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=800&auto=format&fit=crop',
      title: 'HOMME WARDROBE 2026',
      subtitle: 'EXPLORE ALL 20 CATEGORIES',
      link: '/men'
    }
  },
  'NEW COLLECTION': {
    columns: [
      {
        title: 'Fresh Arrivals',
        links: [
          { label: 'Woman: New This Week', to: '/products?gender=WOMEN&sort=newest' },
          { label: 'Man: New This Week', to: '/products?gender=MEN&sort=newest' },
          { label: 'Trending Silhouettes', to: '/products?sort=popularity' },
          { label: 'Runway Highlights', to: '/products' },
        ]
      },
      {
        title: 'Campaigns',
        links: [
          { label: 'Studio Autumn/Winter', to: '/products' },
          { label: 'Evening Capsule', to: '/products' },
          { label: 'Neutral Tones Edit', to: '/products' },
        ]
      },
      {
        title: 'Essentials',
        links: [
          { label: 'Classic Trench Coats', to: '/products' },
          { label: 'Sculpted Footwear', to: '/products?category=shoes' },
          { label: 'Statement Eyewear', to: '/products?category=accessories' },
        ]
      },
      {
        title: 'Lookbook',
        links: [
          { label: 'Campaign Film', to: '/products' },
          { label: 'Behind the Design', to: '/products' },
        ]
      }
    ],
    spotlight: {
      image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop',
      title: 'CAPSULE 2026',
      subtitle: 'EXPLORE CAMPAIGN',
      link: '/products?sort=newest'
    }
  },
  SALE: {
    columns: [
      {
        title: 'Discounts by Department',
        links: [
          { label: "Women's Sale — Up to 50%", to: '/products?gender=WOMEN' },
          { label: "Men's Sale — Up to 50%", to: '/products?gender=MEN' },
          { label: 'Footwear Reductions', to: '/products?category=shoes' },
          { label: 'Accessories Markdowns', to: '/products?category=accessories' },
        ]
      },
      {
        title: 'Special Selections',
        links: [
          { label: 'Under ₹2,999', to: '/products?maxPrice=2999' },
          { label: 'Under ₹4,999', to: '/products?maxPrice=4999' },
          { label: 'Last Pieces / Final Reductions', to: '/products' },
        ]
      },
      {
        title: 'Featured Reductions',
        links: [
          { label: 'Tailored Coats on Sale', to: '/products' },
          { label: 'Silk Dresses on Sale', to: '/products' },
          { label: 'Leather Jackets', to: '/products' },
        ]
      },
      {
        title: 'Policies',
        links: [
          { label: 'Sale Return Terms', to: '/profile' },
          { label: 'Express Delivery on Sale', to: '/cart' },
        ]
      }
    ],
    spotlight: {
      image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=800&auto=format&fit=crop',
      title: 'SEASON END SALE',
      subtitle: 'SHOP REDUCTIONS',
      link: '/products'
    }
  }
};

export default function MegaMenu({ activeTab, onClose }) {
  if (!activeTab || !MEGA_MENUS[activeTab]) return null;

  const data = MEGA_MENUS[activeTab];

  return (
    <div
      className="aura-megamenu-overlay"
      onMouseLeave={onClose}
    >
      <div className="aura-megamenu-grid">
        {data.columns.map((col, idx) => (
          <div key={idx} className="aura-megamenu-col">
            <h4>{col.title}</h4>
            <ul>
              {col.links.map((link, lIdx) => (
                <li key={lIdx}>
                  <Link to={link.to} onClick={onClose}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {data.spotlight && (
          <Link to={data.spotlight.link} className="aura-megamenu-spotlight" onClick={onClose}>
            <LazyImage
              src={data.spotlight.image}
              alt={data.spotlight.title}
              aspectRatio="3 / 4"
              eager={true}
            />
            <div className="aura-megamenu-spotlight-caption">
              <h5>{data.spotlight.title}</h5>
              <span>{data.spotlight.subtitle}</span>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
