export const COMPANY = {
  name: "Evolve Life Sciences",
  gstin: "06AAPPW0546E1ZJ",
  addressLines: ["823, sector 31, Faridabad", "Faridabad, HARYANA, 121003"],
  stateCode: "06",
  stateName: "HARYANA",
}

export const INDIAN_STATES = [
  ["01", "JAMMU AND KASHMIR"],
  ["02", "HIMACHAL PRADESH"],
  ["03", "PUNJAB"],
  ["04", "CHANDIGARH"],
  ["05", "UTTARAKHAND"],
  ["06", "HARYANA"],
  ["07", "DELHI"],
  ["08", "RAJASTHAN"],
  ["09", "UTTAR PRADESH"],
  ["10", "BIHAR"],
  ["11", "SIKKIM"],
  ["12", "ARUNACHAL PRADESH"],
  ["13", "NAGALAND"],
  ["14", "MANIPUR"],
  ["15", "MIZORAM"],
  ["16", "TRIPURA"],
  ["17", "MEGHALAYA"],
  ["18", "ASSAM"],
  ["19", "WEST BENGAL"],
  ["20", "JHARKHAND"],
  ["21", "ODISHA"],
  ["22", "CHHATTISGARH"],
  ["23", "MADHYA PRADESH"],
  ["24", "GUJARAT"],
  ["26", "DADRA AND NAGAR HAVELI AND DAMAN AND DIU"],
  ["27", "MAHARASHTRA"],
  ["29", "KARNATAKA"],
  ["30", "GOA"],
  ["31", "LAKSHADWEEP"],
  ["32", "KERALA"],
  ["33", "TAMIL NADU"],
  ["34", "PUDUCHERRY"],
  ["35", "ANDAMAN AND NICOBAR ISLANDS"],
  ["36", "TELANGANA"],
  ["37", "ANDHRA PRADESH"],
  ["38", "LADAKH"],
] as const

export type InvoiceAddress = {
  name: string
  gstin: string
  address: string
  city: string
  state: string
  pincode: string
  phone: string
  email: string
}

export function emptyAddress(partial?: Partial<InvoiceAddress>): InvoiceAddress {
  return {
    name: "",
    gstin: "",
    address: "",
    city: "",
    state: "HARYANA",
    pincode: "",
    phone: "",
    email: "",
    ...partial,
  }
}

export function placeOfSupplyLabel(stateName: string) {
  const match = INDIAN_STATES.find(([, name]) => name === stateName.toUpperCase())
  return match ? `${match[0]}-${match[1]}` : stateName.toUpperCase()
}

export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function calculateGst(taxableAmount: number, gstRate: number, placeOfSupply: string) {
  const taxable = roundMoney(taxableAmount)
  const tax = roundMoney((taxable * gstRate) / 100)
  const intra =
    placeOfSupply.trim().toUpperCase().startsWith(COMPANY.stateCode) ||
    placeOfSupply.toUpperCase().includes("HARYANA")
  const half = roundMoney(tax / 2)
  return {
    taxableAmount: taxable,
    cgstAmount: intra ? half : 0,
    sgstAmount: intra ? roundMoney(tax - half) : 0,
    igstAmount: intra ? 0 : tax,
    amountPayable: roundMoney(taxable + tax),
  }
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
]
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]

function twoDigits(n: number) {
  if (n < 20) return ONES[n]
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ""}`
}

function threeDigits(n: number) {
  const hundred = Math.floor(n / 100)
  const rest = n % 100
  return `${hundred ? `${ONES[hundred]} Hundred` : ""}${hundred && rest ? " " : ""}${rest ? twoDigits(rest) : ""}`
}

export function amountInWords(value: number) {
  const rupees = Math.floor(Math.abs(value))
  if (rupees === 0) return "INR Zero Rupees Only."

  const crore = Math.floor(rupees / 10000000)
  const lakh = Math.floor((rupees % 10000000) / 100000)
  const thousand = Math.floor((rupees % 100000) / 1000)
  const rest = rupees % 1000

  const parts = [
    crore ? `${threeDigits(crore)} Crore` : "",
    lakh ? `${threeDigits(lakh)} Lakh` : "",
    thousand ? `${threeDigits(thousand)} Thousand` : "",
    rest ? threeDigits(rest) : "",
  ].filter(Boolean)

  return `INR ${parts.join(" ")} Rupees Only.`
}

export function formatInvoiceDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

export function todayInputValue() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${now.getFullYear()}-${month}-${day}`
}
