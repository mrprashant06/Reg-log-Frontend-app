import React, { useState, useRef } from 'react';
import {
  MapPin,
  Navigation,
  AlertCircle,
  CheckCircle2,
  Home,
  Briefcase,
  Bookmark,
  Loader2,
  LocateFixed,
} from 'lucide-react';
import { IndianMobileInput, PincodeLocationFields } from './AddressLocationInputs';
import LocationMapPicker from './LocationMapPicker';
import { sanitizePincode6 } from '../../utils/addressHelpers';

const fieldLabelStyle = {
  fontSize: '0.68rem',
  letterSpacing: '0.08em',
  color: '#6B7280',
  display: 'block',
  marginBottom: '5px',
  textTransform: 'uppercase',
  fontWeight: 600,
};

const textInputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.75rem',
  minHeight: '44px',
  fontSize: '0.84rem',
  border: '1px solid #D1D5DB',
  outline: 'none',
  backgroundColor: '#FFFFFF',
  color: '#111111',
  borderRadius: '2px',
};

const ADDRESS_TYPE_OPTIONS = [
  { value: 'HOME', label: 'Home', hint: 'All day delivery', Icon: Home },
  { value: 'WORK', label: 'Work', hint: '10 AM – 6 PM', Icon: Briefcase },
  { value: 'OTHER', label: 'Other', hint: 'Friends / Family', Icon: Bookmark },
];

