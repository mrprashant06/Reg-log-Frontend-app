import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  LocateFixed,
  Search,
  ZoomIn,
  ZoomOut,
  X,
  Check,
  AlertCircle,
  Loader2,
  WifiOff,
} from 'lucide-react';
import { reverseGeocodeLocation, searchMapLocations } from '../../services/api';

const DEFAULT_COORDS = { lat: 12.9716, lon: 77.5946 };

function createMarkerIcon() {
  return L.divIcon({
    className: 'vastra-leaflet-pin',
    html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#111111;border:3px solid #FFFFFF;box-shadow:0 4px 12px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;"><div style="width:9px;height:9px;border-radius:50%;background:#FFFFFF;transform:rotate(45deg);"></div></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });
}

function getFriendlyGeolocationError(err) {
  if (!navigator.onLine) {
    return 'No internet connection detected. Check your network or enter your delivery address manually.';
  }
  switch (err?.code) {
    case 1:
      return 'Location permission was denied. Please enable location access in browser settings, search for your area above, or close to enter your address manually.';
    case 2:
      return 'GPS / device location is currently unavailable or disabled. Search for your street/city above or drag the marker manually.';
    case 3:
      return 'Location request timed out. Tap "Current Location" to retry, search above, or drag the marker manually.';
    default:
      return err?.message || 'Unable to detect your current location automatically. You can search, drag the pin, or enter your address manually.';
  }
}

export default function LocationMapPicker({
  isOpen,
  initialLatitude,
  initialLongitude,
  authToken,
  onConfirm,
  onClose,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const [coords, setCoords] = useState(() => ({
    lat: typeof initialLatitude === 'number' && Number.isFinite(initialLatitude) ? initialLatitude : DEFAULT_COORDS.lat,
    lon: typeof initialLongitude === 'number' && Number.isFinite(initialLongitude) ? initialLongitude : DEFAULT_COORDS.lon,
  }));
  const [addressPreview, setAddressPreview] = useState(null);
  const [loadingGeo, setLoadingGeo] = useState(false);
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [tileOfflineWarning, setTileOfflineWarning] = useState(false);

  const performReverseLookup = useCallback(async (lat, lon) => {
    setLoadingLookup(true);
    try {
      const resolved = await reverseGeocodeLocation(lat, lon, authToken);
      setAddressPreview(resolved);
      setErrorMsg('');
    } catch (err) {
      setAddressPreview((prev) => ({
        ...(prev || {}),
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lon.toFixed(6)),
        displayName: '',
      }));
      setErrorMsg(err.message || 'Reverse geocoding failed. Coordinates are captured, or you can enter address fields manually.');
    } finally {
      setLoadingLookup(false);
    }
  }, [authToken]);

  const moveMarkerTo = useCallback((lat, lon, zoomLevel = 16, runLookup = true) => {
    const cleanLat = Number(lat);
    const cleanLon = Number(lon);
    setCoords({ lat: cleanLat, lon: cleanLon });
    if (markerRef.current) {
      markerRef.current.setLatLng([cleanLat, cleanLon]);
    }
    if (mapRef.current) {
      mapRef.current.setView([cleanLat, cleanLon], zoomLevel, { animate: true });
    }
    if (runLookup) {
      performReverseLookup(cleanLat, cleanLon);
    }
  }, [performReverseLookup]);

  const requestCurrentGpsLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by this browser/device. Search your street or drag the map marker manually.');
      return;
    }
    if (!navigator.onLine) {
      setErrorMsg('Internet connection appears offline. Connect to load map data or close to enter your address manually.');
      return;
    }

    setLoadingGeo(true);
    setErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLoadingGeo(false);
        const { latitude, longitude } = pos.coords;
        moveMarkerTo(latitude, longitude, 17, true);
      },
      (geoErr) => {
        setLoadingGeo(false);
        setErrorMsg(getFriendlyGeolocationError(geoErr));
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 30000,
      }
    );
  }, [moveMarkerTo]);

  // Lock body scroll and initialize Leaflet instance safely when open
  useEffect(() => {
    if (!isOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const startLat = typeof initialLatitude === 'number' && Number.isFinite(initialLatitude)
      ? initialLatitude
      : DEFAULT_COORDS.lat;
    const startLon = typeof initialLongitude === 'number' && Number.isFinite(initialLongitude)
      ? initialLongitude
      : DEFAULT_COORDS.lon;

    setCoords({ lat: startLat, lon: startLon });
    setAddressPreview(null);
    setSearchResults([]);
    setTileOfflineWarning(false);

    if (!mapContainerRef.current) {
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLon],
      zoom: 15,
      zoomControl: false,
    });
    mapRef.current = map;

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });
    tileLayer.on('tileerror', () => {
      setTileOfflineWarning(true);
    });
    tileLayer.addTo(map);

    const marker = L.marker([startLat, startLon], {
      draggable: true,
      icon: createMarkerIcon(),
    }).addTo(map);
    markerRef.current = marker;

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setCoords({ lat: pos.lat, lon: pos.lng });
      performReverseLookup(pos.lat, pos.lng);
    });

    map.on('click', (ev) => {
      const { lat, lng } = ev.latlng;
      moveMarkerTo(lat, lng, map.getZoom(), true);
    });

    // Ensure proper Leaflet viewport sizing once sheet finishes animating
    const resizeTimer = setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {}
    }, 180);

    // If no saved coordinates were provided, automatically request GPS
    if (typeof initialLatitude === 'number' && typeof initialLongitude === 'number') {
      performReverseLookup(startLat, startLon);
    } else {
      requestCurrentGpsLocation();
    }

    return () => {
      clearTimeout(resizeTimer);
      document.body.style.overflow = prevOverflow;
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [isOpen, initialLatitude, initialLongitude, moveMarkerTo, performReverseLookup, requestCurrentGpsLocation]);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) {
      setErrorMsg('Enter at least 2 characters to search a location or PIN code.');
      return;
    }
    if (!navigator.onLine) {
      setErrorMsg('Internet connection is unavailable for location search. Please enter your address manually.');
      return;
    }

    try {
      setSearching(true);
      setErrorMsg('');
      const matches = await searchMapLocations(q, authToken);
      setSearchResults(matches);
      if (matches.length === 0) {
        setErrorMsg('No matching places found for "' + q + '". Try adding city or PIN code.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to search map locations right now.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSearchResult = (item) => {
    setSearchResults([]);
    setSearchQuery(item.displayName || '');
    setAddressPreview(item);
    moveMarkerTo(item.latitude, item.longitude, 17, false);
  };

  const handleConfirm = () => {
    const payload = {
      latitude: Number(coords.lat.toFixed(6)),
      longitude: Number(coords.lon.toFixed(6)),
      houseNumber: addressPreview?.houseNumber || '',
      buildingName: addressPreview?.buildingName || '',
      streetAddress: addressPreview?.streetAddress || '',
      area: addressPreview?.area || '',
      landmark: addressPreview?.landmark || '',
      city: addressPreview?.city || '',
      state: addressPreview?.state || '',
      postalCode: addressPreview?.postalCode || '',
      country: addressPreview?.country || 'India',
      displayName: addressPreview?.displayName || '',
    };
    onConfirm(payload);
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      className="vastra-map-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Select Delivery Location on Map"
    >
      <div className="vastra-map-sheet">
        {/* Top Bar */}
        <div className="vastra-map-header">
          <div className="vastra-map-title-group">
            <MapPin size={18} />
            <div>
              <h3 className="vastra-map-title">Select Delivery Location</h3>
              <p className="vastra-map-subtitle">Drag the pin or search your street, landmark, or PIN code</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="vastra-map-close-btn"
            aria-label="Close Map"
          >
            <X size={20} />
          </button>
        </div>

        {/* Location Search Bar */}
        <form onSubmit={handleSearchSubmit} className="vastra-map-search-form">
          <div className="vastra-map-search-input-wrap">
            <Search size={15} className="vastra-map-search-icon" />
            <input
              type="text"
              placeholder="Search street, apartment, area, city or PIN code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="vastra-map-search-input"
              aria-label="Search location"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="vastra-map-search-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            {searching ? <Loader2 size={15} className="vastra-spin" /> : <Search size={15} />}
            <span>Search</span>
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="vastra-map-search-results">
            {searchResults.map((item, idx) => (
              <button
                key={`${item.latitude}-${item.longitude}-${idx}`}
                type="button"
                onClick={() => handleSelectSearchResult(item)}
                className="vastra-map-search-item"
              >
                <MapPin size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{item.displayName || `${item.city}, ${item.state}`}</span>
              </button>
            ))}
          </div>
        )}

        {/* Status / Warning Banners */}
        {(errorMsg || tileOfflineWarning) && (
          <div className="vastra-map-alert">
            {tileOfflineWarning ? <WifiOff size={15} style={{ flexShrink: 0 }} /> : <AlertCircle size={15} style={{ flexShrink: 0 }} />}
            <span>
              {errorMsg || 'Map tiles could not load completely. You can still confirm your pin or close to type your address manually.'}
            </span>
          </div>
        )}

        {/* Interactive Map Canvas */}
        <div className="vastra-map-canvas-wrap">
          <div ref={mapContainerRef} className="vastra-map-canvas" />

          {/* Floating Controls */}
          <div className="vastra-map-controls">
            <button
              type="button"
              onClick={requestCurrentGpsLocation}
              disabled={loadingGeo}
              className="vastra-map-ctrl-btn vastra-map-gps-btn"
              title="Use Current GPS Location"
              aria-label="Use Current GPS Location"
            >
              {loadingGeo ? <Loader2 size={17} className="vastra-spin" /> : <LocateFixed size={17} />}
              <span>Current Location</span>
            </button>

            <div className="vastra-map-zoom-stack">
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                className="vastra-map-ctrl-btn"
                title="Zoom In"
                aria-label="Zoom In"
              >
                <ZoomIn size={18} />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut()}
                className="vastra-map-ctrl-btn"
                title="Zoom Out"
                aria-label="Zoom Out"
              >
                <ZoomOut size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Selected Address Preview & Confirm / Cancel Footer */}
        <div className="vastra-map-footer">
          <div className="vastra-map-preview">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.7 }}>
                {loadingLookup ? 'Fetching address details...' : 'Selected Pin Preview (Drag marker or tap map to adjust)'}
              </span>
              <span style={{ fontSize: '0.68rem', fontFamily: 'monospace', opacity: 0.65 }}>
                {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}
              </span>
            </div>

            {loadingLookup ? (
              <div style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Loader2 size={15} className="vastra-spin" />
                <span>Resolving street, area, city, state & PIN code...</span>
              </div>
            ) : addressPreview?.displayName ? (
              <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.45 }}>
                {addressPreview.displayName}
              </p>
            ) : (
              <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.8 }}>
                Pin selected at {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}. Confirm to attach coordinates and edit any missing fields manually.
              </p>
            )}
          </div>

          <div className="vastra-map-actions">
            <button
              type="button"
              onClick={onClose}
              className="vastra-map-cancel-btn"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={loadingLookup}
              className="vastra-map-confirm-btn"
            >
              <Check size={16} />
              CONFIRM LOCATION
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
