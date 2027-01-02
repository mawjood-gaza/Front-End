import { redirect } from "next/navigation";

/** Moved. Kept so old links still open the account page. */
export default function MerchantSettingsPage() {
  redirect("/merchant/account");
}