export default function AddressFormSection({
  form,
  onUpdateFields,
  onSubmit,
  onCancel,
  submitting = false,
  errorMsg = '',
  submitLabel = 'SAVE ADDRESS',
  cancelLabel = 'CANCEL',
  authToken,
  idPrefix = 'vastra-addr',
}) {
  const [mapOpen, setMapOpen] = useState(false);
  const [pendingLocation, setPendingLocation] = useState(null);
  const [locationNotice, setLocationNotice] = useState('');
  const lastAppliedFromMapRef = useRef(null);

  const normalizeAddressType = (rawType) => {
    const upper = String(rawType || 'HOME').trim().toUpperCase();
    if (upper === 'OFFICE' || upper === 'WORK / OFFICE') return 'WORK';
    if (upper === 'HOME' || upper === 'WORK' || upper === 'OTHER') return upper;
    return 'HOME';
  };

  const selectedType = normalizeAddressType(form.addressType);

  const buildMapPatch = (payload, onlyFillEmpty = false) => {
    const patch = {
      latitude: payload.latitude,
      longitude: payload.longitude,
    };

    const incomingHouse = payload.houseNumber ? String(payload.houseNumber).trim() : '';
    const incomingBuilding = payload.buildingName ? String(payload.buildingName).trim() : '';
    const streetParts = [payload.streetAddress, payload.area]
      .map((s) => (s ? String(s).trim() : ''))
      .filter(Boolean);
    const uniqueStreetParts = streetParts.filter(
      (part, index) => streetParts.findIndex((other) => other.toLowerCase() === part.toLowerCase()) === index
    );
    const incomingStreet = uniqueStreetParts.join(', ');
    const incomingLandmark = payload.landmark ? String(payload.landmark).trim() : '';
    const incomingPin = payload.postalCode ? sanitizePincode6(payload.postalCode) : '';
    const incomingCity = payload.city ? String(payload.city).trim() : '';
    const incomingState = payload.state ? String(payload.state).trim() : '';
    const incomingCountry = payload.country ? String(payload.country).trim() : '';

    const assignIfAvailable = (field, nextVal) => {
      if (!nextVal) return;
      if (onlyFillEmpty && String(form[field] || '').trim()) return;
      patch[field] = nextVal;
    };

    assignIfAvailable('apartmentSuite', incomingHouse);
    assignIfAvailable('buildingName', incomingBuilding);
    assignIfAvailable('streetAddress', incomingStreet);
    assignIfAvailable('landmark', incomingLandmark);
    if (incomingPin.length === 6) {
      assignIfAvailable('postalCode', incomingPin);
    }
    assignIfAvailable('city', incomingCity);
    assignIfAvailable('state', incomingState);
    assignIfAvailable('country', incomingCountry);

    return patch;
  };

  const hasManualConflict = (candidatePatch) => {
    const textKeys = [
      'apartmentSuite',
      'buildingName',
      'streetAddress',
      'landmark',
      'postalCode',
      'city',
      'state',
    ];
    return textKeys.some((key) => {
      const currentVal = String(form[key] || '').trim();
      const nextVal = String(candidatePatch[key] || '').trim();
      if (!currentVal || !nextVal) return false;
      if (currentVal.toLowerCase() === nextVal.toLowerCase()) return false;
      // If current value came directly from our last map pick, replacing with a refined map drag is expected
      if (
        lastAppliedFromMapRef.current &&
        String(lastAppliedFromMapRef.current[key] || '').trim().toLowerCase() === currentVal.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  };

  const applyMapPatch = (patch, message) => {
    lastAppliedFromMapRef.current = patch;
    onUpdateFields(patch);
    setPendingLocation(null);
    setLocationNotice(message);
  };

  const handleMapConfirm = (payload) => {
    setMapOpen(false);
    const candidatePatch = buildMapPatch(payload, false);

    if (hasManualConflict(candidatePatch)) {
      setPendingLocation({ payload, candidatePatch });
      setLocationNotice('');
      return;
    }

    const missingHouseNote = !candidatePatch.apartmentSuite
      ? ' Location pinned — please enter your House / Flat number.'
      : ' Location pinned from map. Review fields below before saving.';
    applyMapPatch(candidatePatch, missingHouseNote.trim());
  };

  const handleConfirmOverwrite = () => {
    if (!pendingLocation) return;
    applyMapPatch(
      pendingLocation.candidatePatch,
      'Map location applied. Verify your House / Flat number and save.'
    );
  };

  const handleKeepManualAndAttachPin = () => {
    if (!pendingLocation) return;
    const fillMissingOnly = buildMapPatch(pendingLocation.payload, true);
    applyMapPatch(
      fillMissingOnly,
      'GPS coordinates attached while keeping your manually typed address fields.'
    );
  };

  const hasSavedPin =
    form.latitude !== null &&
    form.latitude !== undefined &&
    form.latitude !== '' &&
    form.longitude !== null &&
    form.longitude !== undefined &&
    form.longitude !== '' &&
    !Number.isNaN(Number(form.latitude)) &&
    !Number.isNaN(Number(form.longitude));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Prominent "Use My Current Location" bar */}
      <div
        style={{
          padding: '0.9rem 1rem',
          border: '1px dashed #111111',
          backgroundColor: '#FAF9F6',
          borderRadius: '3px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: '1 1 210px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              backgroundColor: '#111111',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <LocateFixed size={18} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#111111', letterSpacing: '0.03em' }}>
              Faster Delivery Setup via GPS &amp; Map
            </div>
            <div style={{ fontSize: '0.72rem', color: '#6B7280', lineHeight: 1.35 }}>
              {hasSavedPin
                ? `Pinned at ${Number(form.latitude).toFixed(4)}, ${Number(form.longitude).toFixed(4)}`
                : 'Detect your live location or drop a pin on OpenStreetMap'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMapOpen(true)}
          className="vastra-touch-btn"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            minHeight: '44px',
            padding: '0.6rem 1.05rem',
            backgroundColor: '#111111',
            color: '#FFFFFF',
            border: '1px solid #111111',
            fontSize: '0.76rem',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            borderRadius: '2px',
            flexShrink: 0,
          }}
        >
          <Navigation size={15} />
          <span>{hasSavedPin ? 'Adjust Location Pin' : 'Use My Current Location'}</span>
        </button>
      </div>

      {/* Confirmation prompt before overwriting manually entered address fields */}
      {pendingLocation && (
        <div
          role="region"
          aria-label="Confirm replacing address fields"
          style={{
            padding: '0.9rem 1rem',
            backgroundColor: '#FFFBEB',
            border: '1px solid #F59E0B',
            borderRadius: '3px',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#92400E', fontWeight: 600, lineHeight: 1.4 }}>
            You already entered address details manually. Replace matching fields with details detected from the map pin?
          </div>
          {pendingLocation.payload.displayName && (
            <div style={{ fontSize: '0.72rem', color: '#78350F', lineHeight: 1.4 }}>
              <strong>Detected:</strong> {pendingLocation.payload.displayName}
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={handleConfirmOverwrite}
              style={{
                minHeight: '40px',
                padding: '0.45rem 0.9rem',
                backgroundColor: '#111111',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                borderRadius: '2px',
              }}
            >
              Replace With Map Address
            </button>
            <button
              type="button"
              onClick={handleKeepManualAndAttachPin}
              style={{
                minHeight: '40px',
                padding: '0.45rem 0.9rem',
                backgroundColor: '#FFFFFF',
                color: '#111111',
                border: '1px solid #D1D5DB',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                borderRadius: '2px',
              }}
            >
              Keep My Text &amp; Attach GPS Only
            </button>
            <button
              type="button"
              onClick={() => setPendingLocation(null)}
              style={{
                minHeight: '40px',
                padding: '0.45rem 0.75rem',
                backgroundColor: 'transparent',
                color: '#78350F',
                border: 'none',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Location feedback banner */}
      {locationNotice && !pendingLocation && (
        <div
          style={{
            padding: '0.65rem 0.9rem',
            backgroundColor: '#ECFDF5',
            border: '1px solid #A7F3D0',
            color: '#065F46',
            fontSize: '0.76rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            borderRadius: '2px',
          }}
        >
          <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
          <span>{locationNotice}</span>
        </div>
      )}

      <form noValidate onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Row 1: Full Name + Mobile Number */}
        <div className="vastra-form-grid-2">
          <div>
            <label htmlFor={`${idPrefix}-fullname`} style={fieldLabelStyle}>
              Full Name *
            </label>
            <input
              id={`${idPrefix}-fullname`}
              type="text"
              required
              placeholder="e.g. Prashant Choudhary"
              value={form.fullName || ''}
              onChange={(e) => onUpdateFields({ fullName: e.target.value })}
              style={textInputStyle}
            />
          </div>

          <IndianMobileInput
            id={`${idPrefix}-mobile`}
            value={form.mobileNumber || ''}
            onChange={(val) => onUpdateFields({ mobileNumber: val })}
            showLabel={true}
          />
        </div>

        {/* Row 2: House/Flat No + Building Name */}
        <div className="vastra-form-grid-2">
          <div>
            <label htmlFor={`${idPrefix}-flat`} style={fieldLabelStyle}>
              House / Flat / Door No. *
            </label>
            <input
              id={`${idPrefix}-flat`}
              type="text"
              required
              placeholder="e.g. Flat 402 / House No. 14"
              value={form.apartmentSuite || ''}
              onChange={(e) => onUpdateFields({ apartmentSuite: e.target.value })}
              style={textInputStyle}
            />
          </div>

          <div>
            <label htmlFor={`${idPrefix}-building`} style={fieldLabelStyle}>
              Building / Apartment / Company (Optional)
            </label>
            <input
              id={`${idPrefix}-building`}
              type="text"
              placeholder="e.g. Highline Residences"
              value={form.buildingName || ''}
              onChange={(e) => onUpdateFields({ buildingName: e.target.value })}
              style={textInputStyle}
            />
          </div>
        </div>

        {/* Row 3: Street / Area */}
        <div>
          <label htmlFor={`${idPrefix}-street`} style={fieldLabelStyle}>
            Street / Area / Locality *
          </label>
          <input
            id={`${idPrefix}-street`}
            type="text"
            required
            placeholder="e.g. MG Road, Indiranagar"
            value={form.streetAddress || ''}
            onChange={(e) => onUpdateFields({ streetAddress: e.target.value })}
            style={textInputStyle}
          />
        </div>

        {/* Row 4: Landmark */}
        <div>
          <label htmlFor={`${idPrefix}-landmark`} style={fieldLabelStyle}>
            Landmark (Optional)
          </label>
          <input
            id={`${idPrefix}-landmark`}
            type="text"
            placeholder="e.g. Near Indiranagar Metro Station"
            value={form.landmark || ''}
            onChange={(e) => onUpdateFields({ landmark: e.target.value })}
            style={textInputStyle}
          />
        </div>

        {/* Row 5: PIN Code + City + State */}
        <PincodeLocationFields
          postalCode={form.postalCode || ''}
          city={form.city || ''}
          state={form.state || ''}
          authToken={authToken}
          showLabels={true}
          idPrefix={idPrefix}
          onChangeFields={(fields) => onUpdateFields(fields)}
        />

        {/* Row 6: Country */}
        <div>
          <label htmlFor={`${idPrefix}-country`} style={fieldLabelStyle}>
            Country *
          </label>
          <input
            id={`${idPrefix}-country`}
            type="text"
            required
            placeholder="India"
            value={form.country ?? 'India'}
            onChange={(e) => onUpdateFields({ country: e.target.value })}
            style={textInputStyle}
          />
        </div>

        {/* Row 7: Address Type selector pills (Home / Work / Other) */}
        <div>
          <span style={fieldLabelStyle}>Address Type</span>
          <div
            role="radiogroup"
            aria-label="Address Type"
            className="vastra-addr-type-group"
          >
            {ADDRESS_TYPE_OPTIONS.map((opt) => {
              const Icon = opt.Icon;
              const isSelected = selectedType === opt.value;
              return (
                <label
                  key={opt.value}
                  htmlFor={`${idPrefix}-type-${opt.value}`}
                  className={`vastra-addr-type-pill ${isSelected ? 'selected' : ''}`}
                >
                  <input
                    id={`${idPrefix}-type-${opt.value}`}
                    type="radio"
                    name={`${idPrefix}-addressType`}
                    value={opt.value}
                    checked={isSelected}
                    onChange={() => onUpdateFields({ addressType: opt.value })}
                    style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px' }}
                  />
                  <Icon size={16} />
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, lineHeight: 1.2 }}>
                      {opt.label}
                    </div>
                    <div style={{ fontSize: '0.67rem', opacity: isSelected ? 0.85 : 0.7 }}>
                      {opt.hint}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Row 8: Set as Default Address */}
        <label
          htmlFor={`${idPrefix}-default`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            minHeight: '44px',
            fontSize: '0.8rem',
            cursor: 'pointer',
            color: '#111111',
            userSelect: 'none',
          }}
        >
          <input
            id={`${idPrefix}-default`}
            type="checkbox"
            checked={Boolean(form.isDefault)}
            onChange={(e) => onUpdateFields({ isDefault: e.target.checked })}
            style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#111111' }}
          />
          <span>Set as my default delivery address</span>
        </label>

        {/* Saved Coordinates Pill */}
        {hasSavedPin && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.72rem', color: '#4B5563' }}>
            <MapPin size={13} color="#059669" />
            <span>
              GPS coordinates attached ({Number(form.latitude).toFixed(5)}, {Number(form.longitude).toFixed(5)})
            </span>
          </div>
        )}

        {/* Inline Error Message directly above submit button */}
        {errorMsg && (
          <div
            role="alert"
            style={{
              padding: '0.75rem 0.9rem',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#DC2626',
              fontSize: '0.78rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              borderRadius: '2px',
            }}
          >
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form Submit & Cancel Buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.25rem' }}>
          <button
            type="submit"
            disabled={submitting}
            className="aura-btn aura-btn-primary vastra-touch-btn"
            style={{
              flex: '1 1 200px',
              minHeight: '48px',
              padding: '0.75rem 1.5rem',
              fontSize: '0.78rem',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            {submitting && <Loader2 size={15} className="vastra-spin" />}
            <span>{submitting ? 'SAVING...' : submitLabel}</span>
          </button>

          {onCancel && (
            <button
              type="button"
              disabled={submitting}
              onClick={onCancel}
              className="aura-btn aura-btn-secondary vastra-touch-btn"
              style={{
                flex: '0 1 130px',
                minHeight: '48px',
                padding: '0.75rem 1.25rem',
                fontSize: '0.78rem',
              }}
            >
              {cancelLabel}
            </button>
          )}
        </div>
      </form>

      {/* Interactive Map Picker Modal / Mobile Bottom-Sheet */}
      <LocationMapPicker
        isOpen={mapOpen}
        initialLatitude={hasSavedPin ? Number(form.latitude) : null}
        initialLongitude={hasSavedPin ? Number(form.longitude) : null}
        authToken={authToken}
        onConfirm={handleMapConfirm}
        onClose={() => setMapOpen(false)}
      />
    </div>
  );
}
