import { getService } from '../repositories/serviceRepository.js';
import { countTodayUsage } from '../repositories/usageRepository.js';

/**
 * Kunlik limit va pullik xizmat tekshiruvi.
 * @returns {Promise<{ allowed: boolean, reason?: string, service: object }>}
 */
export async function checkAccess(userId, serviceKey) {
  const service = await getService(serviceKey);
  if (!service) {
    return { allowed: false, reason: 'Xizmat topilmadi.', service: null };
  }

  if (service.is_paid) {
    return {
      allowed: false,
      reason: `Bu xizmat pullik (${service.price} so'm). Iltimos, administrator bilan bog'laning.`,
      service,
    };
  }

  const used = await countTodayUsage(userId, serviceKey);
  if (used >= service.daily_limit) {
    return {
      allowed: false,
      reason: `Bugungi limit tugadi (${service.daily_limit}/kun). Ertaga qayta urinib ko'ring.`,
      service,
    };
  }

  return { allowed: true, service };
}
