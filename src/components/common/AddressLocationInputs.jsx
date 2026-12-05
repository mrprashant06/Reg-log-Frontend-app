import React, { useState, useRef, useEffect } from 'react';
import {
  extractTenDigitIndianMobile,
  sanitizePincode6,
  isValidIndianPincode6,
  resolvePincodeLocation,
} from '../../utils/addressHelpers';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

const labelTextStyle = {
  fontSize: '0.68rem',
  letterSpacing: '0.08em',
  color: '#707070',
  display: 'block',
  marginBottom: '4px',
  textTransform: 'uppercase',
};

/**
 * Compound +91 Indian mobile input that strictly limits entry to 10 numeric digits.
 */
export function IndianMobileInput({
  value,
  onChange,
  required = true,
  label = '10-digit Mobile Number (+91) *',
  showLabel = true,
  compact = false,
  id,
}) {
  const digits = extractTenDigitIndianMobile(value);
  const padY = compact ? '0.62rem' : '0.72rem';

  return (
    <div>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <label htmlFor={id} style={{ ...labelTextStyle, marginBottom: 0 }}>
            {label}
          </label>
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 600,
              color: digits.length === 10 ? '#059669' : '#9CA3AF',
              whiteSpace: 'nowrap',
            }}
          >
            {digits.length}/10
          </span>
        </div>
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          border: '1px solid #D1D5DB',
          backgroundColor: '#FFFFFF',
          overflow: 'hidden',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            padding: `${padY} 0.75rem`,
            backgroundColor: '#F3F4F6',
            borderRight: '1px solid #D1D5DB',
            fontSize: '0.8rem',
            fontWeight: 700,
            color: '#111111',
            userSelect: 'none',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          +91
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          required={required}
          placeholder="10-digit mobile number"
          value={digits}
          onChange={(e) => onChange(extractTenDigitIndianMobile(e.target.value))}
          style={{
            flex: 1,
            minWidth: 0,
            width: '100%',
            boxSizing: 'border-box',
            padding: `${padY} 0.75rem`,
            fontSize: '0.8rem',
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
            color: '#111111',
          }}
        />
      </div>
      {!showLabel && (
        <div
          style={{
            marginTop: '3px',
            fontSize: '0.68rem',
            fontWeight: 600,
            color: digits.length === 10 ? '#059669' : '#9CA3AF',
            textAlign: 'right',
          }}
        >
          +91 Indian mobile · {digits.length}/10 digits
        </div>
      )}
    </div>
  );
}

/**
 * Shared 6-digit Pincode + City + State field group that automatically resolves
 * Town/City and State when 6 digits are entered or on pressing Enter.
 */
