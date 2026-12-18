let cachedLogoDataUrl: string | null = null;

export async function getPdfMakeInstance(): Promise<any> {
  const [pdfMakeMod, vfsFontsMod] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  const pdfMake: any = (pdfMakeMod as any).default || pdfMakeMod;
  const vfsFonts: any = (vfsFontsMod as any).default || vfsFontsMod;
  const vfs = vfsFonts?.pdfMake?.vfs || vfsFonts?.vfs || vfsFonts;
  if (pdfMake && vfs) {
    if (typeof pdfMake.addVirtualFileSystem === 'function') {
      pdfMake.addVirtualFileSystem(vfs);
    } else {
      pdfMake.vfs = vfs;
    }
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
