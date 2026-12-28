export const COMPANY_STATE_CODE = "06"

export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function isIntraState(placeOfSupply: string) {
  const normalized = placeOfSupply.trim().toUpperCase()
  return normalized.startsWith(COMPANY_STATE_CODE) || normalized.includes("HARYANA")
}

export function calculateGst(taxableAmount: number, gstRate: number, placeOfSupply: string) {
  const taxable = roundMoney(taxableAmount)
  const tax = roundMoney((taxable * gstRate) / 100)
  const intra = isIntraState(placeOfSupply)
  const half = roundMoney(tax / 2)

  return {
    taxableAmount: taxable,
    gstRate,
    cgstAmount: intra ? half : 0,
    sgstAmount: intra ? roundMoney(tax - half) : 0,
    igstAmount: intra ? 0 : tax,
    taxAmount: tax,
    amountPayable: roundMoney(taxable + tax),
  }
}
