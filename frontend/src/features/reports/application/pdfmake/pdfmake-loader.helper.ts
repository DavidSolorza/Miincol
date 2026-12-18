let cachedLogoDataUrl: string | null = null;

const ROBOTO_FONT_DEF = {
  Roboto: {
    normal: 'Roboto-Regular.ttf',
    bold: 'Roboto-Medium.ttf',
    italics: 'Roboto-Italic.ttf',
    bolditalics: 'Roboto-MediumItalic.ttf',
  },
};

export async function getPdfMakeInstance(): Promise<any> {
  const [pdfMakeMod, vfsFontsMod] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  const pdfMake: any = (pdfMakeMod as any).default || pdfMakeMod;
  const rawVfs: any = (vfsFontsMod as any).default || vfsFontsMod;
  const src = rawVfs?.pdfMake?.vfs || rawVfs?.vfs || rawVfs;

  const cleanVfs: Record<string, string> = {};
  if (src && typeof src === 'object') {
    for (const k of Object.keys(src)) {
      if (k.endsWith('.ttf') && typeof src[k] === 'string') cleanVfs[k] = src[k];
    }
  }

  if (pdfMake) {
    if (typeof pdfMake.addVirtualFileSystem === 'function') pdfMake.addVirtualFileSystem(cleanVfs);
    else pdfMake.vfs = cleanVfs;

    if (typeof pdfMake.addFonts === 'function') pdfMake.addFonts(ROBOTO_FONT_DEF);
    else if (typeof pdfMake.setFonts === 'function') pdfMake.setFonts(ROBOTO_FONT_DEF);
    else pdfMake.fonts = ROBOTO_FONT_DEF;
  }
  return pdfMake;
}

export async function loadMisincolLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;
  try {
    const res = await fetch('/img/misincol.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    if (dataUrl) cachedLogoDataUrl = dataUrl;
    return dataUrl;
  } catch {
    return null;
  }
}
