import { AppError } from './errorHandler.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function cleanText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

export function assertValid(errors) {
  if (errors.length > 0) {
    throw new AppError(errors[0], 400, errors);
  }
}

export function validateShippingAddress(addr) {
  const errors = [];
  if (!addr || typeof addr !== 'object') {
    throw new AppError('Shipping address is required', 400);
  }
  const fullName = cleanText(addr.fullName, 100);
  const phone = cleanText(addr.phone, 20);
  const street = cleanText(addr.street, 200);
  const city = cleanText(addr.city, 80);
  const state = cleanText(addr.state, 80);
  const postalCode = cleanText(addr.postalCode, 20);
  const country = cleanText(addr.country || 'India', 80);

  if (fullName.length < 2) errors.push('Recipient full name is required');
  if (phone.length < 7) errors.push('Valid phone number is required');
  if (street.length < 4) errors.push('Street address is required');
  if (city.length < 2) errors.push('City is required');
  if (state.length < 2) errors.push('State is required');
  if (postalCode.length < 4) errors.push('Postal code is required');

  assertValid(errors);

  return { fullName, phone, street, city, state, postalCode, country };
}
