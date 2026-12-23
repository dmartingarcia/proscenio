// playwright-core es opcional: solo hace falta para "pdf" y "check".
export async function abrirNavegador() {
  let chromium;
  try {
    ({ chromium } = await import('playwright-core'));
  } catch {
    throw new Error('hace falta playwright-core (npm install) o usa Docker: make pdf / make check');
  }
  return chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
}
