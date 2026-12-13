import { api } from './api'
import { modalities } from '../config/ordering'

export async function loadSettings() {
  const settings = await api('/settings/public')
  return {
    clubEnabled: settings.club_enabled,
    commercialInfo: { hours: settings.hours, phone: settings.phone, address: settings.address },
    deliveryFeeCents: settings.delivery_fee_cents,
    orderingOpen: settings.ordering_open,
    paymentMethods: settings.payment_methods,
    modalities: {
      PICKUP: { ...modalities.PICKUP, enabled: settings.pickup_enabled },
      DINE_IN: { ...modalities.DINE_IN, enabled: settings.dine_in_enabled },
      DELIVERY: { ...modalities.DELIVERY, enabled: settings.delivery_enabled },
    },
  }
}

