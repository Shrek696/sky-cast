import { SkyCastError } from './http.js';

const POSITION_ERRORS = {
  1: ['denied', 'Location permission was denied.'],
  2: ['unavailable', 'Device location is unavailable.'],
  3: ['timeout', 'Device location timed out.']
};

/**
 * Request a device position. Call from an explicit user interaction.
 * @returns {Promise<{lat: number, lon: number}>}
 */
export async function getPosition() {
  if (globalThis.isSecureContext === false) {
    throw new SkyCastError('insecure', 'Device location requires a secure context.');
  }
  const geolocation = globalThis.navigator?.geolocation;
  if (typeof geolocation?.getCurrentPosition !== 'function') {
    throw new SkyCastError('unsupported', 'This browser does not support device location.');
  }

  return new Promise((resolve, reject) => {
    try {
      geolocation.getCurrentPosition(({ coords }) => {
        const { latitude: lat, longitude: lon } = coords ?? {};
        if (Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lon) && Math.abs(lon) <= 180) {
          resolve({ lat, lon });
        } else {
          reject(new SkyCastError(...POSITION_ERRORS[2]));
        }
      }, error => {
        reject(new SkyCastError(...(POSITION_ERRORS[error?.code] ?? POSITION_ERRORS[2])));
      }, { timeout: 10000, maximumAge: 60000 });
    } catch (cause) {
      const [code, message] = POSITION_ERRORS[cause?.name === 'SecurityError' ? 1 : 2];
      reject(new SkyCastError(code, message, { cause }));
    }
  });
}
