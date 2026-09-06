export interface AddressParts {
  houseNo: string;
  moo: string;
  subdistrict: string;
  district: string;
  province: string;
  postalCode: string;
}

export const EMPTY_ADDRESS: AddressParts = {
  houseNo: "",
  moo: "",
  subdistrict: "",
  district: "",
  province: "",
  postalCode: "",
};

/** เรียงแบบที่อยู่จริง: บ้านเลขที่ → หมู่ → ตำบล → อำเภอ → จังหวัด → รหัสไปรษณีย์ */
export function formatAddress(p: AddressParts): string {
  const parts: string[] = [];
  if (p.houseNo) parts.push(p.houseNo);
  if (p.moo) parts.push(`หมู่ ${p.moo}`);
  if (p.subdistrict) parts.push(`ตำบล${p.subdistrict}`);
  if (p.district) parts.push(`อำเภอ${p.district}`);
  if (p.province) parts.push(`จังหวัด${p.province}`);
  if (p.postalCode) parts.push(p.postalCode);
  return parts.join(" ");
}

export function isAddressEmpty(p: AddressParts): boolean {
  return !p.houseNo && !p.moo && !p.subdistrict && !p.district && !p.province && !p.postalCode;
}