export function PincodeLocationFields({
  postalCode,
  city,
  state,
  authToken,
  onChangeFields,
  showLabels = true,
  compact = false,
  idPrefix = 'addr',
}) {
  const [lookupStatus, setLookupStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [lookupNote, setLookupNote] = useState('');
  const requestSeqRef = useRef(0);
  const pincodeInputRef = useRef(null);
  const lastResolvedPinRef = useRef('');

  useEffect(() => {
    const el = pincodeInputRef.current;
    if (!el) return undefined;
    const blockFormSubmitOnEnter = (nativeEvent) => {
      if (nativeEvent.key === 'Enter' || nativeEvent.keyCode === 13) {
        nativeEvent.preventDefault();
      }
    };
    el.addEventListener('keydown', blockFormSubmitOnEnter);
    el.addEventListener('keypress', blockFormSubmitOnEnter);
    return () => {
      el.removeEventListener('keydown', blockFormSubmitOnEnter);
      el.removeEventListener('keypress', blockFormSubmitOnEnter);
    };
  }, []);

  const cleanPin = sanitizePincode6(postalCode);
  const pad = compact ? '0.65rem' : '0.75rem';
  const inputStyle = {
    width: '100%',
    boxSizing: 'border-box',
    padding: pad,
    fontSize: '0.8rem',
    border: '1px solid #D1D5DB',
    outline: 'none',
    backgroundColor: '#FFFFFF',
    color: '#111111',
  };

  const triggerLookup = async (pinToLookup) => {
    const seq = ++requestSeqRef.current;
    if (!isValidIndianPincode6(pinToLookup)) {
      setLookupStatus('error');
      setLookupNote('Enter a valid 6-digit Indian pincode.');
      return;
    }

    setLookupStatus('loading');
    setLookupNote('Fetching City & State...');

    try {
      const result = await resolvePincodeLocation(pinToLookup, authToken);
      if (seq !== requestSeqRef.current) return;

      lastResolvedPinRef.current = pinToLookup;
      onChangeFields({
        postalCode: pinToLookup,
        city: result.city || '',
        state: result.state || '',
      });
      setLookupStatus('success');
      setLookupNote(`Detected: ${result.city}, ${result.state}`);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      lastResolvedPinRef.current = '';
      setLookupStatus('error');
      setLookupNote(err.message || 'Location not found for this pincode.');
    }
  };

  const handlePincodeInput = (e) => {
    const nextPin = sanitizePincode6(e.target.value);
    onChangeFields({ postalCode: nextPin });

    if (nextPin.length < 6) {
      requestSeqRef.current += 1;
      lastResolvedPinRef.current = '';
      setLookupStatus('idle');
      setLookupNote('');
      return;
    }

    triggerLookup(nextPin);
  };

  const handlePincodeKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (cleanPin.length === 6) {
        if (lastResolvedPinRef.current !== cleanPin || lookupStatus !== 'success') {
          triggerLookup(cleanPin);
        }
      } else {
        setLookupStatus('error');
        setLookupNote('Please enter all 6 digits of your pincode.');
      }
    }
  };

  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.85rem',
        }}
      >
        <div>
          {showLabels && (
            <label htmlFor={`${idPrefix}-pincode`} style={labelTextStyle}>
              Pincode (6-digit) *
            </label>
          )}
          <input
            ref={pincodeInputRef}
            id={`${idPrefix}-pincode`}
            type="text"
            inputMode="numeric"
            required
            placeholder="PINCODE (6 DIGITS) *"
            value={cleanPin}
            onChange={handlePincodeInput}
            onKeyDown={handlePincodeKeyDown}
            style={inputStyle}
          />
        </div>

        <div>
          {showLabels && (
            <label htmlFor={`${idPrefix}-city`} style={labelTextStyle}>
              Town / City *
            </label>
          )}
          <input
            id={`${idPrefix}-city`}
            type="text"
            required
            placeholder="TOWN / CITY *"
            value={city || ''}
            onChange={(e) => onChangeFields({ city: e.target.value })}
            style={inputStyle}
          />
        </div>

        <div>
          {showLabels && (
            <label htmlFor={`${idPrefix}-state`} style={labelTextStyle}>
              State *
            </label>
          )}
          <input
            id={`${idPrefix}-state`}
            type="text"
            required
            placeholder="STATE *"
            value={state || ''}
            onChange={(e) => onChangeFields({ state: e.target.value })}
            style={inputStyle}
          />
        </div>
      </div>

      {lookupStatus !== 'idle' && lookupNote && (
        <div
          style={{
            marginTop: '0.45rem',
            fontSize: '0.74rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            color:
              lookupStatus === 'success'
                ? '#059669'
                : lookupStatus === 'error'
                ? '#DC2626'
                : '#475569',
            fontWeight: 500,
          }}
        >
          {lookupStatus === 'loading' && (
            <>
              <style>{'@keyframes vastraSpin { to { transform: rotate(360deg); } }'}</style>
              <Loader2 size={13} style={{ animation: 'vastraSpin 0.9s linear infinite' }} />
            </>
          )}
          {lookupStatus === 'success' && <CheckCircle2 size={13} />}
          {lookupStatus === 'error' && <AlertCircle size={13} />}
          <span>{lookupNote}</span>
        </div>
      )}
    </div>
  );
}
