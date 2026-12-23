/**
 * Helpers for building zero-login client review & pay links (`letslivetours.com/pay-booking/...`)
 * and WhatsApp share URLs when staff fill booking info on behalf of a customer.
 */

export function getPublicWebsiteBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_FRONTEND_URL;
  if (envUrl && !envUrl.includes("localhost")) {
    return envUrl.replace(/\/$/, "");
  }
  return "https://letslivetours.com";
}

export function buildClientPayBookingUrl(bookingObjectId: string, token: string): string {
  return `${getPublicWebsiteBaseUrl()}/pay-booking/${bookingObjectId}?token=${encodeURIComponent(token)}`;
}

export function buildMicroClientPayUrl(operationObjectId: string, token?: string): string {
  return `${getPublicWebsiteBaseUrl()}/micro-booking/${operationObjectId}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
}

export function buildMicroWhatsAppUrl(params: {
  customerName?: string;
  phone?: string;
  title?: string;
  operationCode?: string;
  amount: number;
  url: string;
  isQuote?: boolean;
}): string {
  const cleanPhone = (params.phone || "").replace(/\D/g, "");
  const name = params.customerName?.trim() || "Guest";
  const trip = params.title?.trim() || "your travel booking";
  const ref = params.operationCode ? ` (Ref: ${params.operationCode})` : "";
  const msg = [
    `Hi ${name},`,
    ``,
    params.isQuote
      ? `Your travel quotation & payment link for *${trip}*${ref} is ready.`
      : `Your booking details & payment summary for *${trip}*${ref} are ready.`,
    ``,
    `Please open this secure link to review details and pay *₹${Number(params.amount || 0).toLocaleString("en-IN")}*:`,
    params.url,
    ``,
    `Let us know if you need any help! — LetsLive Tours`,
  ].join("\n");

  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function buildInstallmentWhatsAppUrl(params: {
  customerName?: string;
  phone?: string;
  milestone?: string;
  operationCode?: string;
  amount: number;
  url: string;
}): string {
  const cleanPhone = (params.phone || "").replace(/\D/g, "");
  const name = params.customerName?.trim() || "Guest";
  const milestone = params.milestone?.trim() || "Installment Payment";
  const ref = params.operationCode ? ` (Ref: ${params.operationCode})` : "";
  const msg = [
    `Hi ${name},`,
    ``,
    `Here is your secure payment link for *${milestone}*${ref}:`,
    `Amount Due: *₹${Number(params.amount || 0).toLocaleString("en-IN")}*`,
    params.url,
    ``,
    `Let us know if you need any help! — LetsLive Tours`,
  ].join("\n");

  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export function buildClientPayWhatsAppUrl(params: {
  customerName?: string;
  phone?: string;
  packageName?: string;
  bookingCode?: string;
  amount: number;
  url: string;
}): string {
  const cleanPhone = (params.phone || "").replace(/\D/g, "");
  const name = params.customerName?.trim() || "Guest";
  const trip = params.packageName?.trim() || "your holiday booking";
  const ref = params.bookingCode ? ` (Ref: ${params.bookingCode})` : "";
  const msg = [
    `Hi ${name},`,
    ``,
    `We have filled in all your booking details for *${trip}*${ref} so you don't have to fill any forms.`,
    ``,
    `Please click the secure link below to review your details and pay *₹${Number(params.amount || 0).toLocaleString("en-IN")}*:`,
    params.url,
    ``,
    `Let us know if you need any help! — LetsLive Tours`,
  ].join("\n");

  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
}
