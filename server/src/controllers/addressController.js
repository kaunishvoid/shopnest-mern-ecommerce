import { store } from '../data/store.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { cleanText, validateShippingAddress } from '../middleware/validate.js';

export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await store.listAddresses(req.user.id);
  res.json({
    success: true,
    data: { addresses }
  });
});

export const createAddress = asyncHandler(async (req, res) => {
  const normalized = validateShippingAddress(req.body);
  const label = cleanText(req.body?.label || 'Home', 40) || 'Home';
  const isDefault = Boolean(req.body?.isDefault);

  const address = await store.createAddress(req.user.id, {
    ...normalized,
    label,
    isDefault
  });

  res.status(201).json({
    success: true,
    message: 'Address saved',
    data: { address }
  });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  await store.deleteAddress(req.user.id, req.params.id);
  res.json({
    success: true,
    message: 'Address removed'
  });
});
