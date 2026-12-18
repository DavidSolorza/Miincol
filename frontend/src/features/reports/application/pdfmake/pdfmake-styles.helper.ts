export const PDF_COLORS = {
  primary: '#8B251E',
  accent: '#E67324',
  dark: '#1C1917',
  muted: '#57534E',
  border: '#E7E5E4',
  surface: '#FAF7F2',
  white: '#FFFFFF',
  success: '#047857',
};

export const PDF_STYLES: Record<string, any> = {
  docTitle: { fontSize: 16, bold: true, color: PDF_COLORS.dark },
  docSubtitle: { fontSize: 9, color: PDF_COLORS.muted },
  sectionTitle: { fontSize: 11, bold: true, color: PDF_COLORS.primary, margin: [0, 12, 0, 5] },
  pillarTitle: { fontSize: 10.5, bold: true, color: PDF_COLORS.white },
  objectiveTitle: { fontSize: 9.5, bold: true, color: PDF_COLORS.dark },
  objectiveDesc: { fontSize: 8, color: PDF_COLORS.muted, margin: [0, 2, 0, 4] },
  label: { fontSize: 7.5, bold: true, color: PDF_COLORS.muted },
  value: { fontSize: 9, bold: true, color: PDF_COLORS.dark },
  tableHeader: { fontSize: 8, bold: true, color: PDF_COLORS.white, fillColor: PDF_COLORS.dark },
  tableCell: { fontSize: 8, color: PDF_COLORS.dark },
  kpiValue: { fontSize: 12, bold: true, color: PDF_COLORS.dark },
  smallMuted: { fontSize: 7.5, color: PDF_COLORS.muted },
};

export const LIGHT_TABLE_LAYOUT = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => PDF_COLORS.border,
  vLineColor: () => PDF_COLORS.border,
  paddingLeft: () => 6,
  paddingRight: () => 6,
  paddingTop: () => 4,
  paddingBottom: () => 4,
};
